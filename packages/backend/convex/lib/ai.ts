import Anthropic from "@anthropic-ai/sdk";
import ContextDev from "context.dev";
import OpenAI from "openai";

// Provider clients for Convex actions. Keys live in the Convex deployment's
// environment, never in the browser: `pnpm --filter @better-context/backend exec convex env set NAME value`.

export const PROVIDER_ENV = {
	openai: "OPENAI_API_KEY",
	anthropic: "ANTHROPIC_API_KEY",
	deepseek: "DEEPSEEK_API_KEY",
	contextDev: "CONTEXT_DEV_API_KEY",
} as const;

export type Provider = keyof typeof PROVIDER_ENV;

function requireKey(provider: Provider): string {
	const name = PROVIDER_ENV[provider];
	const value = process.env[name];
	if (!value) {
		throw new Error(
			`${name} is not set on this Convex deployment. Run: pnpm --filter @better-context/backend exec convex env set ${name} <key>`,
		);
	}
	return value;
}

export const openai = () => new OpenAI({ apiKey: requireKey("openai") });

export const anthropic = () =>
	new Anthropic({ apiKey: requireKey("anthropic") });

// DeepSeek serves an OpenAI-compatible API.
export const deepseek = () =>
	new OpenAI({
		apiKey: requireKey("deepseek"),
		baseURL: "https://api.deepseek.com",
	});

export const contextDev = () =>
	new ContextDev({ apiKey: requireKey("contextDev") });
