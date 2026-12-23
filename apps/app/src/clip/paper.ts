import type { Context } from "./text";

// Paper, grain and pen marks, all drawn here. The same seed always gives the
// same shape, so the preview and the exported file match.

const PAPER = "#f4f0e4";
const FIBRE = "#fffdf7";
/** Room around a sheet for its shadow. */
const SPACE = 90;
const TILE = 256;

/** A torn sheet with its shadow. `drawSheet` puts it down. */
export function sheet(
	width: number,
	height: number,
	seed: number,
): HTMLCanvasElement {
	const [canvas, ctx] = surface(width + SPACE * 2, height + SPACE * 2);
	ctx.translate(SPACE, SPACE);
	ctx.save();
	ctx.shadowColor = "rgba(0,0,0,0.6)";
	ctx.shadowBlur = 50;
	ctx.shadowOffsetY = 26;
	ctx.fillStyle = FIBRE;
	outline(ctx, width, height, seed, 0);
	ctx.fill();
	ctx.restore();
	// The printed side stops short of the tear, which shows the fibre.
	outline(ctx, width, height, seed, 6);
	ctx.clip();
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, -SPACE, width, height + SPACE * 2);
	grain(ctx, 0, -SPACE, width, height + SPACE * 2, 0, 0.5);
	return canvas;
}

export function drawSheet(
	ctx: Context,
	paper: HTMLCanvasElement,
	x: number,
	y: number,
) {
	ctx.drawImage(paper, x - SPACE, y - SPACE);
}

function outline(
	ctx: Context,
	width: number,
	height: number,
	seed: number,
	inset: number,
) {
	ctx.beginPath();
	for (let x = 0; x <= width; x += 6) {
		ctx.lineTo(x, tear(x, seed) + inset + inset * rough(x / 40, seed + 5));
	}
	for (let x = width; x >= 0; x -= 6) {
		ctx.lineTo(
			x,
			height + tear(x, seed + 1) - inset - inset * rough(x / 40, seed + 6),
		);
	}
	ctx.closePath();
}

/** Traces everything below a torn edge at `y`, for one scene to cover another. */
export function belowTear(
	ctx: Context,
	y: number,
	width: number,
	height: number,
	seed: number,
) {
	ctx.beginPath();
	for (let x = -6; x <= width + 6; x += 6) {
		ctx.lineTo(x, y + tear(x, seed) * 2.2);
	}
	ctx.lineTo(width + 6, height + 200);
	ctx.lineTo(-6, height + 200);
	ctx.closePath();
}

export function fibre(ctx: Context) {
	ctx.save();
	ctx.shadowColor = "rgba(0,0,0,0.5)";
	ctx.shadowBlur = 40;
	ctx.fillStyle = FIBRE;
	ctx.fill();
	ctx.restore();
}

/** One stroke of a highlighter, `done` of the way across. */
export function highlighter(
	ctx: Context,
	x: number,
	y: number,
	width: number,
	height: number,
	seed: number,
	done: number,
) {
	const end = width * done;
	if (end <= 0) return;
	const edge = (at: number, side: number) =>
		(rough(at / 90, seed + side) - 0.5) * height * 0.12;
	ctx.beginPath();
	for (let at = 0; at < end; at += 12) ctx.lineTo(x + at, y + edge(at, 0));
	ctx.lineTo(x + end + 3, y + edge(end, 0));
	ctx.lineTo(x + end - 3, y + height + edge(end, 1));
	for (let at = end - 12; at > 0; at -= 12) {
		ctx.lineTo(x + at, y + height + edge(at, 1));
	}
	ctx.lineTo(x - 4, y + height + edge(0, 1));
	ctx.closePath();
	ctx.fill();
}

/** A line drawn by hand, thinner towards its end. */
export function penLine(
	ctx: Context,
	x: number,
	y: number,
	width: number,
	seed: number,
	done: number,
) {
	const end = width * done;
	if (end <= 0) return;
	const bow = (at: number) =>
		Math.sin((at / width) * Math.PI) * -10 + rough(at / 70, seed) * 7;
	ctx.beginPath();
	for (let at = 0; at <= end; at += 8) ctx.lineTo(x + at, y + bow(at));
	for (let at = end; at >= 0; at -= 8) {
		ctx.lineTo(x + at, y + bow(at) + 9 - (at / width) * 5);
	}
	ctx.closePath();
	ctx.fill();
}

/**
 * A worn surface: blotches at several sizes with speckle over them. `depth` is
 * how far the darkest and lightest parts are from `color`.
 */
export function surfaceOf(
	width: number,
	height: number,
	color: readonly [number, number, number],
	depth: number,
	seed: number,
): HTMLCanvasElement {
	const small = 4;
	const [rough, on] = surface(width / small, height / small);
	const image = on.createImageData(rough.width, rough.height);
	const sizes = [70, 30, 12, 5, 2];
	for (let y = 0; y < rough.height; y++) {
		for (let x = 0; x < rough.width; x++) {
			let value = 0;
			for (const [octave, size] of sizes.entries()) {
				value +=
					(cloud(x / size, y / size, seed + octave) - 0.5) /
					(1 + Math.abs(octave - 2) * 0.35);
			}
			const at = (y * rough.width + x) * 4;
			const [r, g, b] = color;
			image.data[at] = r + value * depth;
			image.data[at + 1] = g + value * depth;
			image.data[at + 2] = b + value * depth;
			image.data[at + 3] = 255;
		}
	}
	on.putImageData(image, 0, 0);
	const [canvas, ctx] = surface(width, height);
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(rough, 0, 0, width, height);
	return canvas;
}

let tile: HTMLCanvasElement | undefined;

/** Fine noise over an area. A different `frame` moves it. */
export function grain(
	ctx: Context,
	x: number,
	y: number,
	width: number,
	height: number,
	frame: number,
	strength: number,
) {
	tile ??= noise();
	const pattern = ctx.createPattern(tile, "repeat");
	if (!pattern) return;
	const dx = Math.floor(random(frame + 1) * TILE);
	const dy = Math.floor(random(frame + 101) * TILE);
	ctx.save();
	ctx.globalAlpha *= strength;
	ctx.fillStyle = pattern;
	ctx.translate(-dx, -dy);
	ctx.fillRect(x + dx, y + dy, width, height);
	ctx.restore();
}

function noise(): HTMLCanvasElement {
	const [canvas, ctx] = surface(TILE, TILE);
	const image = ctx.createImageData(TILE, TILE);
	for (let at = 0; at < image.data.length; at += 4) {
		const value = random(at);
		image.data.fill(value > 0.5 ? 255 : 0, at, at + 3);
		image.data[at + 3] = Math.abs(value - 0.5) * 60;
	}
	ctx.putImageData(image, 0, 0);
	return canvas;
}

function surface(width: number, height: number): [HTMLCanvasElement, Context] {
	const canvas = document.createElement("canvas");
	canvas.width = Math.ceil(width);
	canvas.height = Math.ceil(height);
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("This browser has no canvas");
	return [canvas, ctx];
}

/** How far a tear strays from straight: a slow wander with small rips on it. */
const tear = (x: number, seed: number) =>
	(rough(x / 170, seed) - 0.5) * 22 +
	(rough(x / 34, seed + 2) - 0.5) * 12 +
	(rough(x / 9, seed + 3) - 0.5) * 7;

/** Smooth noise from 0 to 1. */
function rough(at: number, seed: number): number {
	const whole = Math.floor(at);
	const part = at - whole;
	const from = random(whole + seed * 1013);
	const to = random(whole + 1 + seed * 1013);
	return from + (to - from) * part * part * (3 - 2 * part);
}

/** The same over an area. */
function cloud(x: number, y: number, seed: number): number {
	const [left, top] = [Math.floor(x), Math.floor(y)];
	const ease = (part: number) => part * part * (3 - 2 * part);
	const [u, v] = [ease(x - left), ease(y - top)];
	const at = (dx: number, dy: number) =>
		random((left + dx) * 1619 + (top + dy) * 31337 + seed * 1013);
	const above = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
	const below = at(0, 1) + (at(1, 1) - at(0, 1)) * u;
	return above + (below - above) * v;
}

function random(seed: number): number {
	let value = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
	value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
	return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
