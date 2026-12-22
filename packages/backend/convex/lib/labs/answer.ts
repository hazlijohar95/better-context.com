import type { Json, JsonObject } from "./spec";

// What an answer from Context.dev is made of, for the server and the screens.

export const isObject = (value: Json | undefined): value is JsonObject =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/** The list in an answer, by the name it has there. */
export function listIn(value: JsonObject): [string, Json[]] | null {
	for (const name of ["data", "results", "urls", "codes"]) {
		const part = value[name];
		if (Array.isArray(part)) return [name, part];
	}
	return null;
}

/** An answer with the one after it, as if they had come together. */
export function joined(before: Json, after: Json): Json {
	if (!isObject(before) || !isObject(after)) return after;
	const [name, items] = listIn(before) ?? [];
	const more = name === undefined ? undefined : after[name];
	return name !== undefined && items && Array.isArray(more)
		? { ...after, [name]: [...items, ...more] }
		: after;
}
