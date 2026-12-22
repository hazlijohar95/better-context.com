// What a Context.dev endpoint takes, in the terms of a form. The endpoints
// themselves are in endpoints.gen.ts, which scripts/labs-spec.ts writes from
// Context.dev's own OpenAPI file.

export type Shape =
	| { kind: "text"; long?: true; example?: string; default?: string }
	| { kind: "number"; min?: number; max?: number; default?: number }
	| { kind: "flag"; default?: boolean }
	/** `options` names a list in `OPTIONS`, because many fields share one. */
	| { kind: "choice"; options: string; default?: string }
	/** Always the same, such as the `type` that tells one variant from another. */
	| { kind: "fixed"; value: Json }
	/** An object of any shape, such as a JSON Schema. */
	| { kind: "json"; example?: string }
	/** Names and values, such as HTTP headers. */
	| { kind: "pairs" }
	| { kind: "list"; item: Shape; example?: string }
	| { kind: "group"; fields: Field[] }
	| { kind: "variants"; variants: { title: string; shape: Shape }[] };

export type Field = {
	name: string;
	/** In place of the name in words. */
	title?: string;
	shape: Shape;
	required?: true;
	help?: string;
	/** Only means something while this output is asked for in `formats`. */
	format?: { name: string; needsThis: boolean };
};

export type Endpoint = {
	method: "get" | "post" | "put" | "patch" | "delete";
	path: string;
	/** In Context.dev's words, such as "1 credit per page". */
	cost: string;
	/** Which inputs aren't part of the body. */
	params: { name: string; in: "path" | "query" | "header" }[];
	/** Takes a file as its body. */
	file?: true;
	/** Everything it takes, wherever it goes. */
	input: Shape;
};

/** Context.dev takes 50 MiB, but the file has to fit in an action's memory. */
export const MAX_FILE = 20 * 1024 * 1024;

export type Json =
	null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };
