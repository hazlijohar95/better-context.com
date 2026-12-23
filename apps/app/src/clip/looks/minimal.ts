import "@fontsource/inter/300.css";
import "@fontsource/inter/500.css";
import type {
	ArticleScene,
	CaveatScene,
	CompareScene,
	QuoteScene,
	Said,
} from "@better-context/backend/lib/scenes";
import { darkened, INK, lightened, WHITE } from "../color";
import type { Brand } from "../film";
import { fitCaveat, fitPair, fitQuote, once } from "../fit";
import { HEIGHT, type Look, type Moment, WIDTH } from "../look";
import { clamp, mix, settle, smooth } from "../motion";
import { pageOf, writePage } from "../page";
import { drawSign } from "../sign";
import type { Solid } from "../solid";
import {
	type Block,
	type Context,
	fitLine,
	fitText,
	type Part,
	SANS,
	widest,
	write,
	writeParts,
} from "../text";
import { numeral, TALL } from "../words";

// A white page and one line. The line is drawn first, and then fills as the scene
// goes on. Nothing is covered in colour: the words that matter stay, and the
// others step back. When a quote needs context, the page turns black.

const FONTS = {
	plain: `500 {}px Inter, ${SANS}`,
	fine: `300 {}px Inter, ${SANS}`,
};

const LEFT = 96;
const INNER = WIDTH - LEFT * 2;
/** Clear of the space phones cover with their own controls. */
const TOP = 190;
const BOTTOM = 1640;
const LINE = TOP + 118;
const OPENING = 1.3;

const PAPER = "#fbfbf8";
const QUIET = "rgba(17,17,19,0.6)";
const HAIR = "rgba(17,17,19,0.16)";
/** How far the words that aren't marked step back. */
const BACK = 0.42;

const FIGURE = { font: FONTS.fine, tracking: -0.065 };
const COUNTS = { font: FONTS.plain, tracking: -0.02, leading: 1.15 };
const WORDS = {
	font: FONTS.plain,
	tracking: -0.032,
	leading: 1.2,
	balance: true,
};

export const minimal: Look = {
	fonts: Object.values(FONTS),
	letter: FONTS.plain,
	opening: OPENING,
	scenes: {
		quote: drawQuote,
		article: drawArticle,
		compare: drawCompare,
		caveat: drawCaveat,
	},
	/** The page goes blank, and the next one is there. */
	cut: {
		quotesFlow: false,
		seconds: 0.6,
		reveal(ctx, done) {
			ctx.save();
			ctx.globalAlpha = smooth(done * 2);
			ctx.fillStyle = PAPER;
			ctx.fillRect(0, 0, WIDTH, HEIGHT);
			ctx.restore();
			ctx.beginPath();
			if (done >= 0.5) ctx.rect(0, 0, WIDTH, HEIGHT);
			ctx.clip();
		},
	},
};

const accentOf = ({ accent }: Solid, brand: Brand | undefined): string =>
	darkened(brand?.color ?? accent ?? INK, 0.6);

/** Draws what comes in slowly, from a little below. */
function arriving(ctx: Context, since: number, paint: () => void, far = 26) {
	const here = settle(since / 1.1);
	if (here <= 0) return;
	ctx.save();
	ctx.globalAlpha *= clamp(since / 0.7);
	ctx.translate(0, (1 - here) * far);
	paint();
	ctx.restore();
}

function small(
	ctx: Context,
	text: string,
	x: number,
	y: number,
	size = 28,
	width = WIDTH - LEFT - x,
) {
	const line = fitLine(ctx, text, FONTS.plain, width, size, -0.01);
	write(ctx, line, x, y - line.size / 2);
}

function drawFoot(ctx: Context, brand: Brand | undefined, dark = false) {
	ctx.save();
	ctx.fillStyle = dark ? WHITE : INK;
	drawSign(ctx, brand, FONTS.plain, LEFT, 1704);
	ctx.globalAlpha = 0.55;
	small(ctx, "Sources in description", LEFT, 1762, 26);
	ctx.restore();
}

/** Who it is, over the line, and when, at its other end. */
function drawHead(
	ctx: Context,
	said: Pick<Said, "publisher" | "when">,
	solid: Solid,
	name: Block,
) {
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(solid.flat, LEFT - 6, TOP - 6, 84, 84);
	const x = LEFT + 96;
	ctx.fillStyle = INK;
	write(ctx, name, x, TOP + 21 - name.height / 2);
	ctx.fillStyle = QUIET;
	const about = fitText(ctx, said.when, FONTS.plain, INNER - 96, 58, 26, 18, {
		tracking: -0.01,
		leading: 1.12,
	});
	write(ctx, about, x, TOP + 27 + name.height / 2);
}

const nameOf = (ctx: Context, publisher: string) =>
	fitText(ctx, publisher, FONTS.plain, INNER - 96, 60, 36, 22, {
		tracking: -0.025,
		leading: 1.1,
	});

/** All of it faint, and as much in colour as the scene is through. */
function drawLine(
	ctx: Context,
	y: number,
	color: string,
	drawn: number,
	through: number,
) {
	ctx.fillStyle = HAIR;
	ctx.fillRect(LEFT, y, INNER * drawn, 2);
	ctx.fillStyle = color;
	ctx.fillRect(LEFT, y - 1, INNER * clamp(through), 4);
}

/** The words, of which the marked ones are left standing. */
function drawWords(
	ctx: Context,
	words: Block,
	{ marks, rest }: { marks: readonly Part[]; rest: readonly Part[] },
	x: number,
	y: number,
	back: number,
) {
	ctx.save();
	ctx.globalAlpha *= mix(1, BACK, back);
	writeParts(ctx, words, rest, x, y);
	ctx.restore();
	writeParts(ctx, words, marks, x, y);
}

const quoteOf = once((ctx: Context, scene: QuoteScene) => ({
	name: nameOf(ctx, scene.publisher),
	opening: fitText(ctx, scene.publisher, FONTS.plain, INNER, 460, 128, 52, {
		tracking: -0.045,
		leading: 1.04,
		balance: true,
	}),
	said: fitQuote(ctx, scene, {
		figure: FIGURE,
		counts: COUNTS,
		words: WORDS,
		width: INNER,
		room: BOTTOM - LINE - 170,
		sizes: [430, 300],
		countsSize: 50,
		gaps: [30, 90],
		alone: 104,
		beside: 76,
		smallest: 46,
	}),
}));

function drawQuote(ctx: Context, scene: QuoteScene, moment: Moment) {
	const { local, seconds, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const color = accentOf(solid, brand);
	const { name, opening, said } = quoteOf(ctx, scene);
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);

	const away = scene.opens ? smooth((local - OPENING + 0.55) / 0.8) : 1;
	const line = mix(HEIGHT / 2, LINE, away);
	drawLine(
		ctx,
		line,
		color,
		scene.opens ? smooth(local / 0.8) : 1,
		(local - (scene.opens ? OPENING : 0.3)) / (seconds - 0.6),
	);
	if (away < 1) {
		ctx.save();
		ctx.globalAlpha = 1 - clamp(away * 2.5);
		arriving(ctx, local - 0.2, () => {
			ctx.fillStyle = INK;
			write(ctx, opening, LEFT - 4, line - opening.height - 34);
			ctx.imageSmoothingQuality = "high";
			ctx.drawImage(solid.flat, LEFT - 10, line + 44, 132, 132);
		});
		ctx.restore();
	}
	const since = local - (scene.opens ? OPENING - 0.1 : 0.3);
	ctx.save();
	ctx.globalAlpha = clamp(since / 0.5);
	drawHead(ctx, scene, solid, name);
	ctx.restore();

	const y = LINE + 90 + Math.max(0, (BOTTOM - LINE - 170 - said.height) * 0.38);
	const { figure, counts } = said;
	ctx.fillStyle = INK;
	if (figure) {
		arriving(
			ctx,
			since - 0.15,
			() => numeral(ctx, figure, LEFT, y + figure.size * TALL),
			50,
		);
	}
	if (counts) {
		arriving(ctx, since - 0.45, () => {
			ctx.fillStyle = QUIET;
			write(ctx, counts, LEFT, y + said.countsAt);
		});
	}
	const from = since - (figure ? 0.75 : 0.2);
	arriving(ctx, from, () => {
		ctx.fillStyle = INK;
		const back = smooth((from - 1.1) / 0.9);
		drawWords(ctx, said.words, said, LEFT, y + said.wordsAt, back);
	});
	if (scene.origin) {
		ctx.save();
		ctx.globalAlpha = clamp(from);
		ctx.fillStyle = QUIET;
		small(ctx, scene.origin, LEFT, BOTTOM - 8, 26);
		ctx.restore();
	}
	drawFoot(ctx, brand);
}

const VIEW = { top: LINE + 4, bottom: BOTTOM - 10 };

const pageIn = once((ctx: Context, scene: ArticleScene) => {
	const title = scene.title
		? fitText(ctx, scene.title, FONTS.plain, INNER, 420, 92, 48, {
				tracking: -0.04,
				leading: 1.06,
				balance: true,
			})
		: null;
	return {
		name: nameOf(ctx, scene.publisher),
		title,
		head: 100 + (title ? title.height + 70 : 0),
		page: pageOf(ctx, scene, FONTS.plain, {
			width: INNER,
			room: VIEW.bottom - VIEW.top - 260,
			largest: 58,
			smallest: 24,
			tracking: -0.025,
			leading: 1.36,
		}),
	};
});

/** Reads down the page to the words, and stops there. */
function drawArticle(ctx: Context, scene: ArticleScene, moment: Moment) {
	const { local, seconds, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const { name, title, head, page } = pageIn(ctx, scene);
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);

	const target =
		(VIEW.top + VIEW.bottom) / 2 - head - (page.top + page.bottom) / 2;
	const y = mix(VIEW.top, Math.min(VIEW.top, target), smooth(local / 2.6));
	const back = smooth((local - 2.1) / 0.9);
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, VIEW.top, WIDTH, VIEW.bottom - VIEW.top);
	ctx.clip();
	ctx.globalAlpha = clamp((local - 0.2) / 0.6);
	ctx.fillStyle = INK;
	if (title) {
		ctx.save();
		ctx.globalAlpha *= mix(1, 0.2, back);
		write(ctx, title, LEFT, y + 100);
		ctx.restore();
	}
	writePage(ctx, page, LEFT, y + head, mix(0.8, 0.2, back));
	ctx.restore();
	underline(
		ctx,
		page.block,
		page.marks,
		LEFT,
		y + head,
		accentOf(solid, brand),
		(local - 2.6) / 0.9,
	);
	fade(ctx, VIEW.top, 1);
	fade(ctx, VIEW.bottom, -1);

	ctx.save();
	ctx.globalAlpha = clamp((local - 0.2) / 0.5);
	drawHead(
		ctx,
		{
			...scene,
			when: [scene.when, scene.origin].filter(Boolean).join(" · "),
		},
		solid,
		name,
	);
	ctx.restore();
	drawLine(ctx, LINE, accentOf(solid, brand), 1, (local - 0.3) / seconds);
	drawFoot(ctx, brand);
}

/** A thin line under each of the marked words. */
function underline(
	ctx: Context,
	block: Block,
	marks: readonly Part[],
	x: number,
	y: number,
	color: string,
	done: number,
) {
	let left = marks.reduce((sum, mark) => sum + mark.width, 0) * smooth(done);
	ctx.fillStyle = color;
	for (const mark of marks) {
		if (left <= 0) return;
		ctx.fillRect(
			x + mark.x,
			y + (mark.line + 0.5) * block.leading + block.size * 0.5,
			Math.min(left, mark.width),
			5,
		);
		left -= mark.width;
	}
}

/** The page's own white, over the edge where text comes in or goes. */
function fade(ctx: Context, y: number, way: 1 | -1) {
	const end = y + 130 * way;
	const over = ctx.createLinearGradient(0, y, 0, end);
	over.addColorStop(0, PAPER);
	over.addColorStop(1, "rgba(251,251,248,0)");
	ctx.fillStyle = over;
	ctx.fillRect(0, Math.min(y, end), WIDTH, 130);
}

const pairOf = once((ctx: Context, scene: CompareScene) => {
	const halves = fitPair(ctx, scene, {
		figure: FIGURE,
		counts: COUNTS,
		words: { ...WORDS, leading: 1.26 },
		width: INNER,
		size: 330,
		room: 220,
		largest: 48,
	});
	const [one, two] = scene.sides;
	return [
		{ side: one, half: halves[0], name: nameOf(ctx, one.publisher) },
		{ side: two, half: halves[1], name: nameOf(ctx, two.publisher) },
	] as const;
});

/** One over the other, with the line between them. */
function drawCompare(ctx: Context, scene: CompareScene, moment: Moment) {
	const { local, seconds, brand } = moment;
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	const middle = (TOP + BOTTOM) / 2;
	const color = accentOf(moment.solidOf(scene.sides[0].publisher), brand);
	drawLine(ctx, middle, color, smooth(local / 0.8), (local - 0.3) / seconds);
	for (const [at, { side, half, name }] of pairOf(ctx, scene).entries()) {
		const solid = moment.solidOf(side.publisher);
		const top = at === 0 ? TOP : middle + 60;
		const tall = half.figure.size * TALL;
		arriving(ctx, local - 0.3 - at * 1.1, () => {
			ctx.save();
			ctx.translate(0, top - TOP);
			drawHead(
				ctx,
				{
					...side,
					when: [side.when, side.origin].filter(Boolean).join(" · "),
				},
				solid,
				name,
			);
			ctx.restore();
			ctx.fillStyle = INK;
			const base = top + 136 + tall;
			numeral(ctx, half.figure, LEFT, base);
			ctx.fillStyle = QUIET;
			if (half.counts) {
				const x = LEFT + widest(ctx, half.figure) + 28;
				write(ctx, half.counts, x, base - half.counts.height + 8);
			}
			const y = base + 44;
			ctx.fillStyle = INK;
			const back = smooth((local - 2.4 - at * 0.4) / 0.9);
			drawWords(ctx, half.words, half, LEFT, y, back);
		});
	}
	drawFoot(ctx, brand);
}

const caveatOf = once((ctx: Context, scene: CaveatScene) =>
	fitCaveat(ctx, scene, {
		type: { ...WORDS, tracking: -0.042, leading: 1.08 },
		width: INNER,
		room: BOTTOM - LINE - 150,
		largest: 128,
		gap: 44,
	}),
);

/** The page turns black. What it comes down to is all that is bright. */
function drawCaveat(ctx: Context, scene: CaveatScene, moment: Moment) {
	const { local, seconds, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const { body, turn, height } = caveatOf(ctx, scene);
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	ctx.save();
	ctx.globalAlpha = smooth((local - 0.25) / 0.6);
	ctx.fillStyle = INK;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	ctx.restore();

	ctx.fillStyle = WHITE;
	arriving(ctx, local - 0.6, () => {
		small(ctx, "Needs context", LEFT, LINE - 46, 40);
	});
	ctx.fillStyle = "rgba(255,255,255,0.25)";
	ctx.fillRect(LEFT, LINE, INNER * smooth((local - 0.5) / 0.8), 2);
	ctx.fillStyle = lightened(brand?.color ?? solid.accent ?? WHITE, 0.05);
	ctx.fillRect(LEFT, LINE - 1, INNER * clamp((local - 0.8) / seconds), 4);

	const y = LINE + 90 + Math.max(0, (BOTTOM - LINE - 150 - height) * 0.38);
	ctx.fillStyle = WHITE;
	const after = local - 1.7;
	arriving(ctx, local - 0.8, () => {
		ctx.globalAlpha *= turn ? mix(1, 0.55, smooth(after / 0.8)) : 1;
		write(ctx, body, LEFT - 4, y);
	});
	if (turn) {
		arriving(ctx, after, () => {
			write(ctx, turn, LEFT - 4, y + body.height + 44);
		});
	}
	drawFoot(ctx, brand, true);
}
