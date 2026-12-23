import type { Logos } from "../clip/film";

type Found = { bytes: ArrayBuffer; type: string } | null;

/** By site, for as long as the page is open. */
const known = new Map<string, Promise<HTMLImageElement | null>>();

/** The logos of these sites. One that can't be had is left out. */
export async function logosOf(
	sites: readonly string[],
	ask: (args: { sites: string[] }) => Promise<Found[]>,
): Promise<Logos> {
	const missing = [...new Set(sites)].filter((site) => !known.has(site));
	if (missing.length > 0) {
		const answer = ask({ sites: missing });
		for (const [index, site] of missing.entries()) {
			const image = answer.then((found) => imageOf(found[index] ?? null));
			known.set(
				site,
				image.catch((error) => {
					console.error(error);
					known.delete(site);
					return null;
				}),
			);
		}
	}
	const logos = new Map<string, HTMLImageElement>();
	for (const site of sites) {
		const image = await known.get(site);
		if (image) logos.set(site, image);
	}
	return logos;
}

async function imageOf(found: Found): Promise<HTMLImageElement | null> {
	if (!found) return null;
	const url = URL.createObjectURL(
		new Blob([found.bytes], { type: found.type }),
	);
	const image = new Image();
	image.src = url;
	try {
		await image.decode();
		return image;
	} finally {
		URL.revokeObjectURL(url);
	}
}
