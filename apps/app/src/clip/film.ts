import { type Scene, saidIn } from "@better-context/backend/lib/scenes";
import type { Look } from "./look";
import { type Solid, solidOf } from "./solid";

/** Scenes with everything they need to be drawn. */
export type Film = {
	look: Look;
	scenes: readonly Scene[];
	/** One for each publisher, by name. */
	solids: ReadonlyMap<string, Solid>;
	brand?: Brand;
};

/** Of whoever makes the clip. It never says whose the quotes are. */
export type Brand = {
	color?: string;
	name?: string;
	/** Their logo, on a tile it shows on. */
	mark?: HTMLCanvasElement;
};

/** By site. */
export type Logos = ReadonlyMap<string, HTMLImageElement>;

export async function filmOf(
	look: Look,
	scenes: readonly Scene[],
	logos: Logos,
	brand?: Brand,
): Promise<Film> {
	await loadFonts(look, scenes);
	const solids = new Map<string, Solid>();
	for (const { publisher, site } of scenes.flatMap(saidIn)) {
		if (solids.has(publisher)) continue;
		const logo = site === undefined ? undefined : logos.get(site);
		solids.set(publisher, shapeOf(logo, publisher, look.letter));
	}
	return { look, scenes, solids, ...(brand ? { brand } : {}) };
}

const shaped = new WeakMap<HTMLImageElement, Solid>();
const letters = new Map<string, Solid>();

/** Kept, because a clip is made again with every change to it. */
function shapeOf(
	logo: HTMLImageElement | undefined,
	publisher: string,
	font: string,
): Solid {
	const key = `${font} ${publisher}`;
	const known = logo ? shaped.get(logo) : letters.get(key);
	if (known) return known;
	const made = solidOf(logo ?? null, publisher, font);
	if (logo) shaped.set(logo, made);
	else letters.set(key, made);
	return made;
}

/**
 * A canvas doesn't wait for a font the way a page does, so load them before
 * drawing. One that can't load leaves the device's own font in its place.
 */
async function loadFonts(look: Look, scenes: readonly Scene[]): Promise<void> {
	const text = `“”…·ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%${JSON.stringify(scenes)}`;
	await Promise.allSettled(
		look.fonts.map((font) =>
			document.fonts.load(font.replace("{}", "40"), text),
		),
	);
}
