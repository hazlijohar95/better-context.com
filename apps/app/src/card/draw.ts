import {
	type Citable,
	formatDay,
	when,
} from "@better-context/backend/lib/cite";
import { COLORS as BRAND } from "@better-context/brand/colors";
import { type Context, fitText, SANS, SERIF, write } from "../clip/draw";

// A still picture of a source: the words, who published them and when. It is
// our own plain layout, not a copy of the page, and it never cuts a quote.

export const SHAPES = {
	portrait: { label: "Portrait 4:5", width: 1080, height: 1350 },
	wide: { label: "Wide 16:9", width: 1600, height: 900 },
} as const;
export type Shape = keyof typeof SHAPES;

const MARGIN = 72;
const PADDING = 64;
const COLORS = {
	back: "#e8edf4",
	card: BRAND.canvas,
	ink: BRAND.graphite,
	muted: "#5f5f66",
	line: "#d9dee6",
	marker: BRAND.marker,
};

/** Draws the card. False when the words don't fit at a size people can read. */
export function drawCard(ctx: Context, cite: Citable, shape: Shape): boolean {
	const { width, height } = SHAPES[shape];
	const inner = width - (MARGIN + PADDING) * 2;
	const x = MARGIN + PADDING;

	const publisher = fitText(
		ctx,
		cite.publisher,
		`700 {}px ${SANS}`,
		inner,
		60,
		44,
		24,
	);
	const title = cite.title
		? fitText(ctx, cite.title, `500 {}px ${SANS}`, inner, 110, 32, 22)
		: null;
	const caveat = cite.caveat
		? fitText(
				ctx,
				`Note: ${cite.caveat}`,
				`500 {}px ${SANS}`,
				inner,
				150,
				30,
				20,
			)
		: null;
	const foot = fitText(
		ctx,
		footOf(cite),
		`500 {}px ${SANS}`,
		inner,
		80,
		30,
		20,
	);

	const head = publisher.height + (title ? title.height + 12 : 0) + 40;
	const tail = foot.height + 40 + (caveat ? caveat.height + 32 : 0);
	const room = height - (MARGIN + PADDING) * 2 - head - tail;
	const words = fitText(
		ctx,
		`“${cite.text}”`,
		`400 {}px ${SERIF}`,
		inner,
		room,
		shape === "wide" ? 68 : 76,
		28,
	);

	ctx.fillStyle = COLORS.back;
	ctx.fillRect(0, 0, width, height);
	ctx.fillStyle = COLORS.card;
	ctx.beginPath();
	ctx.roundRect(MARGIN, MARGIN, width - MARGIN * 2, height - MARGIN * 2, 28);
	ctx.fill();

	let y = MARGIN + PADDING;
	ctx.fillStyle = COLORS.ink;
	write(ctx, publisher, x, y);
	y += publisher.height;
	if (title) {
		y += 12;
		ctx.fillStyle = COLORS.muted;
		write(ctx, title, x, y);
	}

	y = MARGIN + PADDING + head + Math.max(0, (room - words.height) / 2);
	ctx.font = words.font;
	ctx.fillStyle = COLORS.marker;
	for (const [index, line] of words.lines.entries()) {
		ctx.fillRect(
			x - 6,
			y + (index + 0.12) * words.leading,
			ctx.measureText(line).width + 12,
			words.leading * 0.8,
		);
	}
	ctx.fillStyle = COLORS.ink;
	write(ctx, words, x, y);

	y = height - MARGIN - PADDING - foot.height;
	ctx.fillStyle = COLORS.muted;
	write(ctx, foot, x, y);
	y -= 24;
	ctx.fillStyle = COLORS.line;
	ctx.fillRect(x, y, inner, 2);
	if (caveat) {
		ctx.fillStyle = COLORS.ink;
		write(ctx, caveat, x, y - 24 - caveat.height);
	}
	return words.height <= room;
}

function footOf(cite: Citable): string {
	const host = cite.url && new URL(cite.url).hostname.replace(/^www\./, "");
	return [
		when(cite),
		...(host ? [host] : []),
		...(cite.date && !cite.pasted && !cite.file
			? [`Read ${formatDay(cite.retrievedAt)}`]
			: []),
		...(cite.pasted ? ["Not matched to the live page"] : []),
	].join(" · ");
}
