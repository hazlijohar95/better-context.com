import { expect, test } from "vitest";
import { logoForLink } from "../src/components/logos";

/** Small ones are inlined, so what tells them apart is their title. */
const titleFor = (link: string) =>
	/<title>(.*?)<\/title>/.exec(
		decodeURIComponent(logoForLink(link) ?? ""),
	)?.[1];

test("a link has the logo of the site it is on", () => {
	expect(titleFor("https://www.google.com/maps/place/x")).toBe("Google Maps");
	expect(titleFor("https://support.google.com/youtube")).toBe("Google");
	expect(titleFor("https://apps.apple.com/app/1")).toBe("App Store");
	expect(titleFor("https://en.wikipedia.org/wiki/Honey")).toBe("Wikipedia");
});

test("a site that only looks or links like another has none", () => {
	expect(logoForLink("https://netflix.com")).toBeUndefined();
	expect(logoForLink("https://a.example/?from=stripe.com")).toBeUndefined();
	expect(logoForLink(undefined)).toBeUndefined();
	expect(logoForLink("not a link")).toBeUndefined();
});
