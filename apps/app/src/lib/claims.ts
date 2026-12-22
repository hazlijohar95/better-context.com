import type { api } from "@better-context/backend/api";
import type { Citable } from "@better-context/backend/lib/cite";
import type { Backed } from "@better-context/backend/lib/finish";
import {
	type Checked,
	fixesOf,
	type Problem,
	problemIn,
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
	fixed: boolean;
	/** What is still wrong with it as it stands. */
	problem: Problem | null;
};

export function placeClaims(
	text: string,
	claims: readonly Claim[],
): PlacedClaim[] {
	const find = locator(text);
	return claims
		.map((claim): PlacedClaim => {
			const facts = checked(claim);
			for (const line of fixesOf(facts)) {
				const span = find(line);
				if (!span) continue;
				const problem = problemIn(facts, line);
				return { claim, facts, line, span, fixed: true, problem };
			}
			return {
				claim,
				facts,
				line: claim.text,
				span: find(claim.text),
				fixed: false,
				problem: problemIn(facts, claim.text),
			};
		})
		.sort(
			(a, b) =>
				(a.span?.start ?? Number.MAX_SAFE_INTEGER) -
				(b.span?.start ?? Number.MAX_SAFE_INTEGER),
		);
}

export const isWorking = (claim: Claim): boolean =>
	claim.status !== "done" && claim.status !== "failed";

/** Its line is still in the draft, and something about it is still wrong. */
export const needsDecision = ({ claim, span, problem }: PlacedClaim): boolean =>
	span !== null && claim.status === "done" && !claim.own && problem !== null;

/** The check gave up on it, so nobody has looked at this line yet. */
export const notChecked = ({ claim, span }: PlacedClaim): boolean =>
	span !== null && claim.status === "failed";

/** Backed as it stands, put right, or something the writer stands behind. */
export const settled = (placed: PlacedClaim): boolean =>
	placed.span !== null &&
	placed.claim.status === "done" &&
	!needsDecision(placed);

/** The quotes a line rests on as it reads now, for sources and files. */
export function citesOf({ claim, fixed }: PlacedClaim): Citable[] {
	if (claim.status !== "done" || claim.own) return [];
	const quoted = claim.quotations.flatMap(({ found }) => found?.quote ?? []);
	const backing = claim.evidence.filter(
		({ role }) => fixed || role !== "contradicts",
	);
	const byId = new Map(
		[...backing, ...quoted].map((quote) => [quote._id, quote.cite]),
	);
	return [...byId.values()];
}

export const backedLines = (placed: readonly PlacedClaim[]): Backed[] =>
	placed.flatMap((one) => {
		const cites = citesOf(one);
		return one.span && cites.length > 0 ? [{ span: one.span, cites }] : [];
	});
