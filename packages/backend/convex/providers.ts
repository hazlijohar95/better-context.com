import { internalAction } from "./_generated/server";
import {
	anthropic,
	contextDev,
	deepseek,
	openai,
	PROVIDER_ENV,
	type Provider,
} from "./lib/ai";

type CheckResult =
	| { provider: Provider; status: "ok" }
	| { provider: Provider; status: "missing_key" }
	| { provider: Provider; status: "error"; message: string };

const probes: Record<Provider, () => Promise<unknown>> = {
	openai: () => openai().models.list(),
	anthropic: () => anthropic().models.list({ limit: 1 }),
	deepseek: () => deepseek().models.list(),
	contextDev: () => contextDev().logs.list({ limit: 1 }),
};

/**
 * Verifies each provider key with a cheap authenticated read (no generation).
 * Run: pnpm --filter @better-context/backend exec convex run providers:check
 */
export const check = internalAction({
	args: {},
	handler: async (): Promise<CheckResult[]> => {
		const providers = Object.keys(PROVIDER_ENV) as Provider[];
		return Promise.all(
			providers.map(async (provider): Promise<CheckResult> => {
				if (!process.env[PROVIDER_ENV[provider]]) {
					return { provider, status: "missing_key" };
				}
				try {
					await probes[provider]();
					return { provider, status: "ok" };
				} catch (error) {
					const message =
						error instanceof Error ? error.message : String(error);
					return { provider, status: "error", message };
				}
			}),
		);
	},
});
