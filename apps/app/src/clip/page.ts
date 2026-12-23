import type { ArticleScene } from "@better-context/backend/lib/scenes";
import {
	type Block,
	type Context,
	fitText,
	type Part,
	partsOf,
	writeParts,
} from "./text";

// A quote where it stands on its page. The page is set in the look's own type:
// we have its words, not its design.

export type Page = {
	block: Block;
	quote: Part[];
	marks: Part[];
	/** Everything that isn't the quote. */
	rest: Part[];
	/** Where the quote is, from the top of the text. */
	top: number;
	bottom: number;
};

/** The page at the largest size at which the whole quote fits in `room`. */
export function pageOf(
	ctx: Context,
	scene: ArticleScene,
	font: string,
	{
		width,
		room,
		largest,
		smallest,
		...spacing
	}: {
		width: number;
		room: number;
		largest: number;
		smallest: number;
		tracking: number;
		leading: number;
	},
): Page {
	const { before, text, after, marked } = scene;
	const all = before + text + after;
	const start = before.length;
	const end = start + text.length;
	for (let size = largest; ; size -= 2) {
		const block = fitText(ctx, all, font, width, 0, size, size, {
			...spacing,
			gaps: true,
		});
		const quote = partsOf(ctx, all, block, { start, end });
		const top = (quote[0]?.line ?? 0) * block.leading;
		const bottom = ((quote.at(-1)?.line ?? 0) + 1) * block.leading;
		if (bottom - top > room && size - 2 >= smallest) continue;
		const part = (from: number, to: number) =>
			partsOf(ctx, all, block, { start: from, end: to });
		return {
			block,
			quote,
			marks: part(start + marked.start, start + marked.end),
			rest: [...part(0, start), ...part(end, all.length)],
			top,
			bottom,
		};
	}
}

/** Writes the page, with what isn't the quote faded to `rest`. */
export function writePage(
	ctx: Context,
	{ block, quote, rest }: Page,
	x: number,
	y: number,
	faded: number,
) {
	ctx.save();
	ctx.globalAlpha *= faded;
	writeParts(ctx, block, rest, x, y);
	ctx.restore();
	writeParts(ctx, block, quote, x, y);
}
