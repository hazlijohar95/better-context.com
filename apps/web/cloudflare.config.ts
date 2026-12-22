import type { CloudflareConfig } from "cf/config";

export default {
	// Hazli.johar@cynco.io's Account, which holds the better-context.com zone.
	accountId: "9c006d850453ab5c068f5688d138521b",
	worker: {
		name: "better-context-web",
		compatibilityDate: "2026-12-16",
		observability: {
			enabled: true,
			logs: {
				enabled: true,
			},
			traces: {
				enabled: true,
				headSamplingRate: 0.05,
			},
			issues: {
				enabled: true,
			},
		},
		entrypoint: "./src/server.ts",
		domains: ["better-context.com", "www.better-context.com"],
	},
} satisfies CloudflareConfig;
