import { Workpool } from "@convex-dev/workpool";
import { components } from "./_generated/api";

/** Slow outside work: reading pages and asking the model. Retried, a few at a time. */
export const work = new Workpool(components.workpool, {
	maxParallelism: 8,
	retryActionsByDefault: true,
	defaultRetryBehavior: { maxAttempts: 3, initialBackoffMs: 1_500, base: 2 },
});
