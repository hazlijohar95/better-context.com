// What a check may conclude. The model proposes; these rules decide, so nothing
// is called supported, contradicted or misleading without a quote to show for it.
// Proved in packages/backend/proofs/check.dfy; change them together.

export type Verdict =
	"supported" | "needs_context" | "contradicted" | "no_source";

export type Role = "supports" | "limits" | "contradicts";

/** Lowers a verdict to `no_source` unless located quotes back it. */
export function settle(proposed: Verdict, located: readonly Role[]): Verdict {
	switch (proposed) {
		case "supported":
			return located.includes("supports") ? proposed : "no_source";
		case "contradicted":
			return located.includes("contradicts") ? proposed : "no_source";
		case "needs_context":
			return located.length > 0 ? proposed : "no_source";
		case "no_source":
			return proposed;
	}
}

const numbers = (text: string): string[] =>
	(text.match(/\d[\d,.]*/g) ?? []).map((n) =>
		n.replace(/[,.]+$/, "").replaceAll(",", ""),
	);

/**
 * Whether a page has none of the figures a claim gives. Years are on every page
 * and small numbers are often spelled out, so those don't count.
 */
export function lacksFigures(page: string, claim: string): boolean {
	const figures = numbers(claim).filter(
		(n) => Number(n) > 12 && !/^(19|20)\d\d$/.test(n),
	);
	const there = new Set(numbers(page));
	return figures.length > 0 && figures.every((n) => !there.has(n));
}

/**
 * Whether every number in a suggested wording appears in the material it was
 * written from. A suggestion with a number from nowhere is thrown away.
 */
export function numbersComeFrom(
	suggestion: string,
	material: readonly string[],
): boolean {
	const known = new Set(material.flatMap(numbers));
	return numbers(suggestion).every((n) => known.has(n));
}
