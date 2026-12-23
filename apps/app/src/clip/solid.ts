import { INK, brightness as luminance } from "./color";
import type { Context } from "./text";

// A logo as a solid object. Its outline becomes a distance field, which a
// shader pushes out into a rounded slab and lights.

const SIZE = 384;
const PAPER = "#f7f3e8";

export type Solid = {
	/** The logo seen from the front, for browsers without WebGL. */
	flat: HTMLCanvasElement;
	color: Uint8Array;
	depth: Float32Array;
	/** The logo's own colour, if it has a clear one that shows on black. */
	accent: string | null;
};

/** From a logo, or from the first letter of a name when there is none. */
export function solidOf(
	logo: HTMLImageElement | null,
	name: string,
	/** For the letter, with `{}` for its size. */
	font: string,
): Solid {
	const [flat, ctx] = square();
	if (logo) drawLogo(ctx, logo);
	else drawLetter(ctx, name, font);
	const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
	return { flat, accent: logo && accentOf(data), ...shapeOf(data) };
}

/** A logo on a tile that it shows on, whatever is behind that. */
export function markOf(logo: HTMLImageElement): HTMLCanvasElement {
	const [flat, ctx] = square();
	drawLogo(ctx, logo);
	const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
	let sum = 0;
	let count = 0;
	for (let at = 0; at < data.length; at += 4) {
		if ((data[at + 3] ?? 0) < 128) continue;
		const [r = 0, g = 0, b = 0] = data.subarray(at, at + 3);
		sum += luminance(`rgb(${r}, ${g}, ${b})`);
		count++;
	}
	const [mark, on] = square();
	on.fillStyle = count > 0 && sum / count > 0.6 ? INK : "#ffffff";
	tile(on, 0, 0, SIZE, SIZE);
	on.drawImage(flat, SIZE * 0.05, SIZE * 0.05, SIZE * 0.9, SIZE * 0.9);
	return mark;
}

function drawLogo(ctx: Context, logo: HTMLImageElement) {
	// An SVG without a size of its own has none here either.
	const wide = logo.naturalWidth || SIZE;
	const high = logo.naturalHeight || SIZE;
	const place = (room: number) => {
		const scale = (SIZE * room) / Math.max(wide, high);
		const [w, h] = [wide * scale, high * scale];
		ctx.drawImage(logo, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
		return { x: (SIZE - w) / 2, y: (SIZE - h) / 2, w, h };
	};
	const box = place(0.84);
	const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
	const alpha = (x: number, y: number) =>
		data[(Math.round(y) * SIZE + Math.round(x)) * 4 + 3] ?? 0;
	const filled = [0.03, 0.97].every((u) =>
		[0.03, 0.97].every(
			(v) => alpha(box.x + box.w * u, box.y + box.h * v) > 200,
		),
	);
	if (filled) {
		// A picture with its own background: round it like an app icon.
		ctx.globalCompositeOperation = "destination-in";
		tile(ctx, box.x, box.y, box.w, box.h);
		ctx.globalCompositeOperation = "source-over";
	} else if (brightness(data) < 0.2) {
		// Black on black, so it gets paper to stand on.
		ctx.clearRect(0, 0, SIZE, SIZE);
		ctx.fillStyle = PAPER;
		tile(ctx, SIZE * 0.08, SIZE * 0.08, SIZE * 0.84, SIZE * 0.84);
		place(0.52);
	}
}

function drawLetter(ctx: Context, name: string, font: string) {
	ctx.fillStyle = PAPER;
	tile(ctx, SIZE * 0.08, SIZE * 0.08, SIZE * 0.84, SIZE * 0.84);
	const letter = name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "“";
	ctx.fillStyle = INK;
	ctx.font = font.replace("{}", String(SIZE * 0.62));
	ctx.textAlign = "center";
	ctx.textBaseline = "alphabetic";
	const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } =
		ctx.measureText(letter);
	ctx.fillText(letter, SIZE / 2, SIZE / 2 + (up - down) / 2);
}

function tile(ctx: Context, x: number, y: number, w: number, h: number) {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.22);
	ctx.fill();
}

function square(): [HTMLCanvasElement, Context] {
	const canvas = document.createElement("canvas");
	canvas.width = SIZE;
	canvas.height = SIZE;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) throw new Error("This browser has no canvas");
	return [canvas, ctx];
}

function brightness(data: Uint8ClampedArray): number {
	let sum = 0;
	let count = 0;
	for (let at = 0; at < data.length; at += 4) {
		if ((data[at + 3] ?? 0) < 128) continue;
		sum += Math.max(data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0);
		count++;
	}
	return count === 0 ? 0 : sum / count / 255;
}

/** The colour most of the logo's vivid parts share. */
function accentOf(data: Uint8ClampedArray): string | null {
	const bins = Array.from({ length: 12 }, () => ({ n: 0, r: 0, g: 0, b: 0 }));
	let solid = 0;
	for (let at = 0; at < data.length; at += 4) {
		if ((data[at + 3] ?? 0) < 200) continue;
		solid++;
		const [r = 0, g = 0, b = 0] = data.subarray(at, at + 3);
		const most = Math.max(r, g, b);
		const range = most - Math.min(r, g, b);
		if (most < 120 || range < most * 0.45) continue;
		const hue =
			most === r
				? (g - b) / range + 6
				: most === g
					? (b - r) / range + 2
					: (r - g) / range + 4;
		const bin = bins[Math.round(hue * 2) % 12];
		if (!bin) continue;
		bin.n++;
		bin.r += r;
		bin.g += g;
		bin.b += b;
	}
	const top = bins.reduce((a, b) => (b.n > a.n ? b : a));
	if (top.n < solid * 0.06) return null;
	const mean = (sum: number) => Math.round(sum / top.n);
	return `rgb(${mean(top.r)},${mean(top.g)},${mean(top.b)})`;
}

/** The distance to the outline, and colours carried past it for the sides. */
function shapeOf(data: Uint8ClampedArray): Pick<Solid, "color" | "depth"> {
	const count = SIZE * SIZE;
	const inside = (at: number) => (data[at * 4 + 3] ?? 0) > 127;
	const toShape = nearest((at) => inside(at));
	const toSpace = nearest((at) => !inside(at));
	const away = (at: number, to: number) =>
		Math.hypot(
			(at % SIZE) - (to % SIZE),
			Math.floor(at / SIZE) - Math.floor(to / SIZE),
		);
	const raw = new Float32Array(count);
	const color = new Uint8Array(count * 4);
	for (let at = 0; at < count; at++) {
		const shape = toShape[at] ?? at;
		raw[at] = inside(at)
			? 0.5 - away(at, toSpace[at] ?? at)
			: away(at, shape) - 0.5;
		// The edge itself is half see-through, so take the colour further in.
		const from = (data[at * 4 + 3] ?? 0) > 250 ? at : inward(shape, toSpace);
		color.set(data.subarray(from * 4, from * 4 + 3), at * 4);
		color[at * 4 + 3] = 255;
	}
	let depth: Float32Array = raw;
	for (let pass = 0; pass < 6; pass++) depth = soften(depth);
	for (let at = 0; at < count; at++) depth[at] = ((depth[at] ?? 0) * 2) / SIZE;
	return { color, depth };
}

/** Two pixels from the edge, straight in. */
function inward(at: number, toSpace: Int32Array): number {
	const space = toSpace[at] ?? at;
	const dx = (at % SIZE) - (space % SIZE);
	const dy = Math.floor(at / SIZE) - Math.floor(space / SIZE);
	const length = Math.hypot(dx, dy) || 1;
	const x = Math.round((at % SIZE) + (dx / length) * 2);
	const y = Math.round(Math.floor(at / SIZE) + (dy / length) * 2);
	return clampAt(y) * SIZE + clampAt(x);
}

const clampAt = (value: number) => Math.min(SIZE - 1, Math.max(0, value));

/** For every pixel, the closest one that `is`. Rows first, then columns. */
function nearest(is: (at: number) => boolean): Int32Array {
	const FAR = 1e9;
	const row = new Float32Array(SIZE * SIZE).fill(FAR);
	const found = new Int32Array(SIZE * SIZE);
	for (let y = 0; y < SIZE; y++) {
		for (const step of [1, -1]) {
			let last = -1;
			for (let i = 0; i < SIZE; i++) {
				const x = step === 1 ? i : SIZE - 1 - i;
				const at = y * SIZE + x;
				if (is(at)) last = x;
				if (last < 0) continue;
				const far = (x - last) ** 2;
				if (far < (row[at] ?? FAR)) {
					row[at] = far;
					found[at] = y * SIZE + last;
				}
			}
		}
	}
	const result = new Int32Array(SIZE * SIZE);
	for (let x = 0; x < SIZE; x++) {
		for (let y = 0; y < SIZE; y++) {
			let best = FAR * 2;
			for (let away = 0; away < SIZE && away * away < best; away++) {
				for (const other of away === 0 ? [y] : [y - away, y + away]) {
					if (other < 0 || other >= SIZE) continue;
					const far = away * away + (row[other * SIZE + x] ?? FAR);
					if (far < best) {
						best = far;
						result[y * SIZE + x] = found[other * SIZE + x] ?? 0;
					}
				}
			}
		}
	}
	return result;
}

/** Takes the stairs out of a slanted edge. */
function soften(from: Float32Array): Float32Array {
	const to = new Float32Array(from.length);
	for (let y = 0; y < SIZE; y++) {
		for (let x = 0; x < SIZE; x++) {
			let sum = 0;
			for (let dy = -1; dy <= 1; dy++) {
				for (let dx = -1; dx <= 1; dx++) {
					sum += from[clampAt(y + dy) * SIZE + clampAt(x + dx)] ?? 0;
				}
			}
			to[y * SIZE + x] = sum / 9;
		}
	}
	return to;
}

export type Turn = { yaw: number; pitch: number; roll: number };

/** Draws it `size` wide around a point. */
export function drawSolid(
	ctx: Context,
	solid: Solid,
	x: number,
	y: number,
	size: number,
	turn: Turn,
) {
	const drawn = size < 1 ? null : render(solid, Math.ceil(size), turn);
	if (drawn) {
		ctx.drawImage(drawn, x - size / 2, y - size / 2, size, size);
		return;
	}
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(turn.roll);
	ctx.scale(Math.cos(turn.yaw), Math.cos(turn.pitch));
	ctx.drawImage(solid.flat, -size / 2, -size / 2, size, size);
	ctx.restore();
}

const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D color;
uniform sampler2D depth;
uniform mat3 turn;
uniform float size;
out vec4 result;

const float THICK = 0.17;
const float ROUND = 0.055;

float shape(vec3 p) {
	vec2 held = clamp(p.xy, -0.98, 0.98);
	float side = texture(depth, held * vec2(0.5, -0.5) + 0.5).r + length(p.xy - held);
	vec2 d = vec2(side, abs(p.z) - THICK) + ROUND;
	return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - ROUND;
}

vec3 normal(vec3 p) {
	vec2 e = vec2(0.016, -0.016);
	return normalize(
		e.xyy * shape(p + e.xyy) + e.yyx * shape(p + e.yyx) +
		e.yxy * shape(p + e.yxy) + e.xxx * shape(p + e.xxx));
}

vec4 look(vec2 at) {
	vec3 from = vec3(0.0, 0.0, 6.0);
	vec3 way = normalize(vec3(at * 1.28, -6.0));
	vec3 o = from * turn;
	vec3 r = way * turn;
	float t = 4.6;
	for (int i = 0; i < 56; i++) {
		float d = shape(o + r * t);
		if (d < 0.0015) break;
		t += d * 0.9;
		if (t > 7.6) return vec4(0.0);
	}
	vec3 p = o + r * t;
	vec3 n = turn * normal(p);
	vec3 base = texture(color, clamp(p.xy, -1.0, 1.0) * vec2(0.5, -0.5) + 0.5).rgb;
	base = pow(base, vec3(2.2));

	float key = max(dot(n, normalize(vec3(-0.45, 0.75, 0.75))), 0.0);
	float fill = max(dot(n, normalize(vec3(0.8, -0.1, 0.6))), 0.0);
	vec3 bounce = reflect(way, n);
	// A wide lamp above, seen in the surface as a soft band.
	float lamp = smoothstep(0.35, 0.95, bounce.y) * smoothstep(-0.9, 0.3, bounce.z);
	float glint = pow(max(dot(bounce, normalize(vec3(-0.4, 0.62, 0.72))), 0.0), 38.0);
	float rim = pow(1.0 - max(dot(n, -way), 0.0), 3.0);
	vec3 lit = base * (0.34 + 0.86 * key + 0.26 * fill);
	lit += vec3(0.2) * lamp + vec3(0.5) * glint + (base * 0.6 + 0.06) * rim;
	return vec4(pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}

void main() {
	vec4 sum = vec4(0.0);
	for (int i = 0; i < 4; i++) {
		vec2 shift = vec2(i % 2, i / 2) * 0.5 - 0.25;
		sum += look((gl_FragCoord.xy + shift) / size * 2.0 - 1.0);
	}
	result = sum / 4.0;
}`;

type Studio = {
	gl: WebGL2RenderingContext;
	turn: WebGLUniformLocation | null;
	size: WebGLUniformLocation | null;
	textures: [WebGLTexture, WebGLTexture];
	shown?: Solid;
};

let studio: Studio | null | undefined;

function render(
	solid: Solid,
	size: number,
	{ yaw, pitch, roll }: Turn,
): HTMLCanvasElement | OffscreenCanvas | null {
	if (studio?.gl.isContextLost()) studio = undefined;
	if (studio === undefined) studio = build();
	if (!studio) return null;
	const { gl } = studio;
	if (studio.shown !== solid) {
		const [color, depth] = studio.textures;
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, color);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RGBA8,
			SIZE,
			SIZE,
			0,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			solid.color,
		);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, depth);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.R16F,
			SIZE,
			SIZE,
			0,
			gl.RED,
			gl.FLOAT,
			solid.depth,
		);
		studio.shown = solid;
	}
	if (gl.canvas.width !== size) {
		gl.canvas.width = size;
		gl.canvas.height = size;
	}
	gl.viewport(0, 0, size, size);
	const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
	const [cx, sx] = [Math.cos(pitch), Math.sin(pitch)];
	const [cz, sz] = [Math.cos(roll), Math.sin(roll)];
	// Roll, then pitch, then yaw, written column by column.
	gl.uniformMatrix3fv(studio.turn, false, [
		cz * cy - sz * sx * sy,
		sz * cy + cz * sx * sy,
		-cx * sy,
		-sz * cx,
		cz * cx,
		sx,
		cz * sy + sz * sx * cy,
		sz * sy - cz * sx * cy,
		cx * cy,
	]);
	gl.uniform1f(studio.size, size);
	gl.drawArrays(gl.TRIANGLES, 0, 3);
	return gl.canvas;
}

function build(): Studio | null {
	const gl = document.createElement("canvas").getContext("webgl2");
	if (!gl) return null;
	const program = gl.createProgram();
	for (const [type, text] of [
		[gl.VERTEX_SHADER, VERTEX],
		[gl.FRAGMENT_SHADER, FRAGMENT],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, text);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		console.error("Logos stay flat", gl.getProgramInfoLog(program));
		return null;
	}
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL's, not React's
	gl.useProgram(program);
	// One triangle that covers everything.
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	);
	const at = gl.getAttribLocation(program, "at");
	gl.enableVertexAttribArray(at);
	gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
	const texture = () => {
		const made = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, made);
		for (const [name, value] of [
			[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
			[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
		] as const) {
			gl.texParameteri(gl.TEXTURE_2D, name, value);
		}
		return made;
	};
	const textures: Studio["textures"] = [texture(), texture()];
	gl.uniform1i(gl.getUniformLocation(program, "color"), 0);
	gl.uniform1i(gl.getUniformLocation(program, "depth"), 1);
	return {
		gl,
		textures,
		turn: gl.getUniformLocation(program, "turn"),
		size: gl.getUniformLocation(program, "size"),
	};
}
