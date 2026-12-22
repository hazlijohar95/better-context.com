import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
	internalAction,
	internalMutation,
	internalQuery,
} from "./_generated/server";
import { sitesOf, snapshotOf, sourceDay, vPage } from "./checks";
import { findNewer } from "./lib/newer";
import type { Sites } from "./lib/web";
import { quoteAt } from "./quotes";

// After a line holds up: is there a newer figure? What counts as one is in
// lib/newer.ts. It never changes a verdict; the writer sees both and chooses.

type Job = {
	claim: Pick<Doc<"claims">, "text" | "plain" | "queries">;
	/** When its newest source was published. */
	since: string;
	sites: Sites;
};

/** Still the answer it was, and not settled by the writer since. */
const stands = (claim: Doc<"claims"> | null): claim is Doc<"claims"> =>
	claim?.status === "done" && claim.verdict === "supported" && !claim.kept;

export const claimToLookAt = internalQuery({
	args: { claimId: v.id("claims") },
	handler: async (ctx, { claimId }): Promise<Job | null> => {
		const claim = await ctx.db.get("claims", claimId);
		const since = await sourceDay(ctx, claimId);
		if (!stands(claim) || !since) return null;
		const { text, plain, queries, userId } = claim;
		return {
			claim: { text, queries, ...(plain ? { plain } : {}) },
			since,
			sites: await sitesOf(ctx, userId),
		};
	},
});

export const look = internalAction({
	args: { claimId: v.id("claims") },
	returns: v.null(),
	handler: async (ctx, { claimId }): Promise<null> => {
		const job: Job | null = await ctx.runQuery(internal.newer.claimToLookAt, {
			claimId,
		});
		if (!job) return null;
		const { claim, since, sites } = job;
		const newer = await findNewer(claim, since, { sites });
		if (!newer) return null;
		const { page, start, end } = newer;
		return await ctx.runMutation(internal.newer.found, {
			claimId,
			text: claim.text,
			since,
			page,
			start,
			end,
		});
	},
});

export const found = internalMutation({
	args: {
		claimId: v.id("claims"),
		/** The line it was found for. */
		text: v.string(),
		/** The day it is newer than. */
		since: v.string(),
		page: vPage,
		start: v.number(),
		end: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, { claimId, text, since, page, ...span }) => {
		const claim = await ctx.db.get("claims", claimId);
		if (!stands(claim) || claim.text !== text) return null;
		// Judged again since, by a newer source than the one this looked past.
		if ((await sourceDay(ctx, claimId)) !== since) return null;
		const snapshot = await snapshotOf(ctx, claim.userId, page);
		await ctx.db.patch("claims", claimId, {
			newer: await quoteAt(ctx, snapshot, span),
		});
		return null;
	},
});
