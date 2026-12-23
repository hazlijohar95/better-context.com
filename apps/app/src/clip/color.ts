import { COLORS as BRAND } from "@better-context/brand/colors";

export const INK = BRAND.graphite;
export const WHITE = "#ffffff";

/** Red, green and blue, from "#rrggbb" or "rgb(…)". */
export function channelsOf(color: string): [number, number, number] {
	const [r = 0, g = 0, b = 0] = color.startsWith("#")
		? [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16))
		: (color.match(/\d+/g) ?? []).map(Number);
	return [r, g, b];
}

/** As the eye sees it, from 0 to 1. */
export function brightness(color: string): number {
	const [r, g, b] = channelsOf(color).map((part) => (part / 255) ** 2.2);
	return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/** For words on a field of this colour. */
export const inkOn = (color: string) =>
	brightness(color) > 0.36 ? INK : WHITE;

/** The colour with as much of another as it takes to be right. */
function mixed(
	color: string,
	into: number,
	isRight: (color: string) => boolean,
): string {
	const from = channelsOf(color);
	for (let share = 0; ; share = Math.min(1, share + 0.05)) {
		const [r, g, b] = from.map((part) =>
			Math.round(part + (into - part) * share),
		);
		const made = `rgb(${r}, ${g}, ${b})`;
		if (share === 1 || isRight(made)) return made;
	}
}

/** Light enough for dark words on it, or to be seen on black. */
export const lightened = (color: string, least: number): string =>
	mixed(color, 255, (made) => brightness(made) >= least);

/** Dark enough to be seen on white. */
export const darkened = (color: string, most: number): string =>
	mixed(color, 0, (made) => brightness(made) <= most);
