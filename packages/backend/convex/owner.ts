import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { decide, earnedFrom, patchProgram, programOf } from "./commissions";
import { fail, ownerMutation, ownerQuery } from "./lib/functions";

// The referral program as seen by whoever runs it. Payouts are in payouts.ts.

export const program = ownerQuery({ args: {}, handler: programOf });

/** Closing stops new links and friends. What was promised is still paid. */
export const setOpen = ownerMutation({
	args: { open: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { open }) => {
		await patchProgram(ctx, () => ({ open }));
		return null;
	},
});

async function person(ctx: QueryCtx, userId: Id<"users"> | undefined) {
	const user = userId && (await ctx.db.get("users", userId));
	return user
		? { name: user.name ?? null, email: user.email ?? null }
		: { name: null, email: null };
}

export const reviews = ownerQuery({
	args: {},
	handler: async (ctx) => {
		const referrals = await ctx.db
			.query("referrals")
			.withIndex("by_state", (q) => q.eq("state", "review"))
			.take(100);
		return await Promise.all(
			referrals.map(async (referral) => {
				const referrer = await ctx.db.get("referrers", referral.referrerId);
				return {
					_id: referral._id,
					flag: referral.flag,
					paidMonths: referral.paidMonths,
					held: await earnedFrom(ctx, referral._id),
					referrer: await person(ctx, referrer?.userId),
					friend: await person(ctx, referral.friendId),
				};
			}),
		);
	},
});

export const review = ownerMutation({
	args: { referralId: v.id("referrals"), accept: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { referralId, accept }) => {
		const referral = await ctx.db.get("referrals", referralId);
		if (!referral) return fail("not_found", "That isn’t here any more.");
		await decide(ctx, referral, accept);
		return null;
	},
});

/** Referrers, whoever earned most first. */
export const referrers = ownerQuery({
	args: { paginationOpts: paginationOptsValidator },
	handler: async (ctx, { paginationOpts }) => {
		const found = await ctx.db
			.query("referrers")
			.withIndex("by_earned")
			.order("desc")
			.paginate(paginationOpts);
		return {
			...found,
			page: await Promise.all(
				found.page.map(async (referrer) => ({
					...referrer,
					...(await person(ctx, referrer.userId)),
				})),
			),
		};
	},
});

/** Turns someone's link and earnings off, or on again. Their balance stays. */
export const setBlocked = ownerMutation({
	args: { referrerId: v.id("referrers"), blocked: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { referrerId, blocked }) => {
		const referrer = await ctx.db.get("referrers", referrerId);
		if (!referrer || referrer.state === "left") {
			return fail("not_found", "That referrer has left.");
		}
		await ctx.db.patch("referrers", referrerId, {
			state: blocked ? "blocked" : "active",
		});
		return null;
	},
});
