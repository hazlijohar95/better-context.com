import { formatDay } from "@better-context/backend/lib/cite";
import {
	CLAIM_DAYS,
	LAB_CREDITS,
	PRICE,
} from "@better-context/backend/lib/plan";
import { Link } from "@tanstack/react-router";
import { useLabCredits } from "../../lib/access";

/** What a subscriber has left, or how to get some. */
export function LabCredits() {
	const credits = useLabCredits();
	if (!credits) {
		return (
			<Link to="/settings" className="text-sm text-kumo-link underline">
				{LAB_CREDITS} credits with a plan, {PRICE}
			</Link>
		);
	}
	const { left, fullAt } = credits;
	return (
		<span className="text-sm text-kumo-subtle tabular-nums">
			{left} of {LAB_CREDITS} credits left
			<span className="max-sm:hidden">
				{fullAt === null
					? `, every ${CLAIM_DAYS} days`
					: `. Starts again ${formatDay(fullAt)}`}
			</span>
		</span>
	);
}
