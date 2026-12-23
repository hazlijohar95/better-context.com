import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { Quote } from "./clip";
import { NEARBY } from "./scenes";

/** What a page has on either side of a quote. */
export type Around = NonNullable<Quote["around"]>;

/**
 * What surrounds a quote in someone's own file isn't for viewers, and a page that
 * dropped the words shouldn't be shown having them.
 */
export const isPublic = (
	source: Pick<Doc<"sources">, "origin">,
	quote: Pick<Doc<"quotes">, "goneSince">,
): boolean => source.origin === "web" && quote.goneSince === undefined;

/** Once per query, because a page can be most of what one may read. */
export async function aroundOf(
	ctx: Pick<QueryCtx, "db">,
	{ snapshotId, start, end }: Doc<"quotes">,
): Promise<Around | null> {
	const snapshot = await ctx.db.get("snapshots", snapshotId);
	if (!snapshot) return null;
	// More than is shown, so the clip knows that the page goes on.
	return {
		before: snapshot.text.slice(Math.max(0, start - 2 * NEARBY), start),
		after: snapshot.text.slice(end, end + 2 * NEARBY),
	};
}
