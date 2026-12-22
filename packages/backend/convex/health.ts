import { query } from "./_generated/server";

// Smallest public query, used by the app to confirm it is connected to Convex.
export const ping = query({
	args: {},
	handler: async () => ({ ok: true }),
});
