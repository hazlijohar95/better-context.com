import { type Infer, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { type Around, aroundOf, isPublic } from "./lib/around";
import type { Beat, Clip } from "./lib/clip";
import { fail, mine, userMutation, userQuery } from "./lib/functions";
import { vClip } from "./schema";

// A clip as someone left it. What it says can't go stale or be tampered with:
// it holds places in quotes, and `problemsIn` looks at it again whenever it is
// drawn. So this only makes sure that it is small and points at its own quotes.

const MOST_SCENES = 60;
const MOST_QUOTES = 400;

export type SavedClip = { clip: Clip; quoteIds: Id<"quotes">[] };

/** What the validator can't tell: a comparison has two sides. */
export function clipIn(clip: Infer<typeof vClip>): Clip | null {
	const beats: Beat[] = [];
	for (const beat of clip.beats) {
		if (beat.kind !== "compare") {
			beats.push(beat);
			continue;
		}
		const [one, two] = beat.sides;
		if (!one || !two || beat.sides.length > 2) return null;
		beats.push({ kind: "compare", sides: [one, two] });
	}
	return { ...clip, beats };
}

const find = (ctx: Pick<QueryCtx, "db">, userId: Id<"users">, about: string) =>
	ctx.db
		.query("clips")
		.withIndex("by_user", (q) => q.eq("userId", userId).eq("about", about))
		.unique();

export const saved = userQuery({
	args: { about: v.string() },
	handler: async (ctx, { about }): Promise<SavedClip | null> => {
		const found = await find(ctx, ctx.userId, about);
		const clip = found && clipIn(found.clip);
		return clip && { clip, quoteIds: found.quoteIds };
	},
});

/** Without a clip, goes back to the one we make. */
export const save = userMutation({
	args: {
		/** The ID of the draft, claim or quote it is made from. */
		about: v.string(),
		clip: v.union(vClip, v.null()),
		quoteIds: v.array(v.id("quotes")),
	},
	returns: v.null(),
	handler: async (ctx, { about, clip, quoteIds }) => {
		const known = await find(ctx, ctx.userId, about);
		if (clip === null) {
			if (known) await ctx.db.delete("clips", known._id);
			return null;
		}
		const isQuote = (at: number) => Number.isInteger(at) && at in quoteIds;
		const whole =
			about.length <= 64 &&
			quoteIds.length <= MOST_QUOTES &&
			clip.beats.length <= MOST_SCENES &&
			clipIn(clip)?.beats.every((beat) =>
				beat.kind === "compare"
					? beat.sides.every(({ quote }) => isQuote(quote))
					: isQuote(beat.quote),
			);
		if (!whole) fail("refused", "This clip can’t be saved.");
		const row = { userId: ctx.userId, about, clip, quoteIds };
		if (known) await ctx.db.replace("clips", known._id, row);
		else await ctx.db.insert("clips", row);
		return null;
	},
});

/** The page around a quote, to show it there. Null when it can't be. */
export const page = userQuery({
	args: { quoteId: v.id("quotes") },
	handler: async (ctx, { quoteId }): Promise<Around | null> => {
		const quote = mine(ctx, await ctx.db.get("quotes", quoteId));
		const source = mine(ctx, await ctx.db.get("sources", quote.sourceId));
		return isPublic(source, quote) ? await aroundOf(ctx, quote) : null;
	},
});

/** When what it was made from is deleted. */
export async function forgetClip(
	ctx: MutationCtx,
	userId: Id<"users">,
	about: string,
) {
	const known = await find(ctx, userId, about);
	if (known) await ctx.db.delete("clips", known._id);
}
