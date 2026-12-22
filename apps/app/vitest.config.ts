import { defineConfig } from "vitest/config";

// Its own file, so tests don't start the Cloudflare and router plugins.
export default defineConfig({
	test: { include: ["tests/**/*.test.{ts,tsx}"] },
});
