import { joined } from "@better-context/backend/lib/labs/answer";
import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import type { Json } from "@better-context/backend/lib/labs/spec";
import { describe, expect, test } from "vitest";
import { curlOf } from "../src/lib/labs/curl";
import { build, draftOf } from "../src/lib/labs/draft";
import {
	barsOf,
	cardOf,
	columnsOf,
	dateIn,
	kindOf,
	outputsOf,
	picturesOf,
	readable,
	switchedOn,
	viewsOf,
} from "../src/lib/labs/read";

const endpoint = (name: string) => {
	const found = ENDPOINTS[name];
	if (!found) throw new Error(`No ${name}`);
	return found;
};

test("every request to try, and every start, fits its form", () => {
	for (const { slug, endpoint: name, form, start, tries = [] } of PAGES) {
		const input = form ?? endpoint(name).input;
		for (const { label, input: request } of tries) {
			const { value, problems } = build(input, draftOf(input, request), true);
			expect(problems, `${slug}: ${label}`).toEqual([]);
			expect(value, `${slug}: ${label}`).toMatchObject(request);
		}
		if (start) {
			const { value } = build(input, draftOf(input, start), true);
			expect(value, slug).toMatchObject(start);
		}
	}
});

test("asking a question starts on the cheap mode", () => {
	expect(PAGES.find(({ slug }) => slug === "answer")?.start).toEqual({
		mode: "fast",
	});
});

test("a scrape shows only the outputs that were asked for", () => {
	const { outputs, rest } = outputsOf({
		url: "https://example.com",
		html: { requested: false, success: null, data: null },
		markdown: { requested: true, success: true, data: "Hello" },
		screenshot: { requested: true, success: false, data: null },
		metadata: {},
	});
	expect(outputs).toEqual([
		{ name: "markdown", output: { success: true, data: "Hello" } },
		{ name: "screenshot", output: { success: false, data: null } },
	]);
	expect(rest).toEqual({ url: "https://example.com" });
});

test("no output of a scrape shares a tab with anything else", () => {
	const { input } = endpoint("POST /web/scrape");
	const formats =
		input.kind === "group"
			? input.fields.find(({ name }) => name === "formats")?.shape
			: undefined;
	const names = formats?.kind === "group" ? formats.fields : [];
	expect(names.length).toBeGreaterThan(5);
	const tabs = viewsOf([...names, { name: "rest" }, { name: "all" }]);
	expect(new Set(tabs.map(({ value }) => value)).size).toBe(tabs.length);
});

describe("a card", () => {
	test("for a page", () => {
		expect(
			cardOf({
				url: "https://a.example/x",
				title: "X",
				description: "About X",
				published_at: "2026-10-21T17:10:54.637Z",
				authors: ["Ann"],
			}),
		).toMatchObject({
			title: "X",
			href: "https://a.example/x",
			text: "About X",
			rest: { authors: ["Ann"] },
		});
	});
	test("for a company or a person, who have no address of their own", () => {
		expect(cardOf({ name: "Acme", domain: "acme.example" })).toMatchObject({
			title: "Acme",
			href: "https://acme.example",
		});
		expect(
			cardOf({ name: "Ann", profiles: ["https://p.example/ann"] }),
		).toMatchObject({ title: "Ann", href: "https://p.example/ann" });
	});
	test("never links to anything but a web page", () => {
		expect(cardOf({ title: "X", url: "javascript:alert(1)" })).toBeNull();
	});
	test("not for something with no name or address", () => {
		expect(cardOf({ level: 1, text: "Hello" })).toBeNull();
	});
});

test("pictures are a grid, drawn ones too, but not when mixed", () => {
	const drawn = { url: "data:image/svg+xml;base64,AA", alt: "" };
	const photo = { url: "https://a.example/a.png", width: 4, height: 3 };
	expect(picturesOf([drawn, photo], "images")).toEqual([
		{ url: drawn.url, size: undefined },
		{ url: photo.url, size: "4 × 3" },
	]);
	expect(picturesOf([photo, { text: "Hello" }], "images")).toBeNull();
	expect(picturesOf([{ url: "https://a.example/" }], "results")).toBeNull();
});

test("a table has the columns that hold something", () => {
	const items: Json[] = [
		{ name: "A", target: { url: "https://a.example" }, error: null },
		{ name: "B", target: {}, error: null },
	];
	expect(columnsOf(items, ["name", "target.url", "error", "gone"])).toEqual([
		"name",
		"target.url",
	]);
	expect(columnsOf(items)).toBeNull();
	expect(columnsOf([{ code: "1", name: "One", more: null }])).toEqual([
		"code",
		"name",
	]);
});

test("amounts over time are a chart, and other lists aren't", () => {
	const day = (n: number) => `2026-12-0${n}T00:00:00.000Z`;
	const items = [1, 2].map((n) => ({ start: day(n), credits_used: n }));
	expect(barsOf(items, "credits_used")).toHaveLength(2);
	expect(barsOf([...items, { start: day(3) }], "credits_used")).toBeNull();
});

test("the next page adds to the list and keeps its cursor", () => {
	expect(
		joined(
			{ data: [1], next_cursor: "a" },
			{ data: [2], next_cursor: null, has_more: false },
		),
	).toEqual({ data: [1, 2], next_cursor: null, has_more: false });
});

test("leaves out what is only for a program, but not a failure", () => {
	expect(
		readable({ success: true, partial: false, has_more: true, type: "csv" }),
	).toEqual({ type: "csv" });
	expect(readable({ success: false })).toEqual({ success: false });
	expect(readable({ json_content: { result: "Yes" } })).toEqual({
		answer: "Yes",
	});
	expect(readable({ json_content: { price: 3 } })).toEqual({
		answer: { price: 3 },
	});
});

test("switches, dates and kinds of text", () => {
	expect(switchedOn({ html: false, markdown: true, json: true })).toEqual([
		"markdown",
		"json",
	]);
	expect(switchedOn({ url: "x", a: true, b: true })).toBeNull();
	expect(dateIn("2026-12-22T00:00:00.000Z")).toBe("Dec 22, 2026");
	expect(dateIn("Not a date")).toBeNull();
	expect(kindOf("results.markdown")).toBe("markdown");
	expect(kindOf("html")).toBe("html");
	expect(kindOf("diff")).toBe("plain");
});

test("a request for the terminal can't break out of its quotes", () => {
	expect(
		curlOf(endpoint("POST /web/scrape"), { url: "https://a.example/'; ls" }),
	).toBe(
		[
			"curl -X POST 'https://api.context.dev/v1/web/scrape'",
			'-H "Authorization: Bearer $CONTEXT_DEV_API_KEY"',
			"-H 'Content-Type: application/json'",
			`-d '{"url":"https://a.example/'\\''; ls"}'`,
		].join(" \\\n  "),
	);
	expect(
		curlOf(endpoint("POST /parse"), { pdf: { start: 2, end: 2 } }, "a.pdf"),
	).toContain("/parse?pdf%5Bstart%5D=2&pdf%5Bend%5D=2'");
	expect(curlOf(endpoint("GET /monitors/{monitor_id}"), {})).toBeNull();
});
