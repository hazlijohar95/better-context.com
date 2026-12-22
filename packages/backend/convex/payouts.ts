import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { move } from "./commissions";
import { MIN_PAYOUT } from "./lib/commission";
import { fail, ownerMutation, ownerQuery } from "./lib/functions";

// Payouts are prepared here and sent by a person, who then marks them paid. No
// code moves money. To automate it later, replace the person: send each `due`
// payout with its `_id` as the idempotency key, then call `settlePaid`.

/** Lines one payout can hold and still fit in a transaction. */
const MAX_LINES = 4_000;

/** On the 1st, or when the owner asks: one payout per referrer who is owed enough. */
export const prepareAll = internalMutation({
	args: { cursor: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { cursor }) => {
		const { page, isDone, continueCursor } = await ctx.db
			.query("referrers")
			.withIndex("by_state_and_ready", (q) =>
				q.eq("state", "active").gte("ready", MIN_PAYOUT),
			)
			.paginate({ cursor: cursor ?? null, numItems: 100 });
		for (const referrer of page) {
			if (!referrer.paypal) continue;
			await ctx.scheduler.runAfter(0, internal.payouts.prepare, {
				referrerId: referrer._id,
			});
		}
		if (!isDone) {
			await ctx.scheduler.runAfter(0, internal.payouts.prepareAll, {
				cursor: continueCursor,
			});
		}
		return null;
	},
});

export const prepare = internalMutation({
	args: { referrerId: v.id("referrers") },
	returns: v.null(),
	handler: async (ctx, { referrerId }) => {
		const referrer = await ctx.db.get("referrers", referrerId);
		if (referrer?.state !== "active" || !referrer.paypal) return null;
		const lines = await ctx.db
			.query("commissions")
			.withIndex("by_referrer_and_state", (q) =>
				q.eq("referrerId", referrerId).eq("state", "ready"),
			)
			.take(MAX_LINES);
		if (lines.length === MAX_LINES) {
			console.warn(`Referrer ${referrerId} has lines left for the next payout`);
		}
		const amount = lines.reduce((sum, line) => sum + line.amount, 0);
		// Never more than the whole balance: later lines may be refunds.
		if (amount < MIN_PAYOUT || amount > referrer.ready) return null;
		const payoutId = await ctx.db.insert("payouts", {
			referrerId,
			amount,
			paypal: referrer.paypal,
			state: "due",
		});
		for (const line of lines) {
			await ctx.db.patch("commissions", line._id, {
				state: "payout",
				payoutId,
			});
		}
		await move(ctx, referrerId, { ready: -amount, due: amount });
		return null;
	},
});

export const prepareNow = ownerMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		await ctx.scheduler.runAfter(0, internal.payouts.prepareAll, {});
		return null;
	},
});

/** Payouts waiting to be sent, oldest first. */
export const due = ownerQuery({
	args: {},
	handler: async (ctx) => {
		const payouts = await ctx.db
			.query("payouts")
			.withIndex("by_state", (q) => q.eq("state", "due"))
			.take(500);
		return await Promise.all(
			payouts.map(async (payout) => {
				const referrer = await ctx.db.get("referrers", payout.referrerId);
				const user = referrer && (await ctx.db.get("users", referrer.userId));
				return {
					_id: payout._id,
					amount: payout.amount,
					paypal: payout.paypal,
					preparedAt: payout._creationTime,
					name: user?.name ?? user?.email ?? "Deleted account",
					state: referrer?.state ?? "left",
				};
			}),
		);
	},
});

export const settlePaid = ownerMutation({
	args: { payoutId: v.id("payouts"), reference: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { payoutId, reference }) => {
		const payout = await stillIn(ctx, payoutId, "due");
		await ctx.db.patch("payouts", payoutId, {
			state: "paid",
			settledAt: Date.now(),
			reference: reference?.trim().slice(0, 100) || undefined,
		});
		await move(ctx, payout.referrerId, {
			due: -payout.amount,
			paid: payout.amount,
		});
		return null;
	},
});

/** Takes back a payout marked paid by mistake. */
export const undoPaid = ownerMutation({
	args: { payoutId: v.id("payouts") },
	returns: v.null(),
	handler: async (ctx, { payoutId }) => {
		const payout = await stillIn(ctx, payoutId, "paid");
		await ctx.db.patch("payouts", payoutId, {
			state: "due",
			settledAt: undefined,
			reference: undefined,
		});
		await move(ctx, payout.referrerId, {
			due: payout.amount,
			paid: -payout.amount,
		});
		return null;
	},
});

/**
 * PayPal refused it. The money goes back to the balance and the referrer is asked
 * for another address, so the same payout isn't prepared again to fail again.
 */
export const giveBack = ownerMutation({
	args: { payoutId: v.id("payouts") },
	returns: v.null(),
	handler: async (ctx, { payoutId }) => {
		const payout = await stillIn(ctx, payoutId, "due");
		const referrer = await ctx.db.get("referrers", payout.referrerId);
		// Nobody to give it back to, and nobody to ask for another address.
		const gone = referrer?.state === "left";
		await ctx.db.patch("payouts", payoutId, {
			state: "returned",
			settledAt: Date.now(),
		});
		const lines = await ctx.db
			.query("commissions")
			.withIndex("by_payout", (q) => q.eq("payoutId", payoutId))
			.take(MAX_LINES);
		for (const line of lines) {
			await ctx.db.patch("commissions", line._id, {
				state: gone ? "void" : "ready",
				payoutId: undefined,
			});
		}
		await move(ctx, payout.referrerId, {
			due: -payout.amount,
			ready: gone ? 0 : payout.amount,
		});
		// They may have changed the address since it was prepared.
		if (referrer?.paypal === payout.paypal) {
			await ctx.db.patch("referrers", payout.referrerId, {
				paypal: undefined,
				payoutProblem: `PayPal couldn’t send money to ${payout.paypal}.`,
			});
		}
		return null;
	},
});

/** The payout, if nobody dealt with it in another tab first. */
async function stillIn(
	ctx: MutationCtx,
	payoutId: Id<"payouts">,
	state: Doc<"payouts">["state"],
): Promise<Doc<"payouts">> {
	const payout = await ctx.db.get("payouts", payoutId);
	if (payout?.state !== state) {
		return fail("refused", "That payout has already been dealt with.");
	}
	return payout;
}
