import { useEffect, useState } from "react";
import type { Claim } from "./claims";

/** Each claim is looked up, then answered: two steps, starting from none. */
function claimsAt(claims: readonly Claim[], step: number): Claim[] {
	return claims
		.slice(0, Math.ceil(step / 2))
		.map((claim, at) =>
			step >= at * 2 + 2 ? claim : { ...claim, status: "searching" },
		);
}

const OPENING = 1_100;
const LOOKING = 1_500;
const ANSWERED = 900;

/**
 * Plays a finished check as if it were running, so the reading view can be
 * tried without spending a claim. A real check's claims would take its place.
 */
export function useRehearsal(claims: readonly Claim[], playing: boolean) {
	const [step, setStep] = useState(0);
	const last = claims.length * 2;
	useEffect(() => {
		if (!playing || step >= last) return;
		const wait = step === 0 ? OPENING : step % 2 === 1 ? LOOKING : ANSWERED;
		const timer = setTimeout(() => setStep(step + 1), wait);
		return () => clearTimeout(timer);
	}, [playing, step, last]);
	return {
		claims: claimsAt(claims, step),
		done: step >= last,
		restart: () => setStep(0),
	};
}
