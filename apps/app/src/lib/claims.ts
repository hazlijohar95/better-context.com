import type { api } from "@better-context/backend/api";
import { locator, type Span } from "@better-context/backend/lib/locate";
import type { FunctionReturnType } from "convex/server";

export type Claim = FunctionReturnType<typeof api.scripts.claims>[number];

/** Where a claim stands in the text as it is now. Never stored, always derived. */
export type PlacedClaim = {
	claim: Claim;
	/** Its line, or the suggestion's once that is used. Null if edited away. */
	span: Span | null;
	fixed: boolean;
};

export function placeClaims(
	text: string,
	claims: readonly Claim[],
): PlacedClaim[] {
	const find = locator(text);
	return claims
		.map((claim) => {
			const fixedAt = claim.suggestion ? find(claim.suggestion) : null;
			return {
				claim,
				span: fixedAt ?? find(claim.text),
				fixed: fixedAt !== null,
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

/** Its line is still in the script as checked, and nothing backs it as it is. */
export const needsDecision = ({ claim, span, fixed }: PlacedClaim): boolean =>
	span !== null &&
	!fixed &&
	claim.status === "done" &&
	claim.verdict !== "supported";

/** The check gave up on it, so nobody has looked at this line yet. */
export const notChecked = ({ claim, span }: PlacedClaim): boolean =>
	span !== null && claim.status === "failed";

/** Backed as it stands, or already reworded to what the sources say. */
export const settled = ({ claim, span, fixed }: PlacedClaim): boolean =>
	fixed ||
	(span !== null && claim.status === "done" && claim.verdict === "supported");
