import "@fontsource/bricolage-grotesque/500.css";
import "@fontsource/bricolage-grotesque/800.css";
import type {
	ArticleScene,
	CaveatScene,
	CompareScene,
	QuoteScene,
	Said,
	Side,
} from "@better-context/backend/lib/scenes";
import { brightness, darkened, INK, inkOn, WHITE } from "../color";
import type { Brand } from "../film";
import { HEIGHT, type Look, type Moment, WIDTH } from "../look";
import { clamp, mix, settle, snap } from "../motion";
import { type Page, pageOf, writePage } from "../page";
import { drawSign } from "../sign";
import type { Solid } from "../solid";
import {
	type Block,
	type Context,
	fitLine,
	fitText,
	type Part,
	partsOf,
	SANS,
	turnOf,
	widest,
	write,
} from "../text";
import {
	drawBars,
	drawTile,
	numeral,
	paceOf,
	rising,
	spoken,
	TALL,
} from "../words";

// A printed poster: one flat colour, one typeface, everything on the left edge.
//
// The colour is the publisher's own, so no two sources look the same. Words come
// in at the pace they are read, and what matters is set in a solid bar. When a
// quote needs context, the colour goes. Things move in steps and then hold still.

const FONTS = {
	loud: `800 {}px "Bricolage Grotesque", ${SANS}`,
	plain: `500 {}px "Bricolage Grotesque", ${SANS}`,
};

const LEFT = 84;
const INNER = WIDTH - LEFT * 2;
/** Clear of the space phones cover with their own controls. */
const TOP = 170;
const BOTTOM = 1660;
const OPENING = 1.2;
const HEADER = 170;

const SHEET = "#f4f3ef";
/** For publishers whose logo has no colour of its own. */
const FIELDS = ["#ff5a1f", "#0b6e4f", "#5a31e0", "#d81e6a", "#0b7285"];

const LOUD = { tracking: -0.04, leading: 1.02, balance: true };
const WORDS = { tracking: -0.025, leading: 1.16 };

export const poster: Look = {
	fonts: Object.values(FONTS),
	letter: FONTS.loud,
	opening: OPENING,
	scenes: {
		quote: drawQuote,
		article: drawArticle,
		compare: drawCompare,
		caveat: drawCaveat,
	},
	/** Four columns rise, one after the other. */
	cut: {
		quotesFlow: false,
		seconds: 0.55,
		reveal(ctx, done) {
			ctx.beginPath();
			for (let column = 0; column < 4; column++) {
				const up = snap(done * 1.6 - column * 0.2) * HEIGHT;
				ctx.rect((column * WIDTH) / 4, HEIGHT - up, WIDTH / 4 + 1, up);
			}
			ctx.clip();
		},
	},
};

type Colors = { field: string; on: string };

function colorsOf(
	publisher: string,
	{ accent }: Solid,
	brand: Brand | undefined,
): Colors {
	let sum = 0;
	for (const char of publisher) sum += char.codePointAt(0) ?? 0;
	const field = brand?.color ?? accent ?? FIELDS[sum % FIELDS.length] ?? INK;
	return { field, on: inkOn(field) };
}

function fill(ctx: Context, color: string) {
	ctx.fillStyle = color;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/** A large disc, only just apart from the field, which drifts behind the words. */
function drawDisc(
	ctx: Context,
	x: number,
	y: number,
	size: number,
	time: number,
) {
	ctx.save();
	ctx.globalAlpha = 0.09;
	ctx.beginPath();
	ctx.arc(x + time * 14, y - time * 9, size, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function plain(ctx: Context, text: string, x: number, y: number, size: number) {
	ctx.textAlign = "left";
	const line = fitLine(ctx, text, FONTS.plain, WIDTH - LEFT - x, size);
	write(ctx, line, x, y - line.size / 2);
}

function drawFoot(ctx: Context, brand: Brand | undefined) {
	drawSign(ctx, brand, FONTS.plain, LEFT, 1708);
	ctx.save();
	ctx.globalAlpha = 0.65;
	plain(ctx, "Sources in description", LEFT, 1762, 28);
	ctx.restore();
}

const nameOf = (ctx: Context, said: Pick<Said, "publisher">, size: number) =>
	fitText(ctx, said.publisher, FONTS.loud, INNER - 140, size * 1.7, size, 24, {
		tracking: -0.03,
		leading: 1.05,
	});

type QuoteLayout = {
	name: Block;
	opening: Block;
	figure: Block | null;
	counts: Block | null;
	words: Block;
	marks: Part[];
	/** The top of the number, and of the words. */
	top: number;
	y: number;
};

const layouts = new WeakMap<QuoteScene, QuoteLayout>();

function layoutOf(ctx: Context, scene: QuoteScene): QuoteLayout {
	const known = layouts.get(scene);
	if (known) return known;
	const text = `“${scene.text}”`;
	const top = TOP + HEADER;
	const room = BOTTOM - 60 - top;
	for (const size of [620, 400, 0]) {
		const shown = size > 0 ? scene.figure : undefined;
		if (size > 0 && !shown) continue;
		const figure = shown
			? fitLine(ctx, shown.short, FONTS.loud, INNER, size, -0.06)
			: null;
		const counts = shown?.counts
			? fitText(ctx, shown.counts, FONTS.loud, INNER, 90, 76, 40, LOUD)
			: null;
		const above =
			(figure ? figure.size * TALL + 40 : 0) +
			(counts ? counts.height + 70 : 30);
		const words = fitText(
			ctx,
			text,
			FONTS.loud,
			INNER,
			room - above,
			figure ? 104 : 128,
			26,
			WORDS,
		);
		if (figure && words.size < 52) continue;
		const layout = {
			name: nameOf(ctx, scene, 44),
			opening: fitText(
				ctx,
				scene.publisher,
				FONTS.loud,
				INNER,
				420,
				150,
				56,
				LOUD,
			),
			figure,
			counts,
			words,
			marks: partsOf(ctx, text, words, {
				start: scene.marked.start + 1,
				end: scene.marked.end + 1,
			}),
			top,
			y: top + above,
		};
		layouts.set(scene, layout);
		return layout;
	}
	throw new Error("Unreachable: the words alone are always taken");
}

function drawQuote(
	ctx: Context,
	scene: QuoteScene,
	{ local, solidOf, brand }: Moment,
) {
	const solid = solidOf(scene.publisher);
	const { field, on } = colorsOf(scene.publisher, solid, brand);
	const { name, opening, figure, counts, words, marks, top, y } = layoutOf(
		ctx,
		scene,
	);
	fill(ctx, field);
	ctx.fillStyle = on;
	drawDisc(ctx, 900, 1500, 560, local);

	// The publisher has the poster first, then moves up into the corner.
	const away = scene.opens ? snap((local - OPENING + 0.35) / 0.6) : 1;
	const landed = scene.opens ? snap(local / 0.6) : 1;
	const size = mix(560, 112, away);
	drawTile(ctx, solid, LEFT, mix(430, TOP, away) + (1 - landed) * HEIGHT, size);
	ctx.fillStyle = on;
	if (away < 1) {
		rising(ctx, opening, LEFT - 4, 1050, (local - 0.25) / 0.5, 1 - away);
	}
	ctx.save();
	ctx.globalAlpha = scene.opens ? clamp((away - 0.92) / 0.08) : 1;
	drawName(ctx, name, scene.when);
	ctx.restore();

	const since = local - (scene.opens ? OPENING - 0.1 : 0.25);
	if (figure) {
		const tall = figure.size * TALL;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, top - 30, WIDTH, tall + 30 + figure.size * 0.07);
		ctx.clip();
		numeral(
			ctx,
			figure,
			LEFT,
			top + tall + (1 - snap(since / 0.55)) * (tall + 60),
		);
		ctx.restore();
		if (counts) {
			rising(ctx, counts, LEFT, top + tall + 26, (since - 0.2) / 0.5);
		}
	}
	const from = since - (figure ? 0.55 : 0.1);
	spoken(ctx, words, LEFT, y, from, paceOf(scene.text));
	drawBars(
		ctx,
		words,
		marks,
		LEFT,
		y,
		{ bar: on, ink: field },
		from - paceOf(scene.text) - 0.1,
	);
	ctx.fillStyle = on;
	if (scene.origin) {
		ctx.globalAlpha = 0.75 * clamp(from * 2);
		plain(ctx, scene.origin, LEFT, BOTTOM - 6, 30);
		ctx.globalAlpha = 1;
	}
	drawFoot(ctx, brand);
}

/** Who it is and when, beside the tile. */
function drawName(
	ctx: Context,
	name: Block,
	when: string,
	y = TOP,
	size = 112,
) {
	const x = LEFT + size + 28;
	const about = fitText(ctx, when, FONTS.plain, WIDTH - LEFT - x, 56, 30, 20, {
		leading: 1.2,
	});
	const top = y + (size - name.height - about.height - 6) / 2;
	write(ctx, name, x, top);
	ctx.save();
	ctx.globalAlpha *= 0.8;
	write(ctx, about, x, top + name.height + 6);
	ctx.restore();
}

type Column = { page: Page; title: Block | null; head: number; name: Block };

const columns = new WeakMap<ArticleScene, Column>();

const VIEW = { top: TOP + HEADER, bottom: BOTTOM };
/** Where the camera stands: over the page, over the paragraph, on the words. */
const STOPS = [
	{ at: 0, zoom: 0.5 },
	{ at: 1.1, zoom: 0.74 },
	{ at: 1.9, zoom: 1 },
] as const;

function columnOf(ctx: Context, scene: ArticleScene): Column {
	const known = columns.get(scene);
	if (known) return known;
	const title = scene.title
		? fitText(ctx, scene.title, FONTS.loud, INNER, 420, 104, 56, LOUD)
		: null;
	const made = {
		page: pageOf(ctx, scene, FONTS.plain, {
			width: INNER - 60,
			room: VIEW.bottom - VIEW.top - 160,
			largest: 60,
			smallest: 24,
			tracking: -0.02,
			leading: 1.32,
		}),
		title,
		head: 110 + (title ? title.height + 70 : 0),
		name: nameOf(ctx, scene, 44),
	};
	columns.set(scene, made);
	return made;
}

/** The page as one white column. The camera goes in on the words in steps. */
function drawArticle(
	ctx: Context,
	scene: ArticleScene,
	{ local, solidOf, brand }: Moment,
) {
	const solid = solidOf(scene.publisher);
	const { field, on } = colorsOf(scene.publisher, solid, brand);
	const { page, title, head, name } = columnOf(ctx, scene);
	fill(ctx, field);

	const height = head + page.block.height + 110;
	const middle = head + (page.top + page.bottom) / 2;
	const seen = (VIEW.bottom - VIEW.top) / STOPS[0].zoom;
	let zoom: number = STOPS[0].zoom;
	let focus = Math.min(height, seen) / 2;
	for (const [index, stop] of STOPS.entries()) {
		if (index === 0) continue;
		const done = snap((local - stop.at) / 0.5);
		zoom = mix(zoom, stop.zoom, done);
		focus = mix(focus, index === 1 ? (focus + middle) / 2 : middle, done);
	}
	const near = snap((local - 1.9) / 0.5);
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, VIEW.top, WIDTH, HEIGHT - VIEW.top);
	ctx.clip();
	ctx.translate(
		WIDTH / 2,
		(VIEW.top + VIEW.bottom) / 2 + (1 - snap(local / 0.7)) * HEIGHT,
	);
	ctx.scale(zoom, zoom);
	ctx.translate(-WIDTH / 2, -focus);
	ctx.fillStyle = WHITE;
	ctx.fillRect(0, 0, WIDTH, height);
	ctx.fillStyle = INK;
	const x = LEFT + 30;
	if (title) write(ctx, title, x, 110);
	writePage(ctx, page, x, head, mix(0.75, 0.22, near));
	drawBars(
		ctx,
		page.block,
		page.marks,
		x,
		head,
		{ bar: darkened(field, 0.8), ink: on },
		local - 2.5,
	);
	ctx.restore();

	ctx.fillStyle = field;
	ctx.fillRect(0, 0, WIDTH, VIEW.top);
	ctx.fillRect(0, BOTTOM + 20, WIDTH, HEIGHT);
	drawTile(ctx, solid, LEFT, TOP, 112);
	ctx.fillStyle = on;
	drawName(ctx, name, [scene.when, scene.origin].filter(Boolean).join(" · "));
	drawFoot(ctx, brand);
}

type Half = {
	name: Block;
	figure: Block;
	counts: Block | null;
	words: Block;
	marks: Part[];
	height: number;
};

const halves = new WeakMap<CompareScene, [Half, Half]>();

function halvesOf(ctx: Context, scene: CompareScene): [Half, Half] {
	const known = halves.get(scene);
	if (known) return known;
	// Both numbers at one size, so neither looks larger than it is.
	const size = Math.min(
		...scene.sides.map(
			({ figure }) =>
				fitLine(
					ctx,
					figure.short,
					FONTS.loud,
					// Leaves room beside it for what it counts.
					figure.counts ? INNER - 260 : INNER,
					330,
					-0.06,
				).size,
		),
	);
	const make = (side: Side): Half => {
		const figure = fitLine(
			ctx,
			side.figure.short,
			FONTS.loud,
			INNER,
			size,
			-0.06,
		);
		const beside = INNER - widest(ctx, figure) - 24;
		const text = `“${side.text}”`;
		const words = fitText(ctx, text, FONTS.plain, INNER, 230, 50, 30, {
			tracking: -0.015,
			leading: 1.24,
			balance: true,
		});
		return {
			name: nameOf(ctx, side, 38),
			figure,
			counts: side.figure.counts
				? fitText(
						ctx,
						side.figure.counts,
						FONTS.loud,
						beside,
						180,
						60,
						26,
						LOUD,
					)
				: null,
			words,
			marks: partsOf(ctx, text, words, {
				start: side.marked.start + 1,
				end: side.marked.end + 1,
			}),
			height: 130 + figure.size * TALL + 44 + words.height,
		};
	};
	const made: [Half, Half] = [make(scene.sides[0]), make(scene.sides[1])];
	halves.set(scene, made);
	return made;
}

const SPLIT = 925;

/** Two fields, one amount on each. */
function drawCompare(
	ctx: Context,
	scene: CompareScene,
	{ local, solidOf, brand }: Moment,
) {
	const both = halvesOf(ctx, scene);
	const [above, below] = scene.sides;
	const first = colorsOf(above.publisher, solidOf(above.publisher), brand);
	const own = colorsOf(below.publisher, solidOf(below.publisher), brand);
	const second = own.field === first.field ? { field: SHEET, on: INK } : own;
	fill(ctx, first.field);
	for (const at of [0, 1] as const) {
		const side = scene.sides[at];
		const half = both[at];
		const { field, on } = at === 0 ? first : second;
		const since = local - 0.2 - at;
		ctx.save();
		if (at === 1) {
			// The second field comes up over the first.
			ctx.translate(0, (1 - snap((local - 0.9) / 0.6)) * (HEIGHT - SPLIT));
			ctx.fillStyle = field;
			ctx.fillRect(0, SPLIT, WIDTH, HEIGHT);
		}
		ctx.fillStyle = on;
		drawFoot(ctx, brand);
		const [from, to] = at === 0 ? [TOP, SPLIT] : [SPLIT, BOTTOM + 30];
		let y = from + (to - from - half.height) / 2;
		drawTile(ctx, solidOf(side.publisher), LEFT, y, 88);
		ctx.fillStyle = on;
		drawName(
			ctx,
			half.name,
			[side.when, side.origin].filter(Boolean).join(" · "),
			y,
			88,
		);
		y += 130;
		const tall = half.figure.size * TALL;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, y - 20, WIDTH, tall + 20 + half.figure.size * 0.07);
		ctx.clip();
		numeral(
			ctx,
			half.figure,
			LEFT,
			y + tall + (1 - snap(since / 0.55)) * (tall + 40),
		);
		ctx.restore();
		if (half.counts) {
			rising(
				ctx,
				half.counts,
				LEFT + widest(ctx, half.figure) + 24,
				y + tall - half.counts.height + 6,
				(since - 0.25) / 0.5,
			);
		}
		y += tall + 44;
		spoken(ctx, half.words, LEFT, y, since - 0.35, 0.6);
		const bars = { bar: on, ink: field };
		drawBars(ctx, half.words, half.marks, LEFT, y, bars, since - 1.1);
		ctx.restore();
	}
}

type CaveatLayout = { body: Block; turn: Block | null };

const caveats = new WeakMap<CaveatScene, CaveatLayout>();

function caveatOf(ctx: Context, scene: CaveatScene): CaveatLayout {
	const known = caveats.get(scene);
	if (known) return known;
	const { body, turn } = turnOf(scene.text);
	const room = BOTTOM - TOP - HEADER - 130;
	for (let size = 156; ; size -= 4) {
		const set = (text: string) =>
			fitText(ctx, text, FONTS.loud, INNER, 0, size, size, LOUD);
		const made = { body: set(body), turn: turn ? set(turn) : null };
		const height = made.body.height + (made.turn ? made.turn.height + 36 : 0);
		const fits =
			height <= room && made.body.whole && (made.turn?.whole ?? true);
		if (!fits && size > 32) continue;
		caveats.set(scene, made);
		return made;
	}
}

/** The colour goes, and only the words and one stroke of it are left. */
function drawCaveat(
	ctx: Context,
	scene: CaveatScene,
	{ local, solidOf, brand }: Moment,
) {
	const solid = solidOf(scene.publisher);
	const { field } = colorsOf(scene.publisher, solid, brand);
	const { body, turn } = caveatOf(ctx, scene);
	fill(ctx, SHEET);
	drawTile(ctx, solid, LEFT, TOP, 112);
	const label = fitLine(ctx, "Needs context", FONTS.loud, INNER, 44, -0.02);
	const wide = widest(ctx, label) + 48;
	ctx.fillStyle = INK;
	ctx.fillRect(LEFT + 140, TOP + 20, wide * snap((local - 0.3) / 0.5), 72);
	ctx.save();
	ctx.globalAlpha = clamp((local - 0.5) / 0.2);
	ctx.fillStyle = WHITE;
	write(ctx, label, LEFT + 164, TOP + 34);
	ctx.restore();

	const y = TOP + HEADER + 60;
	ctx.fillStyle = INK;
	rising(ctx, body, LEFT, y, (local - 0.35) / 0.55);
	if (turn) {
		const after = 0.35 + body.lines.length * 0.1 + 0.35;
		const top = y + body.height + 36;
		ctx.fillStyle = brightness(field) > 0.36 ? INK : field;
		rising(ctx, turn, LEFT, top, (local - after) / 0.55);
	}
	ctx.fillStyle = field;
	ctx.fillRect(0, HEIGHT - 44, WIDTH * settle((local - 0.2) / 1.2), 44);
	ctx.fillStyle = INK;
	drawFoot(ctx, brand);
}
