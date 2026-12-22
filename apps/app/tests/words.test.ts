import { describe, expect, test } from "vitest";
import { compare, countWords, cutRange, speakingTime } from "../src/lib/words";

describe("cutting a line", () => {
	test.each([
		["from the middle", "One. [Two.] Three.", "One. Three."],
		["from the start", "[One.] Two.", "Two."],
		["from the end", "One. [Two.]", "One."],
		["before a break", "One. [Two.]\n\nThree.", "One.\n\nThree."],
		["after a break", "One.\n\n[Two.] Three.", "One.\n\nThree."],
		["a whole paragraph", "One.\n\n[Two.]\n\nThree.", "One.\n\nThree."],
		["the last paragraph", "One.\n\n[Two.]\n", "One."],
		["the first paragraph", "[One.]\n\nTwo.", "Two."],
		["everything", "[One.]", ""],
		["inside a sentence", "And [two is 2], see?", "And , see?"],
	])("%s", (_, marked, after) => {
		const start = marked.indexOf("[");
		const end = marked.indexOf("]") - 1;
		const text = marked.replace(/[[\]]/g, "");
		const cut = cutRange(text, { start, end });
		expect(text.slice(0, cut.start) + text.slice(cut.end)).toBe(after);
	});
});

const marked = (pieces: { text: string; changed: boolean }[] | undefined) =>
	pieces?.map((p) => (p.changed ? `[${p.text}]` : p.text)).join("");

test("marks what differs between two wordings", () => {
	const prime = compare(
		"Amazon launched Prime in 2005 for $99 a year.",
		"Amazon launched Prime in 2005 for $79 a year; the price went up to $99 in 2014.",
	);
	expect(marked(prime?.from)).toBe(
		"Amazon launched Prime in 2005 for [$99] a year.",
	);
	expect(marked(prime?.to)).toBe(
		"Amazon launched Prime in 2005 for [$79] a year[; the price went up to $99 in 2014].",
	);
	const threads = compare(
		"Threads hit 100 million users within five days.",
		"Threads hit 100 million sign-ups within five days.",
	);
	expect(marked(threads?.to)).toBe(
		"Threads hit 100 million [sign-ups] within five days.",
	);
	const joined = threads?.to.map((piece) => piece.text).join("");
	expect(joined).toBe("Threads hit 100 million sign-ups within five days.");
});

test("doesn’t mark a line that was written anew", () => {
	expect(compare("Coffee stunts your growth.", "No study found that.")).toBe(
		null,
	);
});

test("counts words and the time to say them", () => {
	expect(countWords("  ")).toBe(0);
	expect(countWords("One two\n\nthree")).toBe(3);
	expect(speakingTime(5)).toBe("2 s");
	expect(speakingTime(150)).toBe("1 min");
	expect(speakingTime(200)).toBe("1 min 20 s");
});
