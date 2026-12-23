import { expect, test } from "vitest";
import {
	ALIKE_IN_EVIDENCE,
	compareQuotation,
	isAttributed,
	linksAt,
	nearest,
	partsOf,
	placeIn,
	plainText,
	quotationsComeFrom,
	quotationsIn,
	readDraft,
	readLine,
	sentenceFinder,
	sentencesAround,
	swap,
} from "../convex/lib/draft";

/** The draft's own text for a sentence, and the links it rests on. */
function cite(body: string, sentence: string) {
	const draft = readDraft(body);
	const span = sentenceFinder(draft.plain)(sentence);
	if (!span) throw new Error(`Not in the draft: ${sentence}`);
	const place = placeIn(draft, body, span);
	return {
		text: body.slice(place.start, place.end),
		...linksAt(draft, body, place),
	};
}

test("a link inside a sentence belongs to it", () => {
	const body =
		"Hi. Email returns [$36 for every $1](https://a.com/roi) spent. More text.";
	expect(plainText(body)).toBe(
		"Hi. Email returns $36 for every $1 spent. More text.",
	);
	expect(cite(body, "Email returns $36 for every $1 spent.")).toEqual({
		text: "Email returns [$36 for every $1](https://a.com/roi) spent.",
		cited: ["https://a.com/roi"],
		nearby: [],
	});
});

test("links behind a sentence belong to it, in every common form", () => {
	const said = "It grew 40%.";
	for (const [body, text] of [
		["It grew 40% ([HubSpot](https://a.com/x)).", undefined],
		["It grew 40%. ([Source](https://a.com/x))", undefined],
		["It grew 40%. [Source](https://a.com/x)", undefined],
		["It grew 40% (https://a.com/x).", undefined],
		["It grew 40%. https://a.com/x", undefined],
		["It grew 40% <https://a.com/x>.", undefined],
		["It grew 40%.[1]\n\n[1]: https://a.com/x", "It grew 40%.[1]"],
		["It grew 40% [^1].\n\n[^1]: Report, https://a.com/x", "It grew 40% [^1]."],
		[
			"It grew 40% [1].\n\n## Sources\n1. Report https://a.com/x",
			"It grew 40% [1].",
		],
	] as const) {
		const sentence = body.includes("([HubSpot]")
			? "It grew 40% (HubSpot)."
			: said;
		const draft = readDraft(body);
		const found =
			sentenceFinder(draft.plain)(sentence) ??
			sentenceFinder(draft.plain)("It grew 40%");
		if (!found) throw new Error(body);
		const place = placeIn(draft, body, found);
		expect(body.slice(place.start, place.end), body).toBe(text ?? body);
		expect(linksAt(draft, body, place).cited, body).toEqual([
			"https://a.com/x",
		]);
	}
});

test("the next sentence's link is only nearby", () => {
	const body =
		"It grew 40%. [HubSpot](https://a.com/x) says so.\nElsewhere [b](https://b.com/).";
	expect(cite(body, "It grew 40%.")).toEqual({
		text: "It grew 40%.",
		cited: [],
		nearby: ["https://a.com/x"],
	});
});

test("brackets that aren't links stay words", () => {
	const body =
		"We [the team] shipped it [1] and see example.com. ![chart](https://a.com/c.png)";
	expect(plainText(body)).toBe(
		"We [the team] shipped it [1] and see example.com. ",
	);
	expect(plainText("[a](https://en.wikipedia.org/wiki/X_(y)) b")).toBe("a b");
	expect(
		readDraft("[a](https://en.wikipedia.org/wiki/X_(y))").gaps[1]?.urls,
	).toEqual(["https://en.wikipedia.org/wiki/X_(y)"]);
});

test("an address keeps its own brackets and loses the sentence's", () => {
	for (const [body, url] of [
		["It grew (https://a.com/X_(y)).", "https://a.com/X_(y)"],
		["It grew (https://a.com/x).", "https://a.com/x"],
		["It grew [https://a.com/x](https://a.com/x).", "https://a.com/x"],
	] as const) {
		const urls = readDraft(body).gaps.flatMap((gap) => gap.urls);
		expect([...new Set(urls)], body).toEqual([url]);
	}
});

test("a line in brackets is a source only when something points to it", () => {
	const note = "[2024] Growth was 20% per https://a.com/x last year.";
	expect(plainText(note)).toContain("Growth was 20%");
	expect(plainText("It grew.[1]\n[1] Report https://a.com/x")).toBe(
		"It grew.\n",
	);
	expect(plainText("It grew.\n\nSources\n[1] Report https://a.com/x")).toBe(
		"It grew.\n\nSources\n",
	);
});

test("reads one line with the sources its draft lists", () => {
	const line = "“It grew a lot last year,” said Ann [1].";
	expect(readLine(line, `Old.\n\n[1]: https://a.com/x`)).toEqual({
		plain: "“It grew a lot last year,” said Ann .",
		cited: ["https://a.com/x"],
		quotations: ["It grew a lot last year"],
	});
});

test("finds quotations, not titles or irony", () => {
	const found = quotationsIn(
		'She said, “We grew faster than we planned,” and a "smart" man wrote "it was the best year we had".',
	);
	expect(found.map((q) => q.said)).toEqual([
		"We grew faster than we planned",
		"it was the best year we had",
	]);
	expect(isAttributed("As Ann told us, “…”")).toBe(true);
	expect(isAttributed("Ask yourself “what do I want to say?”")).toBe(false);
	expect(quotationsIn('A 6" pipe and an 8" pipe fit in here')).toEqual([]);
});

const page =
	"Intro. The company’s revenue grew by nearly forty percent last year, the CFO said. Nothing else changed much in the period.";
const on = (said: string) => {
	const found = compareQuotation(page, said);
	return found && [found.match, page.slice(found.start, found.end)];
};

test("a quotation is exact, different or not there", () => {
	expect(on("revenue grew by nearly forty percent last year")?.[0]).toBe(
		"exact",
	);
	expect(on("the company's revenue grew by nearly forty percent")?.[0]).toBe(
		"exact",
	);
	expect(on("The company’s revenue grew … last year")?.[0]).toBe("exact");
	expect(on("[Its] revenue grew by nearly forty percent")?.[0]).toBe("exact");
	expect(on("revenue grew by forty percent last year")).toEqual([
		"differs",
		"revenue grew by nearly forty percent last year",
	]);
	expect(on("Revenue doubled because customers loved the product")).toBeNull();
	expect(on("the best period for everyone in the industry")).toBeNull();
	// The parts are there, in the wrong order.
	expect(on("the CFO said … revenue grew")?.[0]).not.toBe("exact");
});

test("evidence can share fewer words with a quotation, not spread further", () => {
	const said = "Remote workers are thirteen percent more productive";
	const near = (text: string) => {
		const found = nearest(text, said, ALIKE_IN_EVIDENCE);
		return found && text.slice(found.start, found.end);
	};
	expect(
		near("A study: remote staff are thirteen percent more productive."),
	).toBe("remote staff are thirteen percent more productive");
	expect(
		near(
			"Remote teams, and the workers on them, are thirteen percent more likely to quit.",
		),
	).toBeNull();
});

test("a rewrite can't bring its own quotation", () => {
	expect(
		quotationsComeFrom("He said “revenue grew by nearly forty percent”.", [
			page,
		]),
	).toBe(true);
	expect(
		quotationsComeFrom("He said “revenue grew by exactly forty percent”.", [
			page,
		]),
	).toBe(false);
	expect(quotationsComeFrom("Revenue grew.", [])).toBe(true);
});

test("swaps the words and leaves the links", () => {
	expect(
		swap(
			"He said “it grew fast” ([A](https://a.com)).",
			"it grew fast",
			"it grew",
		),
	).toBe("He said “it grew” ([A](https://a.com)).");
	expect(swap("Nothing", "else", "x")).toBeNull();
});

test("takes the whole sentence around a quotation", () => {
	const plain = "One. “It grew fast. It did not stop,” she said. Two.";
	const [quotation] = quotationsIn(plain);
	if (!quotation) throw new Error("no quotation");
	const { start, end } = sentencesAround(plain, quotation);
	expect(plain.slice(start, end)).toBe(
		"“It grew fast. It did not stop,” she said.",
	);
});

test("every word of a long draft is in one part", () => {
	const plain = Array.from(
		{ length: 60 },
		(_, n) => `Paragraph ${n} says a thing. And another.`,
	).join("\n");
	const parts = partsOf(plain, 500);
	expect(parts.map((part) => part.text).join("")).toBe(plain);
	expect(parts.length).toBeGreaterThan(4);
	for (const part of parts)
		expect(part.text.trim()).toMatch(/^Paragraph .*\.$/s);
	expect(partsOf("", 500)).toEqual([]);

	// A transcript has no line breaks, and some have no full stops either.
	const spoken = "It grew by 20 percent over all of that year. ".repeat(40);
	const cut = partsOf(spoken, 500).map((part) => part.text);
	expect(cut.join("")).toBe(spoken);
	for (const text of cut) expect(text.trim()).toMatch(/^It .*year\.$/s);
	const words = partsOf("word ".repeat(400), 501).map((part) => part.text);
	expect(words.join("").match(/\S+/g)).toEqual(
		words.flatMap((text) => text.match(/\S+/g)),
	);
});

test("finds a sentence copied with a slip, and no other", () => {
	const plain =
		"Shorts passed 200 billion daily views in June. Then nothing happened.";
	const find = sentenceFinder(plain);
	const span = find("Shorts passed 200 billion views daily in June.");
	expect(span && plain.slice(span.start, span.end)).toBe(
		"Shorts passed 200 billion daily views in June.",
	);
	expect(find("Television lost 30 million viewers in May.")).toBeNull();
});
