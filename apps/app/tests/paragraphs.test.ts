import { expect, test } from "vitest";
import { paragraphs } from "../src/lib/paragraphs";

test("keeps every character but the line breaks, and empty lines", () => {
	const text = "One. Two.\n\nThree.";
	const cut = paragraphs(text, [
		{ start: 0, end: 5 },
		{ start: 5, end: 9, placed: "two" },
		{ start: 9, end: text.length },
	]);
	expect(
		cut.map(({ parts }) =>
			parts.map(({ start, end }) => text.slice(start, end)),
		),
	).toEqual([["One. ", "Two."], [], ["Three."]]);
	expect(cut.map(({ closes }) => closes)).toEqual([["two"], [], []]);
});

test("a claim over two lines is in both, and ends in the last", () => {
	const cut = paragraphs("ab\ncd", [{ start: 1, end: 4, placed: "claim" }]);
	expect(cut.map(({ parts }) => parts)).toEqual([
		[{ start: 1, end: 2, placed: "claim" }],
		[{ start: 3, end: 4, placed: "claim" }],
	]);
	expect(cut.map(({ closes }) => closes)).toEqual([[], ["claim"]]);
});
