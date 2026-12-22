import { type Citable, formatDate } from "./cite";
import { hasReferences, readDraft } from "./draft";
import { parseLink } from "./input";
import type { Span } from "./locate";

// The draft on its way out, as a post or as an article. The words are the
// writer's and stay as they are: only marks and links are taken out or added.

/** A line of the draft and what it rests on. */
export type Backed = { span: Span; cites: readonly Citable[] };

/** What readers can open. A writer's own files stay out of what they publish. */
const isPublic = (cite: Citable): cite is Citable & { url: string } =>
	cite.url !== undefined && !cite.file;

/** The pages a text rests on that its readers can open, each once. */
export function publicSources(
	backed: readonly Backed[],
): (Citable & { url: string })[] {
	const byUrl = new Map<string, Citable & { url: string }>();
	for (const cite of backed.flatMap(({ cites }) => cites)) {
		if (isPublic(cite) && !byUrl.has(cite.url)) byUrl.set(cite.url, cite);
	}
	return [...byUrl.values()];
}

/** How many of the writer's own documents were used and are left out. */
export const privateSources = (backed: readonly Backed[]): number =>
	new Set(
		backed.flatMap(({ cites }) =>
			cites.filter((cite) => !isPublic(cite)).map((cite) => cite.publisher),
		),
	).size;

/** A link in brackets says where a line comes from. The list under it does too. */
const BRACKETED =
	/[ \t]*\((?:(?:source|via|see)s?:?[ \t]*)?\[([^\]\n]{1,80})\]\(((?:[^\s()]|\([^\s()]*\))+)\)\)/gi;
const LAST_HEADING =
	/\n[ \t]*(?:#{1,6}[ \t]*)?[*_]{0,2}(?:sources|references|citations|footnotes|works cited)\b[*_: \t]*\s*$/i;

const address = (url: string) => {
	const link = parseLink(url);
	return link.kind === "link" ? link.url : url;
};

/** `1. ` or `[1]: ` in front of a source the writer lists. */
const NUMBER = /^[ \t]*(?:\[\^?\w+\]:?|\d+[.)])[ \t]+/;
/** Where an address can go without leaving a hole in a sentence. */
const APART = /(?:^|\n|[.!?"”’)])[ \t]*(?:[-*+][ \t]+)?$/;

/**
 * The words with their links written out. One to a page that `isListed` goes,
 * because the list under the text has it; any other is the writer's to keep.
 */
function writtenOut(
	markdown: string,
	isListed: (url: string) => boolean,
	/** Keeps an address out of reach of what is done to the words. */
	hold: (url: string) => string,
): { words: string; references: string[] } {
	const text = markdown.replace(BRACKETED, (_, label: string, url: string) =>
		isListed(url) ? "" : ` (${label}: ${url})`,
	);
	const references: string[] = [];
	let words = "";
	let at = 0;
	for (const { start, end, kind, urls } of readDraft(text).gaps) {
		words += text.slice(at, start);
		at = Math.max(at, end);
		const own = text.slice(start, end);
		const [url] = urls;
		if (kind === "close") {
			const mail = own.match(/\(\s*<?mailto:([^\s?>)]+)/i)?.[1];
			const to = url ?? mail;
			if (!to || isListed(to)) continue;
			// Its words can be the address already.
			if (!words.endsWith(hold(to))) words += ` (${hold(to)})`;
		} else if (kind === "bare") {
			const shown = url ?? own;
			if (!isListed(shown)) words += hold(shown);
			else if (words.endsWith("(") && text.charAt(end) === ")") {
				words = words.replace(/[ \t]*\($/, "");
				at = end + 1;
			} else if (!APART.test(words)) words += hold(shown);
		} else if (kind === "mark") {
			words = words.replace(/[ \t]+$/, "");
		} else if (kind === "reference") {
			const source = own.replace(NUMBER, "");
			const found = readDraft(source).gaps.flatMap((gap) => gap.urls);
			if (found.some(isListed)) continue;
			references.push(writtenOut(source, isListed, hold).words.trim());
		}
	}
	return { words: words + text.slice(at), references };
}

/** How a source is listed, before its address. */
export const sourceName = ({
	publisher,
	date,
}: Pick<Citable, "publisher" | "date">): string =>
	date ? `${publisher}, ${formatDate(date)}` : publisher;

/** Plain text for places that show Markdown as asterisks. */
export function asPost(text: string, backed: readonly Backed[]): string {
	const sources = publicSources(backed);
	const listed = new Set(sources.map(({ url }) => address(url)));
	const held: string[] = [];
	const written = writtenOut(
		text,
		(url) => listed.has(address(url)),
		(url) => {
			const known = held.indexOf(url);
			return `\uE000${known < 0 ? held.push(url) - 1 : known}\uE001`;
		},
	);
	const release = (words: string) =>
		words.replace(/\uE000(\d+)\uE001/g, (_, n) => held[Number(n)] ?? "");
	const words = release(
		written.words
			.replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
			.replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
			.replace(/^([ \t]*)[*+-][ \t]+/gm, "$1• ")
			.replace(/[ \t]+$/gm, "")
			.replace(/^[ \t]*•(?:\n|$)/gm, "")
			.replace(LAST_HEADING, "")
			.replace(/\n{3,}/g, "\n\n")
			.trim(),
	);
	const lines = sources.map((cite) => `${sourceName(cite)}: ${cite.url}`);
	lines.push(...written.references.map(release));
	return lines.length === 0
		? words
		: [words, "", "Sources:", ...lines].join("\n");
}

const inLabel = (text: string) =>
	text.replace(/\s+/g, " ").replace(/[[\]\\]/g, "\\$&");
const inAddress = (url: string) =>
	url.replaceAll("(", "%28").replaceAll(")", "%29");

/** Markdown with a numbered link behind each line and the list at the end. */
export function asArticle(text: string, backed: readonly Backed[]): string {
	const sources = publicSources(backed);
	// Its own numbers would clash with ours, and it lists its sources already.
	if (sources.length === 0 || hasReferences(text)) return text.trim();
	let out = "";
	let at = 0;
	const inOrder = [...backed].sort((a, b) => a.span.end - b.span.end);
	for (const { span, cites } of inOrder) {
		const line = text.slice(span.start, span.end);
		const marks = sources.flatMap((source, index) =>
			cites.some((cite) => cite.url === source.url) &&
			!line.includes(source.url)
				? [`[\\[${index + 1}\\]](${inAddress(source.url)})`]
				: [],
		);
		if (span.end < at) continue;
		out += text.slice(at, span.end) + marks.join("");
		at = span.end;
	}
	out = (out + text.slice(at)).trim();
	const list = sources.map((cite, index) => {
		const name = `[${inLabel(cite.title ?? cite.publisher)}](${inAddress(cite.url)})`;
		const about = [
			...(cite.title ? [cite.publisher] : []),
			...(cite.date ? [formatDate(cite.date)] : []),
		];
		return `${index + 1}. ${[name, ...about].join(", ")}`;
	});
	return [out, "", "## Sources", "", ...list].join("\n");
}
