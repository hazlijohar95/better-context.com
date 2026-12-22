import type { LinkSays } from "./check";
import type { Match } from "./draft";
import { swap } from "./draft";
import type { Role, Verdict } from "./verdict";

// The ways a checked line can be put right in one press. The app offers them and
// recognises them in the text afterwards; the next check does the same, so a line
// that was fixed isn't judged and paid for again.

export type Checked = {
	text: string;
	verdict?: Verdict | undefined;
	suggestion?: string | undefined;
	links: readonly { url: string; says?: LinkSays | "unread" | undefined }[];
	quotations: readonly {
		said: string;
		/** Absent when no page we read has anything like it. */
		found?: { match: Match; words: string } | undefined;
	}[];
	evidence: readonly { role: Role; url?: string | undefined }[];
};

/** The line with every quotation in its page's exact words. */
export function requoted(claim: Checked, line = claim.text): string | null {
	let fixed = line;
	for (const { said, found } of claim.quotations) {
		if (found?.match !== "differs") continue;
		fixed = swap(fixed, said, found.words.replace(/\s+/g, " ")) ?? fixed;
	}
	return fixed === line ? null : fixed;
}

/** Links that turned out not to say what the line says. */
export const emptyLinks = (claim: Checked) =>
	claim.links.filter(({ says }) => says === "silent" || says === "contradicts");

/** The line with such links pointing to a page that does say it. */
export function relinked(claim: Checked, line = claim.text): string | null {
	const better = claim.evidence.find(
		(e) => e.role === "supports" && e.url,
	)?.url;
	if (!better || claim.verdict === "contradicted") return null;
	const url = better.replaceAll("(", "%28").replaceAll(")", "%29");
	let fixed = line;
	for (const link of emptyLinks(claim)) {
		// A numbered source is in a list elsewhere, which other lines may use too.
		fixed = fixed.replaceAll(link.url, url);
	}
	return fixed === line ? null : fixed;
}

/** Every wording that counts as this line, put right. */
export function fixesOf(claim: Checked): string[] {
	const words = requoted(claim);
	return [
		relinked(claim, words ?? claim.text),
		words,
		relinked(claim),
		claim.suggestion,
	].filter((line): line is string => typeof line === "string");
}

/**
 * What is still wrong once the line reads `line`, worst first. A fix can settle
 * one thing and leave another: the right words behind a link that lacks them.
 */
export function problemIn(claim: Checked, line: string): Problem | null {
	if (line === claim.text) return problemOf(claim);
	if (line === claim.suggestion) return null;
	return problemOf({
		...claim,
		quotations: claim.quotations.filter(({ said }) => line.includes(said)),
		links: claim.links.filter(
			({ url }) => !claim.text.includes(url) || line.includes(url),
		),
	});
}

/** What is wrong with the line as it was checked, worst first. */
export type Problem =
	"misquoted" | "link" | "unquoted" | Exclude<Verdict, "supported">;

export function problemOf(claim: Checked): Problem | null {
	const { quotations, verdict } = claim;
	if (verdict === "contradicted") return verdict;
	if (quotations.some(({ found }) => found?.match === "differs"))
		return "misquoted";
	if (emptyLinks(claim).length > 0) return "link";
	if (quotations.some(({ found }) => !found)) return "unquoted";
	return verdict === undefined || verdict === "supported" ? null : verdict;
}
