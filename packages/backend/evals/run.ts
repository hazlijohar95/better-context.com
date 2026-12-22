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
	findClaims,
	findPages,
	judgeClaim,
	readPages,
	type Setup,
} from "../convex/lib/check";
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
	took: { spot: number; search: number; read: number };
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
			// A reworded claim needs its own pages.
			if (parsed.claim === null || parsed.claim.text === one.claim) {
				return parsed;
			}
		}
	}
	const [{ claims, usage }, spot] = await timed(() => findClaims(one.claim));
	const claim = claims[0] ?? null;
	const [{ urls, found, usage: pick }, search] = await timed(async () =>
		claim ? findPages(claim) : { urls: [], found: [], usage: null },
	);
	const [{ pages }, read] = await timed(() => readPages(urls));
	const taken: Capture = {
		claim,
		found,
		urls,
		pages,
		usage: { spot: usage, pick },
		took: { spot, search, read },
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

await mkdir(new URL("pages/", CACHE), { recursive: true });
await mkdir(new URL("results/", CACHE), { recursive: true });

const runs = await Promise.all(
	cases.map(async (one) => {
		const captured = await capture(one);
		const rows = await Promise.all(
			setups.map((setup) => judge(one, captured, setup)),
		);
		const answered = rows.flatMap((row) => ("error" in row ? [] : [row]));
		// A failed grading loses a score, not the answers already paid for.
		const graded = await grade(one, answered).catch((error: unknown) => {
			console.error(`Not graded: ${one.id}`, error);
			return null;
		});
		return { one, captured, rows, graded };
	}),
);

const seconds = (ms: number) => (ms / 1000).toFixed(1);
console.log("\nPages");
console.table(
	runs.map(({ one, captured: { claim, urls, pages, took } }) => ({
		claim: one.id,
		spotted: claim?.text === one.claim,
		read: `${pages.length}/${urls.length}`,
		proofs: `${proofsFound(one, pages)}/${one.proof.length}`,
		"spot s": seconds(took.spot),
		"search and pick s": seconds(took.search),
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

const spent = (usages: (Usage | null | undefined)[]) =>
	usages.reduce((sum, one) => sum + (one ? (dollars(one) ?? 0) : 0), 0);
const each = 100 / cases.length;
const spots = runs.map((run) => run.captured.usage.spot);
const picks = runs.map((run) => run.captured.usage.pick);
console.log(
	`Per 100 claims with ${DEFAULT_MODEL}: finding $${(spent(spots) * each).toFixed(2)}, choosing pages $${(spent(picks) * each).toFixed(2)}`,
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
