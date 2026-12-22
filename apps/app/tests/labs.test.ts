import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import type { Json } from "@better-context/backend/lib/labs/spec";
import { describe, expect, test } from "vitest";
import { build, type Draft, draftOf, label } from "../src/lib/labs/draft";

const inputOf = (endpoint: string) => {
	const found = ENDPOINTS[endpoint];
	if (!found) throw new Error(`No ${endpoint}`);
	return found.input;
};
const fields = (all: Record<string, Draft>): Draft => ({
	kind: "group",
	fields: all,
});
const send = (endpoint: string, draft: Draft) =>
	build(inputOf(endpoint), draft, true);

describe("a request from the form", () => {
	test("leaves out what nobody filled in", () => {
		expect(send("GET /monitors", undefined)).toEqual({
			value: {},
			problems: [],
		});
	});

	test("names what is missing", () => {
		expect(send("POST /web/scrape", undefined).problems).toEqual([
			{ path: "url", message: "This is needed." },
		]);
	});

	test("asks for a schema only while JSON is wanted", () => {
		const draft = (json: boolean) =>
			fields({
				url: "https://example.com",
				formats: fields({ json }),
				jsonParams: fields({ instructions: "Prices" }),
			});
		expect(send("POST /web/scrape", draft(true)).problems).toEqual([
			{ path: "jsonParams.schema", message: "This is needed." },
		]);
		expect(send("POST /web/scrape", draft(false))).toEqual({
			value: { url: "https://example.com", formats: { json: false } },
			problems: [],
		});
	});

	test("starts on the first variant when one is needed", () => {
		expect(send("POST /brand", undefined).problems).toEqual([
			{ path: "domain", message: "This is needed." },
		]);
		expect(
			send("POST /brand", {
				kind: "variant",
				pick: 0,
				value: fields({ domain: "stripe.com" }),
			}).value,
		).toEqual({ type: "by_domain", domain: "stripe.com" });
	});

	test("writes the pages of a batch one per line", () => {
		const draft = fields({
			input: {
				kind: "variant",
				pick: 0,
				value: fields({
					data: fields({
						urls: "https://a.example\n\n https://b.example ",
						formats: fields({ markdown: true }),
					}),
				}),
			},
		});
		expect(send("POST /batch/submit", draft)).toEqual({
			value: {
				input: {
					mode: "scrape",
					data: {
						urls: [{ url: "https://a.example" }, { url: "https://b.example" }],
						formats: { markdown: true },
						zdr: "disabled",
					},
				},
			},
			problems: [],
		});
	});

	test.each([
		["POST /web/crawl", { maxPages: "many" }, "This has to be a number."],
		["POST /web/crawl", { maxPages: "501" }, "The most is 500."],
		["POST /web/crawl", { country: "xx" }, "“xx” isn’t one of the choices."],
	])("refuses %s with %o", (endpoint, extra, message) => {
		const { problems } = send(
			endpoint,
			fields({ url: "https://example.com", ...extra }),
		);
		expect(problems.map((one) => one.message)).toEqual([message]);
	});
});

test.each<[string, Json]>([
	[
		"POST /web/scrape",
		{
			url: "https://example.com",
			formats: { markdown: true, parse: true, screenshot: true },
			parseParams: { type: "prebuilt", parser: "emails" },
			screenshotParams: { area: { selector: "main" } },
			sharedParams: {
				headers: { "Accept-Language": "en", Referer: "https://a.example" },
				actions: [
					{ type: "scroll", amount: 200 },
					{ type: "wait", milliseconds: 5 },
				],
				waitFor: 100,
			},
		},
	],
	[
		"POST /search",
		{
			query: "vector databases",
			index: { id: "news", countries: ["us", "gb"], types: ["editorial"] },
			limit: 20,
		},
	],
	[
		"POST /monitors",
		{
			mode: "web",
			name: "Pricing",
			target: { type: "page", url: "https://example.com/pricing" },
			change_detection: { type: "semantic", confidence_threshold: 0.5 },
			schedule: { type: "interval", frequency: 1, unit: "days" },
		},
	],
	["PATCH /monitors/{monitor_id}", { monitor_id: "mon_1", webhook: null }],
	["POST /people/search", { type: "explicit", titles: ["CTO", "Founder"] }],
])("%s goes into the form and comes out the same", (endpoint, request) => {
	const input = inputOf(endpoint);
	const { value, problems } = build(input, draftOf(input, request), true);
	expect(problems).toEqual([]);
	expect(value).toEqual(request);
});

test("a link from a result fills in the next form", () => {
	for (const { next = [], each = [] } of PAGES) {
		for (const { to, take, also } of [...next, ...each]) {
			const page = PAGES.find(({ slug }) => slug === to);
			const input = inputOf(page?.endpoint ?? "");
			const given = {
				...also,
				...Object.fromEntries(Object.keys(take).map((name) => [name, "x1"])),
			};
			const { value } = build(input, draftOf(input, given), true);
			expect(value, to).toMatchObject(given);
		}
	}
});

test("names inputs in words", () => {
	expect(label("maxAgeMs")).toBe("Max age (ms)");
	expect(label("include_selectors")).toBe("Include selectors");
	expect(label("sitemapUrl")).toBe("Sitemap URL");
});
