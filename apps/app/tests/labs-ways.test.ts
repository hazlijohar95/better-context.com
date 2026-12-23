import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import { expect, test } from "vitest";
import { build, draftOf } from "../src/lib/labs/draft";
import { leastOf } from "../src/lib/labs/price";
import { waysFor } from "../src/lib/labs/ways";

test("nothing typed offers nothing", () => {
	expect(waysFor("  ")).toEqual([]);
});

test("a link is read first, and words are asked first", () => {
	expect(waysFor("stripe.com/pricing")[0]).toMatchObject({
		slug: "scrape",
		given: { url: "https://stripe.com/pricing" },
	});
	expect(waysFor("who makes Figma?")[0]?.slug).toBe("answer");
});

test("every way opens a form that is ready to run", () => {
	for (const typed of ["https://www.stripe.com/pricing", "solar companies"]) {
		for (const { slug, given } of waysFor(typed)) {
			const page = PAGES.find((one) => one.slug === slug);
			const input = page && ENDPOINTS[page.endpoint]?.input;
			if (!input) throw new Error(`No page ${slug}`);
			const { value, problems } = build(
				input,
				draftOf(input, { ...page.start, ...given }),
				true,
			);
			expect(problems, slug).toEqual([]);
			expect(value, slug).toMatchObject(given);
		}
	}
});

test("a tile never says less than the least a tool costs", () => {
	const least = (slug: string) =>
		leastOf(ENDPOINTS[PAGES.find((one) => one.slug === slug)?.endpoint ?? ""]);
	expect(least("scrape")).toBe("From 1 credit");
	expect(least("answer")).toBe("From 10 credits");
	expect(least("brand")).toBe("10 credits");
	expect(least("companies")).toBe("From 2 credits");
	expect(least("brand-prefetch")).toBe("Free");
});
