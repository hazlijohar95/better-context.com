import { beforeEach, expect, test, vi } from "vitest";
import {
	findClaims,
	findPages,
	finished,
	judgeClaim,
} from "../convex/lib/check";
import type { Found, Page } from "../convex/lib/web";
import { cases } from "../evals/claims";
import { dollars, proofsFound, proofsQuoted } from "../evals/score";

const { answers, results } = vi.hoisted(() => ({
	answers: [] as unknown[],
	results: new Map<string, unknown[]>(),
}));
const usage = { model: "claude-sonnet-5-5", input: 1_000_000, output: 100_000 };
vi.mock("../convex/lib/ai", () => ({
	ask: async ({ onText }: { onText?: (soFar: string) => Promise<void> }) => {
		const answer = answers.shift();
		if (answer instanceof Error) throw answer;
		// A few characters at a time, as a model would.
		const text = JSON.stringify(answer);
		for (let at = 7; onText && at < text.length + 7; at += 7) {
			await onText(text.slice(0, at));
		}
		return { answer, usage };
	},
}));
vi.mock("../convex/lib/web", async (original) => ({
	...(await original<typeof import("../convex/lib/web")>()),
	searchWeb: async (query: string) => results.get(query) ?? [],
}));
beforeEach(() => {
	answers.length = 0;
	results.clear();
});

const page = (text: string): Page => ({
	url: "https://example.com/",
	text,
	blocks: [{ kind: "paragraph", start: 0, end: text.length }],
	publisher: "Example",
	retrievedAt: 0,
});
const claim = { text: "It grew to 5 million.", queries: ["growth"] };
const evidence = (quote: string, more: object = {}) => ({
	page: 1,
	quote,
	role: "supports",
	copies: null,
	effective: null,
	...more,
});

test("keeps only claims that are in the script", async () => {
	answers.push({
		claims: [
			{
				text: "It grew to 5 million.",
				publisher: "A.com",
				fact: " b ",
				catch: "c",
			},
			{ text: "It never said this.", publisher: null, fact: "a", catch: "b" },
			{ text: "Really.", publisher: "a.com", fact: " ", catch: "" },
		],
	});
	const { claims } = await findClaims("Hi! It grew to 5 million. Really.");
	expect(claims).toEqual([
		{ text: "It grew to 5 million.", queries: ["site:a.com b", "b", "c"] },
	]);
});

test("hands over each claim as soon as it is complete", async () => {
	const spotted = (text: string) => ({
		text,
		publisher: null,
		fact: "a {b} c",
		catch: "}",
	});
	answers.push({
		claims: [
			spotted("One is 1."),
			spotted("Not here."),
			spotted("Two is 2."),
			spotted("End."),
		],
	});
	const found: string[][] = [];
	const { claims } = await findClaims("One is 1. Two is 2. End.", {
		onFound: async (claims) => {
			found.push(claims.map((one) => one.text));
		},
	});
	expect(found.slice(0, 2)).toEqual([
		["One is 1."],
		["One is 1.", "Two is 2."],
	]);
	// The last can come with the end of the answer, so the result has them all.
	expect(claims.map((one) => one.text)).toEqual([...(found[1] ?? []), "End."]);
});

test("an unfinished answer gives only whole claims", () => {
	expect(finished("")).toEqual([]);
	expect(finished('{"claims":[{"text":"It is }')).toEqual([]);
	expect(finished('{"claims":[]}')).toEqual([]);
});

const result = (url: string): Found => ({ url, title: "", summary: "" });
const site = (name: string, count: number) =>
	Array.from({ length: count }, (_, n) =>
		result(`https://${name}.com/${n + 1}`),
	);

test("reads the pages that were chosen, each once", async () => {
	results.set("a", site("one", 8));
	results.set("b", [...site("two", 3), ...site("one", 1)]);
	const both = { text: "x", queries: ["a", "b"] };
	answers.push({ pages: [7, 2, 7, 99, 0] });
	const { urls, found } = await findPages(both);
	// Taken in turn, and no more than five from one site.
	expect(found.map((f) => f.url.slice(8))).toEqual([
		"one.com/1",
		"two.com/1",
		"one.com/2",
		"two.com/2",
		"one.com/3",
		"two.com/3",
		"one.com/4",
		"one.com/5",
	]);
	expect(urls).toEqual(["https://one.com/4", "https://two.com/1"]);
});

test("reads the top results when choosing fails", async () => {
	vi.spyOn(console, "warn").mockImplementation(() => {});
	results.set("a", site("one", 5));
	results.set("b", site("two", 5));
	const both = { text: "x", queries: ["a", "b"] };
	answers.push(new Error("Overloaded"), { pages: [] });
	for (let attempt = 0; attempt < 2; attempt++) {
		const { urls } = await findPages(both);
		expect(urls).toHaveLength(5);
		expect(urls[1]).toBe("https://two.com/1");
	}
});

test("a verdict without a quote on its page becomes no source", async () => {
	answers.push({
		verdict: "supported",
		reason: "Yes.",
		suggestion: null,
		evidence: [
			evidence("It grew to 6 million."),
			evidence("It grew", { page: 9 }),
		],
	});
	const { result, misquoted } = await judgeClaim(claim, [
		page("It grew to 5 million."),
	]);
	expect(result).toMatchObject({ verdict: "no_source", findings: [] });
	expect(misquoted).toBe(2);
});

test("drops a rewrite with a number from nowhere", async () => {
	const answer = {
		verdict: "contradicted",
		reason: "It was 4.",
		evidence: [evidence("It grew to 4 million", { role: "contradicts" })],
	};
	answers.push(
		{ ...answer, suggestion: "It grew to 4 million." },
		{ ...answer, suggestion: "It grew to 7 million." },
	);
	const pages = [page("It grew to 4 million in all.")];
	const kept = await judgeClaim(claim, pages);
	expect(kept.result.suggestion).toBe("It grew to 4 million.");
	expect(kept.misquoted).toBe(0);
	const dropped = await judgeClaim(claim, pages);
	expect(dropped.result.suggestion).toBeUndefined();
	expect(dropped.result.verdict).toBe("contradicted");
});

test("scores proofs and cost", async () => {
	const one = {
		id: "x",
		claim: claim.text,
		verdict: "supported" as const,
		why: "",
		proof: [
			{ url: "", words: "grew to 5 million" },
			{ url: "", words: "not on the page" },
		],
	};
	const pages = [page("First. It grew to 5 million. Last.")];
	const judged = (quote: string) => {
		const start = pages[0]?.text.indexOf(quote) ?? -1;
		const [from] = pages;
		if (!from || start < 0) throw new Error("Not on the page");
		return {
			verdict: "supported" as const,
			reason: "",
			wordings: [],
			links: [],
			findings: [
				{
					page: from,
					start,
					end: start + quote.length,
					role: "supports" as const,
				},
			],
		};
	};
	expect(proofsFound(one, pages)).toBe(1);
	expect(proofsQuoted(one, judged("5 million. Last."))).toBe(1);
	expect(proofsQuoted(one, judged("First."))).toBe(0);
	expect(dollars(usage)).toBeCloseTo(3);
	expect(dollars({ ...usage, model: "another" })).toBeNull();
});

test("every claim has its own id, and proof unless nothing settles it", () => {
	expect(new Set(cases.map((one) => one.id)).size).toBe(cases.length);
	for (const one of cases) {
		expect(one.proof.length > 0).toBe(one.verdict !== "no_source");
	}
});

test("a quotation the model left out joins only at the end, once", async () => {
	const said = "“We were wrong about almost everything,” said Ann Lee.";
	const spotted = (text: string) => ({
		text,
		publisher: null,
		fact: "f",
		catch: "",
	});
	answers.push({ claims: [spotted("One is 1."), spotted("Two is 2.")] });
	const found: string[][] = [];
	const { claims } = await findClaims(`One is 1. ${said} Two is 2.`, {
		onFound: async (some) => {
			found.push(some.map((one) => one.text));
		},
	});
	expect(found.flat()).not.toContain(said);
	expect(claims.map((one) => one.text)).toEqual([
		"One is 1.",
		said,
		"Two is 2.",
	]);
});
