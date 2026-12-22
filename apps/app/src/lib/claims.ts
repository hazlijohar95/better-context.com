import type { api } from "@better-context/backend/api";
import type { Citable } from "@better-context/backend/lib/cite";
import type { Backed } from "@better-context/backend/lib/finish";
import {
	type Checked,
	fixesOf,
	type Problem,
	problemIn,
	relinked,
	requoted,
} from "@better-context/backend/lib/fixes";
import { locator, type Span } from "@better-context/backend/lib/locate";
import { checked } from "@better-context/backend/lib/views";
import type { FunctionReturnType } from "convex/server";

export type Claim = FunctionReturnType<typeof api.scripts.claims>[number];

/** Where a claim stands in the text as it is now. Never stored, always derived. */
export type PlacedClaim = {
	claim: Claim;
	facts: Checked;
	/** The wording that is in the text: as checked, or one of its fixes. */
	line: string;
	/** Where that is. Null if the line was edited away. */
	span: Span | null;
	standing: Standing;
};

export type Standing =
	/** What is still wrong with the line as it reads now. */
	| Problem
	| "supported"
	| "working"
	/** The check gave up on it, so nobody has looked at this line yet. */
	| "failed"
	/** The draft has one of its fixes now, and nothing is left to put right. */
	| "reworded"
	/** They have seen the verdict and stand behind the line as it is. */
	| "kept"
	/** The line isn't in the draft any more, as it was checked. */
	| "changed";

export function placeClaims(
	text: string,
	claims: readonly Claim[],
): PlacedClaim[] {
	const find = locator(text);
	return claims
		.map((claim): PlacedClaim => {
			const facts = checked(claim);
			const fix = fixesOf(facts).find((line) => find(line) !== null);
			const line = fix ?? claim.text;
			const span = find(line);
			return {
				claim,
				facts,
				line,
				span,
				standing: span ? standingOf(claim, facts, line) : "changed",
			};
		})
		.sort(
			(a, b) =>
				(a.span?.start ?? Number.MAX_SAFE_INTEGER) -
				(b.span?.start ?? Number.MAX_SAFE_INTEGER),
		);
}

function standingOf(claim: Claim, facts: Checked, line: string): Standing {
	if (claim.status === "failed") return "failed";
	if (claim.status !== "done") return "working";
	if (claim.kept) return "kept";
	return (
		problemIn(facts, line) ?? (line === claim.text ? "supported" : "reworded")
	);
}

export type Fix = { kind: "words" | "link" | "wording"; to: string };

/** The one press that puts the line right, if there is one the sources back. */
export function fixFor({
	facts,
	line,
	standing,
}: PlacedClaim): Fix | undefined {
	const words = requoted(facts, line);
	const link = relinked(facts, line);
	const { suggestion } = facts;
	if (standing === "misquoted" && words) return { kind: "words", to: words };
	if (standing === "link" && link) return { kind: "link", to: link };
	if (suggestion && suggestion !== line) {
		return { kind: "wording", to: suggestion };
	}
	return words ? { kind: "words", to: words } : undefined;
}

const SETTLED: ReadonlySet<Standing> = new Set([
	"supported",
	"working",
	"reworded",
	"kept",
	"changed",
]);

/** Waits for the user: something is wrong with the line, or it wasn't checked. */
export const needsYou = ({ standing }: PlacedClaim): boolean =>
	!SETTLED.has(standing);

/** Nothing is left to decide or to wait for. */
export const isSettled = (placed: readonly PlacedClaim[]): boolean =>
	placed.every((one) => !needsYou(one) && one.standing !== "working");

/** The line is in the draft and its sources say what it says. */
export const isBacked = ({ standing }: PlacedClaim): boolean =>
	standing === "supported" || standing === "reworded";

/** The sentences no claim covers. A claim inside one splits it in two. */
function between(text: string, placed: readonly PlacedClaim[]): string[] {
	const spans = placed.flatMap(({ span }) => span ?? []);
	let from = 0;
	const gaps: string[] = [];
	for (const { start, end } of spans) {
		if (start > from) gaps.push(text.slice(from, start));
		from = Math.max(from, end);
	}
	gaps.push(text.slice(from));
	return gaps
		.flatMap((gap) => gap.split(/(?<=[.!?…])\s+|\n+/))
		.map((sentence) => sentence.trim())
		.filter((sentence) => /[\p{L}\p{N}]/u.test(sentence));
}

/** The text says something the check never read. Its own fixes don't count. */
export function hasNewWords(
	was: string,
	text: string,
	claims: readonly Claim[],
): boolean {
	const read = new Set(between(was, placeClaims(was, claims)));
	return between(text, placeClaims(text, claims)).some(
		(sentence) => !read.has(sentence),
	);
}

/** What a check came to, such as "8 claims: 3 hold up, 5 need a change." */
export function summary(placed: readonly PlacedClaim[]): string {
	const count = (...which: Standing[]) =>
		placed.filter(({ standing }) => which.includes(standing)).length;
	const parts: [number, string, string][] = [
		[count("supported"), "holds up", "hold up"],
		[count("reworded", "kept", "changed"), "settled by you", "settled by you"],
		[
			count("contradicted", "needs_context", "misquoted", "link", "unquoted"),
			"needs a change",
			"need a change",
		],
		[count("no_source"), "has no source", "have no source"],
		[count("failed"), "wasn’t checked", "weren’t checked"],
	];
	const said = parts.flatMap(([n, one, many]) =>
		n > 0 ? [`${n} ${n === 1 ? one : many}`] : [],
	);
	return `${placed.length} ${placed.length === 1 ? "claim" : "claims"}: ${said.join(", ")}.`;
}

type Evidence = Claim["evidence"][number];

/** Every quote found for the line, the one that decides it first. */
export function byWeight({ claim, standing }: PlacedClaim): Evidence[] {
	const deciding = {
		supported: "supports",
		needs_context: "limits",
		contradicted: "contradicts",
		no_source: null,
	}[claim.verdict ?? "no_source"];
	const rank = ({ said, role }: Evidence) => {
		if (said !== undefined) return standing === "misquoted" ? 0 : 3;
		return role === deciding ? 1 : 2;
	};
	const quoted = claim.quotations.flatMap(({ found }) => found?.quote ?? []);
	const all = new Map(
		[...quoted, ...claim.evidence].map((quote) => [quote._id, quote]),
	);
	return [...all.values()].sort((a, b) => rank(a) - rank(b));
}

/** The quotes a line rests on as it reads now, for sources and files. */
export function citesOf({ claim, standing }: PlacedClaim): Citable[] {
	if (claim.status !== "done" || standing === "kept") return [];
	const quoted = claim.quotations.flatMap(({ found }) => found?.quote ?? []);
	const backing = claim.evidence.filter(
		({ role }) => standing === "reworded" || role !== "contradicts",
	);
	const byId = new Map(
		[...backing, ...quoted].map((quote) => [quote._id, quote.cite]),
	);
	return [...byId.values()];
}

export const backedLines = (placed: readonly PlacedClaim[]): Backed[] =>
	placed.filter(isBacked).flatMap((one) => {
		const cites = citesOf(one);
		return one.span && cites.length > 0 ? [{ span: one.span, cites }] : [];
	});
