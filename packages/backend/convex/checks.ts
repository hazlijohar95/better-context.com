import { vResultValidator, vWorkId } from "@convex-dev/workpool";
import { type Infer, type ObjectType, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import { findClaims, findPages, judgeClaim, readPages } from "./lib/check";
import { fail, mine, paidMutation, userMutation } from "./lib/functions";
import { MAX_SCRIPT, parseLink } from "./lib/input";
import { limits, spend } from "./lib/limits";
import { locate, locator } from "./lib/locate";
import { hostOf } from "./lib/web";
import { quoteAt } from "./quotes";
import { vBlock, vDate, vRole, vVerdict } from "./schema";
import { keepVersion } from "./scripts";
import { work } from "./work";

// Checking a script: one job finds the claims, then each claim is its own job
// (search, read, compare). Progress is written as it happens, so finished claims
// are usable while others run and one failure doesn't stop the rest. What each
// step does is in lib/check.ts.

/** A check still "spotting" after this long has died; allow another. */
const STALE_MS = 5 * 60_000;

/** Checks the text as it is on screen. Lines already checked are left alone. */
export const start = paidMutation({
	args: { scriptId: v.id("scripts"), body: v.string(), from: v.number() },
	handler: async (ctx, args) => {
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		if (args.body.trim() === "") fail("refused", "Write something to check.");
		if (args.body.length > MAX_SCRIPT) {
			fail("refused", "This script is too long to check in one go.");
		}
		if (script.body !== args.body && script.revision !== args.from) {
			fail("refused", "This script changed in another tab. Reload it first.");
		}
		const busy =
			script.check?.state === "spotting" &&
			Date.now() - script.updatedAt < STALE_MS;
		if (busy) return;
		await spend(ctx, "check", ctx.userId, "That’s a lot of checks today.");
		await keepVersion(ctx, script, args.body, "check");
		const run = (script.check?.run ?? 0) + 1;
		const revision =
			script.body === args.body ? script.revision : script.revision + 1;
		await ctx.db.patch("scripts", script._id, {
			body: args.body,
			revision,
			updatedAt: Date.now(),
			check: { run, revision, state: "spotting" },
		});
		const job = { scriptId: script._id, run };
		await work.enqueueAction(ctx, internal.checks.spot, job, {
			onComplete: internal.checks.spotGaveUp,
			onCompleteExcludeKinds: ["success"],
			context: job,
		});
	},
});

/** Tries one failed claim again. */
export const retry = paidMutation({
	args: { claimId: v.id("claims") },
	handler: async (ctx, args) => {
		const claim = mine(ctx, await ctx.db.get("claims", args.claimId));
		if (claim.status !== "failed") return;
		await ctx.db.patch("claims", claim._id, { status: "waiting" });
		await judgeLater(ctx, claim._id);
	},
});

/** Leaves a line as it is despite its verdict, or takes that back. */
export const keep = userMutation({
	args: { claimId: v.id("claims"), kept: v.boolean() },
	handler: async (ctx, args) => {
		const claim = mine(ctx, await ctx.db.get("claims", args.claimId));
		if (claim.status !== "done") return;
		await ctx.db.patch("claims", claim._id, { kept: args.kept || undefined });
	},
});

async function judgeLater(ctx: MutationCtx, claimId: Id<"claims">) {
	await work.enqueueAction(
		ctx,
		internal.checks.judge,
		{ claimId },
		{
			onComplete: internal.checks.judgeGaveUp,
			onCompleteExcludeKinds: ["success"],
			context: { claimId },
		},
	);
}

// Finding the claims

export const bodyOf = internalQuery({
	args: { scriptId: v.id("scripts"), run: v.number() },
	returns: v.union(v.string(), v.null()),
	handler: async (ctx, args) => {
		const script = await ctx.db.get("scripts", args.scriptId);
		return script?.check?.run === args.run ? script.body : null;
	},
});

export const spot = internalAction({
	args: { scriptId: v.id("scripts"), run: v.number() },
	returns: v.null(),
	handler: async (ctx, args): Promise<null> => {
		const body: string | null = await ctx.runQuery(
			internal.checks.bodyOf,
			args,
		);
		if (body === null) return null;
		const { claims } = await findClaims(body, {
			onFound: async (claims) => {
				await ctx.runMutation(internal.checks.found, { ...args, claims });
			},
		});
		return await ctx.runMutation(internal.checks.spotted, {
			...args,
			claims,
		});
	},
});

const spottedArgs = {
	scriptId: v.id("scripts"),
	run: v.number(),
	/** Every claim so far, not only the new ones. */
	claims: v.array(v.object({ text: v.string(), queries: v.array(v.string()) })),
};
type SpottedArgs = ObjectType<typeof spottedArgs>;

/** The script, while this is still the check it is waiting for. */
async function spotting(
	ctx: MutationCtx,
	{ scriptId, run }: Pick<SpottedArgs, "scriptId" | "run">,
) {
	const script = await ctx.db.get("scripts", scriptId);
	return script?.check?.run === run && script.check.state === "spotting"
		? { ...script, check: script.check }
		: null;
}

/**
 * Starts checking the claims that aren't being checked yet, and drops what an
 * earlier check left that no longer holds. Doing it again changes nothing, so it
 * runs as claims come in and once more at the end. Returns how many didn't fit
 * the allowance.
 */
async function addClaims(
	ctx: MutationCtx,
	script: Doc<"scripts">,
	{ run, claims }: Pick<SpottedArgs, "run" | "claims">,
): Promise<number> {
	const find = locator(script.body);
	const known = await ctx.db
		.query("claims")
		.withIndex("by_script", (q) => q.eq("scriptId", script._id))
		.take(200);
	const covered = new Set<string>();
	for (const claim of known) {
		// A verdict is about exact words, so it holds while they are still there.
		const stands =
			claim.run === run ||
			(claim.status === "done" &&
				(find(claim.text) !== null ||
					(claim.suggestion !== undefined && find(claim.suggestion) !== null)));
		if (stands) {
			covered.add(claim.text);
			if (claim.suggestion) covered.add(claim.suggestion);
		} else {
			await forgetClaim(ctx, claim._id);
		}
	}
	let skipped = 0;
	for (const { text, queries } of claims) {
		// A sentence of an applied suggestion is covered by its claim.
		if ([...covered].some((words) => locate(words, text))) continue;
		covered.add(text);
		const { ok } = await limits.limit(ctx, "claim", { key: script.userId });
		if (!ok) {
			skipped++;
			continue;
		}
		const claimId = await ctx.db.insert("claims", {
			userId: script.userId,
			scriptId: script._id,
			run,
			text,
			queries,
			status: "waiting",
		});
		await judgeLater(ctx, claimId);
	}
	return skipped;
}

/** Some claims, while the rest are still being found. */
export const found = internalMutation({
	args: spottedArgs,
	returns: v.null(),
	handler: async (ctx, args) => {
		const script = await spotting(ctx, args);
		if (script) await addClaims(ctx, script, args);
		return null;
	},
});

/** All of them. */
export const spotted = internalMutation({
	args: spottedArgs,
	returns: v.null(),
	handler: async (ctx, args) => {
		const script = await spotting(ctx, args);
		if (!script) return null;
		const skipped = await addClaims(ctx, script, args);
		await ctx.db.patch("scripts", script._id, {
			check: {
				run: args.run,
				revision: script.check.revision,
				state: "spotted",
				...(skipped > 0 ? { skipped } : {}),
			},
		});
		return null;
	},
});

export async function forgetClaim(ctx: MutationCtx, claimId: Id<"claims">) {
	const evidence = await ctx.db
		.query("evidence")
		.withIndex("by_claim", (q) => q.eq("claimId", claimId))
		.take(50);
	for (const { _id } of evidence) await ctx.db.delete("evidence", _id);
	await ctx.db.delete("claims", claimId);
}

export const spotGaveUp = internalMutation({
	args: {
		workId: vWorkId,
		context: v.object({ scriptId: v.id("scripts"), run: v.number() }),
		result: vResultValidator,
	},
	returns: v.null(),
	handler: async (ctx, { context: { scriptId, run } }) => {
		const script = await ctx.db.get("scripts", scriptId);
		if (script?.check?.run === run && script.check.state === "spotting") {
			await ctx.db.patch("scripts", scriptId, {
				check: { ...script.check, state: "failed" },
			});
		}
		return null;
	},
});

// Judging one claim

export const claimToJudge = internalQuery({
	args: { claimId: v.id("claims") },
	handler: async (ctx, args) => {
		const claim = await ctx.db.get("claims", args.claimId);
		return claim && !["done", "failed"].includes(claim.status)
			? { text: claim.text, queries: claim.queries }
			: null;
	},
});

export const progress = internalMutation({
	args: {
		claimId: v.id("claims"),
		status: v.union(
			v.literal("searching"),
			v.literal("reading"),
			v.literal("comparing"),
		),
		pages: v.optional(v.number()),
		sites: v.optional(v.array(v.string())),
	},
	returns: v.null(),
	handler: async (ctx, { claimId, ...now }) => {
		const claim = await ctx.db.get("claims", claimId);
		if (claim && !["done", "failed"].includes(claim.status)) {
			await ctx.db.patch("claims", claimId, now);
		}
		return null;
	},
});

const vFinding = v.object({
	page: v.object({
		url: v.string(),
		text: v.string(),
		blocks: v.array(vBlock),
		title: v.optional(v.string()),
		publisher: v.string(),
		date: v.optional(vDate),
		retrievedAt: v.number(),
	}),
	start: v.number(),
	end: v.number(),
	role: vRole,
	date: v.optional(vDate),
});
type Finding = Infer<typeof vFinding>;

export const judge = internalAction({
	args: { claimId: v.id("claims") },
	returns: v.null(),
	handler: async (ctx, { claimId }): Promise<null> => {
		const claim: Pick<Doc<"claims">, "text" | "queries"> | null =
			await ctx.runQuery(internal.checks.claimToJudge, { claimId });
		if (claim === null) return null;

		await ctx.runMutation(internal.checks.progress, {
			claimId,
			status: "searching",
		});
		const { urls } = await findPages(claim);
		await ctx.runMutation(internal.checks.progress, {
			claimId,
			status: "reading",
			pages: urls.length,
			sites: [...new Set(urls.map(hostOf))],
		});
		const { pages, failed } = await readPages(urls);
		if (pages.length === 0) {
			// Nothing found is an answer; everything failing to load is not.
			if (failed) throw new Error("No page could be read");
			return await ctx.runMutation(internal.checks.judged, {
				claimId,
				verdict: "no_source",
				reason: "Nothing we could read says this. That doesn’t make it wrong.",
				findings: [],
			});
		}
		await ctx.runMutation(internal.checks.progress, {
			claimId,
			status: "comparing",
			pages: pages.length,
			sites: [...new Set(pages.map(({ url }) => hostOf(url)))],
		});
		const { result } = await judgeClaim(claim, pages);
		return await ctx.runMutation(internal.checks.judged, {
			claimId,
			...result,
		});
	},
});

export const judged = internalMutation({
	args: {
		claimId: v.id("claims"),
		verdict: vVerdict,
		reason: v.string(),
		suggestion: v.optional(v.string()),
		findings: v.array(vFinding),
	},
	returns: v.null(),
	handler: async (ctx, { claimId, findings, ...result }) => {
		const claim = await ctx.db.get("claims", claimId);
		// Forgotten by a newer check, or already answered by another attempt.
		if (!claim || claim.status === "done" || claim.status === "failed") {
			return null;
		}
		const misleading = result.verdict === "needs_context";
		for (const { page, start, end, role, date } of findings) {
			const snapshot = await snapshotOf(ctx, claim.userId, page);
			const quoteId = await quoteAt(ctx, snapshot, { start, end });
			const quote = await ctx.db.get("quotes", quoteId);
			if (!quote) continue;
			await ctx.db.patch("quotes", quoteId, {
				...(date && !quote.date ? { date } : {}),
				// The caveat travels with the number wherever the quote is used.
				...(misleading && role === "supports" && !quote.caveat
					? { caveat: { text: result.reason, from: "check" } }
					: {}),
			});
			await ctx.db.insert("evidence", {
				userId: claim.userId,
				claimId,
				quoteId,
				role,
			});
		}
		await ctx.db.patch("claims", claimId, { ...result, status: "done" });
		return null;
	},
});

/** The stored copy of a page a check read, reusing one with the same text. */
async function snapshotOf(
	ctx: MutationCtx,
	userId: Id<"users">,
	{ url, text, blocks, retrievedAt, ...about }: Finding["page"],
): Promise<Doc<"snapshots">> {
	const link = parseLink(url);
	const address = link.kind === "link" ? link.url : url;
	const source = await ctx.db
		.query("sources")
		.withIndex("by_user_and_url", (q) =>
			q.eq("userId", userId).eq("url", address),
		)
		.first();
	const current =
		source?.snapshotId && (await ctx.db.get("snapshots", source.snapshotId));
	if (current && current.text === text) return current;

	const sourceId =
		source?._id ??
		(await ctx.db.insert("sources", {
			userId,
			url: address,
			origin: "web",
			status: "ready",
			...about,
		}));
	const snapshotId = await ctx.db.insert("snapshots", {
		userId,
		sourceId,
		text,
		blocks,
		retrievedAt,
	});
	await ctx.db.patch("sources", sourceId, {
		...about,
		origin: "web",
		status: "ready",
		failure: undefined,
		snapshotId,
		// A date the user set stays.
		...(source?.date?.from === "you" ? { date: source.date } : {}),
	});
	const snapshot = await ctx.db.get("snapshots", snapshotId);
	if (!snapshot) throw new Error("Snapshot missing right after insert");
	return snapshot;
}

export const judgeGaveUp = internalMutation({
	args: {
		workId: vWorkId,
		context: v.object({ claimId: v.id("claims") }),
		result: vResultValidator,
	},
	returns: v.null(),
	handler: async (ctx, { context: { claimId } }) => {
		const claim = await ctx.db.get("claims", claimId);
		if (claim && claim.status !== "done") {
			await ctx.db.patch("claims", claimId, { status: "failed" });
		}
		return null;
	},
});
