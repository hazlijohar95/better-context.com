import { calculateRateLimit, DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { formatDay } from "./cite";
import { fail } from "./functions";
import { CLAIM_DAYS, CLAIMS } from "./plan";

// Every page read and claim costs money, and the price is flat. These sit well
// above what one person does by hand and stop anything automated.
export const limits = new RateLimiter(components.rateLimiter, {
	readPage: { kind: "token bucket", rate: 200, period: DAY, capacity: 60 },
	check: { kind: "token bucket", rate: 30, period: DAY, capacity: 10 },
	claim: { kind: "fixed window", rate: CLAIMS, period: CLAIM_DAYS * DAY },
	retry: { kind: "token bucket", rate: 100, period: DAY, capacity: 60 },
	/** For everyone together: the most a day of free checks can cost. */
	freeCheck: { kind: "fixed window", rate: 50, period: DAY },
	event: { kind: "token bucket", rate: 100, period: DAY, capacity: 40 },
	invite: { kind: "token bucket", rate: 50, period: DAY, capacity: 20 },
});

export type ClaimsLeft = {
	left: number;
	/** When there are `CLAIMS` again. Null while none are used. */
	fullAt: number | null;
};

/** What a subscriber can still check. Reading it uses nothing. */
export async function claimsLeft(
	ctx: QueryCtx,
	userId: Id<"users">,
): Promise<ClaimsLeft> {
	const stored = await limits.getValue(ctx, "claim", { key: userId });
	const { value, ts } = calculateRateLimit(stored, stored.config);
	return {
		left: value,
		fullAt: value < CLAIMS ? ts + CLAIM_DAYS * DAY : null,
	};
}

export async function spend(
	ctx: MutationCtx,
	name: "readPage" | "check" | "claim" | "invite" | "event" | "retry",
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
