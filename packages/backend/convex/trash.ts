import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { forgetClaim } from "./checks";
import { forgetClip } from "./clips";

// Deleting is instant and can be undone. Thirty days later it becomes final here.

const KEEP_MS = 30 * 86_400_000;
const BATCH = 20;

export const empty = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const before = Date.now() - KEEP_MS;
		const scripts = await ctx.db
			.query("scripts")
			.withIndex("by_deleted", (q) =>
				q.gt("deletedAt", 0).lt("deletedAt", before),
			)
			.take(BATCH);
		for (const { _id, userId } of scripts) {
			await forgetClip(ctx, userId, _id);
			await purgeScript(ctx, _id);
		}

		const quotes = await ctx.db
			.query("quotes")
			.withIndex("by_deleted", (q) =>
				q.gt("deletedAt", 0).lt("deletedAt", before),
			)
			.take(BATCH);
		for (const quote of quotes) await purgeQuote(ctx, quote);

		const sources = await ctx.db
			.query("sources")
			.withIndex("by_deleted", (q) =>
				q.gt("deletedAt", 0).lt("deletedAt", before),
			)
			.take(BATCH);
		for (const source of sources) await purgeSource(ctx, source._id);

		const more = [scripts, quotes, sources].some((b) => b.length === BATCH);
		if (more) await ctx.scheduler.runAfter(0, internal.trash.empty, {});
		return null;
	},
});

async function purgeScript(ctx: MutationCtx, scriptId: Id<"scripts">) {
	const claims = await ctx.db
		.query("claims")
		.withIndex("by_script", (q) => q.eq("scriptId", scriptId))
		.collect();
	for (const claim of claims) await forgetClaim(ctx, claim._id);
	const versions = await ctx.db
		.query("scriptVersions")
		.withIndex("by_script", (q) => q.eq("scriptId", scriptId))
		.collect();
	for (const version of versions) {
		await ctx.db.delete("scriptVersions", version._id);
	}
	await ctx.db.delete("scripts", scriptId);
}

/** Deletes a quote, unless a script's verdict still rests on it. */
async function purgeQuote(
	ctx: MutationCtx,
	{ _id: quoteId, userId }: Doc<"quotes">,
): Promise<boolean> {
	const used = await ctx.db
		.query("evidence")
		.withIndex("by_quote", (q) => q.eq("quoteId", quoteId))
		.first();
	if (used) {
		// Out of the Library for good, still there as evidence.
		await ctx.db.patch("quotes", quoteId, {
			savedAt: undefined,
			deletedAt: undefined,
		});
		return false;
	}
	await forgetClip(ctx, userId, quoteId);
	await ctx.db.delete("quotes", quoteId);
	return true;
}

async function purgeSource(ctx: MutationCtx, sourceId: Id<"sources">) {
	const quotes = await ctx.db
		.query("quotes")
		.withIndex("by_source", (q) => q.eq("sourceId", sourceId))
		.collect();
	let used = false;
	for (const quote of quotes) {
		if (!(await purgeQuote(ctx, quote))) used = true;
	}
	if (used) {
		await ctx.db.patch("sources", sourceId, {
			savedAt: undefined,
			deletedAt: undefined,
			nextCheckAt: undefined,
		});
		return;
	}
	const snapshots = await ctx.db
		.query("snapshots")
		.withIndex("by_source", (q) => q.eq("sourceId", sourceId))
		.collect();
	for (const snapshot of snapshots) {
		await ctx.db.delete("snapshots", snapshot._id);
	}
	await ctx.db.delete("sources", sourceId);
}
