export type Part<T> = { start: number; end: number; placed?: T };
type Paragraph<T> = {
	/** Its place in the text, which stays the same while words change. */
	at: number;
	start: number;
	parts: Part<T>[];
	/** What ends in here, so something about it can follow the paragraph. */
	closes: T[];
};

/** A text already cut into parts, cut again at every line break. */
export function paragraphs<T>(
	text: string,
	parts: readonly Part<T>[],
): Paragraph<T>[] {
	let start = 0;
	return text.split("\n").map((line, at) => {
		const from = start;
		const to = from + line.length;
		start = to + 1;
		const inside = parts.filter(
			(part) => Math.max(part.start, from) < Math.min(part.end, to),
		);
		return {
			at,
			start: from,
			parts: inside.map((part) => ({
				...part,
				start: Math.max(part.start, from),
				end: Math.min(part.end, to),
			})),
			closes: inside.flatMap(({ end, placed }) =>
				placed !== undefined && end <= to ? [placed] : [],
			),
		};
	});
}
