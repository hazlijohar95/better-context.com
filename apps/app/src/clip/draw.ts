import { COLORS as BRAND } from "@better-context/brand/colors";
import type { Scene } from "./scenes";

// Draws any moment of a clip. The preview and the exported file both use this,
// so what you see is what you download.

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

const MARGIN = 84;
export const SANS =
	'-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'ui-serif, "New York", Georgia, "Times New Roman", serif';
const COLORS = {
	back: BRAND.graphite,
	grid: "rgba(255,255,255,0.05)",
	muted: BRAND["night-ink-2"],
	light: BRAND.canvas,
	ink: BRAND.graphite,
	marker: BRAND.marker,
};

export type Context = CanvasRenderingContext2D;

export function draw(ctx: Context, scenes: readonly Scene[], time: number) {
	ctx.save();
	ctx.fillStyle = COLORS.back;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	drawGrid(ctx);
	drawProgress(ctx, scenes, time);

	let start = 0;
	for (const [index, scene] of scenes.entries()) {
		const last = index === scenes.length - 1;
		if (time < start + scene.seconds || last) {
			const local = time - start;
			// Fades in, and out into the next scene. The last one stays.
			const fadeOut = last ? 1 : clamp((scene.seconds - local) / 0.25);
			ctx.globalAlpha = Math.min(clamp(local / 0.25), fadeOut);
			ctx.translate(0, (1 - ease(clamp(local / 0.5))) * 30);
			drawScene(ctx, scene, local);
			break;
		}
		start += scene.seconds;
	}
	ctx.restore();
}

function drawGrid(ctx: Context) {
	ctx.fillStyle = COLORS.grid;
	for (let x = 0; x <= WIDTH; x += 108) ctx.fillRect(x, 0, 2, HEIGHT);
	for (let y = 0; y <= HEIGHT; y += 108) ctx.fillRect(0, y, WIDTH, 2);
}

/** One bar per scene, clear of the space phones cover with their own controls. */
function drawProgress(ctx: Context, scenes: readonly Scene[], time: number) {
	const gap = 12;
	const width =
		(WIDTH - MARGIN * 2 - gap * (scenes.length - 1)) / scenes.length;
	let start = 0;
	for (const [index, scene] of scenes.entries()) {
		const x = MARGIN + index * (width + gap);
		ctx.fillStyle = "rgba(255,255,255,0.2)";
		ctx.fillRect(x, 150, width, 8);
		ctx.fillStyle = COLORS.light;
		ctx.fillRect(x, 150, width * clamp((time - start) / scene.seconds), 8);
		start += scene.seconds;
	}
	ctx.fillStyle = COLORS.muted;
	ctx.font = `500 30px ${SANS}`;
	ctx.textBaseline = "alphabetic";
	ctx.fillText("Sources in description", MARGIN, 216);
}

function drawScene(ctx: Context, scene: Scene, time: number) {
	const width = WIDTH - MARGIN * 2;
	const padding = 56;
	const caveat = scene.kind === "caveat";
	const text = caveat ? scene.text : `“${scene.text}”`;

	const about = fitText(
		ctx,
		scene.about,
		`600 {}px ${SANS}`,
		width,
		160,
		40,
		28,
	);
	const figure =
		scene.figure === undefined
			? null
			: fitText(ctx, scene.figure, `700 {}px ${SANS}`, width, 260, 230, 90);
	const room = 1300 - about.height - (figure ? figure.height + 40 : 0);
	const words = fitText(
		ctx,
		text,
		`${caveat ? 600 : 400} {}px ${caveat ? SANS : SERIF}`,
		width - padding * 2,
		room - padding * 2,
		caveat ? 64 : 60,
		24,
	);

	const card = words.height + padding * 2;
	const total = about.height + 40 + (figure ? figure.height + 40 : 0) + card;
	let y = Math.max(280, (HEIGHT - total) / 2 - 40);

	ctx.fillStyle = COLORS.muted;
	write(ctx, about, MARGIN, y);
	y += about.height + 40;
	if (figure) {
		ctx.fillStyle = COLORS.light;
		write(ctx, figure, MARGIN - 6, y);
		y += figure.height + 40;
	}

	ctx.fillStyle = caveat ? COLORS.marker : COLORS.light;
	ctx.beginPath();
	ctx.roundRect(MARGIN, y, width, card, 20);
	ctx.fill();
	if (!caveat) highlight(ctx, words, MARGIN + padding, y + padding, time);
	ctx.fillStyle = COLORS.ink;
	write(ctx, words, MARGIN + padding, y + padding);
}

/** Runs a marker over the quote, line by line. */
function highlight(
	ctx: Context,
	words: Set,
	x: number,
	y: number,
	time: number,
) {
	ctx.font = words.font;
	const widths = words.lines.map((line) => ctx.measureText(line).width);
	const all = widths.reduce((sum, width) => sum + width, 0);
	let left = all * ease(clamp((time - 0.6) / 1.4));
	ctx.fillStyle = COLORS.marker;
	for (const [index, width] of widths.entries()) {
		if (left <= 0) break;
		const top = y + index * words.leading + words.leading * 0.12;
		ctx.fillRect(x - 6, top, Math.min(left, width) + 12, words.leading * 0.8);
		left -= width;
	}
}

/** Text broken into lines at a size that fits. */
type Set = { lines: string[]; font: string; leading: number; height: number };

export function fitText(
	ctx: Context,
	text: string,
	font: string,
	width: number,
	height: number,
	largest: number,
	smallest: number,
): Set {
	for (let size = largest; ; size -= 4) {
		const sized = font.replace("{}", String(size));
		ctx.font = sized;
		const lines = wrap(ctx, text, width);
		const leading = Math.round(size * (size > 90 ? 1.05 : 1.35));
		const set = { lines, font: sized, leading, height: lines.length * leading };
		if (set.height <= height || size - 4 < smallest) return set;
	}
}

function wrap(ctx: Context, text: string, width: number): string[] {
	const lines: string[] = [];
	for (const paragraph of text.split("\n")) {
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

export function write(ctx: Context, set: Set, x: number, y: number) {
	ctx.font = set.font;
	ctx.textBaseline = "middle";
	for (const [index, line] of set.lines.entries()) {
		ctx.fillText(line, x, y + (index + 0.5) * set.leading);
	}
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => 1 - (1 - value) ** 3;
