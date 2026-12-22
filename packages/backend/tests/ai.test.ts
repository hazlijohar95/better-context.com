import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { ask, type Model } from "../convex/lib/ai";

const requests: { url: string; key: string | null; body: unknown }[] = [];
let reply: unknown;

beforeEach(() => {
	requests.length = 0;
	vi.stubEnv("OPENAI_API_KEY", "openai-key");
	vi.stubEnv("DEEPSEEK_API_KEY", "deepseek-key");
	vi.spyOn(console, "log").mockImplementation(() => {});
	vi.stubGlobal("fetch", async (url: string | URL, init: RequestInit) => {
		const headers = new Headers(init.headers);
		requests.push({
			url: String(url),
			key: headers.get("authorization") ?? headers.get("x-api-key"),
			body: JSON.parse(String(init.body)),
		});
		return typeof reply === "string"
			? new Response(reply, {
					headers: { "content-type": "text/event-stream" },
				})
			: Response.json(reply);
	});
});
afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const question = (model?: Model) =>
	ask({
		schema: z.object({ verdict: z.enum(["supported", "no_source"]) }),
		system: "Judge.",
		user: "The claim.",
		effort: "low",
		...(model ? { model } : {}),
	});

/** Claude's answer as it arrives, in these pieces. */
const claude = (pieces: string[], stop_reason = "end_turn") =>
	[
		{
			type: "message_start",
			message: {
				type: "message",
				role: "assistant",
				model: "claude-sonnet-5-5",
				stop_reason: null,
				content: [],
				usage: { input_tokens: 1, output_tokens: 0 },
			},
		},
		{
			type: "content_block_start",
			index: 0,
			content_block: { type: "text", text: "" },
		},
		...pieces.map((text) => ({
			type: "content_block_delta",
			index: 0,
			delta: { type: "text_delta", text },
		})),
		{ type: "content_block_stop", index: 0 },
		{
			type: "message_delta",
			delta: { stop_reason },
			usage: { output_tokens: 1 },
		},
		{ type: "message_stop" },
	]
		.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
		.join("");

const response = (content: object, more: object = {}) => ({
	object: "response",
	model: "served-model",
	status: "completed",
	incomplete_details: null,
	output: [{ type: "message", role: "assistant", content: [content] }],
	usage: { input_tokens: 1, output_tokens: 1 },
	...more,
});
const text = (value: string) => ({
	type: "output_text",
	text: value,
	annotations: [],
});

test("asks Claude unless told otherwise, and passes its answer on as it comes", async () => {
	reply = claude(['{"verdict":', '"supported"}']);
	const soFar: string[] = [];
	const { answer, usage } = await ask({
		schema: z.object({ verdict: z.string() }),
		system: "Judge.",
		user: "The claim.",
		effort: "low",
		onText: async (text) => {
			soFar.push(text);
		},
	});
	expect(answer).toEqual({ verdict: "supported" });
	expect(usage).toEqual({ model: "claude-sonnet-5-5", input: 1, output: 1 });
	expect(soFar).toEqual(['{"verdict":', '{"verdict":"supported"}']);
	expect(requests).toMatchObject([
		{
			url: expect.stringContaining("https://api.anthropic.com/"),
			key: expect.stringContaining("test"),
			body: { model: "claude-sonnet-5-5", output_config: { effort: "low" } },
		},
	]);
});

test.each([
	["gpt-6.3-astra", "https://api.openai.com/v1/responses", "openai-key"],
	["deepseek-flash", "https://api.deepseek.com/responses", "deepseek-key"],
] as const)("sends %s to its own provider", async (model, url, key) => {
	reply = response(text('{"verdict":"no_source"}'));
	expect(await question(model)).toEqual({
		answer: { verdict: "no_source" },
		usage: { model: "served-model", input: 1, output: 1 },
	});
	expect(requests).toMatchObject([
		{
			url,
			key: `Bearer ${key}`,
			body: {
				model,
				store: false,
				instructions: "Judge.",
				input: "The claim.",
				reasoning: { effort: "low" },
				text: { format: { type: "json_schema", strict: true } },
			},
		},
	]);
});

test("throws when Claude stops early", async () => {
	reply = claude(['{"verdict":"supported"}'], "max_tokens");
	await expect(question()).rejects.toThrow("No usable answer: max_tokens");
});

test("throws when an answer is cut off, refused or the wrong shape", async () => {
	reply = response(text('{"verdict":"supported"}'), {
		status: "incomplete",
		incomplete_details: { reason: "max_output_tokens" },
	});
	await expect(question("gpt-6.3-astra")).rejects.toThrow("max_output_tokens");

	reply = response({ type: "refusal", refusal: "No." });
	await expect(question("gpt-6.3-astra")).rejects.toThrow("refused or empty");

	reply = response(text('{"verdict":"maybe"}'));
	await expect(question("deepseek-flash")).rejects.toThrow();
});

test("says which key is missing, and sends nothing", async () => {
	vi.stubEnv("DEEPSEEK_API_KEY", "");
	await expect(question("deepseek-flash")).rejects.toThrow("DEEPSEEK_API_KEY");
	expect(requests).toEqual([]);
});

test("an answer that takes too long is given up on, retries included", async () => {
	let asked = 0;
	vi.stubGlobal("fetch", (_url: string, init: RequestInit) => {
		asked++;
		return new Promise((_, refuse) => {
			init.signal?.addEventListener("abort", () =>
				refuse(new DOMException("Aborted", "AbortError")),
			);
		});
	});
	for (const model of ["claude-sonnet-5-5", "deepseek-flash"] as const) {
		const asking = ask({
			schema: z.object({}),
			system: "",
			user: "",
			effort: "low",
			model,
			timeout: 30,
		});
		await expect(asking).rejects.toThrow(/abort/i);
	}
	expect(asked).toBe(2);
});
