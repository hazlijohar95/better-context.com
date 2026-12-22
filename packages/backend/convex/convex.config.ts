import authGoogle from "@convex-dev/auth/components/google/convex.config.js";
import auth from "@convex-dev/auth/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import stripe from "@convex-dev/stripe/convex.config.js";
import workpool from "@convex-dev/workpool/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

// Required, so a deployment that is missing one fails to deploy instead of
// failing on someone's first sign-in, payment or page. See the README.
const app = defineApp({
	env: {
		AUTH_GOOGLE_CLIENT_ID: v.string(),
		AUTH_GOOGLE_CLIENT_SECRET: v.string(),
		/** Origin of the app (apps/app), the only place a sign-in may return to. */
		SITE_URL: v.string(),
		ANTHROPIC_API_KEY: v.string(),
		/** Needed only when the key isn't limited to one workspace. */
		ANTHROPIC_WORKSPACE_ID: v.optional(v.string()),
		/** Needed only to ask an OpenAI or DeepSeek model; see lib/ai.ts. */
		OPENAI_API_KEY: v.optional(v.string()),
		DEEPSEEK_API_KEY: v.optional(v.string()),
		CONTEXT_DEV_API_KEY: v.string(),
		/** "on" lets a first look answer a claim; see `checkClaim` and evals/. */
		QUICK_CHECKS: v.optional(v.string()),
		STRIPE_SECRET_KEY: v.string(),
		STRIPE_WEBHOOK_SECRET: v.string(),
		/** The monthly price, the only one the app sells. */
		STRIPE_PRICE_ID: v.string(),
		/** Halves the first month for someone who came through a referral link. */
		STRIPE_REFERRAL_COUPON_ID: v.string(),
		/** Without it no email is sent; see lib/email.ts. */
		CLOUDFLARE_EMAIL_TOKEN: v.optional(v.string()),
		CLOUDFLARE_ACCOUNT_ID: v.optional(v.string()),
	},
});

app.use(auth);

// Google's redirect URI is `<CONVEX_SITE_URL>/oauth/google/callback`.
app.use(authGoogle, {
	httpPrefix: "/oauth/google",
	env: {
		CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
		CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
	},
});

app.use(stripe);
app.use(rateLimiter);
/** Reads pages and checks claims; see work.ts. */
app.use(workpool);
app.use(workpool, { name: "background" });

export default app;
