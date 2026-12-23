import type { Citable } from "./cite";

/** The looks a clip can have. apps/app/src/clip/looks draws them. */
export const LOOK_NAMES = [
	"editorial",
	"poster",
	"broadcast",
	"minimal",
	"terminal",
] as const;
export type LookName = (typeof LOOK_NAMES)[number];

/**
 * A clip as data: what is shown, in what order, and in which look. It is plain
 * JSON, so it can be edited, kept, or proposed by a model.
 *
 * It has no words of its own. Like a quote, which is a position in a page, all
 * it can hold is a position in a quote. `scenesOf` turns it into words, and
 * refuses one that breaks a rule.
 */
export type Clip = {
	look: LookName;
	/** Leaves out the colour, logo and name of whoever makes it. */
	unsigned?: true;
	beats: readonly Beat[];
};

/** `quote` is always its place among the quotes the clip is made from. */
export type Beat =
	| {
			kind: "quote";
			quote: number;
			/** The amount to show large, when there is one. */
			figure?: Span;
			/** What the highlighter covers. */
			mark: Span;
	  }
	/** The quote where it stands on its page. */
	| { kind: "article"; quote: number; mark: Span }
	/** Two amounts of the same thing. */
	| { kind: "compare"; sides: readonly [Compared, Compared] }
	/** What the quote needs said, right after a scene that shows it. */
	| { kind: "caveat"; quote: number };

export type Compared = { quote: number; figure: Span };

/** A quote, with the page's text on either side of it when we have that. */
export type Quote = Citable & { around?: { before: string; after: string } };

/** Of whoever signs a clip. It is small, and mustn't become a headline. */
export const LONGEST_NAME = 40;

/** How many a model is given to choose from. */
export const MOST_QUOTES = 20;

/** A part of a quote's text. */
export type Span = { start: number; end: number };

/** The clip we make when nobody has asked for anything else. */
export function clipOf(quotes: readonly Citable[]): Clip {
	const beats = quotes.map(({ text }, index): Shown => {
		const figure = figuresIn(text)[0];
		// One too long to show large isn't passed over for a later one, which
		// would matter less.
		const shown = figure && fitsLarge(figure) ? figure : undefined;
		return {
			kind: "quote",
			quote: index,
			...(shown ? { figure: shown } : {}),
			mark: shown
				? { start: shown.start, end: countedIn(text, shown).end }
				: { start: 0, end: text.length },
		};
	});
	return { look: "editorial", beats: withCaveats(beats, quotes) };
}

/** The scenes that someone chose. */
export const chosenIn = ({ beats }: Clip): Shown[] =>
	beats.filter((beat) => beat.kind !== "caveat");

/** The clip with other scenes, and the caveats those need. */
export const withScenes = (
	clip: Clip,
	scenes: readonly Shown[],
	quotes: readonly Citable[],
): Clip => ({ ...clip, beats: withCaveats(scenes, quotes) });

/** A scene of the same quotes at other places. Null when one isn't among them. */
export function moved(
	beat: Shown,
	to: (quote: number) => number | undefined,
): Shown | null {
	if (beat.kind !== "compare") {
		const quote = to(beat.quote);
		return quote === undefined ? null : { ...beat, quote };
	}
	const [one, two] = beat.sides;
	const [first, second] = [to(one.quote), to(two.quote)];
	if (first === undefined || second === undefined) return null;
	return {
		kind: "compare",
		sides: [
			{ ...one, quote: first },
			{ ...two, quote: second },
		],
	};
}

/** Every scene but a caveat, which is never anyone's choice. */
export type Shown = Exclude<Beat, { kind: "caveat" }>;

export const shownIn = (beat: Shown): number[] =>
	beat.kind === "compare" ? beat.sides.map((side) => side.quote) : [beat.quote];

/**
 * Adds what the quotes need said. A caveat several scenes share is shown once,
 * after the last of them.
 */
export function withCaveats(
	beats: readonly Shown[],
	quotes: readonly Citable[],
): Beat[] {
	const caveatOf = (quote: number) => quotes[quote]?.caveat;
	return beats.flatMap((beat, index): Beat[] => {
		const later = new Set(
			beats
				.slice(index + 1)
				.flatMap(shownIn)
				.map(caveatOf),
		);
		const owed = new Map<string, number>();
		for (const quote of shownIn(beat)) {
			const caveat = caveatOf(quote);
			if (caveat !== undefined && !later.has(caveat)) owed.set(caveat, quote);
		}
		return [
			beat,
			...[...owed.values()].map((quote) => ({
				kind: "caveat" as const,
				quote,
			})),
		];
	});
}

const FIGURE =
	/[$€£¥]\s?\d[\d,.]*\d?(?:\s?(?:thousand|million|billion|trillion|[KMBT]\b))?|\d[\d,.]*\d?\s?(?:%|percent\b|thousand\b|million\b|billion\b|trillion\b|[KMBT]\b)|\d{1,3}(?:,\d{3})+/gi;

/** Every amount in the text, whole: "$4.2 billion", never "$4.2". */
export const figuresIn = (text: string): Span[] =>
	[...text.matchAll(FIGURE)].map(({ index, 0: match }) => ({
		start: index,
		end: index + match.length,
	}));

export const fitsLarge = ({ start, end }: Span): boolean => end - start <= 14;

/** Up to three words that end the phrase, such as "daily views". */
const COUNTS =
	/^\s+(?!(?:a|an|and|as|at|by|for|from|in|is|of|on|or|than|that|the|to|was|were|with)\s)((?:[\p{L}’'-]+ ){0,2}[\p{L}’'-]+)(?=[.,;:!?]|$)/iu;

/** What an amount counts, if the quote says so right after it, and where that ends. */
export function countedIn(
	text: string,
	{ end }: Span,
): { counts?: string; end: number } {
	const [all, counts] = text.slice(end).match(COUNTS) ?? [];
	return all && counts ? { counts, end: end + all.length } : { end };
}
