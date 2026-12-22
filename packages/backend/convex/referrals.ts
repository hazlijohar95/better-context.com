import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type MutationCtx, type QueryCtx, query } from "./_generated/server";
import { count, earnedFrom, programOf } from "./commissions";
import { newCode, parseCode, parseEmail } from "./lib/commission";
import { accessOf, fail, userMutation, userQuery } from "./lib/functions";
import { spend } from "./lib/limits";

// Who invited whom. A friend belongs to the first link they signed in with, and
// never sees what the referrer earns. The referrer never learns who a friend is.

const referrerOf = (ctx: QueryCtx, userId: Id<"users">) =>
	ctx.db
		.query("referrers")
		.withIndex("by_user", (q) => q.eq("userId", userId))
		.unique();

const referralOf = (ctx: QueryCtx, friendId: Id<"users">) =>
	ctx.db
		.query("referrals")
		.withIndex("by_friend", (q) => q.eq("friendId", friendId))
		.unique();

/** The referrer behind a link that still works. */
async function linkOwner(ctx: QueryCtx, raw: string) {
	const code = parseCode(raw);
	if (!code || !(await programOf(ctx)).open) return null;
	const referrer = await ctx.db
		.query("referrers")
		.withIndex("by_code", (q) => q.eq("code", code))
		.unique();
	return referrer?.state === "active" ? referrer : null;
}

async function firstName(ctx: QueryCtx, userId: Id<"users">) {
	const user = await ctx.db.get("users", userId);
	return user?.name?.trim().split(/\s+/)[0] || null;
}

// ---- The friend ----

/** Who a link is from, for someone who hasn't signed in. Null if it doesn't work. */
export const lookup = query({
	args: { code: v.string() },
	returns: v.union(v.object({ name: v.union(v.string(), v.null()) }), v.null()),
	handler: async (ctx, { code }) => {
		const referrer = await linkOwner(ctx, code);
		return referrer && { name: await firstName(ctx, referrer.userId) };
	},
});

/** Ties the caller to the link they came through. */
export const claim = userMutation({
	args: { code: v.string() },
	returns: v.union(
		v.literal("claimed"),
		/** They already belong to a link; the first one stays. */
		v.literal("kept"),
		v.literal("own"),
		/** This Google account had its half-price month under an earlier account. */
		v.literal("used"),
		v.literal("subscribed"),
		v.literal("unknown"),
	),
	handler: async (ctx, { code }) => {
		if (await referralOf(ctx, ctx.userId)) return "kept" as const;
		await spend(ctx, "invite", ctx.userId, "That’s a lot of invites today.");
		const { state } = await accessOf(ctx, ctx.userId);
		if (state !== "none") return "subscribed" as const;
		const referrer = await linkOwner(ctx, code);
		if (!referrer) return "unknown" as const;
		if (referrer.userId === ctx.userId) return "own" as const;
		const user = await ctx.db.get("users", ctx.userId);
		const emailHash = user?.email && (await sha256(user.email.toLowerCase()));
		if (emailHash) {
			const before = await ctx.db
				.query("referrals")
				.withIndex("by_email_hash", (q) => q.eq("emailHash", emailHash))
				.first();
			if (before) return "used" as const;
		}
		await ctx.db.insert("referrals", {
			referrerId: referrer._id,
			friendId: ctx.userId,
			...(emailHash ? { emailHash } : {}),
			state: "active",
			paidMonths: 0,
		});
		await ctx.db.patch("referrers", referrer._id, {
			joined: referrer.joined + 1,
		});
		await count(ctx, "joined");
		return "claimed" as const;
	},
});

async function sha256(text: string): Promise<string> {
	const hash = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(text),
	);
	return [...new Uint8Array(hash)]
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}

/** Whether checkout should halve the first month. Asked before every checkout. */
export async function isInvited(ctx: QueryCtx, userId: Id<"users">) {
	const referral = await referralOf(ctx, userId);
	if (!referral || referral.state === "rejected") return false;
	return (await accessOf(ctx, userId)).state === "none";
}

export const invited = userQuery({
	args: {},
	returns: v.boolean(),
	handler: (ctx) => isInvited(ctx, ctx.userId),
});

// ---- The referrer ----

export const overview = userQuery({
	args: {},
	handler: async (ctx) => {
		const { open } = await programOf(ctx);
		const referrer = await referrerOf(ctx, ctx.userId);
		if (!referrer) return { open, referrer: null };
		const payouts = await ctx.db
			.query("payouts")
			.withIndex("by_referrer", (q) => q.eq("referrerId", referrer._id))
			.order("desc")
			.take(24);
		const { userId: _, _id, _creationTime, ...rest } = referrer;
		return {
			open,
			referrer: {
				...rest,
				payouts: payouts.map(({ _id, _creationTime, ...payout }) => ({
					_id,
					amount: payout.amount,
					state: payout.state,
					at: payout.settledAt ?? _creationTime,
				})),
			},
		};
	},
});

/** Friends, newest first, without anything that says who they are. */
export const friends = userQuery({
	args: { paginationOpts: paginationOptsValidator },
	handler: async (ctx, { paginationOpts }) => {
		const referrer = await referrerOf(ctx, ctx.userId);
		if (!referrer) return { page: [], isDone: true, continueCursor: "" };
		const referrals = await ctx.db
			.query("referrals")
			.withIndex("by_referrer", (q) => q.eq("referrerId", referrer._id))
			.order("desc")
			.paginate(paginationOpts);
		return {
			...referrals,
			page: await Promise.all(
				referrals.page.map(async (referral) => ({
					_id: referral._id,
					joinedAt: referral._creationTime,
					state: referral.state,
					paidMonths: referral.paidMonths,
					access: (await accessOf(ctx, referral.friendId)).state,
					earned: await earnedFrom(ctx, referral._id),
				})),
			),
		};
	},
});

export const join = userMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		if (await referrerOf(ctx, ctx.userId)) return null;
		if (!(await programOf(ctx)).open) {
			fail("refused", "We aren’t taking new referrers at the moment.");
		}
		const { state } = await accessOf(ctx, ctx.userId);
		if (state === "none") fail("unpaid", "Subscribe first, then invite.");
		const user = await ctx.db.get("users", ctx.userId);
		await ctx.db.insert("referrers", {
			userId: ctx.userId,
			code: await freeCode(ctx, user?.name),
			state: "active",
			pending: 0,
			ready: 0,
			due: 0,
			paid: 0,
			earned: 0,
			joined: 0,
			subscribed: 0,
		});
		await count(ctx, "referrers");
		return null;
	},
});

async function freeCode(ctx: QueryCtx, name: string | undefined) {
	while (true) {
		const code = newCode(name);
		const taken = await ctx.db
			.query("referrers")
			.withIndex("by_code", (q) => q.eq("code", code))
			.unique();
		if (!taken) return code;
	}
}

export const setPaypal = userMutation({
	args: { email: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		const referrer = await referrerOf(ctx, ctx.userId);
		if (!referrer) return fail("not_found", "Get your link first.");
		const paypal = parseEmail(args.email);
		if (!paypal) return fail("refused", "That isn’t a complete email address.");
		await ctx.db.patch("referrers", referrer._id, {
			paypal,
			payoutProblem: undefined,
		});
		return null;
	},
});

/**
 * Called when an account is deleted. The code stays taken, so nobody can pick up
 * its old links. A payout already prepared is still sent; the rest is given up,
 * which the app says before asking to confirm.
 */
export async function leave(ctx: MutationCtx, userId: Id<"users">) {
	const referrer = await referrerOf(ctx, userId);
	if (!referrer) return;
	await ctx.db.patch("referrers", referrer._id, {
		state: "left",
		paypal: undefined,
		payoutProblem: undefined,
	});
	await ctx.scheduler.runAfter(0, internal.commissions.voidUnpaid, {
		referrerId: referrer._id,
	});
}
