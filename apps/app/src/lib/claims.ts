import type { api } from "@better-context/backend/api";
import { locator, type Span } from "@better-context/backend/lib/locate";
import type { FunctionReturnType } from "convex/server";

export type Claim = FunctionReturnType<typeof api.scripts.claims>[number];
export type Verdict = NonNullable<Claim["verdict"]>;

/** Where a claim stands in the text as it is now. Never stored, always derived. */
export type PlacedClaim = {
	claim: Claim;
	/** Its line, or the suggestion's once that is used. Null if edited away. */
	span: Span | null;
	standing: Standing;
};

export type Standing =
	| Verdict
	| "working"
	/** The check gave up on it, so nobody has looked at this line yet. */
	| "failed"
	/** The script has the suggestion now. */
	| "reworded"
	/** The user has seen the verdict and left the line as it is. */
	| "kept"
	/** The line isn't in the script any more, as it was checked. */
	| "changed";

export function placeClaims(
	text: string,
	claims: readonly Claim[],
): PlacedClaim[] {
	const find = locator(text);
	return claims
		.map((claim) => {
			const fixedAt = claim.suggestion ? find(claim.suggestion) : null;
			const span = fixedAt ?? find(claim.text);
			return {
				claim,
				span,
				standing: standingOf(claim, span !== null, fixedAt !== null),
			};
		})
		.sort(
			(a, b) =>
				(a.span?.start ?? Number.MAX_SAFE_INTEGER) -
				(b.span?.start ?? Number.MAX_SAFE_INTEGER),
		);
}

function standingOf(claim: Claim, there: boolean, fixed: boolean): Standing {
	if (fixed) return "reworded";
	if (!there) return "changed";
	if (claim.status === "failed") return "failed";
	if (claim.status !== "done") return "working";
	if (claim.kept) return "kept";
	return claim.verdict ?? "no_source";
}

/** Waits for the user: the sources don't back the line as it is. */
export const needsYou = ({ standing }: PlacedClaim): boolean =>
	standing === "failed" ||
	standing === "contradicted" ||
	standing === "needs_context" ||
	standing === "no_source";

/** The line is in the script and its sources say what it says. */
export const isBacked = ({ standing }: PlacedClaim): boolean =>
	standing === "supported" || standing === "reworded";

/** What a check came to, such as "8 claims: 3 hold up, 5 need a change." */
export function summary(placed: readonly PlacedClaim[]): string {
	const count = (...which: Standing[]) =>
		placed.filter(({ standing }) => which.includes(standing)).length;
	const parts: [number, string, string][] = [
		[count("supported"), "holds up", "hold up"],
		[count("reworded", "kept", "changed"), "settled by you", "settled by you"],
		[count("contradicted", "needs_context"), "needs a change", "need a change"],
		[count("no_source"), "has no source", "have no source"],
		[count("failed"), "wasn’t checked", "weren’t checked"],
	];
	const said = parts.flatMap(([n, one, many]) =>
		n > 0 ? [`${n} ${n === 1 ? one : many}`] : [],
	);
	return `${placed.length} ${placed.length === 1 ? "claim" : "claims"}: ${said.join(", ")}.`;
}

/** The quote that decides the verdict first; the rest as they came. */
export function byWeight(claim: Claim): Claim["evidence"] {
	const deciding = {
		supported: "supports",
		needs_context: "limits",
		contradicted: "contradicts",
		no_source: null,
	}[claim.verdict ?? "no_source"];
	return [...claim.evidence].sort(
		(a, b) => Number(b.role === deciding) - Number(a.role === deciding),
	);
}
