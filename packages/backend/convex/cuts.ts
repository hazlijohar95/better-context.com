import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery } from "./_generated/server";
import { clipIn } from "./clips";
import { type Around, aroundOf, isPublic } from "./lib/around";
import type { Citable } from "./lib/cite";
import { type Clip, MOST_QUOTES, type Quote } from "./lib/clip";
import { type Cut, changeClip, proposeCuts } from "./lib/cuts";
import { fail, mine, requirePaid, userAction } from "./lib/functions";
import { spend } from "./lib/limits";
import { problemsIn } from "./lib/scenes";
import { citable } from "./lib/views";
import { vClip } from "./schema";

type Given = { cite: Citable; page: boolean };

/** Its text isn't needed to choose, only that there is a page. */
const withPage = ({ cite, page }: Given): Quote =>
	page ? { ...cite, around: { before: "", after: "" } } : cite;

export type Proposed = {
	cuts: Cut[];
	/** For each quote that a cut shows on its page, in the order they came. */
	around: (Around | null)[];
};

/** Different clips of these quotes, proposed by a model and checked here. */
export const propose = userAction({
	args: { quoteIds: v.array(v.id("quotes")) },
	handler: async (ctx, { quoteIds }): Promise<Proposed> => {
		const { userId } = ctx;
		const given: Given[] = await ctx.runMutation(internal.cuts.start, {
			userId,
			quoteIds,
			as: "cuts",
		});
		const cuts = await proposeCuts(given.map(withPage));
		if (cuts.length === 0) {
			fail("refused", "None of the ideas kept to the quotes. Try again.");
		}
		const onPage = new Set(
			cuts.flatMap(({ clip }) =>
				clip.beats.flatMap((beat) =>
					beat.kind === "article" ? [beat.quote] : [],
				),
			),
		);
		const around = await Promise.all(
			quoteIds.map(
				async (quoteId, index): Promise<Around | null> =>
					onPage.has(index)
						? await ctx.runQuery(internal.cuts.around, { quoteId })
						: null,
			),
		);
		return { cuts, around };
	},
});

export const start = internalMutation({
	args: {
		userId: v.id("users"),
		quoteIds: v.array(v.id("quotes")),
		as: v.union(v.literal("cuts"), v.literal("cutChanges")),
	},
	handler: async (ctx, { userId, quoteIds, as }): Promise<Given[]> => {
		await requirePaid(ctx, userId);
		if (quoteIds.length === 0 || quoteIds.length > MOST_QUOTES) {
			fail("refused", `Choose up to ${MOST_QUOTES} quotes.`);
		}
		const given = await Promise.all(
			quoteIds.map(async (quoteId) => {
				const quote = mine({ userId }, await ctx.db.get("quotes", quoteId));
				const source = mine(
					{ userId },
					await ctx.db.get("sources", quote.sourceId),
				);
				return {
					cite: citable(source, quote),
					page: isPublic(source, quote),
				};
			}),
		);
		await spend(ctx, as, userId, "That’s a lot of ideas for one day.");
		return given;
	},
});

/** One at a time, because a page can be most of what a query may read. */
export const around = internalQuery({
	args: { quoteId: v.id("quotes") },
	handler: async (ctx, { quoteId }): Promise<Around | null> => {
		const quote = await ctx.db.get("quotes", quoteId);
		return quote && (await aroundOf(ctx, quote));
	},
});

const LONGEST_REQUEST = 300;

/** Changes a clip the way someone asked for in their own words. */
export const change = userAction({
	args: {
		quoteIds: v.array(v.id("quotes")),
		clip: vClip,
		request: v.string(),
	},
	handler: async (
		ctx,
		{ quoteIds, clip, request },
	): Promise<{ clip: Clip; said: string }> => {
		const asked = request.trim();
		if (!asked || asked.length > LONGEST_REQUEST) {
			fail("refused", `Ask in up to ${LONGEST_REQUEST} characters.`);
		}
		const given: Given[] = await ctx.runMutation(internal.cuts.start, {
			userId: ctx.userId,
			quoteIds,
			as: "cutChanges",
		});
		const quotes = given.map(withPage);
		const now = clipIn(clip);
		if (!now || problemsIn(now, quotes).length > 0) {
			return fail(
				"refused",
				"This clip has changed. Close it and open it again.",
			);
		}
		return await changeClip(quotes, now, asked);
	},
});
