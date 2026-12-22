import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { stripe } from "./billing";
import { userAction } from "./lib/functions";
import { leave } from "./referrals";

const TABLES = [
	"events",
	"notices",
	"evidence",
	"claims",
	"scriptVersions",
	"scripts",
	"quotes",
	"sources",
] as const;

/** Cancels the subscription now, then deletes everything. Can't be undone. */
export const remove = userAction({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const subscriptions = await ctx.runQuery(
			components.stripe.public.listSubscriptionsByUserId,
			{ userId: ctx.userId },
		);
		// First, so a failure here leaves an account that can try again rather
		// than a deleted one that is still being charged.
		for (const { status, stripeSubscriptionId } of subscriptions) {
			if (["canceled", "incomplete_expired"].includes(status)) continue;
			await stripe.cancelSubscription(ctx, {
				stripeSubscriptionId,
				cancelAtPeriodEnd: false,
			});
		}
		await ctx.runMutation(internal.account.forget, { userId: ctx.userId });
		return null;
	},
});

export const forget = internalMutation({
	args: { userId: v.id("users") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.runMutation(components.authGoogle.provider.deleteUser, args);
		const sessions = await ctx.runQuery(
			components.auth.public.listSessions,
			args,
		);
		await ctx.runMutation(components.auth.public.revokeSessions, {
			sessionIds: sessions.map((session) => session.sessionId),
		});
		if (await ctx.db.get("users", args.userId)) {
			await ctx.db.delete("users", args.userId);
		}
		await leave(ctx, args.userId);
		await ctx.scheduler.runAfter(0, internal.account.forgetData, args);
		return null;
	},
});

/** Deletes in batches that fit one transaction; page copies can be large. */
export const forgetData = internalMutation({
	args: { userId: v.id("users") },
	returns: v.null(),
	handler: async (ctx, { userId }) => {
		const again = () =>
			ctx.scheduler.runAfter(0, internal.account.forgetData, { userId });
		const snapshots = await ctx.db
			.query("snapshots")
			.withIndex("by_user", (q) => q.eq("userId", userId))
			.take(8);
		for (const { _id } of snapshots) await ctx.db.delete("snapshots", _id);
		if (snapshots.length > 0) {
			await again();
			return null;
		}
		for (const table of TABLES) {
			const rows =
				table === "sources"
					? await ctx.db
							.query("sources")
							.withIndex("by_library", (q) => q.eq("userId", userId))
							.take(200)
					: await ctx.db
							.query(table)
							.withIndex("by_user", (q) => q.eq("userId", userId))
							.take(100);
			for (const { _id } of rows) await ctx.db.delete(_id);
			if (rows.length > 0) {
				await again();
				return null;
			}
		}
		return null;
	},
});
