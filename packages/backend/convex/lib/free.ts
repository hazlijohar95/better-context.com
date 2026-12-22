import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { accessOf, fail } from "./functions";
import { sha256 } from "./hash";
import { limits, spend } from "./limits";
import { FREE_CLAIMS, PRICE } from "./plan";

// Someone who never subscribed can check one draft, so they see what it finds
// before they pay. This and `paidMutation` are the only ways to start paid work.

async function hashOf(ctx: Pick<QueryCtx, "db">, userId: Id<"users">) {
	const user = await ctx.db.get("users", userId);
	return await sha256(user?.email?.toLowerCase() ?? userId);
}

const rowOf = (ctx: Pick<QueryCtx, "db">, emailHash: string) =>
	ctx.db
		.query("freeChecks")
		.withIndex("by_email_hash", (q) => q.eq("emailHash", emailHash))
		.unique();

export type FreeCheck = {
	/** The draft it went to, if it is used. */
	scriptId: Id<"scripts"> | null;
	/** Claims it still covers. */
	left: number;
};

export async function freeCheckOf(
	ctx: Pick<QueryCtx, "db">,
	userId: Id<"users">,
): Promise<FreeCheck> {
	const row = await rowOf(ctx, await hashOf(ctx, userId));
	return {
		scriptId: row?.scriptId ?? null,
		left: Math.max(0, FREE_CLAIMS - (row?.claims ?? 0)),
	};
}

const ended = () =>
	fail("unpaid", `Subscribe to save and check. It’s ${PRICE}.`);
const unpaid = () =>
	fail("unpaid", `Your free check is used. Subscribe to go on. It’s ${PRICE}.`);

/** Stops unless this person may start another draft. */
export async function requireNewDraft(
	ctx: MutationCtx,
	userId: Id<"users">,
): Promise<void> {
	const { state } = await accessOf(ctx, userId);
	if (state === "active") return;
	if (state === "ended") return ended();
	if ((await freeCheckOf(ctx, userId)).scriptId) return unpaid();
	await spend(ctx, "event", userId, "That’s a lot of drafts at once.");
}

/** Stops unless this person has a subscription, or a free check for this draft. */
export async function requireCheck(
	ctx: MutationCtx,
	script: Pick<Doc<"scripts">, "_id" | "userId">,
): Promise<void> {
	const { state } = await accessOf(ctx, script.userId);
	if (state === "active") return;
	if (state === "ended") return ended();
	const emailHash = await hashOf(ctx, script.userId);
	const row = await rowOf(ctx, emailHash);
	if (row) {
		if (row.scriptId !== script._id || row.claims >= FREE_CLAIMS) unpaid();
		return;
	}
	const { ok } = await limits.limit(ctx, "freeCheck");
	if (!ok) {
		fail(
			"refused",
			"Today’s free checks have run out. Come back tomorrow, or subscribe.",
		);
	}
	await ctx.db.insert("freeChecks", {
		emailHash,
		scriptId: script._id,
		claims: 0,
	});
}

/** Takes one claim off what someone may check. False when nothing is left. */
export async function takeClaim(
	ctx: MutationCtx,
	userId: Id<"users">,
): Promise<boolean> {
	const { state } = await accessOf(ctx, userId);
	if (state !== "none") {
		const { ok } = await limits.limit(ctx, "claim", { key: userId });
		return state === "active" && ok;
	}
	const row = await rowOf(ctx, await hashOf(ctx, userId));
	if (!row || row.claims >= FREE_CLAIMS) return false;
	await ctx.db.patch("freeChecks", row._id, { claims: row.claims + 1 });
	return true;
}
