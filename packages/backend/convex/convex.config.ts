import authGoogle from "@convex-dev/auth/components/google/convex.config.js";
import auth from "@convex-dev/auth/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

// Required, so a deployment that is missing one fails to deploy instead of
// failing at the first sign-in. See "Google sign-in" in the README.
const app = defineApp({
	env: {
		AUTH_GOOGLE_CLIENT_ID: v.string(),
		AUTH_GOOGLE_CLIENT_SECRET: v.string(),
		/** Origin of the app (apps/app), the only place a sign-in may return to. */
		SITE_URL: v.string(),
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

export default app;
