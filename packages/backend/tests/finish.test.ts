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
		"Growth\n\nAcme grew 40%.\n• It hired twice as many (https://acme.com/jobs) people.\n\nSources:\nAcme, 1 Mar 2026: https://acme.com/report",
	);
});

test("a post keeps every link its source list doesn't have", () => {
	const backed = [{ span: { start: 0, end: 12 }, cites: [report] }];
	for (const [text, words] of [
		[
			"Sign up at https://acme.com/join today. [Book a demo](https://acme.com/demo)",
			"Sign up at https://acme.com/join today. Book a demo (https://acme.com/demo)",
		],
		["Mail [us](mailto:hi@acme.com).", "Mail us (hi@acme.com)."],
		["It grew ([Blog](https://b.com/x)).", "It grew (Blog: https://b.com/x)."],
		["See [https://b.com/x](https://b.com/x).", "See https://b.com/x."],
		["Read https://b.com/__init__/a__b.", "Read https://b.com/__init__/a__b."],
		// One it does have goes, unless the sentence needs it.
		["It grew (https://acme.com/report).", "It grew."],
		["It grew. https://acme.com/report#top", "It grew."],
		[
			"As https://acme.com/report shows, it grew.",
			"As https://acme.com/report shows, it grew.",
		],
	]) {
		expect(asPost(text ?? "", backed), text).toBe(
			`${words}\n\nSources:\nAcme, 1 Mar 2026: https://acme.com/report`,
		);
	}
});

test("a post keeps the sources a writer lists that we don't", () => {
	const text =
		"It grew [1]. It hired [2].\n\n## Sources\n1. Acme https://acme.com/report\n2. [Jobs](https://acme.com/jobs)";
	expect(
		asPost(text, [{ span: at(text, "It grew [1]."), cites: [report] }]),
	).toBe(
		"It grew. It hired.\n\nSources:\nAcme, 1 Mar 2026: https://acme.com/report\nJobs (https://acme.com/jobs)",
	);
});

test("a line that starts with brackets stays in the post", () => {
	const text =
		"Done:\n[x] Revenue grew 20% per https://a.com/x last year.\nEnd.";
	expect(asPost(text, [])).toBe(text);
});

test("a new link replaces that link and no other", () => {
	const text = "A [x](https://a.com/r) and [y](https://a.com/r/2024).";
	const claim: Checked = {
		text,
		verdict: "supported",
		links: [
			{ url: "https://a.com/r", says: "silent" },
			{ url: "https://a.com/r/2024", says: "backs" },
		],
		quotations: [],
		evidence: [{ role: "supports", url: "https://b.com/$&z" }],
	};
	const [fixed = ""] = fixesOf(claim);
	expect(fixed).toBe("A [x](https://b.com/$&z) and [y](https://a.com/r/2024).");
	expect(problemIn(claim, text)).toBe("link");
	expect(problemIn(claim, fixed)).toBeNull();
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
