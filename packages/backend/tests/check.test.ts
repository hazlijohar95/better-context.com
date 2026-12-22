import { beforeEach, expect, test, vi } from "vitest";
import {
	checkClaim,
	choosePages,
	findClaims,
	finished,
	gather,
	judgeClaim,
	searchFor,
} from "../convex/lib/check";
import { findNewer } from "../convex/lib/newer";
import { searchTerms } from "../convex/lib/pageText";
import { type Found, type Page, readPage } from "../convex/lib/web";
import { cases } from "../evals/claims";
import { dollars, proofsFound, proofsQuoted } from "../evals/score";

const { answers, results, searches } = vi.hoisted(() => ({
	answers: [] as unknown[],
	results: new Map<string, unknown[]>(),
	searches: [] as [string, object | undefined][],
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
	searchWeb: async (query: string, filters?: object) => {
		searches.push([query, filters]);
		const found = results.get(query) ?? [];
		if (filters && "only" in filters && found.length === 0) {
			throw new Error("Invalid domain format");
		}
		return found;
	},
	readPage: vi.fn(),
}));
beforeEach(() => {
	answers.length = 0;
	results.clear();
	searches.length = 0;
	vi.mocked(readPage).mockReset();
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
	const found = await searchFor(both);
	const { urls } = await choosePages(both, found);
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
		const { urls } = await choosePages(both, await searchFor(both));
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
		Promise.resolve([]),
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

test("trusted sites are searched first and blocked ones never", async () => {
	results.set("f", [
		result("https://news.who.int/a"),
		result("https://en.spam.com/b"),
		result("https://notspam.com/c"),
	]);
	const found = await searchFor(
		{ text: "x", queries: ["site:a.com f", "f"] },
		{ trusted: ["who.int"], blocked: ["spam.com"] },
	);
	expect(searches).toEqual([
		["f", { only: ["who.int"] }],
		["site:a.com f", { without: ["spam.com"] }],
		["f", { without: ["spam.com"] }],
	]);
	expect(found.map(({ url, trusted }) => [url, trusted])).toEqual([
		["https://news.who.int/a", true],
		["https://notspam.com/c", undefined],
	]);
});

const GREW = "https://a.com/grew";
const passages = (url: string, text: string, more: Partial<Found> = {}) => ({
	...result(url),
	passages: text,
	...more,
});
const judgement = (
	verdict: string,
	quote: string,
	role = "supports",
	more: object = {},
) => ({
	verdict,
	reason: `It is ${verdict}.`,
	suggestion: null,
	evidence: [evidence(quote, { role, ...more })],
});

test("a first look that its page confirms opens only that page", async () => {
	results.set("growth", [
		passages("https://b.com/other", "Nothing much."),
		passages(GREW, "[Report > Growth]\n\nIt **grew** to 5 million … More."),
	]);
	reads({ [GREW]: "The report.\nIt grew to 5 million last year." });
	answers.push(
		judgement("supported", "It grew to 5 million", "supports", { page: 2 }),
	);
	const { result: judged, unsure } = await checkClaim(claim, [], {
		quick: true,
	});
	expect(vi.mocked(readPage).mock.calls.map(([url]) => url)).toEqual([GREW]);
	expect(unsure).toBe(false);
	expect(judged).toMatchObject({ verdict: "supported" });
	const [found] = judged?.findings ?? [];
	// On the page, not in what the search said of it.
	expect(found?.page.text.slice(found.start, found.end)).toBe(
		"It grew to 5 million",
	);
	expect(found?.start).toBe(12);
});

test("a first look that can't be confirmed is only a second opinion", async () => {
	results.set("growth", [passages(GREW, "It grew to 5 million.")]);
	const text = "It shrank to 4 million.";
	reads({ [GREW]: text });
	const run = async (first: object, then: object, options = {}) => {
		answers.push(first, then);
		const { result: judged, unsure } = await checkClaim(claim, [], options);
		expect(answers).toHaveLength(0);
		return [judged?.verdict, unsure];
	};
	const yes = judgement("supported", "It grew to 5 million");
	const no = judgement("contradicted", text, "contradicts");
	expect(await run(yes, no, { quick: true })).toEqual(["contradicted", true]);
	expect(await run(yes, no)).toEqual(["contradicted", true]);
	// Finding nothing isn't disagreeing.
	expect(await run(judgement("no_source", ""), no)).toEqual([
		"contradicted",
		false,
	]);
	// It never saw what the writer links to or brought, so it has no say in it.
	answers.push(no);
	const linked = { ...claim, cited: [GREW] };
	const { result: judged, unsure } = await checkClaim(linked, [], {
		quick: true,
	});
	expect(unsure).toBe(false);
	expect(judged?.links).toEqual([{ url: GREW, says: "contradicts" }]);
	answers.push(no);
	await checkClaim(claim, [{ ...page(text), own: true }], { quick: true });
	expect(answers).toHaveLength(0);
});

test("trusted sites that can't be searched don't stop the check", async () => {
	vi.spyOn(console, "warn").mockImplementation(() => {});
	results.set("f", []);
	results.set("site:a.com f", [result("https://a.com/x")]);
	const found = await searchFor(
		{ text: "x", queries: ["site:a.com f", "f"] },
		{ trusted: ["who.int"] },
	);
	expect(found.map(({ url }) => url)).toEqual(["https://a.com/x"]);
});

test("a failed first look doesn't stop the check", async () => {
	vi.spyOn(console, "warn").mockImplementation(() => {});
	results.set("growth", [passages(GREW, "It grew to 5 million.")]);
	reads({ [GREW]: "It grew to 5 million." });
	answers.push(
		new Error("Overloaded"),
		judgement("supported", "It grew to 5 million"),
	);
	const { result: judged, unsure } = await checkClaim(claim, [], {
		quick: true,
	});
	expect([judged?.verdict, unsure]).toEqual(["supported", false]);
});

test("a newer figure is another number, on a page that says it is newer", async () => {
	const later = "https://a.com/later";
	const now = "It has 7 million users now.";
	const date = (value: string) =>
		({ value, kind: "published", from: "page" }) as const;
	const search = async (
		quote: string,
		published: string | undefined,
		listed = "2026-06-01",
	) => {
		results.set("growth", [
			passages("https://a.com/undated", now),
			passages(later, now, { date: listed }),
		]);
		vi.mocked(readPage).mockResolvedValue({
			ok: true,
			page: {
				...page(`Users.\n${now} Not 5 million.`),
				url: later,
				...(published ? { date: date(published) } : {}),
			},
		});
		answers.length = 0;
		answers.push({ newer: { result: 1, quote } });
		return await findNewer(claim, "2025-01-31", {
			sites: { blocked: ["spam.com"] },
		});
	};
	const found = await search(now, "2026-06-01");
	expect(searches[0]).toEqual([
		"growth",
		{ from: "2025-01-31", without: ["spam.com"] },
	]);
	expect(found?.page.text.slice(found.start, found.end)).toBe(now);
	expect(await search("Not 5 million.", "2026-06-01")).toBeNull();
	expect(await search("It has 8 million users.", "2026-06-01")).toBeNull();
	// The search's date alone isn't enough, and neither is an old page's.
	expect(await search(now, undefined)).toBeNull();
	expect(await search(now, "2024-06-01")).toBeNull();
	expect(await search(now, "2026-06-01", "2025-01-31")).toBeNull();
	answers.length = 0;
	answers.push({ newer: null });
	expect(await findNewer(claim, "2025-01-31")).toBeNull();
});
