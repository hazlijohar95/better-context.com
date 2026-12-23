import type {
	CaveatScene,
	CompareScene,
	QuoteScene,
	Side,
} from "@better-context/backend/lib/scenes";
import {
	type Block,
	type Context,
	fitLine,
	fitText,
	type Part,
	partsOf,
	turnOf,
	widest,
} from "./text";
import { TALL } from "./words";

// Finds sizes at which everything a scene says is on screen and can be read.

/** How words are set. */
export type Type = {
	font: string;
	tracking?: number;
	leading?: number;
	balance?: boolean;
};

export const sized = (
	ctx: Context,
	text: string,
	{ font, ...spacing }: Type,
	width: number,
	height: number,
	largest: number,
	smallest: number,
): Block => fitText(ctx, text, font, width, height, largest, smallest, spacing);

/** Layouts are worked out once for a scene, not for every frame. */
export function once<Key extends object, Made>(
	make: (ctx: Context, key: Key) => Made,
): (ctx: Context, key: Key) => Made {
	const known = new WeakMap<Key, { made: Made }>();
	return (ctx, key) => {
		const found = known.get(key) ?? { made: make(ctx, key) };
		known.set(key, found);
		return found.made;
	};
}

type Words = { text: string; words: Block; marks: Part[]; rest: Part[] };

/** The quote in its quote marks, in two parts: what is marked, and the rest. */
function wordsOf(
	ctx: Context,
	{ text: said, marked }: Pick<Side, "text" | "marked">,
	set: (text: string) => Block,
): Words {
	const text = `“${said}”`;
	const words = set(text);
	const part = (start: number, end: number) =>
		partsOf(ctx, text, words, { start, end });
	const [from, to] = [marked.start + 1, marked.end + 1];
	return {
		text,
		words,
		marks: part(from, to),
		rest: [...part(0, from), ...part(to, text.length)],
	};
}

export type QuoteFit = Words & {
	figure: Block | null;
	counts: Block | null;
	/** The top of what it counts, and of the words, under the top of it all. */
	countsAt: number;
	wordsAt: number;
	height: number;
};

/** The number as large as leaves the words readable, or no number. */
export function fitQuote(
	ctx: Context,
	scene: QuoteScene,
	{
		figure: figureType,
		counts: countsType,
		words: wordsType,
		width,
		room,
		sizes,
		countsSize,
		gaps,
		alone,
		beside,
		smallest,
	}: {
		figure: Type;
		counts: Type;
		words: Type;
		width: number;
		room: number;
		/** For the number, largest first. */
		sizes: readonly number[];
		countsSize: number;
		/** Under the number, and over the words. */
		gaps: readonly [number, number];
		/** The largest the words can be without a number, and with one. */
		alone: number;
		beside: number;
		/** Below this the number gives way. */
		smallest: number;
	},
): QuoteFit {
	for (const size of [...(scene.figure ? sizes : []), 0]) {
		const shown = size > 0 ? scene.figure : undefined;
		const figure = shown
			? fitLine(
					ctx,
					shown.short,
					figureType.font,
					width,
					size,
					figureType.tracking,
				)
			: null;
		const counts = shown?.counts
			? sized(ctx, shown.counts, countsType, width, 100, countsSize, 30)
			: null;
		const countsAt = figure ? figure.size * TALL + gaps[0] : 0;
		const wordsAt = figure ? countsAt + (counts?.height ?? 0) + gaps[1] : 0;
		const largest = figure ? beside : alone;
		const said = wordsOf(ctx, scene, (text) =>
			sized(ctx, text, wordsType, width, room - wordsAt, largest, 24),
		);
		if (figure && said.words.size < smallest) continue;
		return {
			...said,
			figure,
			counts,
			countsAt,
			wordsAt,
			height: wordsAt + said.words.height,
		};
	}
	throw new Error("Unreachable: the words alone are always taken");
}

export type HalfFit = Words & { figure: Block; counts: Block | null };

/** Both numbers at one size, so neither looks larger than it is. */
export function fitPair(
	ctx: Context,
	{ sides }: CompareScene,
	{
		figure,
		counts,
		words,
		width,
		wordsWidth = width,
		size,
		room,
		largest,
	}: {
		figure: Type;
		counts: Type;
		words: Type;
		width: number;
		wordsWidth?: number;
		/** The largest the numbers can be. */
		size: number;
		/** For the words of one. */
		room: number;
		largest: number;
	},
): [HalfFit, HalfFit] {
	const line = (side: Side, wide: number, most: number) =>
		fitLine(ctx, side.figure.short, figure.font, wide, most, figure.tracking);
	const same = Math.min(
		...sides.map(
			(side) =>
				// Leaves room beside it for what it counts.
				line(side, side.figure.counts ? width - 260 : width, size).size,
		),
	);
	const make = (side: Side): HalfFit => {
		const number = line(side, width, same);
		const beside = width - widest(ctx, number) - 28;
		return {
			...wordsOf(ctx, side, (text) =>
				sized(ctx, text, words, wordsWidth, room, largest, 26),
			),
			figure: number,
			counts: side.figure.counts
				? sized(ctx, side.figure.counts, counts, beside, 190, 56, 24)
				: null,
		};
	};
	return [make(sides[0]), make(sides[1])];
}

export type CaveatFit = {
	body: Block;
	turn: Block | null;
	/** Of both, with the gap. */
	height: number;
};

/** The caveat at one size, what it comes down to set apart. */
export function fitCaveat(
	ctx: Context,
	{ text }: CaveatScene,
	{
		type,
		width,
		room,
		largest,
		gap,
	}: { type: Type; width: number; room: number; largest: number; gap: number },
): CaveatFit {
	const { body, turn } = turnOf(text);
	for (let size = largest; ; size -= 4) {
		const set = (words: string) =>
			sized(ctx, words, type, width, 0, size, size);
		const made = { body: set(body), turn: turn ? set(turn) : null };
		const height = made.body.height + (made.turn ? made.turn.height + gap : 0);
		const fits =
			height <= room && made.body.whole && (made.turn?.whole ?? true);
		if (fits || size <= 30) return { ...made, height };
	}
}
