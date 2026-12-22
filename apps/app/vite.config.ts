import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { devSignIn } from "./dev-sign-in.ts";

const appDir = fileURLToPath(new URL(".", import.meta.url));
const backendDir = fileURLToPath(
	new URL("../../packages/backend", import.meta.url),
);

const WAIT_MS = 120_000;

/**
 * In dev, fall back to the local Convex deployment: `convex dev` writes
 * CONVEX_URL to packages/backend/.env.local. On a first `pnpm dev` it starts
 * alongside this server, so wait for the file instead of failing.
 */
async function localConvexUrl(mode: string): Promise<string | undefined> {
	const deadline = Date.now() + WAIT_MS;
	let told = false;
	while (Date.now() < deadline) {
		const url = loadEnv(mode, backendDir, "CONVEX_URL").CONVEX_URL;
		if (url) return url;
		if (!told) {
			console.info("Waiting for `convex dev` to write CONVEX_URL…");
			told = true;
		}
		await sleep(500);
	}
	return undefined;
}

export default defineConfig(async ({ command, mode }) => {
	// The app's own VITE_CONVEX_URL (shell or apps/app/.env*) always wins.
	// Builds never fall back, so production can't ship the local URL.
	if (command === "serve" && !loadEnv(mode, appDir, "VITE_").VITE_CONVEX_URL) {
		const url = await localConvexUrl(mode);
		if (url) process.env.VITE_CONVEX_URL = url;
	}

	return {
		resolve: { tsconfigPaths: true },
		plugins: [
			devSignIn(backendDir),
			cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: 9241 }),
			tailwindcss(),
			tanstackStart(),
			react(),
		],
	};
});
