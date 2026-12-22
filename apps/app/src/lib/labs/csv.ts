import { isObject, listIn } from "@better-context/backend/lib/labs/answer";
import type { Json, JsonObject } from "@better-context/backend/lib/labs/spec";

// A list in an answer as a table for a spreadsheet.

const things = (value: Json | undefined): JsonObject[] | null =>
	Array.isArray(value) && value.length > 0 && value.every(isObject)
		? value
		: null;

/** The list worth a table: the results, or the longest one a parser found. */
export function rowsIn(answer: Json): JsonObject[] | null {
	if (!isObject(answer)) return null;
	const list = listIn(answer);
	if (list) return things(list[1]);
	const { parsed } = answer;
	const data = isObject(parsed) ? parsed.data : undefined;
	if (!isObject(data)) return null;
	const lists = Object.values(data).flatMap((one) => {
		const found = things(one);
		return found ? [found] : [];
	});
	return lists.sort((a, b) => b.length - a.length)[0] ?? null;
}

const cell = (value: Json) => (value === null ? "" : String(value));

/** `author: { name }` becomes a column called `author.name`. */
function flat(row: JsonObject, before = ""): [string, string][] {
	return Object.entries(row).flatMap(([name, value]): [string, string][] => {
		const path = before + name;
		if (isObject(value)) return flat(value, `${path}.`);
		if (!Array.isArray(value)) return [[path, cell(value)]];
		const plain = value.every((one) => typeof one !== "object");
		return [[path, plain ? value.join("; ") : JSON.stringify(value)]];
	});
}

/** Spreadsheets run what starts like this, and the text comes from strangers. */
const FORMULA = /^[=+\-@\t\r]/;

function quoted(text: string): string {
	const safe =
		FORMULA.test(text) && !Number.isFinite(Number(text)) ? `'${text}` : text;
	return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function csvOf(rows: JsonObject[]): string {
	const cells = rows.map((row) => new Map(flat(row)));
	const columns = [...new Set(cells.flatMap((row) => [...row.keys()]))];
	return [
		columns.map(quoted),
		...cells.map((row) => columns.map((name) => quoted(row.get(name) ?? ""))),
	]
		.map((line) => line.join(","))
		.join("\r\n");
}
