import { defineConfig } from "vitest/config";

export default defineConfig({
	// The Stripe SDK's build for runtimes with fetch, which is what Convex loads.
	// Its source maps point to files it doesn't ship; the log level hides that.
	ssr: { resolve: { conditions: ["worker", "module", "import", "default"] } },
	logLevel: "error",
	test: {
		environment: "edge-runtime",
		include: ["tests/**/*.test.ts"],
		server: { deps: { inline: ["stripe", /@convex-dev\/stripe/] } },
		testTimeout: 2_000,
		env: {
			SITE_URL: "http://localhost:3101",
			AUTH_GOOGLE_CLIENT_ID: "test",
			AUTH_GOOGLE_CLIENT_SECRET: "test",
			ANTHROPIC_API_KEY: "test",
			CONTEXT_DEV_API_KEY: "test",
			STRIPE_SECRET_KEY: "sk_test_x",
			STRIPE_WEBHOOK_SECRET: "whsec_test",
			STRIPE_PRICE_ID: "price_test",
			STRIPE_REFERRAL_COUPON_ID: "referral-half-first-month",
		},
	},
});
