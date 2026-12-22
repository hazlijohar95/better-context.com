import { registerRoutes } from "@convex-dev/stripe";
import { httpRouter } from "convex/server";
import { components, internal } from "./_generated/api";
import { onDispute, onInvoicePaid, onRefund } from "./commissions";

const http = httpRouter();

/** Tells one from another. Each is a problem of its own, with its own email. */
const ending = ({ id }: { id: string }) => `…${id.slice(-8)}`;

// Keeps subscriptions and referral commissions in step with Stripe. A dispute or fraud warning needs a
// person, so it is reported as a problem, which the owner is emailed about.
registerRoutes(http, components.stripe, {
	webhookPath: "/stripe/webhook",
	events: {
		"invoice.paid": (ctx, event) => onInvoicePaid(ctx, event.data.object),
		"charge.refunded": (ctx, event) =>
			onRefund(ctx, { charge: event.data.object }),
		"refund.failed": (ctx, event) => onRefund(ctx, event.data.object),
		"charge.dispute.funds_withdrawn": (ctx, event) =>
			onDispute(ctx, event.data.object, true),
		"charge.dispute.funds_reinstated": (ctx, event) =>
			onDispute(ctx, event.data.object, false),
		"charge.dispute.created": async (ctx, event) => {
			console.error("Stripe dispute opened", event.data.object.id);
			await ctx.runMutation(internal.problems.add, {
				kind: "stripe",
				detail: `Someone disputed a payment (${ending(event.data.object)}). Answer it in Stripe.`,
			});
		},
		"radar.early_fraud_warning.created": async (ctx, event) => {
			console.error("Stripe fraud warning", event.data.object.id);
			await ctx.runMutation(internal.problems.add, {
				kind: "stripe",
				detail: `Fraud warning on a payment (${ending(event.data.object)}). Look at it in Stripe.`,
			});
		},
	},
});

export default http;
