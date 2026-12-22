import { isObject } from "@better-context/backend/lib/labs/answer";
import type { Json, JsonObject } from "@better-context/backend/lib/labs/spec";

// Fields someone wants back, as rows of a name and a kind. Context.dev wants a
// JSON Schema for a page and an example for an answer, so both are made here.

export type Kind = "text" | "number" | "flag" | "list";
export type Wanted = { name: string; kind: Kind };
export type Style = "schema" | "example";

const TYPES: Record<Kind, Json> = {
	text: { type: ["string", "null"] },
	number: { type: ["number", "null"] },
	flag: { type: ["boolean", "null"] },
	list: { type: "array", items: { type: "string" } },
};
const EXAMPLES: Record<Kind, Json> = {
	text: "",
	number: 0,
	flag: true,
	list: [""],
};

/** "Card fee" becomes `Card_fee`, which the screens turn back into words. */
const keyOf = (name: string) =>
	name
		.trim()
		.replace(/[^\p{L}\p{N}]+/gu, "_")
		.replace(/^_+|_+$/g, "");

/**
 * The JSON for these fields, or nothing without a name. Every one may be null:
 * a field that has to be there gets a guess when the page doesn't say.
 */
export function jsonFor(wanted: readonly Wanted[], style: Style): string {
	const named = wanted.flatMap(({ name, kind }): [string, Kind][] => {
		const key = keyOf(name);
		return key ? [[key, kind]] : [];
	});
	if (named.length === 0) return "";
	const of = (from: Record<Kind, Json>): JsonObject =>
		Object.fromEntries(named.map(([key, kind]) => [key, from[kind]]));
	const value: JsonObject =
		style === "example"
			? of(EXAMPLES)
			: {
					type: "object",
					properties: of(TYPES),
					required: [...new Set(named.map(([key]) => key))],
					additionalProperties: false,
				};
	return JSON.stringify(value, null, 2);
}

function kindOfType(schema: Json | undefined): Kind | null {
	if (!isObject(schema)) return null;
	const { type, items, ...more } = schema;
	if (Object.keys(more).length > 0) return null;
	const types = (Array.isArray(type) ? type : [type]).filter(
		(one) => one !== "null",
	);
	if (types.length !== 1) return null;
	switch (types[0]) {
		case "string":
			return "text";
		case "number":
			return "number";
		case "boolean":
			return "flag";
		case "array":
			return kindOfType(items) === "text" ? "list" : null;
		default:
			return null;
	}
}

function kindOfExample(value: Json): Kind | null {
	if (typeof value === "string") return "text";
	if (typeof value === "number") return "number";
	if (typeof value === "boolean") return "flag";
	return Array.isArray(value) && value.every((one) => typeof one === "string")
		? "list"
		: null;
}

/** The fields of a schema, when it says nothing that rows can't. */
function propertiesOf(schema: JsonObject): JsonObject | null {
	const { type, properties, required, additionalProperties, ...more } = schema;
	return type === "object" &&
		isObject(properties) &&
		(required === undefined || Array.isArray(required)) &&
		(additionalProperties === undefined || additionalProperties === false) &&
		Object.keys(more).length === 0
		? properties
		: null;
}

/** The rows some JSON stands for, or null when rows can't say all of it. */
export function wantedIn(json: string, style: Style): Wanted[] | null {
	if (json.trim() === "") return [];
	let value: Json;
	try {
		value = JSON.parse(json);
	} catch {
		return null;
	}
	if (!isObject(value)) return null;
	const fields = style === "schema" ? propertiesOf(value) : value;
	if (!fields) return null;
	const wanted: Wanted[] = [];
	for (const [key, one] of Object.entries(fields)) {
		const kind = style === "schema" ? kindOfType(one) : kindOfExample(one);
		if (!kind || keyOf(key) !== key) return null;
		wanted.push({ name: key.replaceAll("_", " "), kind });
	}
	return wanted;
}
