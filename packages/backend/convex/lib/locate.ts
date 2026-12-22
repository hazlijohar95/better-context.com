/**
 * The rule the product rests on: a quote is a position in a saved text.
 *
 * `locate` finds exact words in a text. It overlooks only what a reader can't
 * see: how wide a gap is, which style of quote mark is used, and invisible
 * characters. Any other difference means the words are not there.
 *
 * The same function saves quotes, checks the model's evidence, ties a verdict to
 * a script line and tells whether a page still says what it said. Its algorithm
 * is proved correct in packages/backend/proofs/locate.dfy; change them together.
 */

/** `text.slice(start, end)`, in UTF-16 units. */
export type Span = { start: number; end: number };

const GAP = " ";
const APOSTROPHES = "‘’‚‛′";
const QUOTE_MARKS = "“”„‟″";
/** Soft hyphen, zero-width space and joiners, word joiner. */
const INVISIBLE = "\u00ad\u200b\u200c\u200d\u2060";

/** What one character counts as: a gap, nothing, or itself. */
function fold(char: string): string {
	if (/\s/.test(char)) return GAP;
	if (INVISIBLE.includes(char)) return "";
	if (APOSTROPHES.includes(char)) return "'";
	if (QUOTE_MARKS.includes(char)) return '"';
	return char;
}

/** The text as `locate` sees it, with where each remaining character came from. */
function foldAll(text: string): { folded: string; at: number[] } {
	const kept: string[] = [];
	const at: number[] = [];
	// Starts as if after a gap, so leading space disappears.
	let afterGap = true;
	for (let i = 0; i < text.length; i++) {
		const char = fold(text.charAt(i));
		if (char === "" || (char === GAP && afterGap)) continue;
		kept.push(char);
		at.push(i);
		afterGap = char === GAP;
	}
	return { folded: kept.join(""), at };
}

/** Folds a long text once, for looking up many quotes in it. */
export function locator(text: string): (words: string) => Span | null {
	const { folded, at } = foldAll(text);
	return (words) => {
		const needle = foldAll(words).folded.trimEnd();
		if (needle === "") return null;
		const index = folded.indexOf(needle);
		const start = at[index];
		const last = at[index + needle.length - 1];
		if (start === undefined || last === undefined) return null;
		return { start, end: last + 1 };
	};
}

/** Where `words` first appear in `text`, or null if they don't. */
export function locate(text: string, words: string): Span | null {
	return locator(text)(words);
}
