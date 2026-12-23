import "@fontsource/barlow-condensed/700.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import type {
	ArticleScene,
	CaveatScene,
	CompareScene,
	QuoteScene,
	Said,
} from "@better-context/backend/lib/scenes";
import { darkened, INK, inkOn, WHITE } from "../color";
import type { Brand } from "../film";
import { fitCaveat, fitPair, fitQuote, once } from "../fit";
import { HEIGHT, type Look, type Moment, WIDTH } from "../look";
import { clamp, mix, smooth, snap } from "../motion";
import { pageOf, writePage } from "../page";
import { drawSign } from "../sign";
import type { Solid } from "../solid";
import {
	type Block,
	type Context,
	fitLine,
	fitText,
	SANS,
	widest,
	write,
} from "../text";
import { drawBars, drawTile, numeral, TALL } from "../words";

// A news studio. Slanted panels slide in from the sides over deep blue, one after
// the other, and a line runs along the bottom. The strip with the name is in the
// publisher's colour. When a quote needs context, a panel takes the screen.

const FONTS = {
	loud: `700 {}px "Barlow Condensed", ${SANS}`,
	strong: `700 {}px Inter, ${SANS}`,
	plain: `500 {}px Inter, ${SANS}`,
};

const LEFT = 72;
const INNER = WIDTH - LEFT * 2;
/** Clear of the space phones cover with their own controls. */
const TOP = 180;
const BOTTOM = 1640;
const OPENING = 1.3;
/** Under the strips with the name and the date. */
const BODY = TOP + 250;
const PAD = 48;
/** How far a panel leans, for each pixel of its height. */
const LEAN = 0.16;

const NIGHT = "#071233";
const STRIP = "#2f6bff";
const ALERT = "#ffb81c";

const FIGURE = { font: FONTS.loud, tracking: -0.025 };
const COUNTS = { font: FONTS.loud, tracking: 0, leading: 1.05 };
const WORDS = {
	font: FONTS.strong,
	tracking: -0.03,
	leading: 1.24,
	balance: true,
};

export const broadcast: Look = {
	fonts: Object.values(FONTS),
	letter: FONTS.loud,
	opening: OPENING,
	scenes: {
		quote: drawQuote,
		article: drawArticle,
		compare: drawCompare,
		caveat: drawCaveat,
	},
	/** A slanted edge crosses the screen, with a stripe before it. */
	cut: {
		quotesFlow: false,
		seconds: 0.6,
		reveal(ctx, done) {
			const far = WIDTH + HEIGHT * LEAN + 200;
			const x = smooth(done) * far;
			slant(ctx, x - far, 0, far + 110, HEIGHT);
			ctx.fillStyle = WHITE;
			ctx.fill();
			slant(ctx, x - far, 0, far, HEIGHT);
			ctx.clip();
		},
	},
};

/** Outlines a panel whose sides lean to the right. */
function slant(ctx: Context, x: number, y: number, w: number, h: number) {
	const lean = h * LEAN;
	ctx.beginPath();
	ctx.moveTo(x + lean, y);
	ctx.lineTo(x + w, y);
	ctx.lineTo(x + w - lean, y + h);
	ctx.lineTo(x, y + h);
	ctx.closePath();
}

/** A panel that is uncovered from one side. What it holds is drawn in it. */
function panel(
	ctx: Context,
	{ x, y, w, h }: { x: number; y: number; w: number; h: number },
	color: string,
	done: number,
	paint: () => void,
	/** From the right, for every other one. */
	back = false,
) {
	const here = snap(done);
	if (here <= 0) return;
	ctx.save();
	ctx.translate((1 - here) * (back ? 160 : -160), 0);
	const lean = Math.min(h * LEAN, 28);
	const shown = (w - lean) * here + lean;
	const from = back ? x + w - shown : x;
	ctx.beginPath();
	ctx.moveTo(from + lean, y);
	ctx.lineTo(from + shown, y);
	ctx.lineTo(from + shown - lean, y + h);
	ctx.lineTo(from, y + h);
	ctx.closePath();
	ctx.fillStyle = color;
	ctx.fill();
	ctx.clip();
	paint();
	ctx.restore();
}

const colorOf = ({ accent }: Solid, brand: Brand | undefined): string =>
	brand?.color ?? accent ?? STRIP;

/** For words on white. */
const barOn = (color: string) => {
	const bar = darkened(color, 0.8);
	return { bar, ink: inkOn(bar) };
};

let studio: HTMLCanvasElement | undefined;

/** Deep blue, with wide beams that turn slowly. */
function drawStudio(ctx: Context, time: number) {
	if (!studio) {
		studio = document.createElement("canvas");
		studio.width = WIDTH;
		studio.height = HEIGHT;
		const on = studio.getContext("2d");
		if (!on) return;
		on.fillStyle = NIGHT;
		on.fillRect(0, 0, WIDTH, HEIGHT);
		const light = on.createRadialGradient(780, 620, 60, 780, 620, 1200);
		light.addColorStop(0, "#1c4bb8");
		light.addColorStop(0.45, "#0f2a70");
		light.addColorStop(1, "rgba(7,18,51,0)");
		on.fillStyle = light;
		on.fillRect(0, 0, WIDTH, HEIGHT);
	}
	ctx.drawImage(studio, 0, 0);
	ctx.save();
	ctx.globalCompositeOperation = "lighter";
	for (let beam = 0; beam < 5; beam++) {
		const x = ((beam * 330 + time * (18 + beam * 5)) % 1900) - 500;
		const glow = ctx.createLinearGradient(x, 0, x + 300, 0);
		glow.addColorStop(0, "rgba(90,150,255,0)");
		glow.addColorStop(0.8, "rgba(90,150,255,0.1)");
		glow.addColorStop(1, "rgba(90,150,255,0)");
		ctx.fillStyle = glow;
		ctx.save();
		ctx.transform(1, 0, -0.32, 1, 300, 0);
		ctx.fillRect(x, 0, 300, HEIGHT);
		ctx.restore();
	}
	ctx.restore();
}

/** The line along the bottom, which never stops. */
function drawTicker(
	ctx: Context,
	brand: Brand | undefined,
	said: readonly string[],
	time: number,
) {
	ctx.fillStyle = WHITE;
	drawSign(ctx, brand, FONTS.strong, LEFT, 1698);
	ctx.fillStyle = "rgba(3,9,28,0.82)";
	ctx.fillRect(0, 1736, WIDTH, 66);
	const text = `${["Sources in description", ...said].join("     /     ")}     /     `;
	ctx.font = FONTS.plain.replace("{}", "30");
	ctx.letterSpacing = "0px";
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	const wide = Math.max(200, ctx.measureText(text).width);
	ctx.fillStyle = "rgba(255,255,255,0.88)";
	for (let x = LEFT - ((time * 70) % wide); x < WIDTH; x += wide) {
		ctx.fillText(text, x, 1770);
	}
}

const nameOf = (ctx: Context, publisher: string, width: number, size: number) =>
	fitText(ctx, publisher, FONTS.loud, width, size * 1.5, size, 28, {
		tracking: -0.01,
		leading: 0.98,
	});

/** Who it is on a strip of their colour, and when on one under it. */
function drawStrips(
	ctx: Context,
	said: Pick<Said, "publisher" | "when" | "origin">,
	solid: Solid,
	brand: Brand | undefined,
	name: Block,
	y: number,
	since: number,
) {
	const color = colorOf(solid, brand);
	panel(ctx, { x: LEFT, y, w: INNER, h: 124 }, color, since / 0.6, () => {
		drawTile(ctx, solid, LEFT + 34, y + 16, 92);
		ctx.fillStyle = inkOn(color);
		write(ctx, name, LEFT + 152, y + 62 - name.height / 2);
	});
	const about = [said.when, said.origin].filter(Boolean).join("  ·  ");
	const small = fitText(ctx, about, FONTS.plain, INNER - 130, 50, 30, 18, {
		tracking: -0.01,
		leading: 1.1,
	});
	panel(
		ctx,
		{ x: LEFT + 26, y: y + 132, w: widest(ctx, small) + 76, h: 58 },
		"rgba(3,9,28,0.82)",
		(since - 0.15) / 0.6,
		() => {
			ctx.fillStyle = WHITE;
			write(ctx, small, LEFT + 62, y + 161 - small.height / 2);
		},
	);
}

const quoteOf = once((ctx: Context, scene: QuoteScene) => ({
	name: nameOf(ctx, scene.publisher, INNER - 200, 76),
	opening: nameOf(ctx, scene.publisher, INNER - 130, 170),
	said: fitQuote(ctx, scene, {
		figure: FIGURE,
		counts: COUNTS,
		words: WORDS,
		width: INNER - PAD * 2,
		room: BOTTOM - BODY - PAD * 2 - 20,
		sizes: [560, 400],
		countsSize: 76,
		gaps: [46, 60 + PAD],
		alone: 88,
		beside: 72,
		smallest: 42,
	}),
}));

function drawQuote(ctx: Context, scene: QuoteScene, moment: Moment) {
	const { local, time, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const color = colorOf(solid, brand);
	const { name, opening, said } = quoteOf(ctx, scene);
	drawStudio(ctx, time);

	const since = local - (scene.opens ? OPENING : 0.3);
	if (scene.opens && since < 0.4) {
		// The name has the screen first, on panels that then leave to the right.
		ctx.save();
		ctx.translate(smooth((since + 0.25) / 0.6) * (WIDTH + 300), 0);
		const h = opening.height + 110;
		panel(
			ctx,
			{ x: 0, y: 1000, w: WIDTH, h },
			color,
			(local - 0.15) / 0.7,
			() => {
				ctx.fillStyle = inkOn(color);
				write(ctx, opening, LEFT + 20, 1055);
			},
		);
		panel(
			ctx,
			{ x: LEFT, y: 480, w: 480, h: 480 },
			WHITE,
			local / 0.7,
			() => {
				ctx.imageSmoothingQuality = "high";
				ctx.drawImage(solid.flat, LEFT + 60, 540, 360, 360);
			},
			true,
		);
		ctx.restore();
	}
	drawStrips(ctx, scene, solid, brand, name, TOP, since);

	const free = BOTTOM - BODY - said.height - PAD * 2;
	const y = BODY + Math.max(0, free * 0.4);
	const { figure, counts } = said;
	if (figure) {
		const tall = figure.size * TALL;
		const here = snap((since - 0.25) / 0.7);
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, y - 20, WIDTH, tall + 50);
		ctx.clip();
		ctx.fillStyle = WHITE;
		numeral(ctx, figure, LEFT + 8 - (1 - here) * WIDTH, y + tall);
		ctx.restore();
	}
	if (counts) {
		const box = {
			x: LEFT,
			y: y + said.countsAt - 12,
			w: widest(ctx, counts) + 84,
			h: counts.height + 24,
		};
		panel(ctx, box, color, (since - 0.55) / 0.5, () => {
			ctx.fillStyle = inkOn(color);
			write(ctx, counts, LEFT + 42, y + said.countsAt);
		});
	}
	const from = since - (figure ? 0.7 : 0.35);
	const top = y + said.wordsAt;
	panel(
		ctx,
		{ x: LEFT, y: top - PAD, w: INNER, h: said.words.height + PAD * 2 },
		WHITE,
		from / 0.7,
		() => {
			ctx.fillStyle = color;
			ctx.fillRect(LEFT - 40, top + said.words.height + PAD - 12, WIDTH, 12);
			ctx.fillStyle = INK;
			write(ctx, said.words, LEFT + PAD, top);
			drawBars(
				ctx,
				said.words,
				said.marks,
				LEFT + PAD,
				top,
				barOn(color),
				from - 0.8,
			);
		},
		true,
	);
	drawTicker(ctx, brand, [scene.publisher, scene.when], time);
}

const VIEW = { top: BODY - 10, bottom: BOTTOM + 10 };

const pageIn = once((ctx: Context, scene: ArticleScene) => {
	const title = scene.title
		? fitText(ctx, scene.title, FONTS.loud, INNER - PAD * 2, 330, 116, 60, {
				tracking: -0.015,
				leading: 0.98,
				balance: true,
			})
		: null;
	return {
		name: nameOf(ctx, scene.publisher, INNER - 200, 76),
		title,
		head: PAD + (title ? title.height + 50 : 0),
		page: pageOf(ctx, scene, FONTS.plain, {
			width: INNER - PAD * 2,
			room: VIEW.bottom - VIEW.top - 200,
			largest: 54,
			smallest: 24,
			tracking: -0.02,
			leading: 1.38,
		}),
	};
});

/** The page on a panel. It moves up to the words while the camera closes in. */
function drawArticle(ctx: Context, scene: ArticleScene, moment: Moment) {
	const { local, time, seconds, brand } = moment;
	const solid = moment.solidOf(scene.publisher);
	const color = colorOf(solid, brand);
	const { name, title, head, page } = pageIn(ctx, scene);
	drawStudio(ctx, time);
	drawStrips(ctx, scene, solid, brand, name, TOP, local - 0.2);

	const middle = (VIEW.top + VIEW.bottom) / 2;
	const near = smooth((local - 1) / 1.3);
	const zoom = mix(0.7, 1, near) + 0.015 * near * (local / seconds);
	const high = (VIEW.bottom - VIEW.top) / 2;
	const focus = mix(high / 0.7, head + (page.top + page.bottom) / 2, near);
	const box = {
		x: LEFT,
		y: VIEW.top,
		w: INNER,
		h: VIEW.bottom - VIEW.top,
	};
	panel(
		ctx,
		box,
		WHITE,
		(local - 0.35) / 0.7,
		() => {
			ctx.save();
			ctx.translate(WIDTH / 2, middle);
			ctx.scale(zoom, zoom);
			ctx.translate(-WIDTH / 2, -focus);
			ctx.fillStyle = INK;
			const x = LEFT + PAD;
			const faded = mix(0.8, 0.26, smooth((local - 1.7) / 0.6));
			if (title) {
				ctx.save();
				ctx.globalAlpha = mix(1, 0.26, near);
				write(ctx, title, x, PAD);
				ctx.restore();
			}
			writePage(ctx, page, x, head, faded);
			drawBars(ctx, page.block, page.marks, x, head, barOn(color), local - 2.2);
			ctx.restore();
			ctx.fillStyle = color;
			ctx.fillRect(0, VIEW.bottom - 12, WIDTH, 12);
		},
		true,
	);
	drawTicker(ctx, brand, [scene.publisher, scene.when], time);
}

const pairOf = once((ctx: Context, scene: CompareScene) => {
	const [one, two] = fitPair(ctx, scene, {
		figure: FIGURE,
		counts: COUNTS,
		words: { ...WORDS, font: FONTS.plain },
		width: INNER - 20,
		wordsWidth: INNER - 90,
		size: 330,
		room: 170,
		largest: 42,
	});
	const [above, below] = scene.sides;
	return [
		{
			side: above,
			half: one,
			name: nameOf(ctx, above.publisher, INNER - 200, 64),
		},
		{
			side: below,
			half: two,
			name: nameOf(ctx, below.publisher, INNER - 200, 64),
		},
	] as const;
});

/** One over the other, each under its own strips. */
function drawCompare(ctx: Context, scene: CompareScene, moment: Moment) {
	const { local, time, brand } = moment;
	drawStudio(ctx, time);
	const each = (BOTTOM + 30 - TOP) / 2;
	for (const [at, { side, half, name }] of pairOf(ctx, scene).entries()) {
		const solid = moment.solidOf(side.publisher);
		const color = colorOf(solid, brand);
		const since = local - 0.2 - at * 1.1;
		let y = TOP - 10 + at * each;
		drawStrips(ctx, side, solid, brand, name, y, since);
		y += 226;
		const tall = half.figure.size * TALL;
		const here = snap((since - 0.2) / 0.7);
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, y - 10, WIDTH, tall + 34);
		ctx.clip();
		ctx.fillStyle = WHITE;
		numeral(ctx, half.figure, LEFT + 8 - (1 - here) * WIDTH, y + tall);
		ctx.restore();
		if (half.counts && since > 0.5) {
			ctx.save();
			ctx.globalAlpha = clamp((since - 0.5) / 0.3);
			ctx.fillStyle = WHITE;
			const x = LEFT + 8 + widest(ctx, half.figure) + 28;
			write(ctx, half.counts, x, y + tall - half.counts.height + 8);
			ctx.restore();
		}
		y += tall + 26;
		const h = half.words.height + 44;
		panel(
			ctx,
			{ x: LEFT, y, w: INNER, h },
			WHITE,
			(since - 0.5) / 0.7,
			() => {
				ctx.fillStyle = INK;
				write(ctx, half.words, LEFT + 40, y + 22);
				drawBars(
					ctx,
					half.words,
					half.marks,
					LEFT + 40,
					y + 22,
					barOn(color),
					since - 1.2,
				);
			},
			true,
		);
	}
	const names = new Set(scene.sides.map((side) => side.publisher));
	drawTicker(ctx, brand, [...names], time);
}

const caveatOf = once((ctx: Context, scene: CaveatScene) =>
	fitCaveat(ctx, scene, {
		type: {
			font: FONTS.loud,
			tracking: -0.012,
			leading: 1.0,
			balance: true,
		},
		width: INNER - 40,
		room: BOTTOM - TOP - 260,
		largest: 176,
		gap: 40,
	}),
);

/** One panel over nearly everything, and a white one for what it comes down to. */
function drawCaveat(ctx: Context, scene: CaveatScene, moment: Moment) {
	const { local, time, brand } = moment;
	const { body, turn, height } = caveatOf(ctx, scene);
	drawStudio(ctx, time);
	const h = height + 150;
	const y = Math.max(TOP + 110, (TOP + 110 + BOTTOM - h) / 2);
	panel(
		ctx,
		{ x: -60, y, w: WIDTH + 120, h },
		ALERT,
		(local - 0.15) / 0.7,
		() => {
			ctx.fillStyle = INK;
			ctx.save();
			ctx.globalAlpha = clamp((local - 0.5) / 0.3);
			write(ctx, body, LEFT + 20, y + 65);
			ctx.restore();
			if (!turn) return;
			const top = y + 65 + body.height + 40;
			panel(
				ctx,
				{ x: LEFT - 20, y: top - 22, w: WIDTH, h: turn.height + 48 },
				INK,
				(local - 1.3) / 0.7,
				() => {
					ctx.fillStyle = WHITE;
					write(ctx, turn, LEFT + 20, top);
				},
				true,
			);
		},
	);
	const label = fitLine(ctx, "Needs context", FONTS.loud, INNER, 62, 0);
	panel(
		ctx,
		{ x: LEFT, y: y - 100, w: widest(ctx, label) + 96, h: 100 },
		INK,
		(local - 0.4) / 0.5,
		() => {
			ctx.fillStyle = WHITE;
			write(ctx, label, LEFT + 44, y - 81);
		},
	);
	drawTicker(ctx, brand, [scene.publisher], time);
}
