import { WIDTH } from "./look";
import { clamp, smooth, snap } from "./motion";
import type { Solid } from "./solid";
import { type Block, type Context, type Part, write, writeParts } from "./text";

// How words, numbers and logos come onto the screen, for looks to share.

/** How tall the capitals and numbers are, as a share of their size. */
export const TALL = 0.7;

/** A number standing on `base`. */
export function numeral(ctx: Context, figure: Block, x: number, base: number) {
	ctx.font = figure.font;
	ctx.letterSpacing = `${figure.tracking}px`;
	ctx.textAlign = "left";
	ctx.textBaseline = "alphabetic";
	// Large numbers start a little right of their own edge.
	ctx.fillText(figure.lines[0] ?? "", x - figure.size * 0.035, base);
}

/** Lines that come up from behind their own edge, one after another. */
export function rising(
	ctx: Context,
	block: Block,
	x: number,
	y: number,
	done: number,
	alpha = 1,
) {
	for (const [index, line] of block.lines.entries()) {
		const up = snap(done - index * 0.18);
		if (up <= 0) continue;
		ctx.save();
		ctx.globalAlpha *= alpha;
		ctx.beginPath();
		ctx.rect(
			0,
			y + (index - 0.12) * block.leading,
			WIDTH,
			block.leading * 1.26,
		);
		ctx.clip();
		write(
			ctx,
			{ ...block, lines: [line] },
			x,
			y + (index + (1 - up) * 1.3) * block.leading,
		);
		ctx.restore();
	}
}

/** How long the words take to come in: faster than reading, never slow. */
export const paceOf = (text: string): number =>
	Math.min(2.6, text.split(/\s+/).length / 9);

/** The words, each at its turn. */
export function spoken(
	ctx: Context,
	block: Block,
	x: number,
	y: number,
	since: number,
	seconds: number,
) {
	const count = block.lines.join(" ").split(" ").length;
	let seen = 0;
	ctx.font = block.font;
	ctx.letterSpacing = `${block.tracking}px`;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	for (const [index, line] of block.lines.entries()) {
		let at = 0;
		for (const word of line.split(" ")) {
			const shown = clamp((since - (seen / count) * seconds) / 0.12);
			if (shown > 0) {
				ctx.save();
				ctx.globalAlpha *= shown;
				ctx.fillText(
					word,
					x + ctx.measureText(line.slice(0, at)).width,
					y + (index + 0.5) * block.leading + (1 - shown) * 14,
				);
				ctx.restore();
			}
			at += word.length + 1;
			seen++;
		}
	}
}

/** Solid bars run over the marked words, which show through in the other colour. */
export function drawBars(
	ctx: Context,
	block: Block,
	marks: readonly Part[],
	x: number,
	y: number,
	{ bar, ink }: { bar: string; ink: string },
	since: number,
) {
	const all = marks.reduce((sum, mark) => sum + mark.width, 0);
	const seconds = Math.min(1.1, 0.25 + all / 3600);
	let left = all * smooth(since / seconds);
	for (const mark of marks) {
		if (left <= 0) return;
		// Less on the right, where a full stop or a quote mark may follow.
		const [before, after] = [block.size * 0.1, block.size * 0.03];
		ctx.save();
		ctx.beginPath();
		ctx.rect(
			x + mark.x - before,
			y + mark.line * block.leading + block.leading * 0.02,
			(mark.width + before + after) * Math.min(1, left / mark.width),
			block.leading * 0.96,
		);
		ctx.clip();
		ctx.fillStyle = bar;
		ctx.fillRect(0, y + mark.line * block.leading, WIDTH, block.leading);
		ctx.fillStyle = ink;
		writeParts(ctx, block, [mark], x, y);
		ctx.restore();
		left -= mark.width;
	}
}

/** The logo on a white tile, so it shows on a field of its own colour. */
export function drawTile(
	ctx: Context,
	solid: Solid,
	x: number,
	y: number,
	size: number,
) {
	ctx.fillStyle = "#ffffff";
	ctx.beginPath();
	ctx.roundRect(x, y, size, size, size * 0.2);
	ctx.fill();
	const inside = size * 0.88;
	const edge = (size - inside) / 2;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(solid.flat, x + edge, y + edge, inside, inside);
}
