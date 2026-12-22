import { mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { DEFAULT_MODEL, type Model, PROVIDERS } from "../convex/lib/ai";
import { findClaims } from "../convex/lib/check";
import { type Draft, drafts } from "./full-drafts";
import { dollars } from "./score";

// Finds the claims in whole drafts and counts what it misses. A missed claim is
// the mistake nobody sees: the draft looks settled and it isn't. No page is
// searched or read here, so it needs only the model's key.

const RESULTS = new URL("./.cache/results/", import.meta.url);

const { values: options } = parseArgs({
	options: {
		model: { type: "string", default: DEFAULT_MODEL },
		/** The model doesn't answer the same way every time. */
		times: { type: "string", default: "3" },
		only: { type: "string" },
	},
});

const isModel = (name: string): name is Model => name in PROVIDERS;
function modelFrom(name: string): Model {
	if (!isModel(name)) throw new Error(`Unknown model: ${name}`);
	return name;
}
const model = modelFrom(options.model);
const times = Number(options.times);
if (!Number.isInteger(times) || times < 1) {
	throw new Error("--times takes a whole number");
}
const only = options.only?.split(",");
const chosen = drafts.filter(({ id }) => only?.includes(id) ?? true);

async function run(draft: Draft, turn: number) {
	const start = performance.now();
	const { claims, usage } = await findClaims(draft.body, { model });
	const seconds = (performance.now() - start) / 1000;
	const texts = claims.map((claim) => claim.plain ?? claim.text);
	const has = (words: string) => texts.some((text) => text.includes(words));
	return {
		draft: draft.id,
		turn,
		found: claims.length,
		missed: draft.claims.filter((words) => !has(words)),
		/** Opinions and advice that would use up someone's claims. */
		needless: draft.others.filter(has),
		/** A claim that lost the link behind it can't be checked against it. */
		unlinked: (draft.links ?? [])
			.filter(
				({ words, url }) =>
					!claims.some(
						(claim) =>
							(claim.plain ?? claim.text).includes(words) &&
							claim.cited?.includes(url),
					),
			)
			.map(({ words }) => words),
		seconds: Number(seconds.toFixed(1)),
		cost: dollars(usage),
	};
}

const rows = (
	await Promise.all(
		chosen.map(async (draft) => {
			const turns = [];
			for (let turn = 1; turn <= times; turn++) {
				turns.push(await run(draft, turn));
			}
			return turns;
		}),
	)
).flat();

console.table(
	rows.map(({ missed, needless, unlinked, ...row }) => ({
		...row,
		missed: missed.length,
		needless: needless.length,
		unlinked: unlinked.length,
	})),
);
for (const { draft, turn, ...row } of rows) {
	for (const kind of ["missed", "needless", "unlinked"] as const) {
		for (const words of row[kind]) {
			console.log(`${draft} #${turn} | ${kind} | ${words}`);
		}
	}
}

const sum = (count: (draft: Draft) => number) =>
	times * chosen.reduce((all, draft) => all + count(draft), 0);
const tally = (kind: "missed" | "needless" | "unlinked") =>
	rows.reduce((all, row) => all + row[kind].length, 0);
console.log(
	[
		`\n${model}`,
		`missed ${tally("missed")} of ${sum((d) => d.claims.length)} claims`,
		`took ${tally("needless")} of ${sum((d) => d.others.length)} other lines for claims`,
		`lost ${tally("unlinked")} of ${sum((d) => d.links?.length ?? 0)} links`,
	].join(" | "),
);

await mkdir(RESULTS, { recursive: true });
const file = new URL(`drafts-${model}-${Date.now()}.json`, RESULTS);
await writeFile(file, JSON.stringify(rows, null, "\t"));
