import { forCustomers, mostOf } from "@better-context/backend/lib/labs/most";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import type { Json } from "@better-context/backend/lib/labs/spec";
import { describe, expect, test } from "vitest";
import { csvOf, rowsIn } from "../src/lib/labs/csv";
import { jsonFor, wantedIn } from "../src/lib/labs/describe";
import { build, carried, type Draft, draftOf } from "../src/lib/labs/draft";
import { textIn } from "../src/lib/labs/read";

const made = PAGES.flatMap((page) =>
	page.form ? [{ ...page, form: page.form }] : [],
);
const typed = (url: string): Draft => ({ kind: "group", fields: { url } });

describe("ready-made pages", () => {
	test("each kind makes a request that fits a customer’s credits", () => {
		expect(made).toHaveLength(8);
		for (const { slug, endpoint, form } of made) {
			if (form.kind !== "variants") throw new Error(`${slug} has one kind`);
			form.variants.forEach(({ title, shape }, pick) => {
				const value: Draft = {
					kind: "group",
					fields: {
						url: "https://a.example",
						highlightsParams: { kind: "group", fields: { query: "why" } },
					},
				};
				const draft: Draft = { kind: "variant", pick, value };
				const built = build(forCustomers(form), draft, true);
				const name = `${slug}: ${title}`;
				expect(built.problems, name).toEqual([]);
				const request = built.value;
				if (typeof request !== "object" || Array.isArray(request) || !request)
					throw new Error(name);
				expect(request.url, name).toBe("https://a.example");
				const most = mostOf(endpoint, request);
				expect(typeof most === "number" && most <= 2, name).toBe(true);
				// Opened from history, it is the same kind again.
				expect(draftOf(form, request), name).toMatchObject({ pick });
				expect(shape.kind, name).toBe("group");
			});
		}
	});

	test("every example opens the kind it is for", () => {
		for (const { slug, form, tries = [] } of made) {
			for (const { label, input } of tries) {
				const { value, problems } = build(form, draftOf(form, input), true);
				expect(problems, `${slug}: ${label}`).toEqual([]);
				expect(value, `${slug}: ${label}`).toEqual(input);
			}
		}
	});

	test("a link stays when another kind is picked", () => {
		const tiktok = made.find(({ slug }) => slug === "tiktok")?.form;
		if (tiktok?.kind !== "variants") throw new Error("No TikTok");
		const [video, comments] = tiktok.variants;
		if (!video || !comments) throw new Error("No kinds");
		expect(carried(video.shape, comments.shape, typed("https://t"))).toEqual(
			typed("https://t"),
		);
		expect(carried(undefined, comments.shape, typed("https://t"))).toBe(
			undefined,
		);
	});
});

describe("a spreadsheet", () => {
	test("has a column for everything any row has", () => {
		const rows = rowsIn({
			results: [
				{ title: 'Say "hi", all', author: { name: "Ann" }, tags: ["a", "b"] },
				{ title: "Two\nlines", score: -3, seen: null },
			],
		});
		expect(csvOf(rows ?? [])).toBe(
			[
				"title,author.name,tags,score,seen",
				'"Say ""hi"", all",Ann,a; b,,',
				'"Two\nlines",,,-3,',
			].join("\r\n"),
		);
	});

	test("never runs what a stranger wrote", () => {
		for (const text of ["=1+1", "+cmd", "-cmd", "@SUM(A1)", "\t=1"]) {
			expect(csvOf([{ text }]).split("\r\n")[1], text).toContain(`'${text}`);
		}
		expect(csvOf([{ n: "-4.5" }])).toBe("n\r\n-4.5");
	});

	test("takes the longest list a parser found, and nothing else", () => {
		const parsed = (data: Json) => ({ parsed: { requested: true, data } });
		expect(
			rowsIn(
				parsed({ name: "x", few: [{ a: 1 }], many: [{ b: 1 }, { b: 2 }] }),
			),
		).toEqual([{ b: 1 }, { b: 2 }]);
		const none: Json[] = ["text", {}, { results: [] }, { urls: ["a"] }];
		for (const value of none) {
			expect(rowsIn(value)).toBeNull();
		}
	});
});

describe("what to bring back", () => {
	const wanted = [
		{ name: "Price per month", kind: "number" },
		{ name: "features", kind: "list" },
		{ name: "Free trial", kind: "flag" },
		{ name: "name", kind: "text" },
	] as const;

	test("a list becomes JSON, and the same list again", () => {
		for (const style of ["schema", "example"] as const) {
			expect(wantedIn(jsonFor(wanted, style), style)).toEqual(wanted);
		}
	});

	test("what a page may not say is allowed to be empty", () => {
		const schema = JSON.parse(jsonFor(wanted, "schema"));
		expect(schema.properties.Price_per_month.type).toEqual(["number", "null"]);
		expect(JSON.parse(jsonFor(wanted, "example"))).toEqual({
			Price_per_month: 0,
			features: [""],
			Free_trial: true,
			name: "",
		});
	});

	test("JSON a list can’t show stays JSON", () => {
		const nested = { type: "object", properties: { a: { type: "object" } } };
		expect(wantedIn(JSON.stringify(nested), "schema")).toBeNull();
		expect(wantedIn('{"a":{"b":""}}', "example")).toBeNull();
		expect(wantedIn("{", "schema")).toBeNull();
		expect(wantedIn("", "schema")).toEqual([]);
		expect(jsonFor([{ name: " ", kind: "text" }], "schema")).toBe("");
	});
});

test("the text of a page or a file is found", () => {
	expect(textIn({ markdown: { requested: true, data: "Hi" } })).toBe("Hi");
	expect(textIn({ markdown: "Hi" })).toBe("Hi");
	expect(textIn({ markdown: { requested: false, data: null } })).toBeNull();
	expect(textIn("Hi")).toBeNull();
});
