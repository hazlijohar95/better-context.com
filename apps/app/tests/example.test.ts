import { formatDay } from "@better-context/backend/lib/cite";
import { sources } from "@better-context/backend/lib/example";
import { asPost } from "@better-context/backend/lib/finish";
import { expect, test } from "vitest";
import {
	backedLines,
	fixFor,
	isSettled,
	needsYou,
	placeClaims,
} from "../src/lib/claims";
import {
	EXAMPLE_CLAIMS,
	EXAMPLE_TEXT,
	MISQUOTE,
	MISSING_CONTEXT,
} from "../src/lib/example";
import { isInAppBrowser } from "../src/lib/in-app-browser";

// The tour tells people which button to press, so the example has to offer it.

const fixed = (text: string, claimId: string) => {
	const one = placeClaims(text, EXAMPLE_CLAIMS).find(
		({ claim }) => claim._id === claimId,
	);
	const fix = one && fixFor(one);
	if (!one?.span || !fix) throw new Error(`No fix for ${claimId}`);
	return {
		kind: fix.kind,
		text: text.slice(0, one.span.start) + fix.to + text.slice(one.span.end),
	};
};

test("the example starts with a wrong quote, a missing context and a line that holds up", () => {
	const placed = placeClaims(EXAMPLE_TEXT, EXAMPLE_CLAIMS);
	expect(placed.map(({ standing }) => standing)).toEqual([
		"misquoted",
		"needs_context",
		"supported",
	]);
	expect(placed.filter(needsYou)).toHaveLength(2);
});

test("the two presses the tour asks for settle everything", () => {
	const quote = fixed(EXAMPLE_TEXT, MISQUOTE._id);
	expect(quote.kind).toBe("words");
	expect(quote.text).toContain(`“${sources[0]?.quote}.”`);
	const context = fixed(quote.text, MISSING_CONTEXT._id);
	expect(context.kind).toBe("wording");
	const placed = placeClaims(context.text, EXAMPLE_CLAIMS);
	expect(isSettled(placed)).toBe(true);
	const post = asPost(context.text, backedLines(placed));
	for (const { url } of sources) expect(post).toContain(url);
});

test("the example's dates read the same on the site and in the app", () => {
	for (const { date, dateLabel } of sources) {
		expect(formatDay(date)).toBe(dateLabel);
	}
});

test("only browsers inside other apps are told to open their own", () => {
	const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";
	const inside = [
		`${phone} AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0.0`,
		`${phone} AppleWebKit/605.1.15 Mobile/15E148 [LinkedInApp]/9.30`,
		`${phone} AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]`,
		"Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36",
	];
	const own = [
		`${phone} AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1`,
		"Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36",
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
	];
	expect(inside.map(isInAppBrowser)).toEqual(inside.map(() => true));
	expect(own.map(isInAppBrowser)).toEqual(own.map(() => false));
});
