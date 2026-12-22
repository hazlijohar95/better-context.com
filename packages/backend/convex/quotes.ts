import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { fail, mine, paidMutation, userMutation } from "./lib/functions";
import { MAX_QUOTE } from "./lib/input";
import { shelve } from "./lib/library";
import { locate, type Span } from "./lib/locate";

const WEEK_MS = 7 * 86_400_000;

/**
 * The only way a quote comes to exist: a stored page and a position in it. The
 * words are cut from our copy here, never taken from a client or a model.
 */
export async function quoteAt(
	ctx: MutationCtx,
	snapshot: Doc<"snapshots">,
	{ start, end }: Span,
): Promise<Id<"quotes">> {
	const text = snapshot.text.slice(start, end);
	const inside =
		Number.isInteger(start) &&
		Number.isInteger(end) &&
		0 <= start &&
		start < end &&
		end <= snapshot.text.length;
	if (!inside || text.trim() === "") {
		return fail("refused", "Select the words you want to quote.");
	}
	if (text.length > MAX_QUOTE) {
		return fail(
			"refused",
			`A quote can be up to ${MAX_QUOTE.toLocaleString("en")} characters. Select less.`,
		);
	}
	const existing = await ctx.db
		.query("quotes")
		.withIndex("by_snapshot", (q) =>
			q.eq("snapshotId", snapshot._id).eq("start", start).eq("end", end),
		)
		.first();
	if (existing) return existing._id;
	return await ctx.db.insert("quotes", {
		userId: snapshot.userId,
		sourceId: snapshot.sourceId,
		snapshotId: snapshot._id,
		start,
		end,
		text,
		retrievedAt: snapshot.retrievedAt,
	});
}

/** Puts a quote and its page in the Library. */
export async function keepIt(ctx: MutationCtx, quoteId: Id<"quotes">) {
	const quote = await ctx.db.get("quotes", quoteId);
	const source = quote && (await ctx.db.get("sources", quote.sourceId));
	if (!quote || !source) return;
	const now = Date.now();
	await ctx.db.patch("quotes", quote._id, {
		savedAt: quote.savedAt ?? now,
		deletedAt: undefined,
	});
	await ctx.db.patch("sources", source._id, {
		savedAt: source.savedAt ?? now,
		deletedAt: undefined,
		// Pages with a kept quote are read again every week.
		...(source.origin === "web"
			? { nextCheckAt: source.nextCheckAt ?? now + WEEK_MS }
			: {}),
	});
	await shelve(ctx, source._id);
}

/** Saves the selected words. */
export const save = paidMutation({
	args: {
		snapshotId: v.id("snapshots"),
		start: v.number(),
		end: v.number(),
	},
	handler: async (ctx, args) => {
		const snapshot = mine(ctx, await ctx.db.get("snapshots", args.snapshotId));
		const quoteId = await quoteAt(ctx, snapshot, args);
		await keepIt(ctx, quoteId);
		return quoteId;
	},
});

/** Saves words sent from another page, if the source really has them. */
export const saveWords = paidMutation({
	args: { sourceId: v.id("sources"), words: v.string() },
	handler: async (ctx, args) => {
		const source = mine(ctx, await ctx.db.get("sources", args.sourceId));
		if (!source.snapshotId) return null;
		const snapshot = mine(
			ctx,
			await ctx.db.get("snapshots", source.snapshotId),
		);
		const span = locate(snapshot.text, args.words);
		if (!span) return null;
		const quoteId = await quoteAt(ctx, snapshot, span);
		await keepIt(ctx, quoteId);
		return quoteId;
	},
});

/** Puts a quote a check found into the Library. */
export const keep = paidMutation({
	args: { quoteId: v.id("quotes") },
	handler: async (ctx, args) => {
		const quote = mine(ctx, await ctx.db.get("quotes", args.quoteId));
		await keepIt(ctx, quote._id);
	},
});

export const remove = userMutation({
	args: { quoteId: v.id("quotes") },
	handler: async (ctx, args) => {
		const quote = mine(ctx, await ctx.db.get("quotes", args.quoteId));
		await ctx.db.patch("quotes", quote._id, { deletedAt: Date.now() });
	},
});

export const restore = userMutation({
	args: { quoteId: v.id("quotes") },
	handler: async (ctx, args) => {
		const quote = mine(ctx, await ctx.db.get("quotes", args.quoteId));
		await ctx.db.patch("quotes", quote._id, { deletedAt: undefined });
	},
});

/** The user's own caveat. One that came from a check can't be taken off. */
export const setCaveat = userMutation({
	args: { quoteId: v.id("quotes"), text: v.string() },
	handler: async (ctx, args) => {
		const quote = mine(ctx, await ctx.db.get("quotes", args.quoteId));
		if (quote.caveat?.from === "check") {
			fail("refused", "This caveat came from a check, so it stays.");
		}
		const text = args.text.trim().slice(0, 500);
		await ctx.db.patch("quotes", quote._id, {
			caveat: text === "" ? undefined : { text, from: "you" },
		});
	},
});
