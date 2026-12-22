import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const siteDir = fileURLToPath(new URL(".", import.meta.url));
const backendDir = fileURLToPath(
	new URL("../../packages/backend", import.meta.url),
);

export default defineConfig(({ command, mode }) => {
	// The waitlist needs Convex. In dev, use the local deployment `convex dev`
	// wrote to packages/backend/.env.local. Builds never fall back, so
	// production can't ship the local URL.
	if (command === "serve" && !loadEnv(mode, siteDir, "VITE_").VITE_CONVEX_URL) {
		const url = loadEnv(mode, backendDir, "CONVEX_URL").CONVEX_URL;
		if (url) process.env.VITE_CONVEX_URL = url;
		else
			console.warn(
				"No CONVEX_URL yet: the waitlist form will fail until you run `convex dev` and restart.",
			);
	}

	return {
		resolve: { tsconfigPaths: true },
		plugins: [
			cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: 9240 }),
			tailwindcss(),
			tanstackStart(),
			react(),
		],
	};
});
