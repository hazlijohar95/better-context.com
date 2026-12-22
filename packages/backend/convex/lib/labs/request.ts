import type { Endpoint } from "./spec";

export type Request = {
	path: string;
	query: Record<string, unknown>;
	headers: Record<string, string>;
	body: Record<string, unknown>;
};

/** Sorts one flat object into the parts of a request, or names what is wrong. */
export function split(
	endpoint: Endpoint,
	input: Record<string, unknown>,
): Request | { wrong: string } {
	const body = { ...input };
	const query: Record<string, unknown> = {};
	const headers: Record<string, string> = {};
	let path = endpoint.path;
	for (const { name, in: place } of endpoint.params) {
		const value = body[name];
		delete body[name];
		if (place === "path") {
			// Anything else could lead to a different endpoint.
			if (typeof value !== "string" || !/^[\w-]+$/.test(value)) {
				return { wrong: name };
			}
			path = path.replace(`{${name}}`, value);
		} else if (value !== undefined) {
			if (place === "header") headers[name] = String(value);
			else query[name] = value;
		}
	}
	return { path, query, headers, body };
}
