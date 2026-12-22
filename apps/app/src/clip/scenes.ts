import {
	type Citable,
	formatDate,
	formatDay,
} from "@better-context/backend/lib/cite";

/**
 * A clip is made from quotes and nothing else: no wording of ours, no figure
 * that isn't in a quote, and a scene for every caveat. That last rule is proved
 * in packages/backend/proofs/check.dfy; change them together.
 */
export type Scene = {
	kind: "quote" | "caveat";
	/** Who said it and when, or "Caveat". */
	about: string;
	text: string;
	/** The number to show large, exactly as the quote writes it. */
	figure?: string;
	seconds: number;
};

export function scenesFor(quotes: readonly Citable[]): Scene[] {
	return quotes.flatMap((quote, index) => {
		const scene = quoteScene(quote);
		const { caveat } = quote;
		// Two quotes with the same caveat share one scene, after the second.
		const later = quotes.slice(index + 1).some((q) => q.caveat === caveat);
		return caveat === undefined || later
			? [scene]
			: [scene, caveatScene(caveat)];
	});
}

function quoteScene(quote: Citable): Scene {
	const when = quote.date
		? formatDate(quote.date)
		: `Read ${formatDay(quote.retrievedAt)}`;
	const figure = figureIn(quote.text);
	return {
		kind: "quote",
		about: [
			quote.publisher,
			when,
			...(quote.pasted ? ["Not matched to the live page"] : []),
		].join(" · "),
		text: quote.text,
		...(figure ? { figure } : {}),
		seconds: readingTime(quote.text),
	};
}

function caveatScene(caveat: string): Scene {
	return {
		kind: "caveat",
		about: "Needs context",
		text: caveat,
		seconds: readingTime(caveat),
	};
}

/** Three words a second, plus a moment to arrive. */
function readingTime(text: string): number {
	return Math.max(3.5, 1.5 + text.trim().split(/\s+/).length / 3);
}

const FIGURE =
	/[$€£¥]\s?\d[\d,.]*\d?(?:\s?(?:thousand|million|billion|trillion|[KMBT]\b))?|\d[\d,.]*\d?\s?(?:%|percent\b|thousand\b|million\b|billion\b|trillion\b|[KMBT]\b)|\d{1,3}(?:,\d{3})+/i;

/** The first amount in the quote, if it is short enough to show large. */
function figureIn(text: string): string | undefined {
	const figure = text.match(FIGURE)?.[0].trim();
	return figure && figure.length <= 14 ? figure : undefined;
}

export const duration = (scenes: readonly Scene[]): number =>
	scenes.reduce((sum, scene) => sum + scene.seconds, 0);
