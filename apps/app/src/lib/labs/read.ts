import type { Json, JsonObject } from "@better-context/backend/lib/labs/spec";
import { isObject, label } from "./draft";

// How to show an answer. It goes by what the answer looks like and not by where
// it came from, so new endpoints and fields need nothing here.

/** Nothing to see: empty, or an output nobody asked for. */
export function isEmpty(value: Json | undefined): boolean {
	if (value === null || value === undefined || value === "") return true;
	if (Array.isArray(value)) return value.every(isEmpty);
	if (isObject(value)) {
		return value.requested === false || Object.values(value).every(isEmpty);
	}
	return false;
}

const filled = (value: JsonObject): JsonObject =>
	Object.fromEntries(Object.entries(value).filter(([, one]) => !isEmpty(one)));

/** Finds `target.url` in a result. */
export const at = (value: Json | undefined, path: string): Json | undefined =>
	path
		.split(".")
		.reduce<Json | undefined>(
			(part, name) => (isObject(part) ? part[name] : undefined),
			value,
		);

/** What is on, when a thing is only switches, such as the formats of a batch. */
export function switchedOn(value: JsonObject): string[] | null {
	const all = Object.entries(value);
	return all.length > 2 && all.every(([, one]) => typeof one === "boolean")
		? all.flatMap(([name, on]) => (on ? [name] : []))
		: null;
}

/** The outputs of a scrape that were asked for, and everything else. */
export function outputsOf(value: JsonObject) {
	const outputs: { name: string; output: JsonObject }[] = [];
	const rest: JsonObject = {};
	for (const [name, part] of Object.entries(value)) {
		if (!isObject(part) || typeof part.requested !== "boolean") {
			rest[name] = part;
		} else if (part.requested) {
			const { requested: _, ...output } = part;
			outputs.push({ name, output });
		}
	}
	return { outputs, rest: filled(rest) };
}

export const REST = "rest";
export const ALL = "all";

/**
 * The ways to look at an answer. An output can have any name, `json` too, so
 * the name alone can't tell its tab from ours.
 */
export const viewsOf = (outputs: { name: string }[]) => [
	...outputs.map(({ name }) => ({
		value: `output ${name}`,
		label: label(name),
	})),
	{ value: REST, label: outputs.length > 0 ? "About the page" : "Result" },
	{ value: ALL, label: "All as JSON" },
];

const isLink = (value: Json | undefined): value is string =>
	typeof value === "string" && /^https?:\/\/\S+$/.test(value);
const isDate = (value: Json | undefined): value is string =>
	typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value);

export type Card = {
	title: string;
	href: string | undefined;
	text: string | undefined;
	picture: string | undefined;
	/** When it was published or found. */
	when: string | undefined;
	/** Whether it worked, for the pages of a batch. */
	status: string | undefined;
	/** What the card doesn't show by itself. */
	rest: JsonObject;
};

/** A result that is about one thing: a page, an article, a person, a company. */
export function cardOf(item: Json): Card | null {
	if (!isObject(item)) return null;
	const used = new Set<string>();
	const first = <T extends Json>(
		paths: string[],
		is: (value: Json | undefined) => value is T,
	): T | undefined => {
		for (const path of paths) {
			const value = at(item, path);
			if (!is(value) || value === "") continue;
			used.add(path);
			return value;
		}
		return undefined;
	};
	const isText = (value: Json | undefined): value is string =>
		typeof value === "string";
	const domain = typeof item.domain === "string" ? item.domain : undefined;
	const profile = Array.isArray(item.profiles) ? item.profiles[0] : undefined;
	const href =
		first(["url", "metadata.finalUrl", "metadata.sourceUrl"], isLink) ??
		(isLink(profile) ? profile : domain && `https://${domain}`);
	const title =
		first(["title", "name", "name.full", "metadata.title"], isText) ?? href;
	if (!title || !href) return null;
	const text = first(
		["summary", "description", "snippet", "bio", "metadata.description"],
		isText,
	);
	const picture = first(["image_url", "avatar_url", "logo"], isLink);
	const when = first(["published_at", "detected_at"], isDate);
	const status = first(["status"], isText);
	const rest = filled(
		Object.fromEntries(
			Object.entries(item).filter(
				([name]) => !used.has(name) && name !== "domain",
			),
		),
	);
	return { title, href, text, picture, when, status, rest };
}

const PICTURE_NAME = /(logo|icon|avatar|image|backdrop|poster|thumb)/i;
const PICTURE_FILE = /\.(png|jpe?g|gif|webp|avif|svg|ico)(\?|$)/i;

export const isPicture = (url: string, trail: string) =>
	PICTURE_FILE.test(url) ||
	PICTURE_NAME.test(trail.split(".").slice(-2).join("."));

export type Picture = { url: string; size: string | undefined };

/** An address of a picture, or a thing that is only that and its size. */
export function pictureOf(item: Json, trail: string): Picture | null {
	const url = isObject(item) ? item.url : item;
	if (typeof url !== "string") return null;
	const drawn = url.startsWith("data:image/");
	if (!drawn && !(isLink(url) && isPicture(url, trail))) return null;
	const { width, height } = isObject(item) ? item : {};
	return {
		url,
		size:
			typeof width === "number" && typeof height === "number"
				? `${width} × ${height}`
				: undefined,
	};
}

/** The pictures in a list that has nothing else. */
export function picturesOf(items: Json[], trail: string): Picture[] | null {
	const pictures = items.flatMap((item) => pictureOf(item, trail) ?? []);
	return pictures.length === items.length ? pictures : null;
}

const MAX_COLUMNS = 6;
const MAX_CELL = 80;

/** Columns for a list of small things that all look alike. */
export function columnsOf(items: Json[], wanted?: readonly string[]) {
	const has = (name: string) => items.some((item) => !isEmpty(at(item, name)));
	if (wanted) return wanted.filter(has);
	const names = new Set<string>();
	for (const item of items) {
		if (!isObject(item)) return null;
		for (const [name, value] of Object.entries(item)) {
			if (isEmpty(value)) continue;
			if (typeof value === "object" || String(value).length > MAX_CELL) {
				return null;
			}
			names.add(name);
		}
	}
	// `at` would look for a name with a dot in it somewhere else.
	return names.size > 1 &&
		names.size <= MAX_COLUMNS &&
		![...names].some((name) => name.includes("."))
		? [...names]
		: null;
}

export type Bar = { start: string; amount: number };

/** Amounts over time, when a list is that. */
export function barsOf(items: Json[], amount: string): Bar[] | null {
	const bars = items.flatMap((item) => {
		const start = at(item, "start");
		const value = at(item, amount);
		return isDate(start) && typeof value === "number"
			? [{ start, amount: value }]
			: [];
	});
	return bars.length === items.length && bars.length > 1 ? bars : null;
}

/** How to show a long text, from the name of the field it was in. */
export function kindOf(trail: string): "markdown" | "html" | "plain" {
	const name = trail.split(".").at(-1);
	if (name === "html") return "html";
	return name === "markdown" || name === "answer" ? "markdown" : "plain";
}

/** A date in words, or null when a text isn't one. */
export function dateIn(text: string): string | null {
	if (!isDate(text) || text.length > 35) return null;
	const date = new Date(text);
	if (Number.isNaN(date.getTime())) return null;
	// A day that starts at midnight in Greenwich is that day everywhere.
	return /T00:00(:00(\.0+)?)?Z$/.test(text)
		? date.toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })
		: date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
}

/** For the next request, or true of nearly every answer. The JSON has them. */
const ASIDE = new Set([
	"has_more",
	"next_cursor",
	"page",
	"limit",
	"meta",
	"cache_metadata",
	"success",
]);

/** An answer without what only a program needs from it. */
export function readable({
	json_content: content,
	...value
}: JsonObject): JsonObject {
	// Without a format of its own, an answer is one text with this name.
	const answer =
		isObject(content) && Object.keys(content).join() === "result"
			? content.result
			: content;
	return Object.fromEntries(
		Object.entries({ answer: answer ?? null, ...value }).filter(
			([name, one]) =>
				!isEmpty(one) &&
				!(ASIDE.has(name) && one !== false) &&
				!(name.toLowerCase().endsWith("partial") && one === false) &&
				name !== "has_more",
		),
	);
}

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
