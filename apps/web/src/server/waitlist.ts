import { api } from "@better-context/backend/api";
import { createServerFn } from "@tanstack/react-start";
import { ConvexHttpClient } from "convex/browser";

/** Runs in the Worker, so the Convex client never ships to the browser. */
export const joinWaitlist = createServerFn({ method: "POST" })
	.validator((data: { email: string }) => ({ email: String(data.email) }))
	.handler(async ({ data }) => {
		const url = import.meta.env.VITE_CONVEX_URL;
		if (!url) throw new Error("VITE_CONVEX_URL is not set.");
		return new ConvexHttpClient(url).mutation(api.waitlist.join, data);
	});
