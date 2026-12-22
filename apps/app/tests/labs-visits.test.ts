import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { change, useVisit, visitOf } from "../src/lib/labs/visits";

function Page({ name }: { name: string }) {
	useVisit(name, () => ({ draft: undefined }));
	return null;
}

/** Opens a page of Labs, as its screen does. */
const visit = (name: string) =>
	renderToStaticMarkup(createElement(Page, { name }));

test("an answer that came while away is there on coming back", () => {
	visit("scrape");
	change("scrape", { since: 1 });
	visit("map");
	change("scrape", { since: null, answer: { ok: true, value: "Hi", ms: 1 } });
	visit("scrape");
	expect(visitOf("scrape")?.answer).toEqual({ ok: true, value: "Hi", ms: 1 });
	expect(visitOf("map")?.answer).toBeNull();
});

test("old visits go, but not one that is still being paid for", () => {
	visit("running");
	change("running", { since: 1 });
	visit("idle");
	for (let n = 0; n < 30; n++) visit(`page ${n}`);
	expect(visitOf("running")?.since).toBe(1);
	expect(visitOf("idle")).toBeUndefined();
	expect(visitOf("page 29")).toBeDefined();
});
