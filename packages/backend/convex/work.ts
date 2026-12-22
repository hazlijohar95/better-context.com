import { Workpool } from "@convex-dev/workpool";
import { components } from "./_generated/api";

// Slow outside work: reading pages and asking the model, retried a few at a time.
// Convex advises at most 20 at once across all pools on its free plan and 100 on
// Pro, so raise these together after upgrading.

const patience = {
	retryActionsByDefault: true,
	defaultRetryBehavior: { maxAttempts: 3, initialBackoffMs: 1_500, base: 2 },
};

/** Someone is watching this happen. */
export const work = new Workpool(components.workpool, {
	// A check searches or reads up to 5 pages at once, and Context.dev takes 40
	// requests at once from the whole organization.
	maxParallelism: 8,
	...patience,
});

/** Nobody is waiting: weekly readings. Apart, so they never hold up a check. */
export const background = new Workpool(components.background, {
	maxParallelism: 4,
	...patience,
});
