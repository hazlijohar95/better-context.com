import { describe, expect, it } from "vitest";
import type { Citable } from "../convex/lib/cite";
import { type Clip, clipOf, figuresIn } from "../convex/lib/clip";
import { problemsIn, scenesOf } from "../convex/lib/scenes";

const quote = (text: string, more: Partial<Citable> = {}): Citable => ({
	text,
	publisher: "Example Wire",
	retrievedAt: Date.UTC(2026, 11, 22),
	pasted: false,
	...more,
});

const scenesFor = (quotes: readonly Citable[]) =>
	scenesOf(clipOf(quotes), quotes);

const markedIn = (text: string) => {
	const [scene] = scenesFor([quote(text)]);
	if (scene?.kind !== "quote") throw new Error("Expected a quote");
	return {
		figure: scene.figure,
		marked: text.slice(scene.marked.start, scene.marked.end),
	};
};

describe("the clip we make", () => {
	it("shows the number large, with what it counts", () => {
		expect(markedIn("It averages over 70 billion daily views!")).toEqual({
			figure: { short: "70B", counts: "daily views" },
			marked: "70 billion daily views",
		});
	});

	it("leaves out what follows a number unless it ends the phrase", () => {
		expect(markedIn("Of AI users, 68 percent already use skill files")).toEqual(
			{
				figure: { short: "68%" },
				marked: "68 percent",
			},
		);
		expect(markedIn("It rose to $4.2 billion in cash.")).toEqual({
			figure: { short: "$4.2B" },
			marked: "$4.2 billion",
		});
	});

	it("introduces a publisher once, until another one speaks", () => {
		const scenes = scenesFor([
			quote("One"),
			quote("Two"),
			quote("Three", { publisher: "Another" }),
		]);
		expect(scenes.map((one) => one.kind === "quote" && one.opens)).toEqual([
			true,
			false,
			true,
		]);
	});

	it("marks every word when there is no number", () => {
		const text = "Views count each time a Short starts to play.";
		expect(markedIn(text)).toEqual({ figure: undefined, marked: text });
	});

	it("shows a caveat that quotes share once, after the last of them", () => {
		const caveat = "The two were counted differently.";
		const scenes = scenesFor([
			quote("One", { caveat }),
			quote("Two", { caveat }),
			quote("Three"),
		]);
		expect(
			scenes.map((scene) => (scene.kind === "compare" ? null : scene.text)),
		).toEqual(["One", "Two", caveat, "Three"]);
	});

	it("says when a quote wasn't matched to the page", () => {
		const [scene] = scenesFor([quote("Words", { pasted: true })]);
		expect(scene).toMatchObject({ origin: "Not matched to the live page" });
	});
});

describe("a clip made by someone else", () => {
	const quotes = [
		quote("Shorts gets 70 billion daily views", { caveat: "Counted anew." }),
		quote("Revenue rose to $4.2 billion in cash."),
	];
	const made = clipOf(quotes);
	const [first, caveat, second] = made.beats;
	if (!first || !caveat || !second) throw new Error("Expected three scenes");
	const problems = (...beats: Clip["beats"]) =>
		problemsIn({ ...made, beats }, quotes);

	it("survives being kept as JSON", () => {
		expect(JSON.parse(JSON.stringify(made))).toEqual(made);
	});

	it("can change the order, and leave a quote out", () => {
		expect(problems(second, first, caveat)).toEqual([]);
		expect(problems(second)).toEqual([]);
	});

	it("can't drop a caveat, or move it away from its quote", () => {
		const missing = "The caveat “Counted anew.” isn't shown after its quote.";
		expect(problems(first, second)).toEqual([missing]);
		expect(problems(caveat, first)).toEqual([
			"Scene 1 is a caveat, but not right after its quote.",
			missing,
		]);
		expect(problems(first, second, caveat)).toEqual([
			"Scene 3 is a caveat, but not right after its quote.",
			missing,
		]);
		// Shown again later, it needs its caveat again.
		expect(problems(first, caveat, first)).toEqual([missing]);
	});

	it("can't cut a number short", () => {
		const text = quotes[1]?.text ?? "";
		const start = text.indexOf("$4.2");
		const mark = { start: 0, end: 7 };
		const shown = (end: number) =>
			problems({ kind: "quote", quote: 1, figure: { start, end }, mark });
		expect(shown(start + "$4.2 billion".length)).toEqual([]);
		expect(shown(start + "$4.2".length)).toEqual([
			"Scene 1 shows a number that isn't a whole amount in its quote.",
		]);
	});

	it("can't point outside its quotes", () => {
		expect(problems()).toEqual(["It has no scenes."]);
		expect(
			problems({ kind: "quote", quote: 9, mark: { start: 0, end: 1 } }),
		).toEqual(["Scene 1 shows a quote that isn't there."]);
		expect(
			problems({ kind: "quote", quote: 1, mark: { start: 5, end: 900 } }),
		).toEqual(["Scene 1 highlights words that aren't in its quote."]);
	});

	it("isn't turned into scenes when it breaks a rule", () => {
		expect(() => scenesOf({ ...made, beats: [first] }, quotes)).toThrow(
			"Counted anew.",
		);
	});
});

describe("a comparison", () => {
	const then = quote("We counted 70 billion daily views.");
	const now = quote("There are 200 billion daily views!", {
		publisher: "Another",
	});
	const compare = (one: Citable, two: Citable) => {
		const quotes = [one, two];
		const figureAt = (index: number) => {
			const [figure] = figuresIn(quotes[index]?.text ?? "");
			if (!figure) throw new Error("Expected a number");
			return { quote: index, figure };
		};
		const beats: Clip["beats"] = [
			{ kind: "compare", sides: [figureAt(0), figureAt(1)] },
		];
		return { quotes, clip: { look: "poster", beats } satisfies Clip };
	};
	const problems = (one: Citable, two: Citable) => {
		const { clip, quotes } = compare(one, two);
		return problemsIn(clip, quotes);
	};
	it("needs the caveats of both", () => {
		expect(
			problems({ ...then, caveat: "One." }, { ...now, caveat: "Two." }),
		).toEqual([
			"The caveat “One.” isn't shown after its quote.",
			"The caveat “Two.” isn't shown after its quote.",
		]);
	});

	it("is only of amounts of the same thing", () => {
		const different = ["Scene 1 compares amounts of different things."];
		expect(problems(then, now)).toEqual([]);
		expect(problems(then, quote("It rose to $4.2 billion."))).toEqual(
			different,
		);
		expect(problems(then, quote("It fell to 12%."))).toEqual(different);
		expect(problems(then, quote("It has 2 billion monthly users."))).toEqual(
			different,
		);
	});
});

describe("a page", () => {
	const beats: Clip["beats"] = [
		{ kind: "article", quote: 0, mark: { start: 0, end: 5 } },
	];
	const clip: Clip = { look: "editorial", beats };

	it("is only shown when we have it", () => {
		expect(problemsIn(clip, [quote("These words")])).toEqual([
			"Scene 1 shows a page, but only the quote is at hand.",
		]);
	});

	it("is cut at whole words, and says where", () => {
		const around = { before: "word ".repeat(400), after: " End." };
		const [scene] = scenesOf(clip, [{ ...quote("These words"), around }]);
		if (scene?.kind !== "article") throw new Error("Expected a page");
		expect(scene.before).toMatch(/^… word word .* word $/);
		expect(scene.after).toBe(" End.");
	});
});
