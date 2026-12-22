import type { Citable } from "./cite";

// The text that goes up with a video: the creator's own words, then who said
// what the script says. Each place has its own limit and rule about links.

const bytes = new TextEncoder();

type Place = {
	label: string;
	limit: number;
	/** What the limit counts. */
	unit: "bytes" | "characters";
	/** Whether a link in the text can be opened. */
	links: boolean;
	/** Characters it refuses. */
	refuses?: RegExp;
};

export const PLACES = {
	/** developers.google.com/youtube/v3/docs/videos, snippet.description */
	youtube: {
		label: "YouTube",
		limit: 5_000,
		unit: "bytes",
		links: true,
		refuses: /[<>]/g,
	},
	/** developers.tiktok.com/doc/content-posting-api-reference-direct-post */
	tiktok: { label: "TikTok", limit: 2_200, unit: "characters", links: false },
	/** Meta's reference for the `caption` of a new Instagram post. */
	instagram: {
		label: "Instagram",
		limit: 2_200,
		unit: "characters",
		links: false,
	},
} as const satisfies Record<string, Place>;

export type PlaceName = keyof typeof PLACES;

const year = ({ date }: Citable) => date?.value.slice(0, 4);

const siteOf = ({ url, publisher }: Citable) =>
	url ? new URL(url).hostname.replace(/^www\./, "") : publisher;

/** The sources as a list, each page once, in the order the script uses them. */
export function sourceLines(
	quotes: readonly Citable[],
	place: PlaceName,
): string {
	if (quotes.length === 0) return "";
	const { links, refuses }: Place = PLACES[place];
	const clean = (text: string) => (refuses ? text.replace(refuses, "") : text);
	const lines = quotes.map((quote) => {
		const of = year(quote);
		// Where a link can't be opened, a site's name says more than its title.
		const name = links ? clean(quote.publisher) : siteOf(quote);
		const label = of ? `${name} (${of})` : name;
		return links && quote.url ? `${label}: ${quote.url}` : label;
	});
	const once = [...new Set(lines)];
	return links
		? ["Sources", ...once].join("\n")
		: `Sources: ${once.join(", ")}`;
}

export function postText(
	caption: string,
	quotes: readonly Citable[],
	place: PlaceName,
): string {
	return [caption.trim(), sourceLines(quotes, place)]
		.filter((part) => part !== "")
		.join("\n\n");
}

/** How much room is left, below zero when the text is too long. */
export function roomLeft(text: string, place: PlaceName): number {
	const { limit, unit }: Place = PLACES[place];
	return limit - (unit === "bytes" ? bytes.encode(text).length : text.length);
}

/** The characters in a text that this place would refuse, each once. */
export function refused(text: string, place: PlaceName): string[] {
	const { refuses }: Place = PLACES[place];
	return refuses ? [...new Set(text.match(refuses))] : [];
}
