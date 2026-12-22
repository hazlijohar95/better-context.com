import { expect, test } from "vitest";
import type { Citable } from "../convex/lib/cite";
import { postText, refused, roomLeft } from "../convex/lib/post";

const source = (more: Partial<Citable>): Citable => ({
	text: "Words.",
	publisher: "US Press <Center>",
	url: "https://www.press.example.com/a",
	date: { value: "2005-02-02", kind: "published", from: "page" },
	retrievedAt: 0,
	pasted: false,
	...more,
});
const { date: _, ...undated } = source({ url: "https://b.org/x" });
const quotes = [
	source({}),
	source({ text: "Other words, same page." }),
	undated,
];

test("lists each page once, with links where they can be opened", () => {
	expect(postText(" My video. \n", quotes, "youtube")).toBe(
		[
			"My video.",
			"",
			"Sources",
			"US Press Center (2005): https://www.press.example.com/a",
			"US Press Center: https://b.org/x",
		].join("\n"),
	);
	expect(postText("", quotes, "tiktok")).toBe(
		"Sources: press.example.com (2005), b.org",
	);
	expect(postText("Only this.", [], "instagram")).toBe("Only this.");
});

test("counts what each place counts", () => {
	expect(roomLeft("é", "youtube")).toBe(4_998);
	expect(roomLeft("é", "tiktok")).toBe(2_199);
	expect(roomLeft("a".repeat(2_201), "instagram")).toBe(-1);
	expect(refused("a < b > c <", "youtube")).toEqual(["<", ">"]);
	expect(refused("a < b", "tiktok")).toEqual([]);
});
