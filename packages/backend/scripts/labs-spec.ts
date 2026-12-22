import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Endpoint, Field, Shape } from "../convex/lib/labs/spec";

// Writes convex/lib/labs/endpoints.gen.ts from Context.dev's OpenAPI file:
// `pnpm --filter @better-context/backend labs:sync`. A new endpoint also needs a
// page in convex/lib/labs/pages.ts; a test says which ones are missing.

const SOURCE = "https://docs.context.dev/openapi.json";
const TARGET = fileURLToPath(
	new URL("../convex/lib/labs/endpoints.gen.ts", import.meta.url),
);
const METHODS = ["get", "post", "put", "patch", "delete"] as const;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Node = { [key: string]: Json };

const isNode = (value: Json | undefined): value is Node =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const nodes = (value: Json | undefined): Node[] =>
	Array.isArray(value) ? value.filter(isNode) : [];
const texts = (value: Json | undefined): string[] =>
	Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
const child = (node: Node, key: string): Node => {
	const value = node[key];
	return isNode(value) ? value : {};
};
const text = (value: Json | undefined) =>
	typeof value === "string" ? value : undefined;
const number = (value: Json | undefined) =>
	typeof value === "number" ? value : undefined;

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);
const root: Json = await response.json();
if (!isNode(root)) throw new Error(`${SOURCE} isn't an OpenAPI file`);
const api: Node = root;

/** Follows references and folds `allOf` into one schema. */
function resolve(schema: Node, seen: string[] = []): [Node, string[]] {
	const ref = text(schema.$ref);
	if (ref) {
		if (seen.includes(ref)) return [{ type: "object" }, seen];
		const target = ref
			.split("/")
			.slice(1)
			.reduce<Node>((node, key) => child(node, key), api);
		const [resolved, path] = resolve(target, [...seen, ref]);
		const { $ref: _, ...rest } = schema;
		return [{ ...resolved, ...rest }, path];
	}
	const parts = nodes(schema.allOf).filter((part) => !part.if);
	if (parts.length === 0) return [schema, seen];
	const { allOf: _, ...own } = schema;
	let path = seen;
	const merged: Node = {};
	const properties: Node = {};
	const required: string[] = [];
	for (const part of [...parts, own]) {
		const [one, next] = resolve(part, path);
		path = next;
		Object.assign(merged, one);
		Object.assign(properties, child(one, "properties"));
		required.push(...texts(one.required));
	}
	Object.assign(merged, { properties, required });
	return [merged, path];
}

const options = new Map<string, string>();
const lists: Record<string, string[]> = {};
function optionsFor(name: string, values: string[]): string {
	const key = values.join("|");
	let id = options.get(key);
	if (!id) {
		id = name;
		for (let n = 2; id in lists; n++) id = `${name}${n}`;
		options.set(key, id);
		lists[id] = values;
	}
	return id;
}

const sentence = (value: Json | undefined) =>
	text(value)
		?.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
		.replace(/\s+/g, " ")
		.trim();

function exampleOf(schema: Node): string | undefined {
	const [first] = Array.isArray(schema.examples) ? schema.examples : [];
	const example = schema.example ?? first;
	if (example === undefined || example === null) return undefined;
	return typeof example === "object"
		? JSON.stringify(example, null, 2)
		: String(example);
}

function shapeOf(name: string, raw: Node, seen: string[]): Shape {
	const [schema, path] = resolve(raw, seen);
	const example = exampleOf(schema);
	const more = example === undefined ? {} : { example };
	const choices = [...nodes(schema.oneOf), ...nodes(schema.anyOf)];
	if (choices.length > 0) {
		return {
			kind: "variants",
			variants: choices.map((choice) => {
				const [one] = resolve(choice, path);
				const shape = shapeOf(name, choice, path);
				return { title: titleOf(one, shape, name), shape };
			}),
		};
	}
	const types =
		typeof schema.type === "string" ? [schema.type] : texts(schema.type);
	const type = types.find((one) => one !== "null");
	if (types.length > 0 && !type) return { kind: "fixed", value: null };
	const values = texts(schema.enum);
	if (values.length === 1 && values[0] !== undefined) {
		return { kind: "fixed", value: values[0] };
	}
	const standard = schema.default;
	if (values.length > 1) {
		return {
			kind: "choice",
			options: optionsFor(name, values),
			...(typeof standard === "string" ? { default: standard } : {}),
		};
	}
	switch (type) {
		case "string":
			return {
				kind: "text",
				...((number(schema.maxLength) ?? 0) >= 500 && !/url|cursor/i.test(name)
					? { long: true }
					: {}),
				...more,
				...(typeof standard === "string" ? { default: standard } : {}),
			};
		case "integer":
		case "number": {
			const min = number(schema.minimum);
			const max = number(schema.maximum);
			return {
				kind: "number",
				...(min === undefined ? {} : { min }),
				...(max === undefined ? {} : { max }),
				...(typeof standard === "number" ? { default: standard } : {}),
			};
		}
		case "boolean":
			return {
				kind: "flag",
				...(typeof standard === "boolean" ? { default: standard } : {}),
			};
		case "array":
			return {
				kind: "list",
				item: shapeOf(name, child(schema, "items"), path),
				...more,
			};
	}
	const properties = Object.entries(child(schema, "properties"));
	if (properties.length > 0) {
		return { kind: "group", fields: fieldsOf(schema, path) };
	}
	const values_ = child(schema, "additionalProperties");
	return values_.type === "string"
		? { kind: "pairs" }
		: { kind: "json", ...more };
}

/** What to call one of several ways to fill in a field. */
function titleOf(schema: Node, shape: Shape, field: string): string {
	if (shape.kind === "fixed" && shape.value === null) return "None";
	const kind =
		shape.kind === "group"
			? shape.fields.find(({ shape: s }) => s.kind === "fixed")?.shape
			: undefined;
	const words =
		kind?.kind === "fixed" && typeof kind.value === "string"
			? kind.value.replace(/[_-]/g, " ")
			: (text(schema.title) ?? field);
	const title = text(schema.title);
	// Their schema names, such as NewsSearchByEntity, aren't words.
	const name = title && !/[a-z][A-Z]/.test(title) ? title : words;
	return name.charAt(0).toUpperCase() + name.slice(1);
}

function fieldsOf(schema: Node, seen: string[]): Field[] {
	const required = texts(schema.required);
	const properties = child(schema, "properties");
	return Object.entries(properties).flatMap(([name, value]) => {
		if (!isNode(value)) return [];
		const [one] = resolve(value, seen);
		if (one.deprecated || one.readOnly) return [];
		return [
			field(
				name,
				value,
				seen,
				required.includes(name),
				"formats" in properties,
			),
		];
	});
}

function field(
	name: string,
	schema: Node,
	seen: string[],
	required: boolean,
	hasFormats = false,
): Field {
	const [one] = resolve(schema, seen);
	const help = sentence(one.description);
	const format = hasFormats ? formatRules.get(name) : undefined;
	return {
		name,
		shape: shapeOf(name, schema, seen),
		...(required ? { required: true } : {}),
		...(help ? { help } : {}),
		...(format ? { format } : {}),
	};
}

/** Which `…Params` go with which output, from the scrape schema's own rules. */
const formatRules = new Map<string, NonNullable<Field["format"]>>();
const scrape = child(
	child(child(api, "components"), "schemas"),
	"ScrapeRequest",
);
const outputOf = (rule: Node) =>
	texts(child(child(rule, "properties"), "formats").required)[0];
const rules = nodes(scrape.allOf);
for (const rule of rules) {
	const [param] = texts(child(rule, "if").required);
	const output = outputOf(child(rule, "then"));
	if (!param || !output) continue;
	const needsThis = rules.some(
		(other) =>
			outputOf(child(other, "if")) === output &&
			texts(child(other, "then").required).includes(param),
	);
	formatRules.set(param, { name: output, needsThis });
}
if (formatRules.size === 0) {
	throw new Error("The scrape schema no longer says which params go together");
}

function costOf(operation: Node): string {
	const badges = text(child(operation, "x-mint").content) ?? "";
	const costs = [...badges.matchAll(/color="blue">([^<]+)</g)].map(
		([, cost = ""]) => cost,
	);
	if (costs.length === 0) throw new Error("An endpoint doesn't say its price");
	return costs.join(". ");
}

const endpoints: Record<string, Endpoint> = {};
for (const [path, item] of Object.entries(child(api, "paths"))) {
	if (!isNode(item)) continue;
	for (const method of METHODS) {
		if (!(method in item)) continue;
		const operation = child(item, method);
		const params: Endpoint["params"] = [];
		const fields: Field[] = [];
		for (const raw of [
			...nodes(item.parameters),
			...nodes(operation.parameters),
		]) {
			const [param] = resolve(raw);
			const name = text(param.name);
			const place = text(param.in);
			if (!name) continue;
			if (place !== "path" && place !== "query" && place !== "header") {
				throw new Error(`${method} ${path}: ${name} goes in ${place}`);
			}
			params.push({ name, in: place });
			const description = param.description ?? null;
			fields.push(
				field(
					name,
					{
						...child(param, "schema"),
						...(description ? { description } : {}),
					},
					[],
					param.required === true,
				),
			);
		}
		const content = child(child(operation, "requestBody"), "content");
		const json = child(child(content, "application/json"), "schema");
		const file = "application/octet-stream" in content;
		let input: Shape = { kind: "group", fields };
		if (Object.keys(json).length > 0) {
			const body = shapeOf("body", json, []);
			if (fields.length === 0) input = body;
			else if (body.kind === "group") {
				const clash = body.fields.find((one) =>
					params.some(({ name }) => name === one.name),
				);
				if (clash) throw new Error(`${path}: two inputs named ${clash.name}`);
				input = { kind: "group", fields: [...fields, ...body.fields] };
			} else throw new Error(`${path}: params beside a body with variants`);
		}
		endpoints[`${method.toUpperCase()} ${path}`] = {
			method,
			path,
			cost: costOf(operation),
			params,
			...(file ? { file: true } : {}),
			input,
		};
	}
}

writeFileSync(
	TARGET,
	`// Written by scripts/labs-spec.ts from ${SOURCE}. Don't edit.
import type { Endpoint } from "./spec";

export const OPTIONS: Record<string, readonly string[]> = ${JSON.stringify(lists)};

export const ENDPOINTS: Record<string, Endpoint> = ${JSON.stringify(endpoints)};
`,
);
execFileSync("pnpm", ["exec", "biome", "format", "--write", TARGET], {
	stdio: "inherit",
});
console.log(`${Object.keys(endpoints).length} endpoints`);
