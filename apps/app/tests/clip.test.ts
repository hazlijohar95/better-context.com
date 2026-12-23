import type { Quote, Shown } from "@better-context/backend/lib/clip";
import { LOOK_NAMES, withScenes } from "@better-context/backend/lib/clip";
import { problemsIn } from "@better-context/backend/lib/scenes";
import { describe, expect, it } from "vitest";
import { brightness, darkened, lightened } from "../src/clip/color";
import {
	movedClip,
	placesToSend,
	plainOf,
	reordered,
	restored,
	sceneOf,
} from "../src/clip/edit";
import { linesOf } from "../src/clip/text";

describe("linesOf", () => {
	it("follows words over a line break", () => {
		const text = "rose to $4.2 billion in all";
		const lines = ["rose to $4.2", "billion in all"];
		expect(linesOf(text, lines, 8, 20)).toEqual([
			{ line: 0, from: 8, to: 12 },
			{ line: 1, from: 0, to: 7 },
		]);
	});

	it("isn't put off by extra spaces, or a word too long for its line", () => {
		const text = "see  example.org/page now";
		const lines = ["see", "example.o", "rg/page now"];
		expect(linesOf(text, lines, 5, 21)).toEqual([
			{ line: 1, from: 0, to: 9 },
			{ line: 2, from: 0, to: 7 },
		]);
	});
});

describe("editing a clip", () => {
	const quote = (text: string, caveat?: string): Quote => ({
		text,
		publisher: "Example Wire",
		retrievedAt: 0,
		pasted: false,
		...(caveat ? { caveat } : {}),
	});
	const quotes = [
		quote("Costs rose 120%.", "Only in one town."),
		quote("Sales fell 40%."),
		quote("Nobody knows why."),
	];
	const plain = plainOf(quotes);

	it("starts with a few quotes when there are many", () => {
		expect(plainOf(Array(7).fill(quotes[1])).beats).toHaveLength(3);
		expect(plainOf(Array(6).fill(quotes[1])).beats).toHaveLength(6);
	});

	it("says a thing once when one quote holds another", () => {
		const short = quote("Costs rose 120%");
		const long = quote("Costs rose 120%, and nobody knows why.");
		expect(plainOf([long, short]).beats).toMatchObject([{ quote: 1 }]);
		// Another publisher's word is worth having, and a caveat isn't lost.
		const other = { ...long, publisher: "Other Wire" };
		expect(plainOf([other, short]).beats).toHaveLength(2);
		const doubted = { ...long, caveat: "Only in one town." };
		expect(plainOf([doubted, short]).beats).toHaveLength(3);
	});

	it("keeps a caveat behind its quote wherever that goes", () => {
		const scenes = [0, 1].map((at) => sceneOf(quotes, at));
		const clip = withScenes(plain, reordered(scenes, 0, 1), quotes);
		expect(clip.beats.map(({ kind }) => kind)).toEqual([
			"quote",
			"quote",
			"caveat",
		]);
		expect(problemsIn(clip, quotes)).toEqual([]);
	});

	it("opens as it was left, on the quotes there are now", () => {
		const left = {
			clip: { ...plain, look: "minimal" as const },
			quoteIds: "abc",
		};
		const saved = { ...left, quoteIds: [...left.quoteIds] };
		const [one, two, three] = quotes;
		if (!one || !two || !three) throw new Error("Unreachable");
		// The second is gone, a new one is first, and the third has a caveat now.
		const now = [quote("New."), { ...three, caveat: "Since found out." }, one];
		const clip = restored(saved, ["n", "c", "a"], now);
		expect(clip?.look).toBe("minimal");
		expect(clip?.beats).toMatchObject([
			{ kind: "quote", quote: 2 },
			{ kind: "caveat", quote: 2 },
			{ kind: "quote", quote: 1 },
			{ kind: "caveat", quote: 1 },
		]);
		expect(restored(saved, ["x"], [quote("Other.")])).toBeNull();
	});

	it("drops a scene whose page can't be had any more", () => {
		const page: Shown = {
			kind: "article",
			quote: 1,
			mark: { start: 0, end: 5 },
		};
		const clip = { look: "poster" as const, beats: [page] };
		expect(
			restored({ clip, quoteIds: ["a", "b"] }, ["a", "b"], quotes),
		).toBeNull();
	});

	it("sends a model what is in the clip first, and finds its way back", () => {
		const clip = withScenes(plain, [sceneOf(quotes, 2)], quotes);
		const places = placesToSend(clip, quotes.length);
		expect(places).toEqual([2, 0, 1]);
		const sent = movedClip(
			clip,
			(places ?? []).flatMap((at) => quotes[at] ?? []),
			(at) => places?.indexOf(at),
		);
		expect(sent.beats).toMatchObject([{ quote: 0 }]);
		expect(movedClip(sent, quotes, (at) => places?.[at])).toEqual(clip);
	});
});

describe("a brand's colour", () => {
	it("can be read on, whatever it is", () => {
		for (const color of [
			"#000000",
			"#0000ff",
			"#7a2ff0",
			"#ffe232",
			"#ffffff",
		]) {
			expect(brightness(lightened(color, 0.42))).toBeGreaterThanOrEqual(0.42);
			expect(brightness(darkened(color, 0.3))).toBeLessThanOrEqual(0.3);
		}
		expect(lightened("#ffe232", 0.42)).toBe("rgb(255, 226, 50)");
	});
});

// Every page imports the looks, also on the server, where there is no document.
it("loads every look where there is no browser", async () => {
	expect(typeof document).toBe("undefined");
	const { LOOKS } = await import("../src/clip/looks");
	expect(Object.keys(LOOKS)).toHaveLength(LOOK_NAMES.length);
});
