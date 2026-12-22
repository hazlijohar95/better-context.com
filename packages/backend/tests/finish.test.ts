import { expect, test } from "vitest";
import type { Citable } from "../convex/lib/cite";
import { asArticle, asPost, privateSources } from "../convex/lib/finish";
import { type Checked, fixesOf, problemIn } from "../convex/lib/fixes";

const cite = (about: Partial<Citable>): Citable => ({
	text: "It grew.",
	publisher: "Acme",
	retrievedAt: 0,
	pasted: false,
	...about,
});
const at = (text: string, line: string) => {
	const start = text.indexOf(line);
	if (start < 0) throw new Error(`Not in the text: ${line}`);
	return { start, end: start + line.length };
};
const report = cite({
	url: "https://acme.com/report",
	title: "The [2026] report",
	date: { value: "2026-03-01", kind: "published", from: "page" },
});
const mine = cite({ publisher: "Board pack Q3", file: true });

test("a post has no marks, no links in the words, and its sources once", () => {
	const text =
		"## Growth\n\n**Acme** grew 40% ([Acme](https://acme.com/report)).\n- It hired [twice as many](https://acme.com/jobs) people.\n\n## Sources\n1. Acme https://acme.com/report";
	const post = asPost(text, [
		{ span: at(text, "**Acme** grew 40%"), cites: [report, mine] },
		{ span: at(text, "It hired"), cites: [report] },
	]);
	expect(post).toBe(
		"Growth\n\nAcme grew 40%.\n• It hired twice as many people.\n\nSources:\nAcme, 1 Mar 2026: https://acme.com/report",
	);
});

test("a writer's own file is never named in what they publish", () => {
	const text = "We grew 40%.";
	const backed = [{ span: at(text, text), cites: [mine] }];
	expect(asPost(text, backed)).toBe(text);
	expect(asArticle(text, backed)).toBe(text);
	expect(privateSources(backed)).toBe(1);
});

test("an article numbers its lines, and skips one that links there already", () => {
	const text =
		"Acme grew 40%. It hired. See [this](https://acme.com/report) too.";
	const article = asArticle(text, [
		{ span: at(text, "Acme grew 40%."), cites: [report] },
		{
			span: at(text, "See [this](https://acme.com/report) too."),
			cites: [report],
		},
	]);
	expect(article).toBe(
		"Acme grew 40%.[\\[1\\]](https://acme.com/report) It hired. See [this](https://acme.com/report) too.\n\n## Sources\n\n1. [The \\[2026\\] report](https://acme.com/report), Acme, 1 Mar 2026",
	);
});

test("an article that numbers its own sources is left alone", () => {
	const text = "Acme grew 40%.[1]\n\n[1]: https://acme.com/report";
	expect(
		asArticle(text, [{ span: at(text, "Acme grew 40%."), cites: [report] }]),
	).toBe(text);
});

test("fixing one thing leaves the other one open", () => {
	const claim: Checked = {
		text: "“it grew a lot last year” ([A](https://a.com/x))",
		verdict: "supported",
		links: [{ url: "https://a.com/x", says: "silent" }],
		quotations: [
			{
				said: "it grew a lot last year",
				found: { match: "differs", words: "it grew a little last year" },
			},
		],
		evidence: [{ role: "supports", url: "https://b.com/y" }],
	};
	const [both = "", words = "", link = ""] = fixesOf(claim);
	expect(problemIn(claim, claim.text)).toBe("misquoted");
	expect(problemIn(claim, words)).toBe("link");
	expect(problemIn(claim, link)).toBe("misquoted");
	expect(problemIn(claim, both)).toBeNull();
});
