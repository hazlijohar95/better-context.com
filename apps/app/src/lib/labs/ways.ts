import { parseInput } from "@better-context/backend/lib/input";

/** A page of Labs that can take what someone typed, and how it is filled in. */
export type Way = {
	slug: string;
	label: string;
	given: Record<string, string>;
};

/** What can be done with a link or some words, the likeliest first. */
export function waysFor(raw: string): Way[] {
	const text = raw.trim();
	const input = parseInput(text);
	if (input.kind === "empty") return [];
	const search = { slug: "search", label: "Search", given: { query: text } };
	if (input.kind === "link") {
		const { url, host } = input;
		return [
			{ slug: "scrape", label: "Read", given: { url } },
			{ slug: "crawl", label: "Crawl", given: { url } },
			{ slug: "map", label: "Map", given: { domain: host } },
			{
				slug: "brand",
				label: "Brand",
				given: { type: "by_domain", domain: host },
			},
			// “Node.js” looks like a link too.
			search,
		];
	}
	return [
		{ slug: "answer", label: "Ask", given: { task: text } },
		search,
		{ slug: "companies", label: "Companies", given: { query: text } },
		{
			slug: "people",
			label: "People",
			given: { type: "semantic", query: text },
		},
		{ slug: "scholar", label: "Papers", given: { query: text } },
	];
}
