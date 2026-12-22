import { registerRoutes } from "@convex-dev/stripe";
import { httpRouter } from "convex/server";
import { components } from "./_generated/api";
import { onDispute, onInvoicePaid, onRefund } from "./commissions";

const http = httpRouter();

// Keeps subscriptions and referral commissions in step with Stripe. A dispute or fraud warning needs a
// person, so it is logged as an error, which is what alerts watch.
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
		"charge.dispute.created": async (_ctx, event) => {
			console.error("Stripe dispute opened", event.data.object.id);
		},
		"radar.early_fraud_warning.created": async (_ctx, event) => {
			console.error("Stripe fraud warning", event.data.object.id);
		},
	},
});

export default http;
