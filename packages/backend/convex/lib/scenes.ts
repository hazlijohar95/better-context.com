import { type Citable, formatDate, formatDay } from "./cite";
import {
	type Clip,
	type Compared,
	countedIn,
	figuresIn,
	fitsLarge,
	type Quote,
	type Shown,
	type Span,
	shownIn,
} from "./clip";

/**
 * A clip with its words filled in, ready to be drawn. They come from quotes and
 * nothing else: no wording of ours, no figure that isn't in a quote, and a
 * scene for every caveat. For the clip `clipOf` makes, that last rule is proved
 * in packages/backend/proofs/check.dfy; change them together. For any other
 * clip, `problemsIn` checks it.
 *
 * "70 billion" is shown large as "70B". Its own words are always on screen with
 * it.
 */
export type Scene = QuoteScene | ArticleScene | CompareScene | CaveatScene;

/** Words, and whose they are. */
export type Said = {
	text: string;
	publisher: string;
	/** The site it is from, such as "nasa.gov". */
	site?: string;
	/** When it was published, or when we read it. */
	when: string;
	/** Where it is from, and whether we could match it to the page. */
	origin: string;
	title?: string;
};

/** The number to show large, and the words that say what it counts. */
export type Figure = { short: string; counts?: string };

export type QuoteScene = Said & {
	kind: "quote";
	/** The first quote in a row from this publisher, which introduces them. */
	opens: boolean;
	figure?: Figure;
	marked: Span;
	/** How long it takes to read. */
	seconds: number;
};

export type ArticleScene = Said & {
	kind: "article";
	/** The page's text on either side. */
	before: string;
	after: string;
	marked: Span;
	seconds: number;
};

export type Side = Said & { figure: Figure; marked: Span };

/**
 * Nothing says how large one amount is next to the other. They may have been
 * counted differently, and we can't always tell.
 */
export type CompareScene = {
	kind: "compare";
	sides: readonly [Side, Side];
	seconds: number;
};

export type CaveatScene = {
	kind: "caveat";
	text: string;
	/** Whose quote it is about. */
	publisher: string;
	seconds: number;
};

/** Everyone whose words the scene shows. */
export const saidIn = (
	scene: Scene,
): readonly Pick<Said, "publisher" | "site">[] =>
	scene.kind === "compare" ? scene.sides : [scene];

/** Throws `BadClip` when the clip breaks a rule. */
export function scenesOf(clip: Clip, quotes: readonly Quote[]): Scene[] {
	const problems = problemsIn(clip, quotes);
	if (problems.length > 0) throw new BadClip(problems);
	const at = (index: number): Quote => {
		const quote = quotes[index];
		if (!quote) throw new Error("Unreachable: problemsIn found every quote");
		return quote;
	};
	let shown: string[] = [];
	return clip.beats.map((beat): Scene => {
		switch (beat.kind) {
			case "quote": {
				const quote = at(beat.quote);
				const opens = !shown.includes(quote.publisher);
				shown = [quote.publisher];
				return {
					kind: "quote",
					...saidOf(quote),
					opens,
					...(beat.figure ? { figure: figureOf(quote.text, beat.figure) } : {}),
					marked: beat.mark,
					seconds: readingTime(quote.text),
				};
			}
			case "article": {
				const quote = at(beat.quote);
				shown = [quote.publisher];
				return {
					kind: "article",
					...saidOf(quote),
					before: tail(quote.around?.before ?? ""),
					after: head(quote.around?.after ?? ""),
					marked: beat.mark,
					// Time to see the page before the words.
					seconds: readingTime(quote.text) + 2,
				};
			}
			case "compare": {
				const [one, two] = beat.sides;
				const sides = [
					sideOf(at(one.quote), one),
					sideOf(at(two.quote), two),
				] as const;
				shown = sides.map((side) => side.publisher);
				return {
					kind: "compare",
					sides,
					seconds: readingTime(`${sides[0].text} ${sides[1].text}`) + 0.5,
				};
			}
			default: {
				const { caveat: text = "", publisher } = at(beat.quote);
				return { kind: "caveat", text, publisher, seconds: readingTime(text) };
			}
		}
	});
}

export class BadClip extends Error {
	constructor(readonly problems: readonly string[]) {
		super(`The clip can't be made. ${problems.join(" ")}`);
	}
}

/** Every rule the clip breaks, in words its maker can act on. */
export function problemsIn(
	{ beats }: Clip,
	quotes: readonly Quote[],
): string[] {
	const problems: string[] = [];
	if (beats.length === 0) problems.push("It has no scenes.");
	/** Caveats of quotes shown so far that are still to be shown. */
	const owed = new Set<string>();
	/** What the last scene that wasn't a caveat shows. */
	let shown: number[] = [];
	for (const [index, beat] of beats.entries()) {
		const wrong = (what: string) => problems.push(`Scene ${index + 1} ${what}`);
		if (beat.kind === "caveat") {
			const caveat = quotes[beat.quote]?.caveat;
			if (caveat === undefined || !shown.includes(beat.quote)) {
				wrong("is a caveat, but not right after its quote.");
			} else owed.delete(caveat);
			continue;
		}
		shown = shownIn(beat);
		const found = shown.flatMap((at) => quotes[at] ?? []);
		if (found.length < shown.length) {
			wrong("shows a quote that isn't there.");
			continue;
		}
		for (const { caveat } of found) if (caveat !== undefined) owed.add(caveat);
		for (const what of problemsWith(beat, found)) wrong(what);
	}
	for (const caveat of owed) {
		problems.push(`The caveat “${caveat}” isn't shown after its quote.`);
	}
	return problems;
}

/** Longer than this can't be read beside another. */
const COMPARED = 200;

function problemsWith(beat: Shown, [quote, other]: readonly Quote[]): string[] {
	if (!quote) return [];
	const problems: string[] = [];
	if (beat.kind !== "compare" && !isIn(quote.text, beat.mark)) {
		problems.push("highlights words that aren't in its quote.");
	}
	if (beat.kind === "article" && !quote.around) {
		problems.push("shows a page, but only the quote is at hand.");
	}
	const NOT_WHOLE = "shows a number that isn't a whole amount in its quote.";
	if (
		beat.kind === "quote" &&
		beat.figure &&
		!isAmount(quote.text, beat.figure)
	) {
		problems.push(NOT_WHOLE);
	}
	if (beat.kind === "compare" && other) {
		const [one, two] = beat.sides;
		if (one.quote === two.quote) {
			problems.push("compares a quote with itself.");
		}
		if (quote.text.length > COMPARED || other.text.length > COMPARED) {
			problems.push(
				`compares a quote of more than ${COMPARED} characters, too long to read beside another.`,
			);
		}
		if (
			!isAmount(quote.text, one.figure) ||
			!isAmount(other.text, two.figure)
		) {
			problems.push(NOT_WHOLE);
		} else if (!isAlike([quote.text, one.figure], [other.text, two.figure])) {
			problems.push("compares amounts of different things.");
		}
	}
	return problems;
}

/** The amounts that can be shown large. */
export const amountsIn = (text: string): Span[] =>
	figuresIn(text).filter(fitsLarge);

/** Every two amounts that may stand side by side. */
export function comparableIn(quotes: readonly Quote[]): [Compared, Compared][] {
	const all = quotes.flatMap(({ text }, quote) =>
		amountsIn(text).map((figure): Compared => ({ quote, figure })),
	);
	return all.flatMap((one, index) =>
		all.slice(index + 1).flatMap((two): [Compared, Compared][] => {
			const sides = [one, two] as const;
			const found = sides.flatMap(({ quote }) => quotes[quote] ?? []);
			return problemsWith({ kind: "compare", sides }, found).length === 0
				? [[one, two]]
				: [];
		}),
	);
}

const isAmount = (text: string, figure: Span): boolean =>
	figuresIn(text).some(
		(one) =>
			one.start === figure.start && one.end === figure.end && fitsLarge(one),
	);

/** Dollars with dollars, shares with shares, and nothing said to differ. */
function isAlike(...amounts: readonly [string, Span][]): boolean {
	const [one, two] = amounts.map(([text, figure]) => {
		const words = text.slice(figure.start, figure.end);
		return {
			unit:
				words.match(/^[$€£¥]/)?.[0] ?? (/%|percent/i.test(words) ? "%" : ""),
			counts: countedIn(text, figure).counts?.toLowerCase(),
		};
	});
	if (!one || !two || one.unit !== two.unit) return false;
	return !one.counts || !two.counts || one.counts === two.counts;
}

const isIn = (text: string, { start, end }: Span): boolean =>
	Number.isInteger(start) &&
	Number.isInteger(end) &&
	start >= 0 &&
	start < end &&
	end <= text.length;

export const siteOf = (quote: Citable): string | undefined =>
	quote.url ? new URL(quote.url).hostname.replace(/^www\./, "") : undefined;

function saidOf(quote: Quote): Said {
	const site = siteOf(quote);
	return {
		text: quote.text,
		publisher: quote.publisher,
		when: quote.date
			? formatDate(quote.date)
			: `Read ${formatDay(quote.retrievedAt)}`,
		origin: [
			...(site ? [site] : []),
			...(quote.pasted ? ["Not matched to the live page"] : []),
		].join(" · "),
		...(site ? { site } : {}),
		...(quote.title ? { title: quote.title } : {}),
	};
}

function sideOf(quote: Quote, { figure }: Compared): Side {
	return {
		...saidOf(quote),
		figure: figureOf(quote.text, figure),
		marked: { start: figure.start, end: countedIn(quote.text, figure).end },
	};
}

/** How much of the page is shown on each side of a quote. */
export const NEARBY = 900;

/** The end of a text, from a whole word. */
const tail = (text: string): string =>
	text.length <= NEARBY
		? text
		: `… ${text.slice(-NEARBY).replace(/^\S*\s+/, "")}`;

const head = (text: string): string =>
	text.length <= NEARBY
		? text
		: `${text.slice(0, NEARBY).replace(/\s+\S*$/, "")} …`;

const UNIT = /\s*(thousand|million|billion|trillion|percent)$/i;
const SHORT: Record<string, string> = {
	thousand: "K",
	million: "M",
	billion: "B",
	trillion: "T",
	percent: "%",
};

const shortened = (words: string): string =>
	words.replace(UNIT, (_, unit: string) => SHORT[unit.toLowerCase()] ?? unit);

function figureOf(text: string, figure: Span): Figure {
	const short = shortened(text.slice(figure.start, figure.end));
	const { counts } = countedIn(text, figure);
	return { short, ...(counts ? { counts } : {}) };
}

/** Three words a second, plus a moment to arrive. */
function readingTime(text: string): number {
	return Math.max(3.5, 1.5 + text.trim().split(/\s+/).length / 3);
}
