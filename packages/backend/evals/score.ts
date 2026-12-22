import type { Usage } from "../convex/lib/ai";
import type { Judgement } from "../convex/lib/check";
import { locate } from "../convex/lib/locate";
import type { Page } from "../convex/lib/web";
import type { Case } from "./claims";

/**
 * List prices in dollars per million tokens, checked on 22 December 2026.
 * DeepSeek charges half of this outside its peak hours.
 */
const PRICES: Record<string, { input: number; output: number }> = {
	"claude-opus-5-5": { input: 4, output: 20 },
	"claude-sonnet-5-5": { input: 2, output: 10 },
	"gpt-6.3-astra": { input: 8, output: 40 },
	"deepseek-flash": { input: 0.3, output: 1.2 },
};

/** Null when a model without a listed price answered, such as a fallback. */
export function dollars({ model, input, output }: Usage): number | null {
	const price = PRICES[model];
	return price
		? (input * price.input + output * price.output) / 1_000_000
		: null;
}

/** The known proofs that are on a page we read. Others may say the same. */
export function proofsFound({ proof }: Case, pages: readonly Page[]): number {
	return proof.filter(({ words }) =>
		pages.some((page) => locate(page.text, words)),
	).length;
}

/** The proofs that a quote touches. */
export function proofsQuoted({ proof }: Case, { findings }: Judgement): number {
	return proof.filter(({ words }) =>
		findings.some(({ page, start, end }) => {
			const span = locate(page.text, words);
			return span !== null && start < span.end && span.start < end;
		}),
	).length;
}
