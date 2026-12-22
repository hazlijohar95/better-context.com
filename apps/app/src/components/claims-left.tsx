import { formatDay } from "@better-context/backend/lib/cite";
import { CLAIM_DAYS, CLAIMS } from "@better-context/backend/lib/plan";
import { Meter } from "@cloudflare/kumo/components/meter";
import { useClaimsLeft } from "../lib/access";

/** How much of the subscription is used, in the same words everywhere. */
export function ClaimsLeft() {
	const claims = useClaimsLeft();
	if (!claims) return null;
	const { left, fullAt } = claims;
	return (
		<div className="w-full">
			<Meter
				label="Claims checked"
				value={CLAIMS - left}
				max={CLAIMS}
				customValue={`${CLAIMS - left} of ${CLAIMS}`}
			/>
			<p className="mt-1.5 text-sm text-kumo-subtle">
				{fullAt === null
					? `${CLAIMS} every ${CLAIM_DAYS} days`
					: `${left} left. Starts again ${formatDay(fullAt)}`}
			</p>
		</div>
	);
}
