import { mkdir, readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
	DEFAULT_MODEL,
	type Effort,
	type Model,
	PROVIDERS,
	type Usage,
} from "../convex/lib/ai";
import {
	type Claim,
	choosePages,
	confirm,
	findClaims,
	judgeClaim,
	look,
	readPages,
	type Setup,
	searchFor,
} from "../convex/lib/check";
import { disagree } from "../convex/lib/verdict";
import type { Found, Page } from "../convex/lib/web";
import { type Case, cases as everyCase } from "./claims";
import { GRADERS, grade } from "./grade";
import { dollars, proofsFound, proofsQuoted } from "./score";

// Runs the claims through the product's own steps and compares models. Pages are
// searched and read once, then kept, so every model judges the same text and
// running again costs only the judging. See the README here.

const CACHE = new URL("./.cache/", import.meta.url);

const { values: options } = parseArgs({
	options: {
		/** model, model:effort or model:effort:characters per page */
		setups: { type: "string", default: Object.keys(PROVIDERS).join(",") },
		/** The ids of some claims, separated by commas. */
		only: { type: "string" },
		/** Search and read the pages again. */
		fresh: { type: "boolean", default: false },
	},
});

const only = options.only?.split(",");
const cases = everyCase.filter(({ id }) => only?.includes(id) ?? true);
if (only && cases.length !== only.length) {
	throw new Error(`Unknown claim in: ${options.only}`);
}

const isModel = (name: string): name is Model => name in PROVIDERS;
const isEffort = (name: string): name is Effort =>
	name === "low" || name === "medium";
const setups = options.setups
	.split(",")
	.map((name): Setup & { name: string } => {
		const [model = "", effort = "medium", limit = "12000"] = name.split(":");
		const pageLimit = Number(limit);
		if (!isModel(model) || !isEffort(effort) || !(pageLimit > 0)) {
			throw new Error(`Unknown setup: ${name}`);
		}
		return { name, model, effort, pageLimit };
	});

const missing = [
	"ANTHROPIC_API_KEY",
	"OPENAI_API_KEY",
	"DEEPSEEK_API_KEY",
	"CONTEXT_DEV_API_KEY",
].filter((name) => !process.env[name]);
if (missing.length > 0) throw new Error(`Not set: ${missing.join(", ")}`);

type Capture = {
	/** Null when the line wasn't recognised as a claim. */
	claim: Claim | null;
	found: Found[];
	urls: string[];
	pages: Page[];
	usage: { spot: Usage; pick: Usage | null };
	/** Milliseconds. */
	took: { spot: number; search: number; pick: number; read: number };
};

async function timed<T>(run: () => Promise<T>): Promise<[T, number]> {
	const start = performance.now();
	const value = await run();
	return [value, Math.round(performance.now() - start)];
}

async function capture(one: Case): Promise<Capture> {
	const file = new URL(`pages/${one.id}.json`, CACHE);
	if (!options.fresh) {
		const kept = await readFile(file, "utf8").catch(() => null);
		if (kept !== null) {
			const parsed: Capture = JSON.parse(kept);
			// A reworded claim needs its own pages, and a first look needs passages.
			if (
				parsed.claim === null ||
				(parsed.claim.text === one.claim &&
					parsed.found.some((result) => result.passages))
			) {
				return parsed;
			}
		}
	}
	const [{ claims, usage }, spot] = await timed(() => findClaims(one.claim));
	const claim = claims[0] ?? null;
	const [found, search] = await timed(async () =>
		claim ? await searchFor(claim) : [],
	);
	const [{ urls, usage: picked }, pick] = await timed(async () =>
		claim ? await choosePages(claim, found) : { urls: [], usage: null },
	);
	const [{ pages }, read] = await timed(() => readPages(urls));
	const taken: Capture = {
		claim,
		found,
		urls,
		pages,
		usage: { spot: usage, pick: picked },
		took: { spot, search, pick, read },
	};
	await writeFile(file, JSON.stringify(taken, null, "\t"));
	return taken;
}

async function judge(
	one: Case,
	{ claim, pages }: Capture,
	{ name, ...setup }: Setup & { name: string },
) {
	const row = { id: one.id, setup: name, expected: one.verdict };
	// The product answers this itself when there is nothing to read.
	if (claim === null || pages.length === 0) {
		return { ...row, error: "no pages to judge" };
	}
	try {
		const [{ result, misquoted, usage }, ms] = await timed(() =>
			judgeClaim(claim, pages, setup),
		);
		return {
			...row,
			verdict: result.verdict,
			right: result.verdict === one.verdict || result.verdict === one.alsoFair,
			reason: result.reason,
			suggestion: result.suggestion ?? null,
			quotes: result.findings.map((f) => ({
				url: f.page.url,
				role: f.role,
				text: f.page.text.slice(f.start, f.end),
			})),
			misquoted,
			proofs: proofsQuoted(one, result),
			usage,
			cost: dollars(usage),
			ms,
		};
	} catch (error) {
		return { ...row, error: String(error).slice(0, 300) };
	}
}

/** What a first look answers, and whether its pages have the words it quotes. */
async function glance({ claim, found }: Capture) {
	if (claim === null) return null;
	try {
		const [first, looked] = await timed(() => look(claim, found));
		if (!first) return null;
		const [confirmed, opened] = await timed(() => confirm(first.result));
		return {
			verdict: first.result.verdict,
			settled: confirmed !== null,
			ms: looked + opened,
			looked,
			opened,
			usage: first.usage,
		};
	} catch (error) {
		console.error(`No first look: ${claim.text}`, error);
		return null;
	}
}

await mkdir(new URL("pages/", CACHE), { recursive: true });
await mkdir(new URL("results/", CACHE), { recursive: true });

async function check(one: Case) {
	const captured = await capture(one);
	const [rows, first] = await Promise.all([
		Promise.all(setups.map((setup) => judge(one, captured, setup))),
		glance(captured),
	]);
	return { one, captured, rows, first };
}

async function graded(run: Awaited<ReturnType<typeof check>>) {
	const answered = run.rows.flatMap((row) => ("error" in row ? [] : [row]));
	// A failed grading loses a score, not the answers already paid for.
	const graded = await grade(run.one, answered).catch((error: unknown) => {
		console.error(`Not graded: ${run.one.id}`, error);
		return null;
	});
	return { ...run, graded };
}

/** Context.dev takes 40 requests at once, and a claim reads up to six pages. */
const AT_ONCE = 6;
const waiting = cases.entries();
const grading: ReturnType<typeof graded>[] = [];
await Promise.all(
	Array.from({ length: AT_ONCE }, async () => {
		for (const [index, one] of waiting) {
			grading[index] = graded(await check(one));
		}
	}),
);
const runs = await Promise.all(grading);

const seconds = (ms: number) => (ms / 1000).toFixed(1);
console.log("\nPages");
console.table(
	runs.map(({ one, captured: { claim, urls, pages, took } }) => ({
		claim: one.id,
		spotted: claim?.text === one.claim,
		read: `${pages.length}/${urls.length}`,
		proofs: `${proofsFound(one, pages)}/${one.proof.length}`,
		"spot s": seconds(took.spot),
		"search s": seconds(took.search),
		"pick s": seconds(took.pick),
		"read s": seconds(took.read),
	})),
);

console.log("\nMistakes");
const rows = runs.flatMap((run) => run.rows);
console.table(
	rows.flatMap((row) => {
		const { id: claim, setup, expected } = row;
		if ("error" in row) return [{ claim, setup, expected, got: row.error }];
		return row.right ? [] : [{ claim, setup, expected, got: row.verdict }];
	}),
);

console.log("\nFlagged by the graders");
const grades = runs.flatMap(({ one, graded }) =>
	(graded?.grades ?? []).map((g) => ({ claim: one.id, ...g })),
);
for (const { claim, setup, grader, reason, rewrite } of grades) {
	if (reason)
		console.log(`${claim} | ${setup} | reason | ${reason} (${grader})`);
	if (rewrite) {
		console.log(`${claim} | ${setup} | rewrite | ${rewrite} (${grader})`);
	}
}
/** How many of a setup's answers every grader flagged, and how many any did. */
const flagged = (setup: string, part: "reason" | "rewrite") => {
	const counts = cases.map(
		({ id }) =>
			grades.filter((g) => g.claim === id && g.setup === setup && g[part])
				.length,
	);
	const all = counts.filter((count) => count === GRADERS.length).length;
	return `${all} (${counts.filter((count) => count > 0).length})`;
};

console.log("\nSetups");
const mean = (of: number[]) =>
	of.reduce((sum, one) => sum + one, 0) / Math.max(1, of.length);
console.table(
	setups.map(({ name }) => {
		const asked = rows.filter((row) => row.setup === name);
		const done = asked.flatMap((row) => ("error" in row ? [] : [row]));
		return {
			setup: name,
			right: `${done.filter((row) => row.right).length}/${asked.length}`,
			"wrongly supported": done.filter(
				(row) => !row.right && row.verdict === "supported",
			).length,
			failed: asked.length - done.length,
			// A wrong or misleading line should come with a better one.
			rewrites: `${done.filter((row) => row.suggestion !== null).length}/${
				done.filter(
					(row) =>
						row.verdict === "contradicted" || row.verdict === "needs_context",
				).length
			}`,
			"bad reasons": flagged(name, "reason"),
			"bad rewrites": flagged(name, "rewrite"),
			misquoted: done.reduce((sum, row) => sum + row.misquoted, 0),
			"mean s": seconds(mean(done.map((row) => row.ms))),
			"slowest s": seconds(Math.max(0, ...done.map((row) => row.ms))),
			"$ per 100 claims": (
				mean(done.flatMap((row) => row.cost ?? [])) * 100
			).toFixed(2),
		};
	}),
);

// `QUICK_CHECKS=on` lets a first look answer when its pages confirm it. This is
// the same claims both ways, with the model the product uses.
const both = runs.flatMap(({ one, captured: { took }, rows, first }) => {
	const full = rows.find(
		(row) => setups.find((s) => s.name === row.setup)?.model === DEFAULT_MODEL,
	);
	if (!full || "error" in full) return [];
	const isRight = (verdict: string) =>
		verdict === one.verdict || verdict === one.alsoFair;
	const fullMs = took.search + took.pick + took.read + full.ms;
	const quick = first?.settled ? first.verdict : full.verdict;
	return [
		{
			claim: one.id,
			expected: one.verdict,
			full: full.verdict,
			look: first?.verdict ?? "nothing to see",
			settled: first?.settled ?? false,
			fullRight: full.right,
			quickRight: isRight(quick),
			quickPassed: quick === "supported" && !isRight(quick),
			fullPassed: full.verdict === "supported" && !full.right,
			unsure: first !== null && disagree(first.verdict, full.verdict),
			looked: first?.looked ?? 0,
			opened: first?.opened ?? 0,
			fullMs,
			// One that doesn't settle it was tried first, and adds its time.
			quickMs: first?.settled
				? took.search + first.ms
				: fullMs + (first?.ms ?? 0),
		},
	];
});
if (both.length > 0) {
	const median = (of: number[]) =>
		[...of].sort((a, b) => a - b)[Math.floor(of.length / 2)] ?? 0;
	const count = (which: (row: (typeof both)[number]) => boolean) =>
		`${both.filter(which).length}/${both.length}`;
	console.log("\nFirst look");
	console.table(
		both.map((row) => ({
			claim: row.claim,
			expected: row.expected,
			full: row.full,
			look: row.look,
			settled: row.settled,
			unsure: row.unsure,
			"look s": seconds(row.looked),
			"open s": seconds(row.opened),
			"off s": seconds(row.fullMs),
			"on s": seconds(row.quickMs),
		})),
	);
	console.table([
		{
			QUICK_CHECKS: "off",
			right: count((row) => row.fullRight),
			"wrongly supported": count((row) => row.fullPassed),
			"median s": seconds(median(both.map((row) => row.fullMs))),
		},
		{
			QUICK_CHECKS: "on",
			right: count((row) => row.quickRight),
			"wrongly supported": count((row) => row.quickPassed),
			"median s": seconds(median(both.map((row) => row.quickMs))),
		},
	]);
	const doubted = both.filter((row) => row.unsure);
	console.log(
		`Settled by a first look: ${count((row) => row.settled)}. Unsure: ${doubted.length}, of which ${doubted.filter((row) => !row.fullRight).length} had a wrong verdict.`,
	);
}

const spent = (usages: (Usage | null | undefined)[]) =>
	usages.reduce((sum, one) => sum + (one ? (dollars(one) ?? 0) : 0), 0);
const each = 100 / cases.length;
const spots = runs.map((run) => run.captured.usage.spot);
const looks = runs.map((run) => run.first?.usage);
const picks = runs.map((run) => run.captured.usage.pick);
console.log(
	`Per 100 claims with ${DEFAULT_MODEL}: finding $${(spent(spots) * each).toFixed(2)}, choosing pages $${(spent(picks) * each).toFixed(2)}, first looks $${(spent(looks) * each).toFixed(2)}`,
);
console.log(
	`Grading this run: $${spent(runs.flatMap((run) => run.graded?.usage ?? [])).toFixed(2)}`,
);

const out = new URL(
	`results/${new Date().toISOString().replaceAll(":", "-")}.json`,
	CACHE,
);
await writeFile(
	out,
	JSON.stringify(
		rows.map((row) => ({
			...row,
			grades: grades.filter((g) => g.claim === row.id && g.setup === row.setup),
		})),
		null,
		"\t",
	),
);
console.log(`Reasons, rewrites and quotes: ${out.pathname}`);
