import {
	calculateRateLimit,
	DAY,
	MINUTE,
	RateLimiter,
} from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { formatDay } from "./cite";
import { fail } from "./functions";
import { CLAIM_DAYS, CLAIMS, LAB_CREDITS } from "./plan";

// Every page read and claim costs money, and the price is flat. These sit well
// above what one person does by hand and stop anything automated.
export const limits = new RateLimiter(components.rateLimiter, {
	readPage: { kind: "token bucket", rate: 200, period: DAY, capacity: 60 },
	check: { kind: "token bucket", rate: 30, period: DAY, capacity: 10 },
	claim: { kind: "fixed window", rate: CLAIMS, period: CLAIM_DAYS * DAY },
	retry: { kind: "token bucket", rate: 100, period: DAY, capacity: 60 },
	/** For everyone together: the most a day of free checks can cost. */
	freeCheck: { kind: "fixed window", rate: 50, period: DAY },
	/** Sites whose logo has to be bought, at 10 Context.dev credits each. */
	logo: { kind: "token bucket", rate: 20, period: DAY, capacity: 20 },
	/** Asking a model for cuts of a clip. */
	cuts: { kind: "token bucket", rate: 20, period: DAY, capacity: 10 },
	/** Asking it to change one. */
	cutChanges: { kind: "token bucket", rate: 60, period: DAY, capacity: 20 },
	event: { kind: "token bucket", rate: 100, period: DAY, capacity: 40 },
	/** Context.dev credits in Labs. Set aside first, then what wasn't used is given back. */
	labCredits: {
		kind: "fixed window",
		rate: LAB_CREDITS,
		period: CLAIM_DAYS * DAY,
	},
	labRun: { kind: "token bucket", rate: 200, period: DAY, capacity: 20 },
	labFile: { kind: "token bucket", rate: 50, period: DAY, capacity: 10 },
	/** For everyone together: checks share the number of requests at once. */
	labs: { kind: "token bucket", rate: 30, period: MINUTE, capacity: 10 },
	invite: { kind: "token bucket", rate: 50, period: DAY, capacity: 20 },
});

export type Left = {
	left: number;
	/** When it starts again. Null while nothing is used. */
	fullAt: number | null;
};

/** What a subscriber has left of one of them. Reading it uses nothing. */
export async function leftOf(
	ctx: QueryCtx,
	name: "claim" | "labCredits",
	userId: Id<"users">,
): Promise<Left> {
	const stored = await limits.getValue(ctx, name, { key: userId });
	const { value, ts } = calculateRateLimit(stored, stored.config);
	return {
		left: value,
		fullAt: value < stored.config.rate ? ts + stored.config.period : null,
	};
}

export async function spend(
	ctx: MutationCtx,
	name:
		| "readPage"
		| "check"
		| "claim"
		| "invite"
		| "event"
		| "retry"
		| "labRun"
		| "labFile"
		| "cuts"
		| "cutChanges",
	userId: Id<"users">,
	what: string,
): Promise<void> {
	const { ok, retryAfter } = await limits.limit(ctx, name, { key: userId });
	if (ok) return;
	const minutes = Math.ceil((retryAfter ?? 0) / 60_000);
	const when =
		minutes < 60
			? `in ${minutes} min`
			: minutes < 24 * 60
				? `in ${Math.ceil(minutes / 60)} h`
				: `on ${formatDay(Date.now() + (retryAfter ?? 0))}`;
	fail("refused", `${what} You can go on ${when}.`);
}
