import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { env } from "../_generated/server";

/** The models we can ask, and who runs each one. */
export const PROVIDERS = {
	"claude-opus-5-5": "anthropic",
	"claude-sonnet-5-5": "anthropic",
	"gpt-6.3-astra": "openai",
	"deepseek-flash": "deepseek",
} as const;

export type Model = keyof typeof PROVIDERS;

/** The privacy page names who receives scripts. Change them together. */
export const DEFAULT_MODEL: Model = "claude-sonnet-5-5";

const MAX_TOKENS = 16_000;

/** DeepSeek has no medium and treats it as high. */
export type Effort = "low" | "medium";

type Question<Schema extends z.ZodType> = {
	schema: Schema;
	system: string;
	user: string;
	effort: Effort;
	/**
	 * Gets the answer's JSON as far as it has come, each time there is more.
	 * Unfinished and unchecked, and only from Claude: the others answer at once.
	 */
	onText?: ((soFar: string) => Promise<void>) | undefined;
};
type Sent<Schema extends z.ZodType> = Question<Schema> & {
	signal: AbortSignal;
};

/** What an answer took, in tokens. `model` is the one that really answered. */
export type Usage = { model: string; input: number; output: number };

type Answer<Schema extends z.ZodType> = {
	parsed: z.infer<Schema> | null;
	/** Why it stopped, for the error when nothing was parsed. */
	stop: string | null;
	usage: Usage;
};

/**
 * One question, one answer in the shape of `schema`. Throws when there is no
 * usable answer, so the job that asked is retried or reported as failed.
 */
export async function ask<Schema extends z.ZodType>({
	model = DEFAULT_MODEL,
	timeout,
	...asked
}: Question<Schema> & {
	model?: Model | undefined;
	/** Throws after this many milliseconds, retries included. */
	timeout?: number | undefined;
}): Promise<{
	answer: z.infer<Schema>;
	usage: Usage;
}> {
	const provider = PROVIDERS[model];
	const late = new AbortController();
	const timer =
		timeout === undefined ? undefined : setTimeout(() => late.abort(), timeout);
	const question = { ...asked, signal: late.signal };
	const { parsed, stop, usage } = await (provider === "anthropic"
		? askAnthropic(model, question)
		: askOpenAI(clientFor(provider), model, question)
	).finally(() => clearTimeout(timer));
	console.log("model usage", usage);
	if (parsed === null) throw new Error(`No usable answer: ${stop}`);
	return { answer: parsed, usage };
}

async function askAnthropic<Schema extends z.ZodType>(
	model: Model,
	{ schema, system, user, effort, onText, signal }: Sent<Schema>,
): Promise<Answer<Schema>> {
	const workspace = env.ANTHROPIC_WORKSPACE_ID;
	const client = new Anthropic({
		apiKey: env.ANTHROPIC_API_KEY,
		...(workspace
			? { defaultHeaders: { "anthropic-workspace-id": workspace } }
			: {}),
	});
	const stream = client.beta.messages.stream(
		{
			model,
			max_tokens: MAX_TOKENS,
			// If a safety classifier declines the request, another model answers it.
			betas: ["server-side-fallback-2026-07-01"],
			fallbacks: "default",
			system,
			messages: [{ role: "user", content: user }],
			output_config: { effort, format: betaZodOutputFormat(schema) },
		},
		{ signal },
	);
	if (onText) {
		let text = "";
		for await (const event of stream) {
			// Another model that takes over starts its answer again.
			if (event.type === "content_block_start") text = "";
			if (event.type !== "content_block_delta") continue;
			if (event.delta.type !== "text_delta") continue;
			text += event.delta.text;
			await onText(text);
		}
	}
	const response = await stream.finalMessage();
	return {
		parsed: response.stop_reason === "end_turn" ? response.parsed_output : null,
		stop: response.stop_reason,
		usage: {
			model: response.model,
			input: response.usage.input_tokens,
			output: response.usage.output_tokens,
		},
	};
}

/** DeepSeek serves the same API as OpenAI, at its own address. */
function clientFor(provider: "openai" | "deepseek"): OpenAI {
	return provider === "openai"
		? new OpenAI({ apiKey: required("OPENAI_API_KEY") })
		: new OpenAI({
				apiKey: required("DEEPSEEK_API_KEY"),
				baseURL: "https://api.deepseek.com",
			});
}

function required(name: "OPENAI_API_KEY" | "DEEPSEEK_API_KEY"): string {
	const key = env[name];
	if (!key) throw new Error(`${name} is not set on this deployment`);
	return key;
}

async function askOpenAI<Schema extends z.ZodType>(
	client: OpenAI,
	model: Model,
	{ schema, system, user, effort, signal }: Sent<Schema>,
): Promise<Answer<Schema>> {
	const response = await client.responses.create(
		{
			model,
			max_output_tokens: MAX_TOKENS,
			// OpenAI otherwise keeps the request and answer for later retrieval.
			store: false,
			instructions: system,
			input: user,
			reasoning: { effort },
			text: { format: zodTextFormat(schema, "answer") },
		},
		{ signal },
	);
	const { status, incomplete_details } = response;
	// A refusal completes without any text.
	const text = status === "completed" ? response.output_text.trim() : "";
	return {
		parsed: text === "" ? null : schema.parse(JSON.parse(text)),
		stop:
			status === "completed"
				? "refused or empty"
				: (incomplete_details?.reason ?? status ?? null),
		usage: {
			model: response.model,
			input: response.usage?.input_tokens ?? 0,
			output: response.usage?.output_tokens ?? 0,
		},
	};
}
