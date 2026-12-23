import { OPENING } from "@better-context/backend/lib/draft";
import { expect, test } from "vitest";
import { afterTitle, dayOf, titleOf } from "../src/lib/sheet";

test("a title keeps its dots only when a sentence was cut", () => {
	expect(titleOf("200 billion views a day.…")).toBe("200 billion views a day.");
	expect(titleOf("Shorts now get…")).toBe("Shorts now get…");
});

test("the draft goes on where its title stops", () => {
	expect(afterTitle("Is it slow?", "Is it slow?\n\nNo.")).toBe("No.");
	expect(afterTitle("It is slow.…", "It is slow. Not very.")).toBe("Not very.");
	expect(afterTitle("Shorts now…", "Shorts now get views.")).toBe("get views.");
	expect(afterTitle("Honey", "Bees make it.")).toBe("Bees make it.");
});

test("a draft that was cut never ends inside a word", () => {
	const opening = "honey bees ".repeat(20).slice(0, OPENING);
	expect(afterTitle("Title", opening)).toMatch(/(honey|bees)…$/);
	expect(afterTitle("x".repeat(OPENING), "x".repeat(OPENING))).toBe("");
});

test("recent days have names", () => {
	const now = new Date(2026, 0, 1, 9);
	const at = (...day: [number, number, number]) =>
		dayOf(new Date(...day, 23).getTime(), now);
	expect(at(2026, 0, 1)).toBe("Today");
	expect(at(2025, 11, 31)).toBe("Yesterday");
	expect(at(2025, 11, 22)).toBe("22 Dec 2025");
	expect(at(2026, 1, 3)).toBe("3 Feb");
});
