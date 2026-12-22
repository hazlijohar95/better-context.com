import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type QueryCtx } from "./_generated/server";
import { patchProgram } from "./commissions";

// Every balance is a running total. Each night this adds up the ledger again and
// compares. A mismatch is a bug: it is logged as an error, which is what alerts
// watch, and shown on the owner's page. Nothing is corrected by itself.

export const run = internalMutation({
	args: {
		cursor: v.optional(v.string()),
		mismatches: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, { cursor, mismatches = 0 }) => {
		// One referrer per transaction, so each is compared at a single moment.
		const { page, isDone, continueCursor } = await ctx.db
			.query("referrers")
			.paginate({ cursor: cursor ?? null, numItems: 1 });
		let wrong = mismatches;
		for (const referrer of page) {
			const problem = await compare(ctx, referrer);
			if (!problem) continue;
			wrong++;
			console.error(`Referral balance mismatch for ${referrer._id}`, problem);
		}
		if (isDone) {
			await patchProgram(ctx, () => ({
				auditedAt: Date.now(),
				mismatches: wrong,
			}));
		} else {
			await ctx.scheduler.runAfter(0, internal.audit.run, {
				cursor: continueCursor,
				mismatches: wrong,
			});
		}
		return null;
	},
});

async function compare(ctx: QueryCtx, referrer: Doc<"referrers">) {
	const { pending, ready, due, paid } = referrer;
	const stored = { pending, ready, due, paid };
	const ledger = {
		pending:
			(await inState(ctx, referrer._id, "pending")) +
			(await inState(ctx, referrer._id, "held")),
		ready: await inState(ctx, referrer._id, "ready"),
		due: 0,
		paid: 0,
	};
	const payouts = await ctx.db
		.query("payouts")
		.withIndex("by_referrer", (q) => q.eq("referrerId", referrer._id))
		.collect();
	for (const { state, amount } of payouts) {
		if (state !== "returned") ledger[state] += amount;
	}
	const same = (["pending", "ready", "due", "paid"] as const).every(
		(place) => stored[place] === ledger[place],
	);
	return same ? null : { stored, ledger };
}

async function inState(
	ctx: QueryCtx,
	referrerId: Id<"referrers">,
	state: Doc<"commissions">["state"],
): Promise<number> {
	let sum = 0;
	const lines = ctx.db
		.query("commissions")
		.withIndex("by_referrer_and_state", (q) =>
			q.eq("referrerId", referrerId).eq("state", state),
		);
	for await (const line of lines) sum += line.amount;
	return sum;
}
