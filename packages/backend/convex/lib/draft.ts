import { MAX_QUOTE } from "./input";
import { locate, locator, type Span } from "./locate";

// A draft as the check sees it. People paste drafts with links in them, as
// Markdown, as footnotes or bare. The words are checked without the links, and
// each link stays tied to the sentence it stands behind. No model is involved.

const LABELLED =
	/!?\[([^\]\n]*)\]\(\s*<?((?:[^\s()<>]|\([^\s()]*\))+)>?(?:\s+"[^"\n]*")?\s*\)/g;
const BARE = /<?https?:\/\/[^\s<>]+>?/g;
const MARKER = /\[\^?(\w{1,20}(?:\s*,\s*\^?\w{1,20})*)\]/g;
/** `[1]: https://…`, `[^1] Title https://…` on a line of its own. */
const REFERENCE =
	/^[ \t]*\[(?:\^?(\w{1,20})\]:|\^(\w{1,20})\]|(\d{1,3})\])[ \t]+.*?(https?:\/\/[^\s<>]+).*$/gm;
/** A "Sources" heading, and the numbered list under it. */
const SOURCES =
	/^[ \t]*(?:#{1,6}[ \t]*)?[*_]{0,2}(?:sources|references|citations|footnotes|works cited)\b[*_: \t]*$/im;
const NUMBERED = /^[ \t]*(\d{1,3})[.)][ \t]+.*?(https?:\/\/[^\s<>]+).*$/gm;

/** Something in the draft that isn't words: a link, a mark, or half of one. */
export type Gap = Span & {
	urls: string[];
	/** `open` and `close` are around a link's words; `mark` is a [1]. */
	kind: "open" | "close" | "bare" | "mark" | "reference" | "image";
};

/** How many characters of each draft the list of drafts gets. */
export const OPENING = 140;

export type Draft = {
	/** The words, without links. */
	plain: string;
	/** Where each character of `plain` is in the draft. */
	at: number[];
	gaps: Gap[];
};

/** Whether a draft brings its own numbered sources. */
export const hasReferences = (body: string): boolean =>
	SOURCES.test(body) ||
	readDraft(body).gaps.some(({ kind }) => kind === "reference");

const isWeb = (url: string) => /^https?:\/\/[^/\s]+\.[^/\s]+/i.test(url);

/** An address in running text usually has punctuation behind it that isn't its own. */
function trimAddress(raw: string): string {
	let url = raw.replace(/[.,;:!?'"”’*_]+$/, "");
	const count = (mark: string) => url.split(mark).length;
	while (url.endsWith(")") && count(")") > count("(")) {
		url = url.slice(0, -1).replace(/[.,;:!?'"”’]+$/, "");
	}
	return url;
}

const idsIn = (marker: string) =>
	marker.split(",").map((id) => id.trim().replace("^", ""));
const lineBefore = (body: string, at: number) =>
	body.slice(body.lastIndexOf("\n", at - 1) + 1, at);

export function readDraft(body: string): Draft {
	const gaps: Gap[] = [];
	const taken = (start: number, end: number) =>
		gaps.some((gap) => start < gap.end && gap.start < end);
	const drop = (
		start: number,
		end: number,
		kind: Gap["kind"],
		urls: string[] = [],
	) => gaps.push({ start, end, kind, urls });

	const references = new Map<string, string>();
	const refer = (start: number, line: string, id: string, url: string) => {
		if (taken(start, start + line.length)) return;
		if (!references.has(id)) references.set(id, trimAddress(url));
		drop(start, start + line.length, "reference");
	};
	// A line that starts with brackets is a source only if something points to it.
	const marked = new Set(
		[...body.matchAll(MARKER)]
			.filter(({ index }) => /[^\s]/.test(lineBefore(body, index)))
			.flatMap(([, ids = ""]) => idsIn(ids)),
	);
	const heading = body.match(SOURCES);
	for (const match of body.matchAll(REFERENCE)) {
		const [line, a, b, c, url = ""] = match;
		const id = a ?? b ?? c ?? "";
		const listed = heading?.index !== undefined && match.index > heading.index;
		if (listed || marked.has(id)) refer(match.index, line, id, url);
	}
	if (heading?.index !== undefined) {
		const from = heading.index + heading[0].length;
		for (const match of body.slice(from).matchAll(NUMBERED)) {
			const [line, id = "", url = ""] = match;
			refer(from + match.index, line, id, url);
		}
	}

	for (const match of body.matchAll(LABELLED)) {
		const [all, label = "", url = ""] = match;
		const start = match.index;
		if (taken(start, start + all.length)) continue;
		if (all.startsWith("!")) {
			drop(start, start + all.length, "image");
			continue;
		}
		const words = start + 1;
		drop(start, words, "open");
		drop(
			words + label.length,
			start + all.length,
			"close",
			isWeb(url) ? [url] : [],
		);
	}
	for (const match of body.matchAll(MARKER)) {
		const start = match.index;
		const end = start + match[0].length;
		const urls = idsIn(match[1] ?? "").flatMap(
			(id) => references.get(id) ?? [],
		);
		if (urls.length > 0 && !taken(start, end)) drop(start, end, "mark", urls);
	}
	for (const match of body.matchAll(BARE)) {
		const start = match.index;
		if (taken(start, start + 1)) continue;
		// An address can be the words of a link, which end where its target starts.
		const next = Math.min(
			...gaps.flatMap((gap) => (gap.start > start ? gap.start : [])),
		);
		const raw = match[0].slice(0, next - start);
		const open = raw.startsWith("<");
		const url = trimAddress(raw.replace(/^<|>$/g, ""));
		drop(
			start,
			open ? start + raw.length : start + url.length,
			"bare",
			isWeb(url) ? [url] : [],
		);
	}

	gaps.sort((a, b) => a.start - b.start);
	const kept: string[] = [];
	const at: number[] = [];
	let next = 0;
	for (let i = 0; i < body.length; ) {
		const gap = gaps[next];
		if (gap && i >= gap.start) {
			i = Math.max(i, gap.end);
			next++;
			continue;
		}
		kept.push(body.charAt(i));
		at.push(i++);
	}
	return { plain: kept.join(""), at, gaps };
}

export const plainText = (body: string): string => readDraft(body).plain;

/** A link that closes a line, such as "([Source](https://…))". */
const TRAILING =
	/^[ \t]*\(?(?:(?:source|via|see)s?:?[ \t]*)?\[[^\]\n]{1,80}\]\((?:[^\s()]|\([^\s()]*\))+\)\)?[.!]?(?=[ \t]*(?:\n|$))/i;

/**
 * Where a passage of `plain` stands in the draft, with the links behind it. A
 * mark after the full stop belongs to the sentence before it.
 */
export function placeIn(
	draft: Draft,
	body: string,
	{ start, end }: Span,
): Span {
	let from = draft.at[start] ?? 0;
	let to = (draft.at[end - 1] ?? 0) + 1;
	const opening = draft.gaps.find(
		(gap) => gap.kind === "open" && gap.end === from,
	);
	if (opening) from = opening.start;
	for (const gap of draft.gaps) {
		if (gap.start < to) {
			// Inside, or a link whose words end where the sentence does.
			if (gap.start >= from) to = Math.max(to, gap.end);
			continue;
		}
		const between = body.slice(to, gap.start);
		if (gap.kind === "open" || !/^[ \t.,;:!?"”’)(]*$/.test(between)) break;
		to = gap.end;
		if (between.includes("(") && body[to] === ")") to++;
	}
	const trailing = body.slice(to).match(TRAILING);
	if (trailing) to += trailing[0].length;
	else if (
		/[.!?]/.test(body[to] ?? "") &&
		!/[.!?]\W*$/.test(body.slice(from, to))
	) {
		to++;
	}
	return { start: from, end: to };
}

/** The links inside a part of the draft, and others in the same paragraph. */
export function linksAt(
	draft: Draft,
	body: string,
	{ start, end }: Span,
): { cited: string[]; nearby: string[] } {
	const before = body.lastIndexOf("\n", start - 1) + 1;
	const after = body.indexOf("\n", end);
	const within = (from: number, to: number) => [
		...new Set(
			draft.gaps
				.filter((gap) => gap.start >= from && gap.end <= to)
				.flatMap((gap) => gap.urls),
		),
	];
	const cited = within(start, end);
	const nearby = within(before, after === -1 ? body.length : after);
	return { cited, nearby: nearby.filter((url) => !cited.includes(url)) };
}

/** One line by itself, read with the sources its draft lists. */
export function readLine(
	line: string,
	body: string,
): { plain: string; cited: string[]; quotations: string[] } {
	const whole = `${line}\n\n${body}`;
	const draft = readDraft(whole);
	const plain = draft.plain.slice(
		0,
		draft.at.filter((position) => position < line.length).length,
	);
	return {
		plain,
		cited: linksAt(draft, whole, { start: 0, end: line.length }).cited,
		quotations: quotationsIn(plain).map(({ said }) => said),
	};
}

// Quotations

/** Shorter ones are names, titles and irony, not something someone said. */
const MIN_WORDS = 4;
const QUOTED =
	/[“„]([^“”„\n]+)[”“]|(?<![\p{L}\p{N}])"(?=\S)([^"\n]+)(?<=\S)"(?![\p{L}\p{N}])/gu;
const SAID =
	/\b(?:said|says|say|told|tells|wrote|writes|according to|called|calls|put it|noted|notes|argued|argues|explained|explains|stated|states|reads|reported|reports|found|warned|warns|admitted|added|adds|describe[sd]?|announced|quote[sd]?)\b/i;

export type Quotation = Span & { said: string };

/** The words a draft puts in quotation marks, without the closing comma. */
export function quotationsIn(plain: string): Quotation[] {
	return [...plain.matchAll(QUOTED)].flatMap((match) => {
		const inside = match[1] ?? match[2] ?? "";
		const said = inside.trim().replace(/[\s.,;:!?]+$/, "");
		if (words(said).length < MIN_WORDS || said.length > MAX_QUOTE) return [];
		const start = match.index + match[0].indexOf(said);
		return [{ said, start, end: start + said.length }];
	});
}

/** The whole sentences around a passage, never past the end of its line. */
export function sentencesAround(plain: string, { start, end }: Span): Span {
	const from = plain.lastIndexOf("\n", start - 1) + 1;
	const stop = plain.indexOf("\n", end);
	const line = plain.slice(from, stop === -1 ? plain.length : stop);
	let first = 0;
	for (const { index } of line.matchAll(
		/(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\p{N}])/gu,
	)) {
		if (from + index < start) first = index;
		else if (from + index >= end) {
			return trimmed(plain, from + first, from + index);
		}
	}
	return trimmed(plain, from + first, from + line.length);
}

function trimmed(text: string, start: number, end: number): Span {
	while (start < end && /\s/.test(text.charAt(start))) start++;
	while (end > start && /\s/.test(text.charAt(end - 1))) end--;
	return { start, end };
}

/** Whether a quotation is presented as someone's words, so it has to be exact. */
export const isAttributed = (sentence: string): boolean =>
	SAID.test(sentence.replace(QUOTED, " "));

// Comparing a quotation with a page

const words = (text: string): string[] =>
	text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) ?? [];

type Word = Span & { word: string };
function wordsAt(text: string): Word[] {
	return [...text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)].map(
		(match) => ({
			word: match[0].toLowerCase().replaceAll("’", "'"),
			start: match.index,
			end: match.index + match[0].length,
		}),
	);
}

/** […], … and [a replaced word]: the places a quotation says it was changed. */
const CUT = /\s*(?:\[[^\]]{0,40}\]|\.{3}|…)\s*/;
/** What was cut out can't be longer than this, or the parts aren't one quote. */
const MAX_CUT = 1_000;

function flipFirst(text: string): string {
	const first = text.charAt(0);
	const other =
		first === first.toUpperCase() ? first.toLowerCase() : first.toUpperCase();
	return other + text.slice(1);
}

/** Where the parts of a quotation stand, in order and close together. */
function exactly(text: string, said: string): Span | null {
	const [head = "", ...rest] = said
		.split(CUT)
		.filter((part) => /[\p{L}\p{N}]/u.test(part));
	// Quoting from the middle of a sentence may change only its first capital.
	for (const opening of [head, flipFirst(head)]) {
		let from = 0;
		for (let attempt = 0; attempt < 20; attempt++) {
			const first = locate(text.slice(from), opening);
			if (!first) break;
			const start = from + first.start;
			let end = from + first.end;
			const all = rest.every((part) => {
				const reach = end + MAX_CUT + part.length;
				const next = locate(text.slice(end, reach), part);
				if (next) end += next.end;
				return next !== null;
			});
			if (all && end - start <= MAX_QUOTE) return { start, end };
			from += first.end;
		}
	}
	return null;
}

/** The longest run of shared words, in order. `pairs` are positions in both. */
function align(a: readonly string[], b: readonly string[]): [number, number][] {
	const rows = Array.from(
		{ length: a.length + 1 },
		() => new Uint16Array(b.length + 1),
	);
	const cell = (i: number, j: number) => rows[i]?.[j] ?? 0;
	for (let i = a.length - 1; i >= 0; i--) {
		for (let j = b.length - 1; j >= 0; j--) {
			const row = rows[i];
			if (!row) continue;
			row[j] =
				a[i] === b[j]
					? cell(i + 1, j + 1) + 1
					: Math.max(cell(i + 1, j), cell(i, j + 1));
		}
	}
	const pairs: [number, number][] = [];
	for (let i = 0, j = 0; i < a.length && j < b.length; ) {
		if (a[i] === b[j]) pairs.push([i++, j++]);
		else if (cell(i + 1, j) >= cell(i, j + 1)) i++;
		else j++;
	}
	return pairs;
}

/** How much has to be the same before two passages are the same quote. */
const ALIKE = 0.65;
/** The same, in a passage already known to be about what is quoted. */
export const ALIKE_IN_EVIDENCE = 0.5;

const PAUSE = /[,;:.!?…—–]/;

/** The passage a wrong quotation most likely came from, or null. */
export function nearest(
	text: string,
	said: string,
	alike = ALIKE,
): Span | null {
	const wanted = wordsAt(said);
	const page = wordsAt(text);
	const size = wanted.length;
	if (size === 0 || page.length === 0) return null;
	const need = new Map<string, number>();
	for (const { word } of wanted) need.set(word, (need.get(word) ?? 0) + 1);

	// Slide a window as long as the quotation, counting the words they share.
	let shared = 0;
	let best = { shared: 0, at: 0 };
	for (let i = 0; i < page.length; i++) {
		const comes = page[i]?.word ?? "";
		const left = need.get(comes);
		if (left !== undefined) {
			if (left > 0) shared++;
			need.set(comes, left - 1);
		}
		const goes = page[i - size]?.word;
		const back = goes === undefined ? undefined : need.get(goes);
		if (goes !== undefined && back !== undefined) {
			if (back >= 0) shared--;
			need.set(goes, back + 1);
		}
		if (shared > best.shared) best = { shared, at: Math.max(0, i - size + 1) };
	}
	if (best.shared < size * 0.5) return null;

	const room = Math.ceil(size / 2);
	const from = Math.max(0, best.at - room);
	const near = page.slice(from, best.at + size + room);
	const pairs = align(
		wanted.map((w) => w.word),
		near.map((w) => w.word),
	);
	const telling = pairs.filter(([i]) => (wanted[i]?.word.length ?? 0) >= 5);
	const [first] = pairs;
	const last = pairs.at(-1);
	if (!first || !last || telling.length < 2) return null;
	// Words that differ at either end are part of the passage too.
	const start = near[Math.max(0, first[1] - first[0])];
	let ending = Math.min(near.length - 1, last[1] + (size - 1 - last[0]));
	// But not what follows a comma or a full stop the quotation doesn't have.
	const matched = near[last[1]]?.end ?? 0;
	if (!PAUSE.test(said.slice(wanted[last[0]]?.end, wanted.at(-1)?.end))) {
		while (
			ending > last[1] &&
			PAUSE.test(text.slice(matched, near[ending]?.start))
		) {
			ending--;
		}
	}
	const end = near[ending];
	if (!start || !end) return null;
	const long = (last[1] - first[1] + 1) / size;
	// Fewer shared words can do in evidence, but never a stretch much longer
	// than the quotation: that is a paraphrase, not where the words came from.
	if (pairs.length / size < alike || long > 1 / ALIKE) return null;
	return end.end - start.start > MAX_QUOTE
		? null
		: { start: start.start, end: end.end };
}

export type Match = "exact" | "differs";

/** What a page says where the draft quotes it. Null when it says nothing like it. */
export function compareQuotation(
	text: string,
	said: string,
): (Span & { match: Match }) | null {
	const exact = exactly(text, said);
	if (exact) return { ...exact, match: "exact" };
	const near = nearest(text, said);
	return near && { ...near, match: "differs" };
}

/** Whether every quotation in a new wording is on one of the pages. */
export function quotationsComeFrom(
	wording: string,
	texts: readonly string[],
): boolean {
	return quotationsIn(wording).every(({ said }) =>
		texts.some((text) => exactly(text, said) !== null),
	);
}

/** Puts words in place of others in a line, wherever its links are. */
export function swap(line: string, from: string, to: string): string | null {
	const span = locate(line, from);
	return span && line.slice(0, span.start) + to + line.slice(span.end);
}

// Long drafts

const STOP = /[.!?]["”’)]*(?=\s)|[。！？]/g;

/**
 * The draft in parts a model can read closely, cut between paragraphs, or else
 * sentences, or else words.
 */
export function partsOf(
	plain: string,
	size: number,
): { before: string; text: string }[] {
	const parts: { before: string; text: string }[] = [];
	for (let start = 0; start < plain.length; ) {
		let end = Math.min(plain.length, start + size);
		if (end < plain.length) {
			const cut = plain.slice(start, end);
			const stop = [...cut.matchAll(STOP)].at(-1);
			const at = [
				cut.lastIndexOf("\n"),
				stop ? stop.index + stop[0].length : -1,
				cut.lastIndexOf(" "),
			].find((position) => position > size / 3);
			if (at !== undefined) end = start + at;
		}
		const text = plain.slice(start, end);
		if (text.trim() !== "") {
			parts.push({
				before: plain.slice(Math.max(0, start - 500), start),
				text,
			});
		}
		start = end;
	}
	return parts;
}

/** Finds a sentence a model copied, allowing for a slip in the copying. */
export function sentenceFinder(plain: string) {
	const find = locator(plain);
	return (sentence: string): Span | null => {
		const exact = find(sentence);
		if (exact) return exact;
		const near = nearest(plain, sentence);
		return near && sentencesAround(plain, near);
	};
}
