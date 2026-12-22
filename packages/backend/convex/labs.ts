import ContextDev from "context.dev";
import { type Infer, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
	type ActionCtx,
	env,
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import { formatDay } from "./lib/cite";
import { accessOf, fail, userAction, userMutation } from "./lib/functions";
import { ENDPOINTS } from "./lib/labs/endpoints.gen";
import { isOpen, mostOf, oursIn } from "./lib/labs/most";
import { split } from "./lib/labs/request";
import { type Endpoint, MAX_FILE } from "./lib/labs/spec";
import { leftOf, limits, spend } from "./lib/limits";
import { PRICE } from "./lib/plan";

// Labs: Context.dev on our key. An owner can use all of it. Subscribers can use
// what lib/labs/most.ts lists, up to a number of credits. Its logs, monitors and
// batches belong to our whole account, so those stay with the owner.

const HOUR_MS = 3_600_000;
/** Longer than the longest a request may ask for. */
const TIMEOUT_MS = 330_000;
/** Convex returns 16 MiB at most. Three bytes is the most a character takes. */
const MAX_INLINE = 5_000_000;

type Input = Record<string, unknown>;

function parseObject(json: string): Input {
	try {
		const value: unknown = JSON.parse(json);
		if (typeof value === "object" && value !== null && !Array.isArray(value)) {
			return { ...value };
		}
	} catch {
		// Said below.
	}
	return fail("refused", "The request has to be a JSON object.");
}

/** The parts of a request, or a refusal when an ID isn't one. */
export function requestFor(endpoint: Endpoint, input: Input) {
	const request = split(endpoint, input);
	return "wrong" in request
		? fail("refused", `“${request.wrong}” is missing or isn’t an ID.`)
		: request;
}

type Failure = { status: number | null; code: string | null; message: string };

/** What Context.dev says went wrong. It names the input when one is to blame. */
export function failureOf(error: unknown): Failure {
	if (error instanceof ContextDev.APIConnectionTimeoutError) {
		return {
			status: null,
			code: null,
			message:
				"The connection was lost or took too long. Context.dev may still have done this and charged for it. Requests shows it within a few minutes if so.",
		};
	}
	if (!(error instanceof ContextDev.APIError)) throw error;
	const details: unknown = error.error;
	const told: Input =
		typeof details === "object" && details !== null ? { ...details } : {};
	const issues = Array.isArray(told.message) ? told.message : [told.message];
	const lines = issues.flatMap((issue: unknown) => {
		if (typeof issue === "string") return [issue];
		if (typeof issue !== "object" || issue === null) return [];
		const { path, message }: Input = { ...issue };
		if (typeof message !== "string") return [];
		const at = Array.isArray(path) ? path.join(".") : "";
		return [at ? `${at}: ${message}` : message];
	});
	return {
		status: error.status ?? null,
		code: typeof told.error_code === "string" ? told.error_code : null,
		message: lines.join("\n") || "Context.dev couldn’t be reached.",
	};
}

const vAnswer = v.union(
	v.object({
		ok: v.literal(true),
		/** JSON, as text: Convex has rules for field names that the web doesn't. */
		json: v.optional(v.string()),
		/** Where the JSON is for an hour, when it is too large to return. */
		url: v.optional(v.string()),
		ms: v.number(),
	}),
	v.object({
		ok: v.literal(false),
		status: v.union(v.number(), v.null()),
		code: v.union(v.string(), v.null()),
		message: v.string(),
	}),
);

type Sent =
	| { ok: true; json: string; ms: number; used: number | undefined }
	| ({ ok: false; used: number | undefined } & Failure);

/** What Context.dev says a request cost. */
function usedIn(headers: Headers | undefined): number | undefined {
	const used = Number(headers?.get("x-credits-used") ?? Number.NaN);
	return Number.isFinite(used) && used >= 0 ? used : undefined;
}

async function send(
	endpoint: Endpoint,
	{ path, query, headers, body }: ReturnType<typeof requestFor>,
	file: Blob | null | undefined,
): Promise<Sent> {
	const hasBody = endpoint.method !== "get" && Object.keys(body).length > 0;
	const started = Date.now();
	try {
		const response = await new ContextDev({ apiKey: env.CONTEXT_DEV_API_KEY })
			.request({
				method: endpoint.method,
				path,
				query,
				headers: file
					? { ...headers, "Content-Type": "application/octet-stream" }
					: headers,
				...(file
					? { body: await file.arrayBuffer() }
					: hasBody
						? { body }
						: {}),
				timeout: TIMEOUT_MS,
				// Trying again could pay or create something twice.
				maxRetries: 0,
			})
			.asResponse();
		const json = await response.text();
		const ms = Date.now() - started;
		return { ok: true, json, ms, used: usedIn(response.headers) };
	} catch (error) {
		const failure = failureOf(error);
		const used =
			error instanceof ContextDev.APIError ? usedIn(error.headers) : undefined;
		return { ok: false, used, ...failure };
	}
}

/** Our key, our balance or our share of requests at once: nothing they did. */
const OUR_FAULT = [401, 402, 429];

/** The same answer, with their credits in place of our account's. */
function forCustomer(json: string, used: number, left: number): string {
	try {
		const value: unknown = JSON.parse(json);
		if (typeof value !== "object" || value === null || Array.isArray(value)) {
			return json;
		}
		const { request_id: _, ...rest }: Input = { ...value };
		return JSON.stringify({
			...rest,
			key_metadata: { credits_consumed: used, credits_remaining: left },
		});
	} catch {
		return json;
	}
}

export const call = userAction({
	args: {
		endpoint: v.string(),
		/** Every input in one JSON object, wherever each one goes. */
		input: v.string(),
		file: v.optional(v.id("_storage")),
	},
	returns: vAnswer,
	handler: async (ctx, args): Promise<Infer<typeof vAnswer>> => {
		try {
			const owner: boolean = await ctx.runQuery(internal.labs.isOwner, {
				userId: ctx.userId,
			});
			const endpoint =
				Object.hasOwn(ENDPOINTS, args.endpoint) &&
				(owner || isOpen(args.endpoint))
					? ENDPOINTS[args.endpoint]
					: undefined;
			if (!endpoint) return fail("not_found", "Labs doesn’t have that.");
			const input = parseObject(args.input);
			const request = requestFor(endpoint, input);
			const file = args.file && (await ctx.storage.get(args.file));
			if (endpoint.file && !file)
				return fail("refused", "Choose a file first.");
			if (file && file.size > MAX_FILE) {
				return fail("refused", "That file is over 20 MB.");
			}
			if (owner)
				return await answerOf(ctx, await send(endpoint, request, file));

			const ours = oursIn(input);
			if (ours) return fail("refused", `“${ours}” can’t be used here.`);
			const most = mostOf(args.endpoint, input) ?? 0;
			if (typeof most !== "number") return fail("refused", most.needs);
			const { userId } = ctx;
			await ctx.runMutation(internal.labs.setAside, { userId, credits: most });
			let sent: Sent;
			try {
				sent = await send(endpoint, request, file);
			} catch (error) {
				await ctx.runMutation(internal.labs.giveBack, {
					userId,
					credits: most,
				});
				throw error;
			}
			// A refusal is free unless it says otherwise. An answer never is.
			const used = Math.min(most, sent.used ?? (sent.ok ? most : 0));
			const left: number = await ctx.runMutation(internal.labs.giveBack, {
				userId,
				credits: most - used,
			});
			if (sent.ok) {
				const json = forCustomer(sent.json, used, left);
				return await answerOf(ctx, { ...sent, json });
			}
			if (sent.status === null) {
				return await answerOf(ctx, {
					...sent,
					message: "It took too long. This didn’t use any of your credits.",
				});
			}
			if (!OUR_FAULT.includes(sent.status)) return await answerOf(ctx, sent);
			await ctx.runMutation(internal.problems.add, {
				kind: "labs",
				detail: `${sent.status} ${sent.code ?? ""}: ${sent.message}`,
			});
			return await answerOf(ctx, {
				...sent,
				status: null,
				code: null,
				message:
					"Labs is too busy right now. This didn’t use any of your credits. Try again in a few minutes.",
			});
		} finally {
			if (args.file) await ctx.storage.delete(args.file);
		}
	},
});

async function answerOf(
	ctx: ActionCtx,
	sent: Sent,
): Promise<Infer<typeof vAnswer>> {
	if (!sent.ok) {
		const { status, code, message } = sent;
		return { ok: false, status, code, message };
	}
	const { json, ms } = sent;
	if (json.length <= MAX_INLINE) return { ok: true, json, ms };
	const kept = await ctx.storage.store(
		new Blob([json], { type: "application/json" }),
	);
	await ctx.scheduler.runAfter(HOUR_MS, internal.labs.forget, { file: kept });
	const url = await ctx.storage.getUrl(kept);
	if (!url) throw new Error("A result was stored but has no address");
	return { ok: true, url, ms };
}

const ownerIs = async (ctx: Pick<QueryCtx, "db">, userId: Id<"users">) =>
	(await ctx.db.get("users", userId))?.owner === true;

async function requirePlan(ctx: MutationCtx, userId: Id<"users">) {
	const { state } = await accessOf(ctx, userId);
	if (state !== "active") {
		fail("unpaid", `Subscribe to use Labs. It’s ${PRICE}.`);
	}
}

export const isOwner = internalQuery({
	args: { userId: v.id("users") },
	returns: v.boolean(),
	handler: (ctx, { userId }) => ownerIs(ctx, userId),
});

/** Takes the most a request can cost, so two at once can't pass the limit. */
export const setAside = internalMutation({
	args: { userId: v.id("users"), credits: v.number() },
	returns: v.null(),
	handler: async (ctx, { userId, credits }) => {
		await requirePlan(ctx, userId);
		const { left, fullAt } = await leftOf(ctx, "labCredits", userId);
		if (credits > left) {
			const until = fullAt ? ` or wait until ${formatDay(fullAt)}` : "";
			fail(
				"refused",
				`This can cost up to ${credits} credits and you have ${left}. Ask for less${until}.`,
			);
		}
		await spend(ctx, "labRun", userId, "That’s a lot at once.");
		const { ok } = await limits.limit(ctx, "labs");
		if (!ok) fail("refused", "Labs is busy. Try again in a minute.");
		if (credits > 0) {
			await limits.limit(ctx, "labCredits", {
				key: userId,
				count: credits,
				throws: true,
			});
		}
		return null;
	},
});

/** Gives back what a request didn't use. Returns what they have left. */
export const giveBack = internalMutation({
	args: { userId: v.id("users"), credits: v.number() },
	returns: v.number(),
	handler: async (ctx, { userId, credits }) => {
		if (credits > 0) {
			await limits.credit(ctx, "labCredits", { key: userId, count: credits });
		}
		return (await leftOf(ctx, "labCredits", userId)).left;
	},
});

/** Where to put a file for `call`, which deletes it when it is done. */
export const uploadUrl = userMutation({
	args: {},
	returns: v.string(),
	handler: async (ctx) => {
		if (!(await ownerIs(ctx, ctx.userId))) {
			await requirePlan(ctx, ctx.userId);
			await spend(ctx, "labFile", ctx.userId, "That’s a lot of files.");
		}
		return await ctx.storage.generateUploadUrl();
	},
});

/** Every day: files that were uploaded and never sent. Only Labs stores files. */
export const sweep = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const old = await ctx.db.system
			.query("_storage")
			.withIndex("by_creation_time", (q) =>
				q.lt("_creationTime", Date.now() - 24 * HOUR_MS),
			)
			.take(500);
		for (const { _id } of old) await ctx.storage.delete(_id);
		return null;
	},
});

export const forget = internalMutation({
	args: { file: v.id("_storage") },
	returns: v.null(),
	handler: async (ctx, { file }: { file: Id<"_storage"> }) => {
		await ctx.storage.delete(file);
		return null;
	},
});
