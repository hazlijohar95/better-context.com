import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { env } from "../_generated/server";

const MODEL = "claude-opus-5-6";

/**
 * One question, one answer in the shape of `schema`. Throws when there is no
 * usable answer, so the job that asked is retried or reported as failed.
 */
export async function ask<Schema extends z.ZodType>(options: {
	schema: Schema;
	system: string;
	user: string;
	effort: "low" | "medium";
}): Promise<z.infer<Schema>> {
	const workspace = env.ANTHROPIC_WORKSPACE_ID;
	const client = new Anthropic({
		apiKey: env.ANTHROPIC_API_KEY,
		...(workspace
			? { defaultHeaders: { "anthropic-workspace-id": workspace } }
			: {}),
	});
	const response = await client.beta.messages.parse({
		model: MODEL,
		max_tokens: 16_000,
		// If a safety classifier declines the request, another model answers it.
		betas: ["server-side-fallback-2026-07-01"],
		fallbacks: "default",
		system: options.system,
		messages: [{ role: "user", content: options.user }],
		output_config: {
			effort: options.effort,
			format: betaZodOutputFormat(options.schema),
		},
	});
	console.log("model usage", {
		model: response.model,
		input: response.usage.input_tokens,
		output: response.usage.output_tokens,
	});
	if (response.stop_reason !== "end_turn" || response.parsed_output === null) {
		throw new Error(`No usable answer: ${response.stop_reason}`);
	}
	return response.parsed_output;
}
