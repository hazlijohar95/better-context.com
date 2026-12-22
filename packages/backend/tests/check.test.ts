import { beforeEach, expect, test, vi } from "vitest";
import {
	findClaims,
	findPages,
	finished,
	gather,
	judgeClaim,
} from "../convex/lib/check";
import { searchTerms } from "../convex/lib/pageText";
import { type Found, type Page, readPage } from "../convex/lib/web";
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
	readPage: vi.fn(),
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

const reads = (texts: Record<string, string>) =>
	vi.mocked(readPage).mockImplementation(async (url) => {
		const text = texts[url];
		return text === undefined
			? { ok: false, failure: "blocked" }
			: { ok: true, page: { ...page(text), url } };
	});

test("one page is judged once, with every link that leads to it", async () => {
	reads({ "https://a.com/r": "New text.", "https://b.com/n": "Near." });
	const saved = (url: string, text: string, own?: true) => ({
		...page(text),
		url,
		...(own ? { own } : {}),
	});
	const { pages, unread, unopened } = await gather(
		{
			...claim,
			cited: ["https://a.com/r#one", "https://a.com/r#two", "https://c.com/p"],
			given: ["https://closed.com/x"],
			nearby: ["https://b.com/n", "https://a.com/r"],
		},
		[
			saved("https://a.com/r", "Old text."),
			saved("https://c.com/p", "Pasted.", true),
			saved("", "My file.", true),
		],
	);
	expect(pages.map(({ url, text, links }) => [url, text, links])).toEqual([
		[
			"https://a.com/r",
			"New text.",
			["https://a.com/r#one", "https://a.com/r#two"],
		],
		["https://c.com/p", "Pasted.", ["https://c.com/p"]],
		["https://b.com/n", "Near.", undefined],
		["", "My file.", undefined],
	]);
	expect(unread).toEqual([]);
	expect(unopened).toEqual(["https://closed.com/x"]);
});

test("a link is called empty only when that is known", async () => {
	const said = { text: "It grew 47% to 5 million.", queries: ["growth"] };
	const source = page("It grew 47% to 5 million, they said.");
	const says = async (text: string, ...more: object[]) => {
		answers.push({
			verdict: "supported",
			reason: "",
			suggestion: null,
			evidence: [evidence("It grew 47% to 5 million"), ...more],
		});
		const linked = { ...page(text), links: ["https://l.com/x"] };
		const { result } = await judgeClaim(said, [source, linked]);
		return result.links[0]?.says;
	};
	expect(await says("About cats.")).toBe("silent");
	// The model points to it, but not in its exact words.
	expect(
		await says("Up 47% then.", evidence("It was up 47%", { page: 2 })),
	).toBe("unsure");
	// Only an excerpt was read: the figure is somewhere, or it is nowhere.
	const long = "Nothing to see. ".repeat(1_000);
	expect(await says(`${long}47% more.`)).toBe("unsure");
	expect(await says(long)).toBe("silent");
});

test("a search for a long line starts from what is telling in it", () => {
	const terms = searchTerms(
		"According to the survey that we ran with our own customers at the end of last year, among all of those who answered, invoices took 1,100 fewer hours",
	).split(" ");
	expect(terms[0]).toBe("1,100");
	expect(terms).toContain("invoices");
	expect(terms.flatMap((term) => term.split(",")).length).toBeLessThanOrEqual(
		16,
	);
	expect(searchTerms("it is so")).toBe("it is so");
});

test("corrects a quotation from the page it is judged on, not one that sounds closer", async () => {
	const said = "Shorts are averaging 70 billion views a day";
	const quoting = {
		text: `YouTube’s 2024 letter to creators put it plainly: “${said}.”`,
		queries: ["q"],
		quotations: [said],
	};
	const other = page(
		"Shorts now averages over 70 billion views a day, we hear.",
	);
	const quote =
		"Shorts is averaging over 70 billion daily views, and the number of channels uploading Shorts has grown 50% year over year.";
	const letter = {
		...page(`Dear creators. ${quote} More soon.`),
		url: "https://blog.youtube/letter",
	};
	const wordings = async (found: object[]) => {
		answers.push({
			verdict: "supported",
			reason: "",
			suggestion: null,
			evidence: found,
		});
		const { result } = await judgeClaim(quoting, [other, letter]);
		return result.wordings.map(({ page, start, end, match }) => [
			page.url,
			page.text.slice(start, end),
			match,
		]);
	};
	expect(await wordings([evidence(quote, { page: 2 })])).toEqual([
		[letter.url, "Shorts is averaging over 70 billion daily views", "differs"],
	]);
	// With nothing to go by, the likeliest page is still offered.
	expect(await wordings([])).toEqual([
		[other.url, "Shorts now averages over 70 billion views a day", "differs"],
	]);
});
