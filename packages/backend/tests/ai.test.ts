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
		return Response.json(reply);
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

const claude = (text: string, stop_reason = "end_turn") => ({
	type: "message",
	role: "assistant",
	model: "claude-sonnet-5-5",
	stop_reason,
	content: [{ type: "text", text }],
	usage: { input_tokens: 1, output_tokens: 1 },
});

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

test("asks Claude unless told otherwise", async () => {
	reply = claude('{"verdict":"supported"}');
	expect((await question()).answer).toEqual({ verdict: "supported" });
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
	reply = claude('{"verdict":"supported"}', "max_tokens");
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
