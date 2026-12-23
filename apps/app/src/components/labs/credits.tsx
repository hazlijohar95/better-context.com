import { formatDay } from "@better-context/backend/lib/cite";
import {
	CLAIM_DAYS,
	LAB_CREDITS,
	PRICE,
} from "@better-context/backend/lib/plan";
import { CoinsIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useLabCredits } from "../../lib/access";

const PILL =
	"inline-flex h-8 items-center gap-2 rounded-full px-3 text-sm whitespace-nowrap ring ring-kumo-line";
const DIVIDER = (
	<span aria-hidden="true" className="h-3.5 w-px bg-kumo-line max-sm:hidden" />
);

/** What a subscriber has left, or how to get some. */
export function LabCredits() {
	const credits = useLabCredits();
	if (!credits) {
		return (
			<Link
				to="/subscribe"
				className={`${PILL} font-medium text-kumo-link transition-colors hover:bg-kumo-tint motion-reduce:transition-none`}
			>
				<CoinsIcon weight="duotone" className="size-4" />
				Get {LAB_CREDITS} credits
				{DIVIDER}
				<span className="font-normal text-kumo-subtle max-sm:hidden">
					{PRICE}
				</span>
			</Link>
		);
	}
	const { left, fullAt } = credits;
	return (
		<span className={`${PILL} text-kumo-subtle tabular-nums`}>
			<Left value={left} />
			<span>
				<span className="font-medium text-kumo-default">{left}</span> of{" "}
				{LAB_CREDITS} credits
			</span>
			{DIVIDER}
			<span className="max-sm:hidden">
				{fullAt === null
					? `Every ${CLAIM_DAYS} days`
					: `Starts again ${formatDay(fullAt)}`}
			</span>
		</span>
	);
}

/** A ring that empties as the credits are spent. The words beside it say it. */
function Left({ value }: { value: number }) {
	const share = Math.max(0, Math.min(1, value / LAB_CREDITS));
	return (
		<svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 -rotate-90">
			<circle
				cx="8"
				cy="8"
				r="6"
				fill="none"
				strokeWidth="2.5"
				className="stroke-kumo-line"
			/>
			{share > 0 && (
				<circle
					cx="8"
					cy="8"
					r="6"
					fill="none"
					strokeWidth="2.5"
					strokeLinecap="round"
					pathLength={1}
					strokeDasharray={`${share} 1`}
					className="stroke-navy"
				/>
			)}
		</svg>
	);
}
