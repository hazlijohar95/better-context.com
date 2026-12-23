import "@fontsource/dm-mono/400.css";
import "@fontsource/dm-mono/500.css";
import "@fontsource/inter/700.css";
import type {
	ArticleScene,
	CaveatScene,
	CompareScene,
	QuoteScene,
} from "@better-context/backend/lib/scenes";
import { lightened } from "../color";
import type { Brand } from "../film";
import { fitCaveat, fitPair, fitQuote, once } from "../fit";
import { HEIGHT, type Look, type Moment, WIDTH } from "../look";
import { clamp, mix, smooth } from "../motion";
import { pageOf, writePage } from "../page";
import { drawSign } from "../sign";
import type { Solid } from "../solid";
import {
	type Block,
	type Context,
	fitLine,
	fitText,
	SANS,
	write,
} from "../text";
import { drawBars, TALL } from "../words";

// A terminal. Everything is one typeface and is typed, line by line, behind a
// cursor. Numbers and logos are made of dots. Nothing glides: it is there, or it
// isn't yet. When a quote needs context, green turns to amber.

const MONO = "ui-monospace, Menlo, monospace";
const FONTS = {
	text: `400 {}px "DM Mono", ${MONO}`,
	strong: `500 {}px "DM Mono", ${MONO}`,
	/** Only ever seen as dots. */
	dots: `700 {}px Inter, ${SANS}`,
};

const LEFT = 92;
const INNER = WIDTH - LEFT * 2;
/** Clear of the space phones cover with their own controls. */
const TOP = 170;
const BOTTOM = 1650;
const OPENING = 1.3;
/** Under the bar at the top of the window, and under who said it. */
const HEAD = TOP + 100;
const BODY = HEAD + 210;

type Colors = { back: string; text: string; dim: string; glow: string };
const GREEN: Colors = {
	back: "#08100b",
	text: "#d9efe0",
	dim: "#6c8c78",
	glow: "#5dff9b",
};
const AMBER: Colors = {
	back: "#150d03",
	text: "#ffe3b5",
	dim: "#a37a41",
	glow: "#ffb020",
};

const WORDS = { font: FONTS.text, tracking: -0.035, leading: 1.34 };
const FIGURE = { font: FONTS.dots, tracking: -0.01 };
const COUNTS = { font: FONTS.text, tracking: -0.02, leading: 1.2 };

export const terminal: Look = {
	fonts: Object.values(FONTS),
	letter: FONTS.dots,
	opening: OPENING,
	scenes: {
		quote: drawQuote,
		article: drawArticle,
		compare: drawCompare,
		caveat: drawCaveat,
	},
	/** The screen is written over, a row at a time. */
	cut: {
		quotesFlow: false,
		seconds: 0.4,
		reveal(ctx, done) {
			const rows = Math.floor(done * 24) / 24;
			ctx.beginPath();
			ctx.rect(0, 0, WIDTH, HEIGHT * rows);
			ctx.clip();
		},
	},
};

const glowOf = (brand: Brand | undefined): string =>
	brand?.color ? lightened(brand.color, 0.4) : GREEN.glow;

/** Written once: thin dark rows, and a little light in the middle. */
let glass: HTMLCanvasElement | undefined;
function glassOver(ctx: Context) {
	if (!glass) {
		glass = document.createElement("canvas");
		glass.width = WIDTH;
		glass.height = HEIGHT;
		const on = glass.getContext("2d");
		if (!on) return;
		on.fillStyle = "rgba(0,0,0,0.2)";
		for (let y = 0; y < HEIGHT; y += 6) on.fillRect(0, y, WIDTH, 2);
		const shade = on.createRadialGradient(540, 900, 500, 540, 900, 1250);
		shade.addColorStop(0, "rgba(0,0,0,0)");
		shade.addColorStop(1, "rgba(0,0,0,0.5)");
		on.fillStyle = shade;
		on.fillRect(0, 0, WIDTH, HEIGHT);
	}
	ctx.drawImage(glass, 0, 0);
}

function line(
	ctx: Context,
	text: string,
	x: number,
	y: number,
	size: number,
	width = WIDTH - LEFT - x,
) {
	const block = fitLine(ctx, text, FONTS.text, width, size, -0.02);
	write(ctx, block, x, y - block.size / 2);
}

/** The window, and what is always in it. */
function drawWindow(
	ctx: Context,
	{ back, dim, glow }: Colors,
	brand: Brand | undefined,
	named: string,
) {
	ctx.fillStyle = back;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	ctx.strokeStyle = dim;
	ctx.lineWidth = 2;
	ctx.save();
	ctx.globalAlpha = 0.55;
	ctx.strokeRect(LEFT - 36, TOP - 10, INNER + 72, BOTTOM - TOP + 30);
	ctx.fillStyle = dim;
	ctx.fillRect(LEFT - 36, TOP + 56, INNER + 72, 2);
	ctx.restore();
	ctx.fillStyle = glow;
	ctx.fillRect(LEFT - 8, TOP + 14, 20, 20);
	ctx.fillStyle = dim;
	line(ctx, named, LEFT + 32, TOP + 24, 26);
	drawSign(ctx, brand, FONTS.strong, LEFT - 36, 1718);
	line(ctx, "Sources in description", LEFT - 36, 1768, 26);
}

/** As much of the text as has been typed, with the cursor after it. */
function typed(
	ctx: Context,
	block: Block,
	x: number,
	y: number,
	since: number,
	seconds: number,
	cursor: string,
) {
	const all = block.lines.reduce((sum, words) => sum + words.length, 0);
	let left = Math.floor(all * clamp(since / seconds));
	const shown: string[] = [];
	for (const words of block.lines) {
		if (left <= 0) break;
		shown.push(words.slice(0, left));
		left -= words.length;
	}
	write(ctx, { ...block, lines: shown }, x, y);
	if (since < 0 || (since > seconds && Math.floor(since * 2) % 2 === 1)) return;
	const last = Math.max(0, shown.length - 1);
	ctx.save();
	ctx.fillStyle = cursor;
	ctx.fillRect(
		x + ctx.measureText(shown.at(-1) ?? "").width + block.size * 0.08,
		y + (last + 0.5) * block.leading - block.size * 0.52,
		block.size * 0.5,
		block.size,
	);
	ctx.restore();
}

const paceOf = (text: string) => Math.min(2.4, text.length / 55);

type Dots = { cells: [number, number][]; size: number; across: number };

/** The number as dots, `size` pixels apart. */
function dotsOf(ctx: Context, figure: Block, size: number): Dots {
	const tall = figure.size * TALL;
	ctx.font = figure.font;
	ctx.letterSpacing = `${figure.tracking}px`;
	const text = figure.lines[0] ?? "";
	const wide = Math.ceil(ctx.measureText(text).width);
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.ceil(wide / size));
	canvas.height = Math.max(1, Math.ceil((tall * 1.3) / size));
	const small = canvas.getContext("2d");
	if (!small) return { cells: [], size, across: 0 };
	small.scale(1 / size, 1 / size);
	small.font = figure.font;
	small.letterSpacing = `${figure.tracking}px`;
	small.fillText(text, 0, tall);
	const { data } = small.getImageData(0, 0, canvas.width, canvas.height);
	const cells: [number, number][] = [];
	for (let at = 3; at < data.length; at += 4) {
		if ((data[at] ?? 0) < 128) continue;
		const cell = (at - 3) / 4;
		cells.push([cell % canvas.width, Math.floor(cell / canvas.width)]);
	}
	return { cells, size, across: canvas.width };
}

/** They light up from left to right, a little unevenly. */
function drawDots(
	ctx: Context,
	{ cells, size, across }: Dots,
	x: number,
	y: number,
	done: number,
) {
	const edge = done * (across + 8);
	for (const [column, row] of cells) {
		if (column + ((column * 7 + row * 13) % 8) > edge) continue;
		ctx.fillRect(x + column * size, y + row * size, size - 3, size - 3);
	}
}

let tiny: HTMLCanvasElement | undefined;
/** A logo in this many dots across, sharper the more there are. */
function drawPixels(
	ctx: Context,
	{ flat }: Solid,
	x: number,
	y: number,
	size: number,
	across: number,
) {
	tiny ??= document.createElement("canvas");
	tiny.width = across;
	tiny.height = across;
	const small = tiny.getContext("2d");
	if (!small) return;
	small.drawImage(flat, 0, 0, across, across);
	ctx.save();
	ctx.imageSmoothingEnabled = false;
	ctx.drawImage(tiny, x, y, size, size);
	ctx.restore();
}

type Who = { publisher: string; when: string; origin: string };

/** Who said it and when, as fields. */
function drawWho(
	ctx: Context,
	{ publisher, when, origin }: Who,
	solid: Solid,
	{ text, dim }: Colors,
	y: number,
	since: number,
) {
	if (since > 0) drawPixels(ctx, solid, WIDTH - LEFT - 130, y - 4, 136, 34);
	const rows = [
		["source", publisher],
		["date", when],
		...(origin ? [["from", origin]] : []),
	];
	for (const [index, [name = "", value = ""]] of rows.entries()) {
		if (since < index * 0.12) return;
		ctx.fillStyle = dim;
		line(ctx, name, LEFT, y + 22 + index * 50, 32);
		ctx.fillStyle = text;
		const block = fitText(ctx, value, FONTS.text, INNER - 300, 48, 32, 18, {
			tracking: -0.02,
			leading: 1.08,
		});
		write(ctx, block, LEFT + 150, y + 22 + index * 50 - block.height / 2);
	}
}

const quoteOf = once((ctx: Context, scene: QuoteScene) => {
	const said = fitQuote(ctx, scene, {
		figure: FIGURE,
		counts: COUNTS,
		words: WORDS,
		width: INNER,
		room: BOTTOM - BODY - 60,
		sizes: [430, 300],
		countsSize: 52,
		gaps: [54, 74],
		alone: 80,
		beside: 66,
		smallest: 42,
	});
	return {
		said,
		dots: said.figure ? dotsOf(ctx, said.figure, 14) : null,
		opening: fitText(ctx, scene.publisher, FONTS.strong, INNER, 300, 96, 40, {
			tracking: -0.04,
			leading: 1.15,
		}),
	};
});

function drawQuote(ctx: Context, scene: QuoteScene, moment: Moment) {
	const { local, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const colors = { ...GREEN, glow: glowOf(brand) };
	const { said, dots, opening } = quoteOf(ctx, scene);
	drawWindow(ctx, colors, brand, scene.site ?? scene.publisher);

	if (scene.opens && local < OPENING) {
		// The logo comes into focus while its name is typed.
		const across = [6, 10, 16, 26, 44, 72][Math.floor(local / 0.14)] ?? 72;
		drawPixels(ctx, solid, LEFT, 520, 460, across);
		ctx.fillStyle = colors.text;
		typed(ctx, opening, LEFT, 1050, local - 0.25, 0.6, colors.glow);
		glassOver(ctx);
		return;
	}
	const since = local - (scene.opens ? OPENING : 0.15);
	drawWho(ctx, scene, solid, colors, HEAD, since);
	if (dots) {
		ctx.fillStyle = colors.glow;
		drawDots(ctx, dots, LEFT, BODY, (since - 0.3) / 0.7);
	}
	if (said.counts && since > 0.9) {
		ctx.fillStyle = colors.dim;
		write(ctx, said.counts, LEFT, BODY + said.countsAt);
	}
	const from = since - (dots ? 1.05 : 0.45);
	const pace = paceOf(said.text);
	const y = BODY + said.wordsAt;
	ctx.fillStyle = colors.text;
	typed(ctx, said.words, LEFT, y, from, pace, colors.glow);
	drawBars(
		ctx,
		said.words,
		said.marks,
		LEFT,
		y,
		{ bar: colors.glow, ink: colors.back },
		from - pace - 0.15,
	);
	glassOver(ctx);
}

const VIEW = { top: BODY - 10, bottom: BOTTOM - 6 };
const GUTTER = 92;

const pageIn = once((ctx: Context, scene: ArticleScene) =>
	pageOf(ctx, scene, FONTS.text, {
		width: INNER - GUTTER,
		room: VIEW.bottom - VIEW.top - 200,
		largest: 46,
		smallest: 22,
		tracking: -0.035,
		leading: 1.44,
	}),
);

/** The page with its lines numbered, scrolled a few lines at a time. */
function drawArticle(ctx: Context, scene: ArticleScene, moment: Moment) {
	const { local, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const colors = { ...GREEN, glow: glowOf(brand) };
	const page = pageIn(ctx, scene);
	const { leading, size, lines } = page.block;
	drawWindow(ctx, colors, brand, scene.title ?? scene.site ?? scene.publisher);
	drawWho(ctx, scene, solid, colors, HEAD, local - 0.15);

	const middle = (VIEW.bottom - VIEW.top - page.bottom + page.top) / 2;
	const far = Math.max(0, page.top - middle);
	const steps = Math.max(1, Math.min(14, Math.ceil(far / leading)));
	const step = Math.floor(steps * smooth((local - 0.5) / 1.5));
	const y = VIEW.top + 24 - (far * step) / steps;
	const found = local > 2.1;
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, VIEW.top, WIDTH, VIEW.bottom - VIEW.top);
	ctx.clip();
	ctx.fillStyle = colors.dim;
	ctx.font = FONTS.text.replace("{}", String(Math.round(size * 0.72)));
	ctx.textBaseline = "middle";
	ctx.textAlign = "right";
	for (const index of lines.keys()) {
		const at = y + (index + 0.5) * leading;
		if (at < VIEW.top - leading || at > VIEW.bottom + leading) continue;
		ctx.fillText(String(index + 1), LEFT + GUTTER - 34, at);
	}
	ctx.textAlign = "left";
	ctx.fillStyle = colors.text;
	writePage(ctx, page, LEFT + GUTTER, y, found ? 0.34 : 0.85);
	drawBars(
		ctx,
		page.block,
		page.marks,
		LEFT + GUTTER,
		y,
		{ bar: colors.glow, ink: colors.back },
		local - 2.4,
	);
	ctx.restore();
	glassOver(ctx);
}

const pairOf = once((ctx: Context, scene: CompareScene) => {
	const [one, two] = fitPair(ctx, scene, {
		figure: FIGURE,
		counts: COUNTS,
		words: WORDS,
		width: INNER,
		size: 270,
		room: 210,
		largest: 42,
	});
	return [
		{ side: scene.sides[0], half: one, dots: dotsOf(ctx, one.figure, 10) },
		{ side: scene.sides[1], half: two, dots: dotsOf(ctx, two.figure, 10) },
	] as const;
});

/** Two panes in one window. */
function drawCompare(ctx: Context, scene: CompareScene, moment: Moment) {
	const { local, brand } = moment;
	const colors = { ...GREEN, glow: glowOf(brand) };
	const [above, below] = scene.sides;
	const sites = new Set([above, below].map((s) => s.site ?? s.publisher));
	drawWindow(ctx, colors, brand, [...sites].join("  |  "));
	const half = (BOTTOM + 20 - TOP - 58) / 2;
	const split = TOP + 58 + half;
	ctx.save();
	ctx.globalAlpha = 0.55;
	ctx.fillStyle = colors.dim;
	ctx.fillRect(LEFT - 36, split, INNER + 72, 2);
	ctx.restore();
	for (const [at, one] of pairOf(ctx, scene).entries()) {
		const since = local - 0.15 - at * 1.2;
		if (since < 0) continue;
		const { side, half: said, dots } = one;
		let y = (at === 0 ? TOP + 58 : split) + 34;
		drawWho(ctx, side, moment.solidOf(side.publisher), colors, y, since);
		y += 176;
		ctx.fillStyle = colors.glow;
		drawDots(ctx, dots, LEFT, y, (since - 0.3) / 0.6);
		const tall = said.figure.size * TALL;
		if (said.counts && since > 0.8) {
			ctx.fillStyle = colors.dim;
			const x = LEFT + dots.across * dots.size + 28;
			write(ctx, said.counts, x, y + tall - said.counts.height + 6);
		}
		y += tall + 34;
		ctx.fillStyle = colors.text;
		typed(ctx, said.words, LEFT, y, since - 0.8, 0.7, colors.glow);
		drawBars(
			ctx,
			said.words,
			said.marks,
			LEFT,
			y,
			{ bar: colors.glow, ink: colors.back },
			since - 1.7,
		);
	}
	glassOver(ctx);
}

const caveatOf = once((ctx: Context, scene: CaveatScene) =>
	fitCaveat(ctx, scene, {
		type: { ...WORDS, font: FONTS.strong, tracking: -0.045, leading: 1.2 },
		width: INNER,
		room: BOTTOM - HEAD - 170,
		largest: 108,
		gap: 40,
	}),
);

function drawCaveat(ctx: Context, scene: CaveatScene, moment: Moment) {
	const { local, brand } = moment;
	const { body, turn } = caveatOf(ctx, scene);
	drawWindow(ctx, AMBER, brand, scene.publisher);
	const label = fitLine(ctx, "Needs context", FONTS.strong, INNER, 48, -0.02);
	const wide = mix(0, 440, Math.floor(clamp((local - 0.2) / 0.3) * 8) / 8);
	ctx.fillStyle = AMBER.glow;
	ctx.fillRect(LEFT, HEAD, wide, 76);
	if (local > 0.5) {
		ctx.fillStyle = AMBER.back;
		write(ctx, label, LEFT + 24, HEAD + 14);
	}
	const y = HEAD + 150;
	const pace = paceOf(scene.text) * 0.8;
	const share = body.lines.join("").length / scene.text.length;
	const from = local - 0.6;
	ctx.fillStyle = AMBER.text;
	const cursor = turn && from > pace * share ? "rgba(0,0,0,0)" : AMBER.glow;
	typed(ctx, body, LEFT, y, from, pace * share, cursor);
	if (turn && from > pace * share) {
		ctx.fillStyle = AMBER.glow;
		typed(
			ctx,
			turn,
			LEFT,
			y + body.height + 40,
			from - pace * share - 0.15,
			pace * (1 - share),
			AMBER.glow,
		);
	}
	glassOver(ctx);
}
