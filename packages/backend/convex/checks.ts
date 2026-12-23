import { vResultValidator, vWorkId } from "@convex-dev/workpool";
import { type Infer, type ObjectType, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	env,
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import { forgetClip } from "./clips";
import { note } from "./events";
import {
	type Claim,
	checkClaim,
	findClaims,
	MAX_LINKS,
	type Material,
} from "./lib/check";
import { readLine } from "./lib/draft";
import { fixesOf } from "./lib/fixes";
import { requireCheck, takeClaim } from "./lib/free";
import {
	accessOf,
	fail,
	mine,
	paidMutation,
	requirePaid,
	userMutation,
} from "./lib/functions";
import { MAX_SCRIPT, parseLink } from "./lib/input";
import { shelve } from "./lib/library";
import { spend } from "./lib/limits";
import { locate, locator } from "./lib/locate";
import { isFresh } from "./lib/newer";
import { coverage, searchTerms } from "./lib/pageText";
import { CLAIMS_AT_ONCE } from "./lib/plan";
import { canAge, settle } from "./lib/verdict";
import { checked, claimView } from "./lib/views";
import { hostOf, isOn, type Sites } from "./lib/web";
import { reportJob } from "./problems";
import { quoteAt } from "./quotes";
import { vBlock, vDate, vDoubt, vLinkSays, vRole, vVerdict } from "./schema";
import { keepVersion, MOST_CLAIMS } from "./scripts";
import { saveLink } from "./sources";
import { background, work } from "./work";

// Checking a script: one job finds the claims, then each claim is its own job
// (search, read, compare). Progress is written as it happens, so finished claims
// are usable while others run and one failure doesn't stop the rest. What each
// step does is in lib/check.ts.

/** A check still "spotting" after this long has died; allow another. */
const STALE_MS = 5 * 60_000;

/** Checks the text as it is on screen. Lines already checked are left alone. */
export const start = userMutation({
	args: { scriptId: v.id("scripts"), body: v.string(), from: v.number() },
	handler: async (ctx, args) => {
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		if (args.body.trim() === "") fail("refused", "Write something to check.");
		if (args.body.length > MAX_SCRIPT) {
			fail("refused", "This draft is too long to check in one go.");
		}
		if (script.body !== args.body && script.revision !== args.from) {
			fail("refused", "This draft changed in another tab. Reload it first.");
		}
		const busy =
			script.check?.state === "spotting" &&
			Date.now() - script.updatedAt < STALE_MS;
		if (busy) return;
		await requireCheck(ctx, script);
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
		await note(ctx, ctx.userId, "checked", script._id);
		const job = { scriptId: script._id, run };
		await work.enqueueAction(ctx, internal.checks.spot, job, {
			onComplete: internal.checks.spotGaveUp,
			onCompleteExcludeKinds: ["success"],
			context: job,
		});
	},
});

/** Tries one failed claim again. */
export const retry = userMutation({
	args: { claimId: v.id("claims") },
	handler: async (ctx, args) => {
		const claim = mine(ctx, await ctx.db.get("claims", args.claimId));
		if (claim.status !== "failed") return;
		// It was counted when it was found, so this needs no more than an account
		// that isn't closed for work.
		const { state } = await accessOf(ctx, ctx.userId);
		if (state === "ended") await requirePaid(ctx, ctx.userId);
		await spend(ctx, "retry", ctx.userId, "That’s a lot of tries.");
		await ctx.db.patch("claims", claim._id, { status: "waiting" });
		await judgeLater(ctx, claim._id);
	},
});

/** Judges one line again with a source the writer gives for it. */
export const give = paidMutation({
	args: {
		claimId: v.id("claims"),
		/** The line as it reads now, when one of its fixes is in the draft. */
		line: v.optional(v.string()),
		source: v.union(
			v.object({ url: v.string() }),
			v.object({ sourceId: v.id("sources") }),
		),
	},
	returns: v.null(),
	handler: async (ctx, { claimId, line, source }) => {
		const claim = mine(ctx, await ctx.db.get("claims", claimId));
		if (claim.status !== "done" && claim.status !== "failed") {
			fail("refused", "This line is still being checked.");
		}
		await spend(ctx, "retry", ctx.userId, "That’s a lot of tries.");
		const sourceId =
			"url" in source
				? (await saveLink(ctx, source.url)).sourceId
				: mine(ctx, await ctx.db.get("sources", source.sourceId))._id;
		const now = line === undefined ? null : await reworded(ctx, claim, line);
		const links = now ? now.links : claim.links;
		await dropEvidence(ctx, claimId);
		await ctx.db.patch("claims", claimId, {
			...now,
			given: [...new Set([sourceId, ...(claim.given ?? [])])].slice(0, 3),
			status: "waiting",
			verdict: undefined,
			reason: undefined,
			suggestion: undefined,
			unsure: undefined,
			newer: undefined,
			agreed: undefined,
			kept: undefined,
			unopened: undefined,
			links: links?.map(({ url }) => ({ url })),
		});
		await judgeLater(ctx, claimId);
		return null;
	},
});

/** The claim as one of its fixes has it, or null if the line isn't one. */
async function reworded(ctx: MutationCtx, claim: Doc<"claims">, line: string) {
	const script = await ctx.db.get("scripts", claim.scriptId);
	const fixes = fixesOf(checked(await claimView(ctx, claim)));
	if (!script || line === claim.text || !fixes.includes(line)) return null;
	const { plain, cited, quotations } = readLine(line, script.body);
	return {
		text: line,
		plain: plain === line ? undefined : plain,
		links:
			cited.length > 0
				? cited.slice(0, MAX_LINKS).map((url) => ({ url }))
				: undefined,
		quotations: quotations.length > 0 ? quotations : undefined,
	};
}

/** Leaves a line as it is despite what we found, or takes that back. */
export const keep = userMutation({
	args: {
		claimId: v.id("claims"),
		kept: v.boolean(),
		/** What they settled, when its sources do back the line. */
		doubt: v.optional(vDoubt),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const claim = mine(ctx, await ctx.db.get("claims", args.claimId));
		if (claim.status === "done") {
			await ctx.db.patch(
				"claims",
				claim._id,
				args.kept && args.doubt
					? { agreed: args.doubt }
					: { kept: args.kept || undefined, agreed: undefined },
			);
		}
		return null;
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
	claims: v.array(
		v.object({
			text: v.string(),
			plain: v.optional(v.string()),
			queries: v.array(v.string()),
			cited: v.optional(v.array(v.string())),
			nearby: v.optional(v.array(v.string())),
			quotations: v.optional(v.array(v.string())),
		}),
	),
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
 * runs as claims come in and once more at the end. Returns how many weren't
 * started: past the allowance, or past what one check covers.
 */
async function addClaims(
	ctx: MutationCtx,
	script: Doc<"scripts">,
	{ run, claims }: Pick<SpottedArgs, "run" | "claims">,
): Promise<{ skipped: number; left: number }> {
	const find = locator(script.body);
	const known = await ctx.db
		.query("claims")
		.withIndex("by_script", (q) => q.eq("scriptId", script._id))
		.take(MOST_CLAIMS);
	const covered = new Set<string>();
	let started = 0;
	for (const claim of known) {
		if (claim.run === run) started++;
		// A verdict is about exact words, so it holds while they are still there.
		const lines =
			claim.status === "done"
				? [claim.text, ...fixesOf(checked(await claimView(ctx, claim)))]
				: [claim.text];
		const stands =
			claim.run === run ||
			(claim.status === "done" && lines.some((line) => find(line) !== null));
		if (stands) {
			for (const line of lines) covered.add(line);
		} else {
			await forgetClaim(ctx, claim._id);
		}
	}
	let skipped = 0;
	let left = 0;
	for (const { text, cited, ...claim } of claims) {
		// A sentence of an applied fix is covered by its claim.
		if ([...covered].some((words) => locate(words, text))) continue;
		covered.add(text);
		if (started >= CLAIMS_AT_ONCE) {
			left++;
			continue;
		}
		if (skipped > 0 || !(await takeClaim(ctx, script.userId))) {
			skipped++;
			continue;
		}
		started++;
		const claimId = await ctx.db.insert("claims", {
			userId: script.userId,
			scriptId: script._id,
			run,
			text,
			...claim,
			...(cited ? { links: cited.map((url) => ({ url })) } : {}),
			status: "waiting",
		});
		await judgeLater(ctx, claimId);
	}
	return { skipped, left };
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
		const { skipped, left } = await addClaims(ctx, script, args);
		await ctx.db.patch("scripts", script._id, {
			check: {
				run: args.run,
				revision: script.check.revision,
				state: "spotted",
				...(skipped > 0 ? { skipped } : {}),
				...(left > 0 ? { left } : {}),
			},
		});
		return null;
	},
});

async function dropEvidence(ctx: MutationCtx, claimId: Id<"claims">) {
	const evidence = await ctx.db
		.query("evidence")
		.withIndex("by_claim", (q) => q.eq("claimId", claimId))
		.take(50);
	for (const { _id } of evidence) await ctx.db.delete("evidence", _id);
}

export async function forgetClaim(ctx: MutationCtx, claimId: Id<"claims">) {
	await dropEvidence(ctx, claimId);
	const claim = await ctx.db.get("claims", claimId);
	if (claim) await forgetClip(ctx, claim.userId, claimId);
	await ctx.db.delete("claims", claimId);
}

export const spotGaveUp = internalMutation({
	args: {
		workId: vWorkId,
		context: v.object({ scriptId: v.id("scripts"), run: v.number() }),
		result: vResultValidator,
	},
	returns: v.null(),
	handler: async (ctx, { context: { scriptId, run }, result }) => {
		await reportJob(ctx, "check", result);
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

export const vPage = v.object({
	url: v.string(),
	text: v.string(),
	blocks: v.array(vBlock),
	title: v.optional(v.string()),
	publisher: v.string(),
	date: v.optional(vDate),
	retrievedAt: v.number(),
});

/** Of the claim's words, how many one passage of a document has to share. */
const RELEVANT = 0.4;
const MOST_OWN = 2;

type Brought = Material & { snapshotId: Id<"snapshots"> };
type Job = { claim: Claim; own: Brought[]; sites: Sites };

/** The sites someone wants searched first, and the ones they don't want. */
export async function sitesOf(
	ctx: Pick<QueryCtx, "db">,
	userId: Id<"users">,
): Promise<Sites> {
	const user = await ctx.db.get("users", userId);
	return { trusted: user?.trusted ?? [], blocked: user?.blocked ?? [] };
}

/** The claim, and what the writer already has that could settle it. */
export const claimToJudge = internalQuery({
	args: { claimId: v.id("claims") },
	handler: async (ctx, args): Promise<Job | null> => {
		const claim = await ctx.db.get("claims", args.claimId);
		if (!claim || ["done", "failed"].includes(claim.status)) return null;
		const { userId, text, plain, queries, quotations } = claim;
		const words = plain ?? text;
		const sites = await sitesOf(ctx, userId);

		const own = new Map<Id<"sources">, Brought>();
		const bring = (
			source: Doc<"sources">,
			{ _id, text, blocks, retrievedAt }: Doc<"snapshots">,
		) => {
			if (own.has(source._id)) return;
			own.set(source._id, {
				snapshotId: _id,
				url: source.url ?? "",
				text,
				blocks,
				retrievedAt,
				publisher: source.publisher,
				...(source.title ? { title: source.title } : {}),
				...(source.date ? { date: source.date } : {}),
				...(source.origin === "web" ? {} : { own: true }),
			});
		};

		const toRead: string[] = [];
		for (const sourceId of claim.given ?? []) {
			const source = await ctx.db.get("sources", sourceId);
			const snapshot =
				source?.snapshotId &&
				(await ctx.db.get("snapshots", source.snapshotId));
			if (snapshot) bring(source, snapshot);
			// Still being read for the Library. The check reads it too.
			else if (source?.url) toRead.push(source.url);
		}
		// A page we can't open that the writer pasted the text of.
		for (const { url } of claim.links ?? []) {
			const link = parseLink(url);
			if (link.kind !== "link") continue;
			const source = await ctx.db
				.query("sources")
				.withIndex("by_user_and_url", (q) =>
					q.eq("userId", userId).eq("url", link.url),
				)
				.first();
			if (source?.origin !== "pasted" || !source.snapshotId) continue;
			const snapshot = await ctx.db.get("snapshots", source.snapshotId);
			if (snapshot) bring(source, snapshot);
		}
		const room = own.size + MOST_OWN;
		const found = await ctx.db
			.query("snapshots")
			.withSearchIndex("search_library", (q) =>
				q
					.search("text", searchTerms(words))
					.eq("userId", userId)
					.eq("library", true),
			)
			.take(4);
		for (const snapshot of found) {
			if (own.size >= room) break;
			if (coverage(snapshot, words) < RELEVANT) continue;
			const source = await ctx.db.get("sources", snapshot.sourceId);
			// Their own files and pasted pages are never "a site".
			const unwanted =
				source?.origin === "web" && isOn(source.url ?? "", sites.blocked);
			if (source && !unwanted) bring(source, snapshot);
		}
		return {
			claim: {
				text,
				...(plain ? { plain } : {}),
				queries,
				...(quotations ? { quotations } : {}),
				...(claim.links ? { cited: claim.links.map(({ url }) => url) } : {}),
				given: toRead,
				nearby: claim.nearby ?? [],
			},
			own: [...own.values()],
			sites,
		};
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

const vPassage = {
	/** A page the check read, or a copy that is stored already. */
	page: v.union(vPage, v.id("snapshots")),
	start: v.number(),
	end: v.number(),
};
const vFinding = v.object({
	...vPassage,
	role: vRole,
	date: v.optional(vDate),
});
const vWording = v.object({
	...vPassage,
	said: v.string(),
	match: v.union(v.literal("exact"), v.literal("differs")),
});
type PageRead = Infer<typeof vPage>;

/** What to store of a page: a copy we have is named, not sent again. */
function toStore(
	page: Material & { snapshotId?: Id<"snapshots"> },
): PageRead | Id<"snapshots"> {
	if (page.snapshotId) return page.snapshotId;
	const { url, text, blocks, title, publisher, date, retrievedAt } = page;
	return {
		url,
		text,
		blocks,
		publisher,
		retrievedAt,
		...(title ? { title } : {}),
		...(date ? { date } : {}),
	};
}

export const judge = internalAction({
	args: { claimId: v.id("claims") },
	returns: v.null(),
	handler: async (ctx, { claimId }): Promise<null> => {
		const job: Job | null = await ctx.runQuery(internal.checks.claimToJudge, {
			claimId,
		});
		if (job === null) return null;
		const { claim, own, sites } = job;

		await ctx.runMutation(internal.checks.progress, {
			claimId,
			status: "searching",
		});
		const { result, unsure, unread, unopened } = await checkClaim(claim, own, {
			sites,
			quick: env.QUICK_CHECKS === "on",
			onReading: async (urls) => {
				await ctx.runMutation(internal.checks.progress, {
					claimId,
					status: "reading",
					pages: urls.length,
					sites: [...new Set(urls.map(hostOf))],
				});
			},
			onComparing: async (pages) => {
				await ctx.runMutation(internal.checks.progress, {
					claimId,
					status: "comparing",
					pages: pages.length,
					sites: [
						...new Set(
							pages.map(({ url, publisher }) =>
								url ? hostOf(url) : publisher,
							),
						),
					],
				});
			},
		});
		const closed = unread.map((url) => ({ url, says: "unread" as const }));
		if (!result) {
			return await ctx.runMutation(internal.checks.judged, {
				claimId,
				verdict: "no_source",
				reason: "Nothing we could read says this. That doesn’t make it wrong.",
				findings: [],
				wordings: [],
				links: closed,
				unopened,
			});
		}
		const { findings, wordings, links, ...answer } = result;
		return await ctx.runMutation(internal.checks.judged, {
			claimId,
			...answer,
			...(unsure ? { unsure } : {}),
			findings: findings.map(({ page, ...f }) => ({
				...f,
				page: toStore(page),
			})),
			wordings: wordings.map(({ page, ...w }) => ({
				...w,
				page: toStore(page),
			})),
			links: [...links, ...closed],
			unopened,
		});
	},
});

export const judged = internalMutation({
	args: {
		claimId: v.id("claims"),
		verdict: vVerdict,
		reason: v.string(),
		suggestion: v.optional(v.string()),
		unsure: v.optional(v.boolean()),
		findings: v.array(vFinding),
		wordings: v.array(vWording),
		links: v.array(v.object({ url: v.string(), says: vLinkSays })),
		unopened: v.optional(v.array(v.string())),
	},
	returns: v.null(),
	handler: async (ctx, { claimId, findings, wordings, links, ...result }) => {
		const claim = await ctx.db.get("claims", claimId);
		// Forgotten by a newer check, or already answered by another attempt.
		if (!claim || claim.status === "done" || claim.status === "failed") {
			return null;
		}
		const place = async (passage: {
			page: PageRead | Id<"snapshots">;
			start: number;
			end: number;
		}) => {
			const snapshot =
				typeof passage.page === "string"
					? await ctx.db.get("snapshots", passage.page)
					: await snapshotOf(ctx, claim.userId, passage.page);
			// Removed from the Library for good while this ran.
			if (snapshot?.userId !== claim.userId) return null;
			return await quoteAt(ctx, snapshot, passage);
		};
		const misleading = result.verdict === "needs_context";
		const roles: Infer<typeof vRole>[] = [];
		for (const { role, date, ...passage } of findings) {
			const quoteId = await place(passage);
			const quote = quoteId && (await ctx.db.get("quotes", quoteId));
			if (!quote) continue;
			await ctx.db.patch("quotes", quote._id, {
				...(date && !quote.date ? { date } : {}),
				// The caveat travels with the number wherever the quote is used.
				...(misleading && role === "supports" && !quote.caveat
					? { caveat: { text: result.reason, from: "check" } }
					: {}),
			});
			roles.push(role);
			await ctx.db.insert("evidence", {
				userId: claim.userId,
				claimId,
				quoteId: quote._id,
				role,
			});
		}
		for (const { said, match, ...passage } of wordings) {
			const quoteId = await place(passage);
			if (!quoteId) continue;
			await ctx.db.insert("evidence", {
				userId: claim.userId,
				claimId,
				quoteId,
				role: "supports",
				said,
				match,
			});
		}
		const verdict = settle(result.verdict, roles);
		await ctx.db.patch("claims", claimId, {
			...result,
			verdict,
			// Without a source there is no answer to doubt.
			unsure: (verdict !== "no_source" && result.unsure) || undefined,
			...(claim.links
				? {
						links: claim.links.map(({ url }) => ({
							url,
							says: links.find((link) => link.url === url)?.says ?? "unread",
						})),
					}
				: {}),
			status: "done",
		});
		const since = await sourceDay(ctx, claimId);
		if (
			verdict === "supported" &&
			since &&
			!isFresh(since, Date.now()) &&
			canAge(claim.plain ?? claim.text)
		) {
			// After the verdict and apart, so nobody waits for it.
			await background.enqueueAction(ctx, internal.newer.look, { claimId });
		}
		return null;
	},
});

/** When the newest page that backs a claim was published, if that is known. */
export async function sourceDay(
	ctx: Pick<QueryCtx, "db">,
	claimId: Id<"claims">,
): Promise<string | undefined> {
	const evidence = await ctx.db
		.query("evidence")
		.withIndex("by_claim", (q) => q.eq("claimId", claimId))
		.take(20);
	const days: string[] = [];
	for (const { role, said, quoteId } of evidence) {
		if (role !== "supports" || said !== undefined) continue;
		const quote = await ctx.db.get("quotes", quoteId);
		const source = quote && (await ctx.db.get("sources", quote.sourceId));
		if (source?.date?.kind === "published") days.push(source.date.value);
	}
	return days.sort().at(-1);
}

/** The stored copy of a page a check read, reusing one with the same text. */
export async function snapshotOf(
	ctx: MutationCtx,
	userId: Id<"users">,
	{ url, text, blocks, retrievedAt, ...about }: PageRead,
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
	await shelve(ctx, sourceId, source?.snapshotId);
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
	handler: async (ctx, { context: { claimId }, result }) => {
		await reportJob(ctx, "claim", result);
		const claim = await ctx.db.get("claims", claimId);
		if (claim && claim.status !== "done") {
			await ctx.db.patch("claims", claimId, { status: "failed" });
		}
		return null;
	},
});
