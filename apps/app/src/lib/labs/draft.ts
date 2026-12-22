import { isObject } from "@better-context/backend/lib/labs/answer";
import { OPTIONS } from "@better-context/backend/lib/labs/endpoints.gen";
import type {
	Field,
	Json,
	JsonObject,
	Shape,
} from "@better-context/backend/lib/labs/spec";

// What someone has filled in so far, and the request it makes. Text stays as it
// was typed until then, so a half-written number or JSON is never lost.

export type Draft =
	| undefined
	/** Text, numbers, choices, JSON, and lists written one per line. */
	| string
	| boolean
	/** Boxes ticked in a list of choices. */
	| { kind: "ticked"; values: string[] }
	| { kind: "group"; fields: Record<string, Draft> }
	| { kind: "variant"; pick: number; value: Draft }
	| { kind: "items"; items: { id: number; value: Draft }[] };

/** Up to this many choices are boxes to tick. More are written out. */
const TICKABLE = 12;

/**
 * How a list is filled in. Things that need only one line each, such as the
 * pages of a batch, are written one per line.
 */
export function listStyle(
	item: Shape,
):
	| { as: "ticks"; options: readonly string[] }
	| { as: "lines"; into?: string }
	| { as: "items" } {
	if (item.kind === "choice") {
		const options = OPTIONS[item.options] ?? [];
		return options.length <= TICKABLE
			? { as: "ticks", options }
			: { as: "lines" };
	}
	if (item.kind === "text" || item.kind === "number") return { as: "lines" };
	if (item.kind === "group") {
		const required = item.fields.filter((field) => field.required);
		const [only] = required;
		if (only?.shape.kind === "text" && required.length === 1) {
			return { as: "lines", into: only.name };
		}
	}
	return { as: "items" };
}

export const groupFields = (draft: Draft): Record<string, Draft> =>
	typeof draft === "object" && draft.kind === "group" ? draft.fields : {};
export const textOf = (draft: Draft): string =>
	typeof draft === "string" ? draft : "";

/** Which variant is chosen. One that is needed starts on the first. */
export function variantOf(
	draft: Draft,
	wanted: boolean,
): { pick: number | null; value: Draft } {
	return typeof draft === "object" && draft.kind === "variant"
		? draft
		: { pick: wanted ? 0 : null, value: undefined };
}

/** What still fits after picking another variant: a link stays the link. */
export function carried(from: Shape | undefined, to: Shape, draft: Draft) {
	if (from?.kind !== "group" || to.kind !== "group") return undefined;
	const kinds = new Map(
		from.fields.map(({ name, shape }) => [name, shape.kind]),
	);
	const kept = Object.entries(groupFields(draft)).filter(([name]) =>
		to.fields.some(
			({ name: other, shape }) =>
				other === name && shape.kind === "text" && kinds.get(name) === "text",
		),
	);
	return kept.length > 0
		? ({ kind: "group", fields: Object.fromEntries(kept) } satisfies Draft)
		: undefined;
}

/** Whether a field means anything with the outputs asked for so far. */
export function applies(field: Field, siblings: Record<string, Draft>) {
	return (
		!field.format || groupFields(siblings.formats)[field.format.name] === true
	);
}
export const isRequired = (field: Field) =>
	field.required === true || field.format?.needsThis === true;

export type Problem = { path: string; message: string };
type Built = { value: Json | undefined; problems: Problem[] };

const nothing: Built = { value: undefined, problems: [] };
const lines = (text: string) =>
	text
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line !== "");

function scalar(shape: Shape, text: string): Json | { wrong: string } {
	if (shape.kind === "number") {
		const value = Number(text);
		if (!Number.isFinite(value)) return { wrong: "This has to be a number." };
		if (shape.min !== undefined && value < shape.min) {
			return { wrong: `The least is ${shape.min.toLocaleString("en")}.` };
		}
		if (shape.max !== undefined && value > shape.max) {
			return { wrong: `The most is ${shape.max.toLocaleString("en")}.` };
		}
		return value;
	}
	if (
		shape.kind === "choice" &&
		!(OPTIONS[shape.options] ?? []).includes(text)
	) {
		return { wrong: `“${text}” isn’t one of the choices.` };
	}
	return text;
}
const isWrong = (value: Json | { wrong: string }): value is { wrong: string } =>
	isObject(value) && typeof value.wrong === "string";

/**
 * The value a field sends, or undefined to leave it out. `wanted` says the field
 * is needed, so what is missing from it is a problem.
 */
export function build(
	shape: Shape,
	draft: Draft,
	wanted: boolean,
	path = "",
): Built {
	const bad = (message: string, at = path): Built => ({
		value: undefined,
		problems: [{ path: at, message }],
	});
	const missing = () => (wanted ? bad("This is needed.") : nothing);
	const text = textOf(draft).trim();
	switch (shape.kind) {
		case "fixed":
			return wanted ? { value: shape.value, problems: [] } : nothing;
		case "flag":
			if (typeof draft === "boolean") return { value: draft, problems: [] };
			return wanted ? { value: shape.default ?? false, problems: [] } : nothing;
		case "text":
		case "number":
		case "choice": {
			if (text === "") return missing();
			const value = scalar(shape, text);
			return isWrong(value) ? bad(value.wrong) : { value, problems: [] };
		}
		case "json": {
			if (text === "") return missing();
			try {
				const value: Json = JSON.parse(text);
				return isObject(value)
					? { value, problems: [] }
					: bad("This has to be a JSON object, in { }.");
			} catch {
				return bad("This isn’t valid JSON.");
			}
		}
		case "pairs": {
			const value: JsonObject = {};
			for (const line of lines(textOf(draft))) {
				const colon = line.indexOf(":");
				if (colon < 1) return bad(`Write “${line}” as Name: value.`);
				value[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
			}
			return Object.keys(value).length > 0
				? { value, problems: [] }
				: missing();
		}
		case "list":
			return buildList(shape.item, draft, missing, path);
		case "variants": {
			const { pick, value } = variantOf(draft, wanted);
			const picked = pick === null ? undefined : shape.variants[pick];
			return picked ? build(picked.shape, value, true, path) : missing();
		}
		case "group": {
			const fields = groupFields(draft);
			const value: JsonObject = {};
			const problems: Problem[] = [];
			for (const field of shape.fields) {
				if (field.shape.kind === "fixed" || !applies(field, fields)) continue;
				const at = path ? `${path}.${field.name}` : field.name;
				const needed = isRequired(field);
				const built = build(field.shape, fields[field.name], needed, at);
				problems.push(...built.problems);
				if (built.value === undefined) continue;
				value[field.name] = built.value;
			}
			if (!wanted && !Object.values(fields).some(isFilled)) return nothing;
			for (const { name, shape: one } of shape.fields) {
				if (one.kind === "fixed") value[name] = one.value;
			}
			return { value, problems };
		}
	}
}

function buildList(
	item: Shape,
	draft: Draft,
	missing: () => Built,
	path: string,
): Built {
	const style = listStyle(item);
	if (style.as === "ticks") {
		const values =
			typeof draft === "object" && draft.kind === "ticked" ? draft.values : [];
		return values.length > 0 ? { value: values, problems: [] } : missing();
	}
	if (style.as === "lines") {
		const written = lines(textOf(draft));
		if (written.length === 0) return missing();
		const values: Json[] = [];
		for (const line of written) {
			const value = style.into ? { [style.into]: line } : scalar(item, line);
			if (!style.into && isWrong(value)) {
				return { value: undefined, problems: [{ path, message: value.wrong }] };
			}
			values.push(value);
		}
		return { value: values, problems: [] };
	}
	const items =
		typeof draft === "object" && draft.kind === "items" ? draft.items : [];
	if (items.length === 0) return missing();
	const built = items.map(({ value }, index) =>
		build(item, value, true, `${path}.${index}`),
	);
	return {
		value: built.flatMap(({ value }) => (value === undefined ? [] : [value])),
		problems: built.flatMap(({ problems }) => problems),
	};
}

function isFilled(draft: Draft): boolean {
	if (draft === undefined) return false;
	if (typeof draft === "string") return draft.trim() !== "";
	if (typeof draft === "boolean") return true;
	switch (draft.kind) {
		case "ticked":
			return draft.values.length > 0;
		case "items":
			return draft.items.length > 0;
		case "variant":
			return true;
		case "group":
			return Object.values(draft.fields).some(isFilled);
	}
}

/** Fills in the form from a request: from a link, or JSON someone edited. */
export function draftOf(shape: Shape, value: Json | undefined): Draft {
	if (value === undefined) return undefined;
	switch (shape.kind) {
		case "fixed":
			return undefined;
		case "flag":
			if (value === "true" || value === "false") return value === "true";
			return typeof value === "boolean" ? value : undefined;
		case "text":
		case "number":
		case "choice":
			return typeof value === "string" || typeof value === "number"
				? String(value)
				: undefined;
		case "json":
			return isObject(value) ? JSON.stringify(value, null, 2) : undefined;
		case "pairs":
			return isObject(value)
				? Object.entries(value)
						.map(([name, one]) => `${name}: ${String(one)}`)
						.join("\n")
				: undefined;
		case "list": {
			if (!Array.isArray(value)) return undefined;
			const style = listStyle(shape.item);
			if (style.as === "ticks") {
				return {
					kind: "ticked",
					values: value.filter((one) => typeof one === "string"),
				};
			}
			if (style.as === "lines") {
				const { into } = style;
				return value
					.map((one) => (into && isObject(one) ? one[into] : one))
					.filter((one) => typeof one === "string" || typeof one === "number")
					.join("\n");
			}
			return {
				kind: "items",
				items: value.map((one, id) => ({
					id,
					value: draftOf(shape.item, one),
				})),
			};
		}
		case "variants": {
			const pick = shape.variants.findIndex((one) => accepts(one.shape, value));
			const picked = shape.variants[pick];
			return picked
				? { kind: "variant", pick, value: draftOf(picked.shape, value) }
				: undefined;
		}
		case "group":
			return isObject(value)
				? {
						kind: "group",
						fields: Object.fromEntries(
							shape.fields.map(({ name, shape: one }) => [
								name,
								draftOf(one, value[name]),
							]),
						),
					}
				: undefined;
	}
}

/** Whether a value could be this one of several variants. */
function accepts(shape: Shape, value: Json): boolean {
	switch (shape.kind) {
		case "fixed":
			return same(value, shape.value);
		case "flag":
			return typeof value === "boolean";
		case "number":
			return typeof value === "number";
		case "text":
			return typeof value === "string";
		case "choice":
			return (
				typeof value === "string" &&
				(OPTIONS[shape.options] ?? []).includes(value)
			);
		case "list":
			return Array.isArray(value);
		case "variants":
			return shape.variants.some((one) => accepts(one.shape, value));
		case "json":
		case "pairs":
			return isObject(value);
		case "group":
			return (
				isObject(value) &&
				shape.fields.every(({ name, shape: one, required }) => {
					const given = value[name];
					if (given === undefined) return !required;
					return one.kind === "fixed" || one.kind === "group"
						? accepts(one, given)
						: true;
				}) &&
				Object.keys(value).every((name) =>
					shape.fields.some((field) => field.name === name),
				)
			);
	}
}

/** Whether two requests say the same, whatever the order of their fields. */
export function same(a: Json | undefined, b: Json | undefined): boolean {
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((one, i) => same(one, b[i]));
	}
	if (isObject(a) && isObject(b)) {
		const names = Object.keys(a);
		return (
			names.length === Object.keys(b).length &&
			names.every((name) => name in b && same(a[name], b[name]))
		);
	}
	return a === b;
}

const WORDS: Record<string, string> = {
	q: "search for",
	url: "URL",
	urls: "URLs",
	id: "ID",
	ids: "IDs",
	pdf: "PDF",
	html: "HTML",
	json: "JSON",
	ocr: "OCR",
	api: "API",
	ms: "(ms)",
	zdr: "zero data retention",
	mcc: "card category code",
	nsfw: "for adults only",
	opts: "options",
	parsed: "result",
	params: "options",
};

/** `maxAgeMs` and `max_urls` in words. */
export function label(name: string): string {
	const words = name
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.split(/[\s_-]+/)
		.map((word) => WORDS[word.toLowerCase()] ?? word.toLowerCase())
		.join(" ");
	return words.charAt(0).toUpperCase() + words.slice(1);
}
