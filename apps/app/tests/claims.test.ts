import type { Id } from "@better-context/backend/dataModel";
import { publicSources } from "@better-context/backend/lib/finish";
import { expect, test } from "vitest";
import {
	backedLines,
	type Claim,
	fixFor,
	hasNewWords,
	needsYou,
	placeClaims,
	summary,
} from "../src/lib/claims";

type Quote = Claim["evidence"][number];

const quote = (id: string, text: string, more: Partial<Quote> = {}): Quote => ({
	_id: id as Id<"quotes">,
	sourceId: "s" as Id<"sources">,
	snapshotId: "c" as Id<"snapshots">,
	start: 0,
	end: text.length,
	caveat: undefined,
	goneSince: undefined,
	kept: false,
	role: "supports",
	said: undefined,
	match: undefined,
	cite: {
		text,
		publisher: "Acme",
		url: "https://acme.com/report",
		retrievedAt: 0,
		pasted: false,
	},
	...more,
});
const claim = (text: string, more: Partial<Claim> = {}): Claim => ({
	_id: "claim" as Id<"claims">,
	_creationTime: 0,
	scriptId: "script" as Id<"scripts">,
	run: 1,
	text,
	status: "done",
	verdict: "supported",
	links: [],
	quotations: [],
	evidence: [],
	...more,
});
const only = (text: string, one: Claim) => {
	const [placed] = placeClaims(text, [one]);
	if (!placed) throw new Error("Not placed");
	return placed;
};

test("fixing the quote leaves the link still to fix, and then it is done", () => {
	const text = "“It grew a lot,” said Ann ([Blog](https://blog.com/a)).";
	const one = claim(text, {
		links: [{ url: "https://blog.com/a", says: "silent" }],
		quotations: [
			{
				said: "It grew a lot,",
				found: {
					match: "differs",
					quote: quote("q", "It grew a little,", {
						said: "It grew a lot,",
						match: "differs",
					}),
				},
			},
		],
		evidence: [quote("e", "It grew a little, said Ann.")],
	});
	const first = only(text, one);
	expect(first.standing).toBe("misquoted");
	const words = fixFor(first);
	expect(words).toMatchObject({ kind: "words" });

	const second = only(words?.to ?? "", one);
	expect(second.standing).toBe("link");
	const link = fixFor(second);
	expect(link).toMatchObject({ kind: "link" });
	expect(link?.to).toContain("https://acme.com/report");

	const third = only(link?.to ?? "", one);
	expect(third.standing).toBe("reworded");
	expect(needsYou(third)).toBe(false);
	expect(fixFor(third)).toBeUndefined();
});

test("a kept line is settled, and goes out without a source", () => {
	const one = claim("We grew.", {
		verdict: "no_source",
		kept: true,
		evidence: [quote("e", "They shrank.", { role: "limits" })],
	});
	const placed = only("We grew.", one);
	expect(placed.standing).toBe("kept");
	expect(needsYou(placed)).toBe(false);
	expect(backedLines([placed])).toEqual([]);
	expect(summary([placed])).toBe("1 claim: 1 settled by you.");
});

test("an edited line is no longer the one that was checked", () => {
	expect(only("We grew fast.", claim("We grew.")).standing).toBe("changed");
});

test("a private file never reaches what is published", () => {
	const file = quote("f", "Half the time.");
	const placed = only(
		"We halved it.",
		claim("We halved it.", {
			evidence: [
				{
					...file,
					cite: {
						text: "Half the time.",
						publisher: "secret-board-deck.pdf",
						retrievedAt: 0,
						pasted: false,
						file: true,
					},
				},
				quote("e", "Halved."),
			],
		}),
	);
	const sources = publicSources(backedLines([placed]));
	expect(sources.map((cite) => cite.publisher)).toEqual(["Acme"]);
});

test("knows the writer's own words from what the check read", () => {
	const claims = [
		claim("Jars were 5,000 years old.", {
			verdict: "contradicted",
			suggestion: "Jars were 3,000 years old.",
		}),
		claim("Bees never sleep", { verdict: "no_source" }),
	];
	const was =
		"I like honey. Jars were 5,000 years old. Bees never sleep, I think.";
	const now = (text: string) => hasNewWords(was, text, claims);
	expect(now(was)).toBe(false);
	// The check's own wording, and a line taken out.
	expect(now(was.replace("5,000", "3,000"))).toBe(false);
	expect(now(was.replace("Jars were 5,000 years old. ", ""))).toBe(false);
	// New words, fewer words, and a sentence added.
	expect(now(was.replace("5,000", "4,000"))).toBe(true);
	expect(now(was.replace("5,000 years ", ""))).toBe(true);
	expect(now(`${was}\n\nIt never spoils.`)).toBe(true);
});
