import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLORS } from "../src/colors";

const read = (path: string) =>
	readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

type Color = keyof typeof COLORS;

function luminance(hex: string): number {
	const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
		const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
		return channel <= 0.04045
			? channel / 12.92
			: ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one: Color, other: Color): number {
	const [light = 0, dark = 0] = [COLORS[one], COLORS[other]]
		.map(luminance)
		.sort((a, b) => b - a);
	return (light + 0.05) / (dark + 0.05);
}

it("has the same colours in CSS and in code", () => {
	const inCss = Object.fromEntries(
		[...read("src/tokens.css").matchAll(/--color-([\w-]+):\s*(.+?);/g)].map(
			([, name, value]) => [name, value],
		),
	);
	expect(inCss).toEqual(COLORS);
});

describe("text can be read (WCAG AA, 4.5:1)", () => {
	const pairs: [text: Color, on: Color][] = [
		["ink", "canvas-2"],
		["ink", "marker"],
		["ink-2", "canvas"],
		["ink-2", "canvas-2"],
		["brand", "canvas"],
		["brand", "canvas-2"],
		["canvas", "brand"],
		["canvas", "brand-hover"],
		["ok", "canvas"],
		["ok", "ok-bg"],
		["caution", "canvas"],
		["caution", "caution-bg"],
		["danger", "canvas"],
		["danger", "danger-bg"],
		["brand-night", "night"],
		["night-ink", "graphite"],
		["night-ink-2", "graphite"],
		["night-ink", "marker-night"],
	];
	it.each(pairs)("%s on %s", (text, on) => {
		expect(contrast(text, on)).toBeGreaterThanOrEqual(4.5);
	});
});

/** Every outline in a file, in order. */
const outlines = (path: string) =>
	[...read(path).matchAll(/"(M[\d.][^"]+)"/g)].map(([, d]) => d);

it("draws the same logo in the code and in every file", () => {
	const [mark, name] = outlines("src/logo.tsx");
	expect(mark).toBeDefined();
	const files = readdirSync(new URL("../assets", import.meta.url)).filter(
		(file) => file.endsWith(".svg"),
	);
	expect(files).toContain("wordmark.svg");
	for (const file of files) {
		const [drawn, ...letters] = outlines(`assets/${file}`);
		expect(drawn, file).toBe(mark);
		expect(letters.join(""), file).toBe(file === "wordmark.svg" ? name : "");
	}
});
