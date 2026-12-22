import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

// A check looks through the Library before the web. The search index covers one
// copy per source: the newest of each that is in the Library.

const inLibrary = (source: Doc<"sources">) =>
	source.savedAt !== undefined && source.deletedAt === undefined;

async function mark(
	ctx: MutationCtx,
	snapshotId: Id<"snapshots">,
	library: true | undefined,
) {
	const snapshot = await ctx.db.get("snapshots", snapshotId);
	if (snapshot && snapshot.library !== library) {
		await ctx.db.patch("snapshots", snapshotId, { library });
	}
}

/**
 * Call after anything that saves, removes or re-reads a source. `before` is the
 * copy that was the newest until now.
 */
export async function shelve(
	ctx: MutationCtx,
	sourceId: Id<"sources">,
	before?: Id<"snapshots">,
): Promise<void> {
	const source = await ctx.db.get("sources", sourceId);
	if (before && before !== source?.snapshotId) {
		await mark(ctx, before, undefined);
	}
	if (source?.snapshotId) {
		await mark(ctx, source.snapshotId, inLibrary(source) || undefined);
	}
}
