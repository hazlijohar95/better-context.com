import { StripeSubscriptions } from "@convex-dev/stripe";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { env, internalQuery } from "./_generated/server";
import { freeCheckOf } from "./lib/free";
import { accessOf, fail, userAction, userQuery } from "./lib/functions";
import { leftOf } from "./lib/limits";
import { isInvited } from "./referrals";

// One price and no free plan, only one free check; see lib/free.ts. Stripe's webhooks keep the subscription up to date
// (http.ts); `accessOf` in lib/functions.ts decides what it allows.

export const stripe = new StripeSubscriptions(components.stripe, {});

export const access = userQuery({
	args: {},
	handler: async (ctx) => {
		const access = await accessOf(ctx, ctx.userId);
		return {
			...access,
			/** The check someone gets before they ever pay. */
			free: access.state === "none" ? await freeCheckOf(ctx, ctx.userId) : null,
			/** What a subscription still covers. */
			claims:
				access.state === "active"
					? await leftOf(ctx, "claim", ctx.userId)
					: null,
			labs:
				access.state === "active"
					? await leftOf(ctx, "labCredits", ctx.userId)
					: null,
		};
	},
});

export const payer = internalQuery({
	args: { userId: v.id("users") },
	handler: async (ctx, args) => ({
		user: await ctx.db.get("users", args.userId),
		access: await accessOf(ctx, args.userId),
		invited: await isInvited(ctx, args.userId),
	}),
});

/** Opens Stripe Checkout for the monthly subscription. Returns where to go. */
export const checkout = userAction({
	args: {},
	returns: v.string(),
	handler: async (ctx): Promise<string> => {
		const {
			user,
			access,
			invited,
		}: {
			user: Doc<"users"> | null;
			access: { state: string };
			invited: boolean;
		} = await ctx.runQuery(internal.billing.payer, { userId: ctx.userId });
		if (access.state === "active") {
			fail("refused", "You’re already subscribed.");
		}
		const { customerId } = await stripe.getOrCreateCustomer(ctx, {
			userId: ctx.userId,
			...(user?.email ? { email: user.email } : {}),
			...(user?.name ? { name: user.name } : {}),
		});
		const session = await stripe.createCheckoutSession(ctx, {
			priceId: env.STRIPE_PRICE_ID,
			customerId,
			mode: "subscription",
			successUrl: `${env.SITE_URL}/?paid=1`,
			cancelUrl: `${env.SITE_URL}/`,
			subscriptionMetadata: { userId: ctx.userId },
			params: {
				integration_identifier: "better-context-kqzwmtre",
				// Stripe takes a discount or a code box, not both. Either is for new
				// subscribers, so nobody cancels and comes back for another cheap
				// first month.
				...(invited
					? { discounts: [{ coupon: env.STRIPE_REFERRAL_COUPON_ID }] }
					: { allow_promotion_codes: access.state !== "ended" }),
			},
		});
		return session.url ?? fail("refused", "Checkout didn’t open. Try again.");
	},
});

/** Opens Stripe's page for cards, invoices and cancelling. */
export const portal = userAction({
	args: {},
	returns: v.string(),
	handler: async (ctx): Promise<string> => {
		const { customerId } = await stripe.getOrCreateCustomer(ctx, {
			userId: ctx.userId,
		});
		const { url } = await stripe.createCustomerPortalSession(ctx, {
			customerId,
			returnUrl: `${env.SITE_URL}/settings`,
		});
		return url;
	},
});
