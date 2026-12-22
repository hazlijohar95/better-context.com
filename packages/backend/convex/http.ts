import { registerRoutes } from "@convex-dev/stripe";
import { httpRouter } from "convex/server";
import { components } from "./_generated/api";

const http = httpRouter();

// Keeps subscriptions in step with Stripe. A dispute or fraud warning needs a
// person, so it is logged as an error, which is what alerts watch.
registerRoutes(http, components.stripe, {
	webhookPath: "/stripe/webhook",
	events: {
		"charge.dispute.created": async (_ctx, event) => {
			console.error("Stripe dispute opened", event.data.object.id);
		},
		"radar.early_fraud_warning.created": async (_ctx, event) => {
			console.error("Stripe fraud warning", event.data.object.id);
		},
	},
});

export default http;
