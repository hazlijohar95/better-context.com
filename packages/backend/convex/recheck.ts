import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
	internalAction,
	internalMutation,
	internalQuery,
} from "./_generated/server";
import { accessOf, mine, paidMutation } from "./lib/functions";
import { shelve } from "./lib/library";
import { spend } from "./lib/limits";
import { locator } from "./lib/locate";
import { readPage } from "./lib/web";
import { quoteLeft } from "./notices";
import { vPage } from "./sources";
import { background, work } from "./work";

// Keeping quotes current. The question isn't "did the page change", because most
// pages always do, but "does it still say the words you quoted".

const WEEK_MS = 7 * 86_400_000;

/** Every hour: queue the sources whose weekly reading is due. */
export const sweep = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const now = Date.now();
		const due = await ctx.db
			.query("sources")
			.withIndex("by_next_check", (q) =>
				q.gt("nextCheckAt", 0).lte("nextCheckAt", now),
			)
			.take(100);
		for (const source of due) {
			await ctx.db.patch("sources", source._id, {
				nextCheckAt: now + WEEK_MS,
			});
			if (source.deletedAt !== undefined) continue;
			const { state } = await accessOf(ctx, source.userId);
			if (state === "active") {
				await background.enqueueAction(ctx, internal.recheck.reread, {
					sourceId: source._id,
				});
			}
		}
		return null;
	},
});

export const now = paidMutation({
	args: { sourceId: v.id("sources") },
	handler: async (ctx, args) => {
		const source = mine(ctx, await ctx.db.get("sources", args.sourceId));
		if (source.origin !== "web" || source.status !== "ready") return;
		await spend(ctx, "readPage", ctx.userId, "That’s a lot of pages today.");
		await work.enqueueAction(ctx, internal.recheck.reread, {
			sourceId: source._id,
		});
	},
});

export const reread = internalAction({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, { sourceId }): Promise<null> => {
		const url: string | null = await ctx.runQuery(internal.sources.urlOf, {
			sourceId,
		});
		if (url === null) return null;
		const words: string[] = await ctx.runQuery(internal.recheck.standing, {
			sourceId,
		});
		const reading = await readPage(url, 0, words);
		if (!reading.ok) {
			return await ctx.runMutation(internal.recheck.compare, { sourceId });
		}
		const { url: _, ...page } = reading.page;
		return await ctx.runMutation(internal.recheck.compare, { sourceId, page });
	},
});

/** The words that were still on the page last time. */
export const standing = internalQuery({
	args: { sourceId: v.id("sources") },
	returns: v.array(v.string()),
	handler: async (ctx, { sourceId }) => {
		const quotes = await ctx.db
			.query("quotes")
			.withIndex("by_source", (q) => q.eq("sourceId", sourceId))
			.take(200);
		return quotes
			.filter((quote) => quote.goneSince === undefined)
			.map((quote) => quote.text);
	},
});

export const compare = internalMutation({
	args: {
		sourceId: v.id("sources"),
		/** Absent when the page couldn't be opened. */
		page: v.optional(vPage),
	},
	returns: v.null(),
	handler: async (ctx, { sourceId, page }) => {
		const source = await ctx.db.get("sources", sourceId);
		if (source?.origin !== "web") return null;
		const checkedAt = Date.now();
		if (!page) {
			// We don't know what it says now, so the quotes keep their standing.
			await ctx.db.patch("sources", sourceId, { checkedAt, unreachable: true });
			return null;
		}
		const find = locator(page.text);
		const quotes = await ctx.db
			.query("quotes")
			.withIndex("by_source", (q) => q.eq("sourceId", sourceId))
			.take(200);
		let changed = false;
		for (const quote of quotes) {
			const gone = find(quote.text) === null;
			if (gone === (quote.goneSince !== undefined)) continue;
			changed = true;
			await ctx.db.patch("quotes", quote._id, {
				goneSince: gone ? page.retrievedAt : undefined,
			});
			const kept = quote.savedAt !== undefined && !quote.deletedAt;
			if (gone && kept) await quoteLeft(ctx, quote);
		}
		// Keep the new text only when it matters; quotes stay on the old copy.
		const snapshotId = changed
			? await ctx.db.insert("snapshots", {
					userId: source.userId,
					sourceId,
					text: page.text,
					blocks: page.blocks,
					retrievedAt: page.retrievedAt,
				})
			: source.snapshotId;
		await ctx.db.patch("sources", sourceId, {
			checkedAt,
			unreachable: undefined,
			...(snapshotId ? { snapshotId } : {}),
		});
		if (changed) await shelve(ctx, sourceId, source.snapshotId);
		return null;
	},
});
