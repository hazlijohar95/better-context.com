import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import type { Json } from "@better-context/backend/lib/labs/spec";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { Any } from "../src/components/labs/fields";
import { Outcome } from "../src/components/labs/outcome";
import { draftOf } from "../src/lib/labs/draft";

vi.mock("convex/react", () => ({
	useMutation: () => async () => {},
	useConvexConnectionState: () => ({
		isWebSocketConnected: true,
		hasEverConnected: true,
	}),
}));
vi.mock("@tanstack/react-router", () => ({
	Link: ({ children }: { children: ReactNode }) => children,
}));

/** How an answer to a page of Labs looks at first. */
function show(slug: string, value: Json) {
	const page = PAGES.find((one) => one.slug === slug);
	const endpoint = page && ENDPOINTS[page.endpoint];
	if (!page || !endpoint) throw new Error(`No page ${slug}`);
	return renderToStaticMarkup(
		<Outcome
			page={page}
			endpoint={endpoint}
			answer={{ ok: true, ms: 1200, value }}
			asked={{}}
			about=""
			owner={false}
			more={undefined}
			loadingMore={false}
		/>,
	);
}
const scraped = (name: string, data: string) => ({
	[name]: { requested: true, success: true, data },
});

test("a page's HTML can't run", () => {
	const html = show("scrape", scraped("html", "<script>alert(1)</script>"));
	expect(html).toContain('sandbox=""');
	expect(html).not.toContain("<script>");
});

test("Markdown can't bring in HTML or a script", () => {
	const text = `# Hello\n\n<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1)) [b](https://b.example)`;
	const html = show("scrape", scraped("markdown", text));
	expect(html).toContain("<h1>Hello</h1>");
	expect(html).not.toContain("<img src=x");
	expect(html).not.toContain("javascript:");
	expect(html).toContain(
		'<a target="_blank" rel="noreferrer" href="https://b.example">',
	);
});

test("an empty list says so", () => {
	expect(show("monitors", { data: [], has_more: false })).toContain(
		"Nothing here yet.",
	);
});

test("a list with columns is a table", () => {
	const html = show("logs", {
		data: [{ request_id: "r", path: "/v1/brand", status_code: 200, tags: [] }],
	});
	expect(html).toContain("<table");
	expect(html).toContain("/v1/brand");
});

test("an answer comes before its sources", () => {
	const html = show("answer", {
		json_content: { result: "Version 26" },
		sources: ["https://a.example"],
	});
	expect(html.indexOf("Version 26")).toBeGreaterThan(-1);
	expect(html.indexOf("Version 26")).toBeLessThan(
		html.indexOf("https://a.example"),
	);
});

test("anything at all can be shown", () => {
	for (const value of [null, "text", 3, [], [[1]], [null, { a: null }], {}]) {
		expect(show("usage", value)).toContain("All as JSON");
	}
});

test("every form can be drawn, empty and with each request to try", () => {
	for (const { slug, endpoint: name, form, tries = [] } of PAGES) {
		const input = form ?? ENDPOINTS[name]?.input;
		if (!input) throw new Error(`No endpoint for ${slug}`);
		for (const request of [undefined, ...tries.map((one) => one.input)]) {
			renderToStaticMarkup(
				<Any
					shape={input}
					title="Request"
					help={undefined}
					required
					draft={draftOf(input, request)}
					onChange={() => {}}
					problems={[]}
					path=""
				/>,
			);
		}
	}
});
