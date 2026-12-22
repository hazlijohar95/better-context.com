import type { Id } from "@better-context/backend/dataModel";
import { publicSources } from "@better-context/backend/lib/finish";
import { expect, test } from "vitest";
import {
	backedLines,
	type Claim,
	fixFor,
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

test("a doubt needs the writer, whose yes keeps the sources", () => {
	const line = "We have 5 users.";
	const evidence = [quote("e", "They have 5 users.")];
	const doubts = [
		[{ unsure: true }, "unsure", 0],
		// Its source does say it, so that goes out either way.
		[{ newer: quote("n", "Now 7 users.") }, "newer", 1],
	] as const;
	for (const [doubt, standing, backed] of doubts) {
		const open = only(line, claim(line, { evidence, ...doubt }));
		expect(open.standing).toBe(standing);
		expect(needsYou(open)).toBe(true);
		expect(backedLines([open])).toHaveLength(backed);

		const agreed = only(
			line,
			claim(line, { evidence, agreed: standing, ...doubt }),
		);
		expect(agreed.standing).toBe("supported");
		expect(needsYou(agreed)).toBe(false);
		expect(backedLines([agreed])[0]?.cites[0]?.text).toBe("They have 5 users.");
	}
	// The newer quote was deleted since. The line keeps its own sources.
	const gone = only(line, claim(line, { evidence, agreed: "newer" }));
	expect(gone.standing).toBe("supported");
	expect(backedLines([gone])).toHaveLength(1);
	// Yes to one doubt isn't yes to the next, or to anything else wrong with it.
	const both = { unsure: true, newer: quote("n", "Now 7 users.") } as const;
	const next = claim(line, { evidence, agreed: "unsure", ...both });
	expect(only(line, next).standing).toBe("newer");
	const said = "It grew a lot,";
	const misquoted = `“${said}” said Ann.`;
	const found = {
		match: "differs" as const,
		quote: quote("q", "It grew a little,"),
	};
	const one = claim(misquoted, {
		evidence,
		unsure: true,
		agreed: "unsure",
		quotations: [{ said, found }],
	});
	const fixed = "“It grew a little,” said Ann.";
	expect(only(fixed, one).standing).toBe("reworded");
	expect(only(misquoted, one).standing).toBe("misquoted");
	// A verdict against the line comes before a doubt about it.
	const wrong = claim(line, { verdict: "contradicted", unsure: true });
	expect(only(line, wrong).standing).toBe("contradicted");
	expect(only(line, { ...wrong, kept: true }).standing).toBe("kept");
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
