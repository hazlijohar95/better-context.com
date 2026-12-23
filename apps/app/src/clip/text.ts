// Lays out words on a canvas. Clips and source cards both use it.

export const SANS =
	'-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'ui-serif, "New York", Georgia, "Times New Roman", serif';

export type Context = CanvasRenderingContext2D;

/** Text broken into lines at a size that fits. */
export type Block = {
	lines: string[];
	font: string;
	size: number;
	leading: number;
	height: number;
	/** Extra space between letters, in pixels. */
	tracking: number;
	/** No word had to be broken to fit. */
	whole: boolean;
};

/** Shrinks to fit the height, and to keep words whole, down to `smallest`. */
export function fitText(
	ctx: Context,
	text: string,
	font: string,
	width: number,
	height: number,
	largest: number,
	smallest: number,
	/** The first two as a share of the size. `balance` evens out short lines. */
	{
		tracking = 0,
		leading: spread,
		balance = false,
		gaps = false,
	}: {
		tracking?: number;
		leading?: number;
		balance?: boolean;
		/** An empty line between paragraphs. */
		gaps?: boolean;
	} = {},
): Block {
	for (let size = largest; ; size -= 4) {
		const sized = font.replace("{}", String(size));
		ctx.font = sized;
		ctx.letterSpacing = `${size * tracking}px`;
		const lines = wrap(ctx, text, width, gaps);
		const longest = longestWord(ctx, text);
		const leading = Math.round(size * (spread ?? (size > 90 ? 1.05 : 1.35)));
		const block = {
			lines,
			font: sized,
			size,
			leading,
			height: lines.length * leading,
			tracking: size * tracking,
			whole: longest <= width,
		};
		if ((block.height <= height && block.whole) || size - 4 < smallest) {
			return balance
				? { ...block, lines: even(ctx, text, width, lines, longest) }
				: block;
		}
	}
}

/** Text on one line, as large as it can be. */
export function fitLine(
	ctx: Context,
	text: string,
	font: string,
	width: number,
	largest: number,
	tracking = 0,
): Block {
	ctx.font = font.replace("{}", String(largest));
	ctx.letterSpacing = `${largest * tracking}px`;
	const size = Math.floor(
		largest * Math.min(1, width / ctx.measureText(text).width),
	);
	return {
		lines: [text],
		font: font.replace("{}", String(size)),
		size,
		leading: size,
		height: size,
		tracking: size * tracking,
		whole: true,
	};
}

const longestWord = (ctx: Context, text: string): number =>
	Math.max(0, ...text.split(/\s+/).map((word) => ctx.measureText(word).width));

/** The same number of lines, broken where they come out most alike. */
function even(
	ctx: Context,
	text: string,
	width: number,
	lines: string[],
	/** Any narrower would break a word. */
	narrowest: number,
): string[] {
	if (lines.length < 2 || lines.length > 6) return lines;
	let best = lines;
	const least = Math.max(width / 2, narrowest);
	for (let narrow = width - 20; narrow > least; narrow -= 20) {
		const next = wrap(ctx, text, narrow);
		if (next.length > lines.length) break;
		best = next;
	}
	return best;
}

function wrap(
	ctx: Context,
	text: string,
	width: number,
	gaps = false,
): string[] {
	const lines: string[] = [];
	for (const paragraph of text.split(/\n+/)) {
		if (gaps && lines.length > 0) lines.push("");
		let line = "";
		for (const word of paragraph.split(/\s+/).filter(Boolean)) {
			const longer = line === "" ? word : `${line} ${word}`;
			if (ctx.measureText(longer).width <= width) {
				line = longer;
				continue;
			}
			if (line !== "") lines.push(line);
			line = word;
			// A word wider than the line, such as an address.
			while (ctx.measureText(line).width > width) {
				let end = line.length - 1;
				while (end > 1 && ctx.measureText(line.slice(0, end)).width > width) {
					end--;
				}
				lines.push(line.slice(0, end));
				line = line.slice(end);
			}
		}
		if (line !== "") lines.push(line);
	}
	return lines;
}

export function write(ctx: Context, block: Block, x: number, y: number) {
	ctx.font = block.font;
	ctx.letterSpacing = `${block.tracking}px`;
	ctx.textBaseline = "middle";
	for (const [index, line] of block.lines.entries()) {
		ctx.fillText(line, x, y + (index + 0.5) * block.leading);
	}
}

export function widest(ctx: Context, block: Block): number {
	use(ctx, block);
	return Math.max(1, ...block.lines.map((line) => ctx.measureText(line).width));
}

const use = (ctx: Context, { font, tracking }: Block) => {
	ctx.font = font;
	ctx.letterSpacing = `${tracking}px`;
};

/** A part of one line of a block, and where it is. */
export type Part = { line: number; text: string; x: number; width: number };

/** Where `start` to `end` of `text` is, once laid out as `block`. */
export function partsOf(
	ctx: Context,
	text: string,
	block: Block,
	{ start, end }: { start: number; end: number },
): Part[] {
	use(ctx, block);
	return linesOf(text, block.lines, start, end).map(({ line, from, to }) => {
		const words = block.lines[line] ?? "";
		const x = ctx.measureText(words.slice(0, from)).width;
		return {
			line,
			text: words.slice(from, to),
			x,
			width: ctx.measureText(words.slice(0, to)).width - x,
		};
	});
}

/** Writes only these parts, over what is there or on their own. */
export function writeParts(
	ctx: Context,
	block: Block,
	parts: readonly Part[],
	x: number,
	y: number,
) {
	use(ctx, block);
	ctx.textBaseline = "middle";
	for (const part of parts) {
		ctx.fillText(part.text, x + part.x, y + (part.line + 0.5) * block.leading);
	}
}

/** A text in two: what it comes down to, when it ends in a short clause. */
export function turnOf(text: string): { body: string; turn?: string } {
	const [, body, turn] =
		text.match(/^(.+[.,;:—–])\s+((?:\S+\s+){1,8}\S+)$/su) ?? [];
	return body && turn ? { body, turn } : { body: text };
}

/** Where `start` to `end` of `text` ended up once it was broken into lines. */
export function linesOf(
	text: string,
	lines: readonly string[],
	start: number,
	end: number,
): { line: number; from: number; to: number }[] {
	// Breaking lines only ever changes the gaps, so count what isn't one.
	const first = solid(text.slice(0, start));
	const last = first + solid(text.slice(start, end));
	const found: { line: number; from: number; to: number }[] = [];
	let seen = 0;
	for (const [line, words] of lines.entries()) {
		let from = -1;
		let to = -1;
		for (let at = 0; at < words.length; at++) {
			if (/\s/.test(words.charAt(at))) continue;
			if (seen >= first && seen < last) {
				if (from < 0) from = at;
				to = at + 1;
			}
			seen++;
		}
		if (from >= 0) found.push({ line, from, to });
	}
	return found;
}

const solid = (text: string) => text.replace(/\s/g, "").length;
