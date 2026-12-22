import type { Span } from "@better-context/backend/lib/locate";

// Small rules about the words of a script. No React, so they can be tested.

/** What to delete to take a line out without leaving a gap or an empty line. */
export function cutRange(text: string, { start, end }: Span): Span {
	const before = text.slice(0, start);
	const after = text.slice(end);
	const spaceAfter = after.match(/^[^\S\n]*/)?.[0].length ?? 0;
	const spaceBefore = before.match(/[^\S\n]*$/)?.[0].length ?? 0;
	const opensLine = /(^|\n)[^\S\n]*$/.test(before);
	const closesLine = /^[^\S\n]*(\n|$)/.test(after);
	if (!closesLine) return { start, end: end + spaceAfter };
	if (!opensLine) return { start: start - spaceBefore, end: end + spaceAfter };
	// The whole paragraph goes, with the break after it, or before the last one.
	const breaks = after.match(/^\s*/)?.[0].length ?? 0;
	return breaks < after.length
		? { start: start - spaceBefore, end: end + breaks }
		: { start: before.trimEnd().length, end: text.length };
}

export type Piece = { text: string; changed: boolean };

const tokens = (text: string) => text.match(/\s+|[\p{L}\p{N}$€£%]+|./gsu) ?? [];

/**
 * Two wordings of a line, with the words that differ marked in each. Null when
 * so little is shared that marking it would only be noise.
 */
export function compare(
	from: string,
	to: string,
): { from: Piece[]; to: Piece[] } | null {
	const a = tokens(from);
	const b = tokens(to);
	// The longest run of words both have in the same order.
	const width = b.length + 1;
	const longest = new Uint16Array((a.length + 1) * width);
	const at = (i: number, j: number) => longest[i * width + j] ?? 0;
	for (let i = a.length - 1; i >= 0; i--) {
		for (let j = b.length - 1; j >= 0; j--) {
			longest[i * width + j] =
				a[i] === b[j]
					? at(i + 1, j + 1) + 1
					: Math.max(at(i + 1, j), at(i, j + 1));
		}
	}
	const keptA = new Set<number>();
	const keptB = new Set<number>();
	for (let i = 0, j = 0; i < a.length && j < b.length; ) {
		if (a[i] === b[j]) {
			keptA.add(i++);
			keptB.add(j++);
		} else if (at(i + 1, j) >= at(i, j + 1)) i++;
		else j++;
	}
	const isWord = (token: string) => /[\p{L}\p{N}]/u.test(token);
	const shared = [...keptA].filter((i) => isWord(a[i] ?? "")).length;
	if (shared < a.filter(isWord).length * 0.4) return null;
	return { from: pieces(a, keptA), to: pieces(b, keptB) };
}

/** Joins neighbours, so a changed phrase is one mark and not one per word. */
function pieces(words: readonly string[], kept: ReadonlySet<number>): Piece[] {
	const out: Piece[] = [];
	words.forEach((text, index) => {
		// A space between two changed words belongs to the change.
		const gap =
			/^\s+$/.test(text) &&
			index > 0 &&
			index < words.length - 1 &&
			!kept.has(index - 1) &&
			!kept.has(index + 1);
		const changed = gap || !kept.has(index);
		const last = out[out.length - 1];
		if (last?.changed === changed) last.text += text;
		else out.push({ text, changed });
	});
	return out;
}

export const countWords = (text: string): number =>
	text.trim() === "" ? 0 : text.trim().split(/\s+/).length;

/** An unhurried voice-over. People differ, so say "about". */
export const WORDS_A_MINUTE = 150;

export function speakingTime(words: number): string {
	const seconds = Math.round((words / WORDS_A_MINUTE) * 60);
	if (seconds < 60) return `${seconds} s`;
	const rest = seconds % 60;
	return `${Math.floor(seconds / 60)} min${rest ? ` ${rest} s` : ""}`;
}
