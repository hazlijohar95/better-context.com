import "@fontsource/barlow-condensed/700.css";
import "@fontsource/dm-mono/400.css";
import "@fontsource/inter/700.css";
import "@fontsource/lora/400.css";
import "@fontsource/lora/400-italic.css";
import type {
	ArticleScene,
	CaveatScene,
	CompareScene,
	QuoteScene,
	Side,
} from "@better-context/backend/lib/scenes";
import { COLORS as BRAND } from "@better-context/brand/colors";
import { channelsOf, lightened } from "../color";
import type { Brand } from "../film";
import { HEIGHT, type Look, type Moment, WIDTH } from "../look";
import { clamp, mix, settle, smooth } from "../motion";
import { type Page, pageOf, writePage } from "../page";
import {
	belowTear,
	drawSheet,
	fibre,
	grain,
	highlighter,
	penLine,
	sheet,
	surfaceOf,
} from "../paper";
import { drawSign } from "../sign";
import { drawSolid, type Solid } from "../solid";
import {
	type Block,
	type Context,
	fitLine,
	fitText,
	type Part,
	partsOf,
	SANS,
	SERIF,
	turnOf,
	widest,
	write,
} from "../text";

// Research laid out on a desk: torn paper, a highlighter, and the publisher's
// logo as an object.
//
// A publisher opens with their logo, which then stays above their quotes. Yellow
// starts as the highlighter on the words that matter. When a quote needs context,
// it takes over the screen. Things arrive fast, settle, and keep moving a little.

/** Each has one job. */
const FONTS = {
	figure: `700 {}px "Barlow Condensed", ${SANS}`,
	title: `700 {}px Inter, ${SANS}`,
	quote: `400 {}px Lora, ${SERIF}`,
	aside: `italic 400 {}px Lora, ${SERIF}`,
	label: '400 {}px "DM Mono", ui-monospace, Menlo, monospace',
};

const MIDDLE = WIDTH / 2;
/** Clear of the space phones cover with their own controls. */
const TOP = 180;
const BOTTOM = 1650;
const OPENING = 1.5;
/** How long a quote takes to leave. */
const LEAVE = 0.3;

const COLORS = {
	light: "#f7f3e8",
	muted: BRAND["night-ink-2"],
	ink: BRAND.graphite,
	print: BRAND["ink-2"],
	marker: BRAND.gold,
	rule: "rgba(17,17,19,0.75)",
	hairline: "rgba(17,17,19,0.22)",
};
/** Tight for what is read as a shape, open for what is small. */
const TITLE = { tracking: -0.045, leading: 1.04, balance: true };
const LABEL = { tracking: 0.09, leading: 1.4 };

export const editorial: Look = {
	fonts: Object.values(FONTS),
	letter: FONTS.figure,
	opening: OPENING,
	scenes: {
		quote(ctx, scene, moment) {
			drawBack(ctx, true, moment);
			drawQuote(ctx, scene, moment);
			drawFoot(ctx, COLORS.light, moment.brand);
		},
		article(ctx, scene, moment) {
			drawBack(ctx, true, moment);
			drawArticle(ctx, scene, moment);
			drawFoot(ctx, COLORS.light, moment.brand);
		},
		compare(ctx, scene, moment) {
			drawBack(ctx, true, moment);
			drawCompare(ctx, scene, moment);
			drawFoot(ctx, COLORS.light, moment.brand);
		},
		caveat(ctx, scene, moment) {
			drawBack(ctx, false, moment);
			drawCaveat(ctx, scene, moment);
			drawFoot(ctx, COLORS.ink, moment.brand);
		},
	},
	/** The next scene is torn paper, pulled up over the last. */
	cut: {
		quotesFlow: true,
		seconds: 0.55,
		reveal(ctx, done, index) {
			const y = HEIGHT + 60 - (HEIGHT + 160) * smooth(done);
			belowTear(ctx, y - 16, WIDTH, HEIGHT, index * 7);
			fibre(ctx);
			belowTear(ctx, y, WIDTH, HEIGHT, index * 7 + 1);
			ctx.clip();
		},
	},
};

/** Someone's own colour does what the yellow does, light enough to read on. */
const markerOf = (brand: Brand | undefined): string =>
	brand?.color ? lightened(brand.color, 0.42) : COLORS.marker;

function drawFoot(ctx: Context, color: string, brand: Brand | undefined) {
	ctx.fillStyle = color;
	drawSign(ctx, brand, FONTS.title, MIDDLE, 1712, "center");
	ctx.globalAlpha = 0.45;
	label(ctx, "Sources in description", MIDDLE, 1762, 22, "center");
	ctx.globalAlpha = 1;
}

let darkest: HTMLCanvasElement | undefined;
/** The last one, because a clip has one colour. */
let lightest: { of: string | undefined; back: HTMLCanvasElement } | undefined;

function drawBack(ctx: Context, dark: boolean, { time, brand }: Moment) {
	if (dark) {
		darkest ??= darkBack();
		ctx.drawImage(darkest, 0, 0);
	} else {
		if (lightest?.of !== brand?.color || !lightest) {
			lightest = {
				of: brand?.color,
				back: lightBack(
					brand?.color ? channelsOf(markerOf(brand)) : [254, 225, 62],
				),
			};
		}
		ctx.drawImage(lightest.back, 0, 0);
	}
	grain(ctx, 0, 0, WIDTH, HEIGHT, Math.floor(time * 10) % 7, dark ? 0.22 : 0.4);
}

function darkBack(): HTMLCanvasElement {
	const back = surfaceOf(WIDTH, HEIGHT, [20, 21, 21], 15, 3);
	const ctx = back.getContext("2d");
	if (!ctx) return back;
	ctx.fillStyle = "rgba(255,255,255,0.022)";
	for (let x = 0; x <= WIDTH; x += 90) ctx.fillRect(x, 0, 2, HEIGHT);
	for (let y = 15; y <= HEIGHT; y += 90) ctx.fillRect(0, y, WIDTH, 2);
	ctx.fillStyle = "rgba(255,255,255,0.1)";
	for (let x = 90; x < WIDTH; x += 180) {
		for (let y = 105; y < HEIGHT; y += 180) {
			ctx.fillRect(x - 6, y, 14, 2);
			ctx.fillRect(x, y - 6, 2, 14);
		}
	}
	const shade = ctx.createRadialGradient(MIDDLE, 800, 300, MIDDLE, 860, 1250);
	shade.addColorStop(0, "rgba(0,0,0,0)");
	shade.addColorStop(1, "rgba(0,0,0,0.72)");
	ctx.fillStyle = shade;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	return back;
}

function lightBack(color: [number, number, number]): HTMLCanvasElement {
	const back = surfaceOf(WIDTH, HEIGHT, color, 13, 8);
	const ctx = back.getContext("2d");
	if (!ctx) return back;
	const shade = ctx.createRadialGradient(MIDDLE, 760, 300, MIDDLE, 860, 1300);
	shade.addColorStop(0, "rgba(255,255,255,0.1)");
	shade.addColorStop(1, "rgba(200,130,0,0.16)");
	ctx.fillStyle = shade;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	return back;
}

function label(
	ctx: Context,
	text: string,
	x: number,
	y: number,
	size: number,
	align: CanvasTextAlign = "left",
) {
	ctx.font = FONTS.label.replace("{}", String(size));
	ctx.letterSpacing = `${size * LABEL.tracking}px`;
	ctx.textAlign = align;
	ctx.textBaseline = "middle";
	ctx.fillText(text.toUpperCase(), x, y);
	ctx.textAlign = "left";
}

type Badge = { y: number; size: number; name: Block };

type QuoteLayout = {
	badge?: Badge;
	figure?: { block: Block; y: number; tall: number };
	counts?: { text: string; y: number };
	card: Card;
	/** The top of the card. */
	y: number;
};

type Card = {
	paper: HTMLCanvasElement;
	height: number;
	publisher: Block;
	/** The date sits beside the publisher, or under it when there's no room. */
	whenBelow: boolean;
	head: number;
	words: Block;
	origin: Block | null;
	/** The page's title, when it fits beside the site. */
	title: Block | null;
};

const layouts = new WeakMap<QuoteScene, QuoteLayout>();

const CARD = 936;
const PADDING = 54;
const INNER = CARD - PADDING * 2;
const SMALL = 25;

/** From everything at full size to the words alone, for a very long quote. */
const STEPS = [
	{ badge: 230, figure: 480 },
	{ badge: 200, figure: 340 },
	{ badge: 170, figure: 0 },
	{ badge: 0, figure: 0 },
];

function layoutOf(ctx: Context, scene: QuoteScene, seed: number): QuoteLayout {
	const known = layouts.get(scene);
	if (known) return known;
	for (const step of STEPS) {
		const name =
			step.badge > 0 &&
			fitText(
				ctx,
				scene.publisher,
				FONTS.title,
				860,
				130,
				step.badge * 0.27,
				36,
				TITLE,
			);
		const badge = name ? step.badge * 1.16 + 34 + name.height : 0;
		const shown = step.figure > 0 ? scene.figure : undefined;
		const block =
			shown && fitLine(ctx, shown.short, FONTS.figure, 960, step.figure, -0.02);
		const tall = block ? block.size * 0.72 : 0;
		const above =
			(badge ? badge + 44 : 0) +
			(block ? tall + 60 : 0) +
			(shown?.counts ? 78 : 0);
		const card = cardOf(ctx, scene, BOTTOM - TOP - above);
		const last = step === STEPS.at(-1);
		if (card.words.size < 44 && !last) continue;

		let y = Math.max(TOP, (TOP + BOTTOM - above - card.height) / 2);
		const layout: QuoteLayout = {
			card: { ...card, paper: sheet(CARD, card.height, seed) },
			y: y + above,
		};
		if (name) {
			layout.badge = { y: y + step.badge * 0.58, size: step.badge, name };
			y += badge + 44;
		}
		if (block) {
			layout.figure = { block, y, tall };
			y += tall + 60;
		}
		if (shown?.counts) layout.counts = { text: shown.counts, y: y + 8 };
		layouts.set(scene, layout);
		return layout;
	}
	throw new Error("Unreachable: the last step always fits");
}

function cardOf(
	ctx: Context,
	scene: QuoteScene,
	room: number,
): Omit<Card, "paper"> {
	const small = (text: string, width: number) =>
		fitText(ctx, text, FONTS.label, width, 110, SMALL, 18, LABEL);
	const widthOf = (block: Block) => {
		ctx.font = block.font;
		ctx.letterSpacing = `${block.tracking}px`;
		return Math.max(...block.lines.map((line) => ctx.measureText(line).width));
	};
	const when = widthOf(small(scene.when.toUpperCase(), INNER));
	const publisher = small(scene.publisher.toUpperCase(), INNER - 34);
	const whenBelow =
		publisher.lines.length > 1 || widthOf(publisher) + when + 74 > INNER;
	const origin = scene.origin
		? fitText(ctx, scene.origin, FONTS.label, INNER, 80, 23, 18)
		: null;
	const beside = scene.title
		? fitText(ctx, scene.title, FONTS.aside, 4000, 60, 28, 28)
		: null;
	const title =
		origin && beside && widthOf(origin) + widthOf(beside) + 40 <= INNER
			? beside
			: null;
	const head = publisher.height + (whenBelow ? SMALL * 1.4 : 0) + 18;
	const chrome =
		PADDING * 2 - 6 + head + 30 + (origin ? origin.height + 42 : 0);
	const words = fitText(
		ctx,
		`“${scene.text}”`,
		FONTS.quote,
		INNER,
		room - chrome,
		64,
		24,
		{ tracking: -0.012, leading: 1.26, balance: true },
	);
	const height = chrome + words.height;
	return { height, publisher, whenBelow, head, words, origin, title };
}

function drawQuote(
	ctx: Context,
	scene: QuoteScene,
	{ index, local, time, seconds, solidOf, before, next, brand }: Moment,
) {
	const solid = solidOf(scene.publisher);
	const seed = index * 11 + 3;
	const layout = layoutOf(ctx, scene, seed);
	const leaving = next ? clamp((local - seconds + LEAVE) / LEAVE) ** 3 : 0;
	// The badge stays where it is for the next quote from the same publisher.
	const from =
		before && !scene.opens ? layoutOf(ctx, before, seed - 11).badge : undefined;
	drawBadge(ctx, scene, solid, layout.badge, {
		from,
		local,
		time,
		gone: next?.opens ? leaving : 0,
	});
	const since = local - (scene.opens ? OPENING - 0.35 : 0);

	const { figure, counts, card } = layout;
	if (figure) {
		// The number rises into place from behind a line, and leaves the same way.
		const { block, tall } = figure;
		const arrived = settle(since / 0.65);
		const shift = (1 - arrived - leaving) * (tall * 1.25 + 40);
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, figure.y - 16, WIDTH, tall + 34);
		ctx.clip();
		ctx.fillStyle = COLORS.light;
		ctx.font = block.font;
		ctx.letterSpacing = `${block.tracking}px`;
		ctx.textBaseline = "alphabetic";
		ctx.textAlign = "center";
		ctx.fillText(
			block.lines[0] ?? "",
			MIDDLE + block.tracking / 2,
			figure.y + tall + shift,
		);
		ctx.restore();
	}
	if (counts) {
		ctx.save();
		ctx.globalAlpha = settle((since - 0.45) / 0.5) * (1 - leaving);
		ctx.fillStyle = markerOf(brand);
		label(ctx, counts.text, MIDDLE, counts.y, 34, "center");
		ctx.restore();
	}

	const lean = index % 2 === 0 ? 1 : -1;
	const arrived = settle((since - 0.15) / 0.8);
	ctx.save();
	ctx.translate(
		MIDDLE + Math.sin(time * 0.7) * 6 - leaving * WIDTH * 1.2,
		layout.y +
			card.height / 2 +
			(1 - arrived) * (HEIGHT + 120 - layout.y) +
			Math.cos(time * 0.55) * 6,
	);
	ctx.rotate(
		((lean * 1.1 + (1 - arrived) * lean * 8 + Math.sin(time * 0.5) * 0.35) *
			Math.PI) /
			180,
	);
	ctx.translate(-CARD / 2, -card.height / 2);
	drawCard(ctx, scene, card, solid.accent, brand, index, since);
	ctx.restore();
}

/** The logo and the name: alone in the middle at first, then above the quote. */
function drawBadge(
	ctx: Context,
	scene: QuoteScene,
	solid: Solid,
	badge: Badge | undefined,
	{
		from,
		local,
		time,
		gone,
	}: { from: Badge | undefined; local: number; time: number; gone: number },
) {
	const accent = solid.accent ?? COLORS.marker;
	const opening = scene.opens ? 1 - smooth((local - OPENING + 0.6) / 0.65) : 0;
	if (!badge && opening === 0) return;
	const moved = from ? smooth(local / 0.5) : 1;
	const rest = {
		y: mix(from?.y ?? badge?.y ?? -300, badge?.y ?? -300, moved),
		size: mix(from?.size ?? badge?.size ?? 200, badge?.size ?? 200, moved),
	};
	const y = mix(rest.y, 780, opening);
	const size = mix(rest.size, 620, opening) * (1 - gone);
	const arrived = scene.opens ? settle(local / 0.9) : 1;

	ring(ctx, y, size * 0.6, {
		accent,
		drawn: scene.opens ? smooth((local - 0.1) / 0.9) : 0,
		shown: opening,
		time,
		alpha: arrived * (1 - gone),
	});
	drawSolid(ctx, solid, MIDDLE, y, size * mix(0.7, 1.3, arrived), {
		yaw: Math.sin(time * 1.1 + 0.5) * 0.5 - (1 - arrived) * 3.4,
		pitch: 0.12 + Math.sin(time * 0.8) * 0.12,
		roll: 0.1 + Math.sin(time * 0.65 + 1) * 0.12,
	});

	const name =
		badge?.name ??
		fitText(ctx, scene.publisher, FONTS.title, 860, 130, 54, 36, TITLE);
	const scale = mix(1, Math.min(1.75, 940 / widest(ctx, name)), opening);
	ctx.save();
	ctx.globalAlpha =
		(scene.opens ? settle((local - 0.3) / 0.6) : 1) * (1 - gone);
	ctx.translate(
		MIDDLE,
		y + size * 0.58 + 34 + opening * 40 + (1 - arrived) * 40,
	);
	ctx.scale(scale, scale);
	ctx.fillStyle = COLORS.light;
	ctx.textAlign = "center";
	write(ctx, name, name.tracking / 2, 0);
	ctx.restore();
}

/** Fine marks around the logo, and a line in its colour that is drawn once. */
function ring(
	ctx: Context,
	y: number,
	radius: number,
	{
		accent,
		drawn,
		shown,
		time,
		alpha,
	}: {
		accent: string;
		drawn: number;
		shown: number;
		time: number;
		alpha: number;
	},
) {
	ctx.save();
	ctx.translate(MIDDLE, y);
	ctx.rotate(time * 0.12);
	ctx.strokeStyle = COLORS.light;
	for (let mark = 0; mark < 72; mark++) {
		const long = mark % 6 === 0;
		ctx.globalAlpha = alpha * (long ? 0.6 : 0.24);
		ctx.lineWidth = Math.max(1.5, radius * (long ? 0.011 : 0.007));
		ctx.beginPath();
		ctx.moveTo(0, -radius);
		ctx.lineTo(0, -radius + radius * (long ? 0.075 : 0.03));
		ctx.stroke();
		ctx.rotate(Math.PI / 36);
	}
	if (drawn > 0 && shown > 0) {
		ctx.globalAlpha = alpha * shown;
		ctx.strokeStyle = accent;
		ctx.lineWidth = 5;
		ctx.lineCap = "round";
		ctx.beginPath();
		const start = -2.3 + time * 0.5;
		ctx.arc(0, 0, radius * 1.035, start, start + drawn * 4.3);
		ctx.stroke();
	}
	ctx.restore();
}

function drawCard(
	ctx: Context,
	scene: QuoteScene,
	card: Card,
	accent: string | null,
	brand: Brand | undefined,
	seed: number,
	time: number,
) {
	const { publisher, words, origin, title, height } = card;
	drawSheet(ctx, card.paper, 0, 0);

	let y = PADDING - 6;
	ctx.fillStyle = accent ?? COLORS.ink;
	ctx.fillRect(PADDING, y + publisher.leading / 2 - 9, 18, 18);
	ctx.fillStyle = COLORS.ink;
	write(ctx, publisher, PADDING + 34, y);
	if (card.whenBelow) {
		label(
			ctx,
			scene.when,
			PADDING + 34,
			y + publisher.height + SMALL * 0.7,
			SMALL,
		);
	} else {
		label(
			ctx,
			scene.when,
			CARD - PADDING,
			y + publisher.leading / 2,
			SMALL,
			"right",
		);
	}
	y += card.head;
	ctx.fillStyle = COLORS.rule;
	ctx.fillRect(PADDING, y, INNER, 2);
	y += 30;

	drawMarks(
		ctx,
		markerOf(brand),
		words,
		marksOf(ctx, scene, words),
		PADDING,
		y,
		seed,
		time,
	);
	ctx.fillStyle = COLORS.ink;
	write(ctx, words, PADDING, y);

	if (origin) {
		y = height - PADDING + 6 - origin.height;
		ctx.fillStyle = COLORS.hairline;
		ctx.fillRect(PADDING, y - 16, INNER, 2);
		ctx.fillStyle = COLORS.print;
		write(ctx, origin, PADDING, y);
		if (title) {
			ctx.textAlign = "right";
			write(ctx, title, CARD - PADDING, y + (origin.height - title.height) / 2);
			ctx.textAlign = "left";
		}
	}
}

/** Runs the highlighter over these words, line by line. */
function drawMarks(
	ctx: Context,
	marker: string,
	words: Block,
	marks: readonly Part[],
	x: number,
	y: number,
	seed: number,
	time: number,
) {
	const all = marks.reduce((sum, mark) => sum + mark.width, 0);
	const seconds = Math.min(1.4, 0.35 + all / 2400);
	let left = all * smooth((time - 0.85) / seconds);
	ctx.fillStyle = marker;
	for (const mark of marks) {
		if (left <= 0) break;
		highlighter(
			ctx,
			x + mark.x - 6,
			y + (mark.line + 0.1) * words.leading,
			mark.width + 12,
			words.leading * 0.84,
			seed * 31 + mark.line,
			Math.min(1, left / mark.width),
		);
		left -= mark.width;
	}
}

/** Where the marked words are on a card, one further along for its “. */
const marksOf = (
	ctx: Context,
	{ text, marked }: Side | QuoteScene,
	words: Block,
) =>
	partsOf(ctx, `“${text}”`, words, {
		start: marked.start + 1,
		end: marked.end + 1,
	});

type Sheet = {
	page: Page;
	title: Block | null;
	/** The top of the text. */
	head: number;
	height: number;
	paper: HTMLCanvasElement;
	name: Block;
};

const sheets = new WeakMap<ArticleScene, Sheet>();

/** How close the page comes, and how far away it starts. */
const NEAR = 1.1;
const FAR = 0.54;
/** The part of the screen the page has, under the name. */
const VIEW = { top: 470, bottom: BOTTOM };

function sheetOf(ctx: Context, scene: ArticleScene, seed: number): Sheet {
	const known = sheets.get(scene);
	if (known) return known;
	const page = pageOf(ctx, scene, FONTS.quote, {
		width: INNER,
		room: (VIEW.bottom - VIEW.top - 60) / NEAR,
		largest: 52,
		smallest: 22,
		tracking: -0.012,
		leading: 1.42,
	});
	const title = scene.title
		? fitText(ctx, scene.title, FONTS.title, INNER, 300, 76, 44, TITLE)
		: null;
	const head = PADDING * 1.5 + (title ? title.height + 60 : 0);
	const height = head + page.block.height + PADDING * 1.5;
	const made = {
		page,
		title,
		head,
		height,
		paper: sheet(CARD, height, seed),
		name: fitText(ctx, scene.publisher, FONTS.title, 940, 72, 54, 30, TITLE),
	};
	sheets.set(scene, made);
	return made;
}

/** The whole page first, then the camera goes in on the words. */
function drawArticle(
	ctx: Context,
	scene: ArticleScene,
	{ index, local, time, seconds, solidOf, brand }: Moment,
) {
	const { page, title, head, height, paper, name } = sheetOf(
		ctx,
		scene,
		index * 11 + 3,
	);
	const solid = solidOf(scene.publisher);
	const arrived = settle(local / 0.9);
	const near = smooth((local - 1) / 1.4);
	const zoom =
		mix(FAR, NEAR, near) * (1 + 0.02 * near * clamp((local - 2.4) / seconds));
	// From the top of the page to the middle of the quote.
	const seen = (VIEW.bottom - VIEW.top) / FAR;
	const focus = mix(
		Math.min(height, seen) / 2,
		head + (page.top + page.bottom) / 2,
		near,
	);
	ctx.save();
	ctx.translate(
		MIDDLE + Math.sin(time * 0.7) * 5,
		(VIEW.top + VIEW.bottom) / 2 + (1 - arrived) * HEIGHT,
	);
	ctx.rotate((mix(-3.2, -0.5, near) * Math.PI) / 180);
	ctx.scale(zoom, zoom);
	ctx.translate(-CARD / 2, -focus);
	drawSheet(ctx, paper, 0, 0);
	const faded = mix(0.85, 0.3, smooth((local - 1.7) / 0.7));
	ctx.fillStyle = COLORS.ink;
	if (title) {
		ctx.globalAlpha = mix(1, faded, near);
		write(ctx, title, PADDING, PADDING * 1.5);
		ctx.globalAlpha = 1;
		ctx.fillStyle = COLORS.rule;
		ctx.fillRect(PADDING, head - 34, INNER, 2);
	}
	drawMarks(
		ctx,
		markerOf(brand),
		page.block,
		page.marks,
		PADDING,
		head,
		index,
		local - 1.35,
	);
	ctx.fillStyle = COLORS.ink;
	writePage(ctx, page, PADDING, head, faded);
	ctx.restore();

	// Shade, so the name and the foot stay readable over the page.
	shade(ctx, 0, 510, 0.91);
	shade(ctx, HEIGHT, HEIGHT - 300, 0.7);
	drawSolid(ctx, solid, MIDDLE, 222, 190 * mix(0.7, 1.15, arrived), {
		yaw: Math.sin(time * 1.1 + 0.5) * 0.5 - (1 - arrived) * 3.4,
		pitch: 0.12 + Math.sin(time * 0.8) * 0.12,
		roll: 0.1 + Math.sin(time * 0.65 + 1) * 0.12,
	});
	ctx.save();
	ctx.globalAlpha = settle((local - 0.2) / 0.6);
	ctx.fillStyle = COLORS.light;
	ctx.textAlign = "center";
	write(ctx, name, MIDDLE + name.tracking / 2, 322);
	ctx.fillStyle = markerOf(brand);
	const about = fitText(
		ctx,
		[scene.when, scene.origin].filter(Boolean).join(" · ").toUpperCase(),
		FONTS.label,
		940,
		62,
		24,
		12,
		LABEL,
	);
	write(ctx, about, MIDDLE, 322 + name.height + 14);
	ctx.restore();
}

/** Dark at `from`, solid for the first part, gone at `to`. */
function shade(ctx: Context, from: number, to: number, solid: number) {
	const fade = ctx.createLinearGradient(0, from, 0, to);
	fade.addColorStop(0, "rgb(10,10,11)");
	fade.addColorStop(solid, "rgb(10,10,11)");
	fade.addColorStop(1, "rgba(10,10,11,0)");
	ctx.fillStyle = fade;
	ctx.fillRect(0, Math.min(from, to), WIDTH, Math.abs(to - from));
}

type Half = {
	name: Block;
	figure: Block;
	words: Block;
	origin: Block | null;
	paper: HTMLCanvasElement;
	card: number;
	height: number;
};

const halves = new WeakMap<CompareScene, [Half, Half]>();

const BETWEEN = 64;
const HEADER = 124;

function halvesOf(
	ctx: Context,
	{ sides }: CompareScene,
	seed: number,
): [Half, Half] {
	for (const [size, type] of [
		[430, 48],
		[370, 44],
		[310, 40],
		[240, 36],
		[170, 32],
	] as const) {
		// Both at one size, so neither looks larger than it is.
		const fitted = Math.min(
			...sides.map(
				({ figure }) =>
					fitLine(
						ctx,
						figure.short,
						FONTS.figure,
						// Leaves room beside it for what it counts.
						figure.counts ? CARD - 280 : CARD,
						size,
						-0.02,
					).size,
			),
		);
		const make = (side: Side, at: number): Half => {
			const words = fitText(
				ctx,
				`“${side.text}”`,
				FONTS.quote,
				INNER,
				0,
				type,
				type,
				{
					tracking: -0.012,
					leading: 1.26,
					balance: true,
				},
			);
			const origin = side.origin
				? fitText(ctx, side.origin, FONTS.label, INNER, 40, 22, 18)
				: null;
			const card = 72 + words.height + (origin ? origin.height + 14 : 0);
			const figure = fitLine(
				ctx,
				side.figure.short,
				FONTS.figure,
				CARD,
				fitted,
				-0.02,
			);
			return {
				name: fitText(ctx, side.publisher, FONTS.title, 780, 52, 46, 22, TITLE),
				figure,
				words,
				origin,
				card,
				paper: sheet(CARD, card, seed + at * 5),
				height: HEADER + figure.size * 0.72 + 34 + card,
			};
		};
		const made: [Half, Half] = [make(sides[0], 0), make(sides[1], 1)];
		const fits = made[0].height + made[1].height + BETWEEN <= BOTTOM - TOP + 60;
		if (fits || size === 170) return made;
	}
	throw new Error("Unreachable: the last size is always taken");
}

/** One amount over the other, each with its own words under it. */
function drawCompare(
	ctx: Context,
	scene: CompareScene,
	{ index, local, time, solidOf, brand }: Moment,
) {
	const { sides } = scene;
	const seed = index * 11 + 3;
	const both = halves.get(scene) ?? halvesOf(ctx, scene, seed);
	halves.set(scene, both);
	let y = (TOP + BOTTOM - both[0].height - both[1].height - BETWEEN) / 2;
	for (const at of [0, 1] as const) {
		const side = sides[at];
		const half = both[at];
		const since = local - 0.15 - at * 1.1;
		const arrived = settle(since / 0.8);
		const left = MIDDLE - CARD / 2;

		if (arrived > 0) {
			drawSolid(
				ctx,
				solidOf(side.publisher),
				left + 48,
				y + 46,
				118 * mix(0.4, 1, arrived),
				{
					yaw: Math.sin(time * 1.1 + at) * 0.5 - (1 - arrived) * 3.4,
					pitch: 0.12 + Math.sin(time * 0.8 + at) * 0.12,
					roll: 0.1,
				},
			);
		}
		ctx.save();
		ctx.globalAlpha = arrived;
		ctx.fillStyle = COLORS.light;
		write(ctx, half.name, left + 124, y + 34 - half.name.height / 2);
		ctx.fillStyle = COLORS.muted;
		label(ctx, side.when, left + 126, y + 80, 25);
		ctx.restore();
		let top = y + HEADER;

		const tall = half.figure.size * 0.72;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, top - 14, WIDTH, tall + 30);
		ctx.clip();
		ctx.fillStyle = COLORS.light;
		ctx.font = half.figure.font;
		ctx.letterSpacing = `${half.figure.tracking}px`;
		ctx.textBaseline = "alphabetic";
		ctx.textAlign = "left";
		const wide = ctx.measureText(half.figure.lines[0] ?? "").width;
		ctx.fillText(
			half.figure.lines[0] ?? "",
			left,
			top + tall + (1 - arrived) * (tall * 1.25 + 40),
		);
		ctx.restore();
		if (side.figure.counts) {
			const room = CARD - wide - 36;
			const counts = fitText(
				ctx,
				side.figure.counts.toUpperCase(),
				FONTS.label,
				room,
				tall,
				36,
				20,
				LABEL,
			);
			ctx.save();
			ctx.globalAlpha = settle((since - 0.4) / 0.5);
			ctx.fillStyle = markerOf(brand);
			write(ctx, counts, left + wide + 36, top + tall - counts.height + 6);
			ctx.restore();
		}
		top += tall;
		top += 34;

		const lean = at === 0 ? 1 : -1;
		const landed = settle((since - 0.2) / 0.8);
		ctx.save();
		ctx.translate(
			MIDDLE + Math.sin(time * 0.7 + at) * 4,
			top + half.card / 2 + (1 - landed) * (HEIGHT - top + 120),
		);
		ctx.rotate(
			((lean * (0.7 + (1 - landed) * 8) + Math.sin(time * 0.5) * 0.25) *
				Math.PI) /
				180,
		);
		ctx.translate(-CARD / 2, -half.card / 2);
		drawSheet(ctx, half.paper, 0, 0);
		const marks = marksOf(ctx, side, half.words);
		drawMarks(
			ctx,
			markerOf(brand),
			half.words,
			marks,
			PADDING,
			36,
			seed + at,
			since,
		);
		ctx.fillStyle = COLORS.ink;
		write(ctx, half.words, PADDING, 36);
		if (half.origin) {
			ctx.fillStyle = COLORS.print;
			write(ctx, half.origin, PADDING, half.card - 36 - half.origin.height);
		}
		ctx.restore();
		y += half.height + BETWEEN;
	}
}

type CaveatLayout = { size: number; body: Block; turn: Block | null };

const caveats = new WeakMap<CaveatScene, CaveatLayout>();

function caveatLayout(ctx: Context, scene: CaveatScene): CaveatLayout {
	const known = caveats.get(scene);
	if (known) return known;
	const { body, turn } = turnOf(scene.text);
	const width = 912;
	for (const size of [430, 280, 0]) {
		const room = BOTTOM - TOP - 200 - size;
		for (let type = 112; type >= 28; type -= 4) {
			const first = fitText(
				ctx,
				body,
				FONTS.title,
				width,
				0,
				type,
				type,
				TITLE,
			);
			const last = turn
				? fitText(ctx, turn, FONTS.aside, width, 0, type + 6, type + 6, {
						tracking: -0.03,
						leading: 1.1,
						balance: true,
					})
				: null;
			const fits =
				first.height + (last ? last.height + 14 : 0) <= room &&
				first.whole &&
				(last?.whole ?? true);
			if (!fits && (type > 28 || size > 0)) continue;
			if (type < 72 && size > 0) break;
			const layout = { size, body: first, turn: last };
			caveats.set(scene, layout);
			return layout;
		}
	}
	throw new Error("Unreachable: the last size is always taken");
}

function drawCaveat(
	ctx: Context,
	scene: CaveatScene,
	{ local, time, seconds, solidOf }: Moment,
) {
	const solid = solidOf(scene.publisher);
	const { size, body, turn } = caveatLayout(ctx, scene);
	const words = body.height + (turn ? turn.height + 14 : 0);
	const head = size > 0 ? size + 50 : 0;
	const top = (TOP + BOTTOM - head - 74 - words - 60) / 2;
	const arrived = settle((local - 0.1) / 0.8);
	const rise = (after: number) => (1 - settle((local - after) / 0.7)) * 130;
	const grown = 1 + 0.025 * clamp(local / seconds);

	ctx.save();
	ctx.translate(MIDDLE, HEIGHT / 2);
	ctx.scale(grown, grown);
	ctx.translate(-MIDDLE, -HEIGHT / 2);
	if (size > 0) {
		ctx.save();
		ctx.shadowColor = "rgba(90,60,0,0.35)";
		ctx.shadowBlur = 50;
		ctx.shadowOffsetY = 34;
		drawSolid(
			ctx,
			solid,
			MIDDLE,
			top + size / 2 + Math.sin(time * 1.3) * 8 + rise(0.1),
			size * 1.3,
			{
				yaw: -0.65 + Math.sin(local * 0.9) * 0.6 - (1 - arrived) * 2.4,
				pitch: 0.2 + Math.sin(time * 0.8) * 0.12,
				roll: 0.16 + Math.sin(time * 0.6) * 0.1,
			},
		);
		ctx.restore();
	}
	ctx.fillStyle = COLORS.ink;
	let y = top + head;
	label(ctx, "Needs context", MIDDLE, y + 18 + rise(0.15), 34, "center");
	y += 74;
	ctx.textAlign = "center";
	write(ctx, body, MIDDLE + body.tracking / 2, y + rise(0.2));
	y += body.height;
	if (turn) {
		y += 14;
		write(ctx, turn, MIDDLE + turn.tracking / 2, y + rise(0.32));
		y += turn.height;
	}
	ctx.textAlign = "left";
	const width = Math.min(700, widest(ctx, turn ?? body) * 0.94);
	ctx.fillStyle = solid.accent ?? COLORS.ink;
	penLine(
		ctx,
		MIDDLE - width / 2,
		y + 30,
		width,
		4,
		smooth((local - 0.95) / 0.5),
	);
	ctx.restore();
}
