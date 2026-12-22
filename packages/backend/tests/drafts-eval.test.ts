import { expect, test } from "vitest";
import { plainText } from "../convex/lib/draft";
import { drafts } from "../evals/full-drafts";

test("every line the draft eval looks for is in its draft", () => {
	for (const { id, body, claims, others } of drafts) {
		const plain = plainText(body);
		for (const words of [...claims, ...others]) {
			expect(plain.includes(words), `${id}: ${words}`).toBe(true);
		}
	}
});
