import { ConvexReactClient } from "convex/react";

const url = import.meta.env.VITE_CONVEX_URL;
if (!url) {
	throw new Error(
		"VITE_CONVEX_URL is not set. In dev, run `pnpm dev` (or `pnpm dev:backend`) so Convex writes packages/backend/.env.local. For a build, set VITE_CONVEX_URL in apps/app/.env.production or the shell.",
	);
}

export const convex = new ConvexReactClient(url);
