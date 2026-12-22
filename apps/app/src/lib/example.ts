import type { Id } from "@better-context/backend/dataModel";
import {
	originalLine,
	RETRIEVED_ON,
	type Source,
	sources,
	suggestedLine,
	verdict,
} from "@better-context/backend/lib/example";
import type { Claim } from "./claims";

// A finished check to look at and work on. It lives in the browser only: it is
// free, it is there at once, and it can't use up someone's free check. The pages
// and their words are real; see the shared example for when they were read.

type Quote = Claim["evidence"][number];

function quoteFrom(
	id: Source["id"],
	key: string,
	more: Partial<Quote> = {},
): Quote {
	const source = sources.find((one) => one.id === id);
	if (!source) throw new Error(`The example has no source ${id}`);
	return {
		_id: key as Id<"quotes">,
		sourceId: id as Id<"sources">,
		snapshotId: id as Id<"snapshots">,
		start: 0,
		end: source.quote.length,
		caveat: undefined,
		goneSince: undefined,
		kept: false,
		role: "supports",
		said: undefined,
		match: undefined,
		cite: {
			text: source.quote,
			publisher: source.publisher,
			title: source.title,
			url: source.url,
			date: {
				value: source.date,
				kind: source.dateKind === "Effective" ? "effective" : "published",
				from: "page",
			},
			retrievedAt: Date.parse(RETRIEVED_ON),
			pasted: false,
		},
		...more,
	};
}

const claim = (
	id: string,
	at: number,
	text: string,
	more: Partial<Claim>,
): Claim => ({
	_id: id as Id<"claims">,
	_creationTime: at,
	scriptId: "example" as Id<"scripts">,
	run: 1,
	text,
	status: "done",
	verdict: "supported",
	links: [],
	quotations: [],
	evidence: [],
	...more,
});

/** What the draft has between quotation marks. The page says it differently. */
const SAID = "Shorts are averaging 70 billion views a day";
const MISQUOTED_LINE = `YouTube’s 2024 letter to creators put it plainly: “${SAID}.”`;
const SUPPORTED_LINE =
	"Since 31 March 2025, a view counts as soon as a Short starts to play.";

export const EXAMPLE_TITLE = "Is short video slowing down?";
export const EXAMPLE_TEXT = [
	"Is short video slowing down? Not from what I can see.",
	MISQUOTED_LINE,
	originalLine,
	SUPPORTED_LINE,
	"So before you compare this year’s numbers with last year’s, look at what was being counted.",
].join("\n\n");

const pageWords = quoteFrom("a", "a-said", { said: SAID, match: "differs" });

export const MISQUOTE = claim("example-quote", 1, MISQUOTED_LINE, {
	reason:
		"The letter does give this number. But the words between your quotation marks aren’t the letter’s, and “over” is missing.",
	quotations: [{ said: SAID, found: { match: "differs", quote: pageWords } }],
});

export const MISSING_CONTEXT = claim("example-context", 2, originalLine, {
	verdict: "needs_context",
	reason: verdict.reason,
	suggestion: suggestedLine,
	evidence: [
		quoteFrom("c", "c-limits", { role: "limits" }),
		quoteFrom("a", "a-supports"),
		quoteFrom("b", "b-supports"),
	],
});

export const SUPPORTED = claim("example-supported", 3, SUPPORTED_LINE, {
	reason: "YouTube’s help page says so, with the same date.",
	evidence: [quoteFrom("c", "c-supports")],
});

export const EXAMPLE_CLAIMS: readonly Claim[] = [
	MISQUOTE,
	MISSING_CONTEXT,
	SUPPORTED,
];
