import type { Shape } from "./spec";

// What customers can use in Labs. An endpoint is open to them once it is here,
// with the most a request can cost, because that is set aside before it is sent.
// Prices: https://docs.context.dev/account/credits

type Input = Record<string, unknown>;
/** Credits, or what to fill in before anyone can tell. */
export type Most = number | { needs: string };

const isObject = (value: unknown): value is Input =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const part = (value: unknown, name: string): unknown =>
	isObject(value) ? value[name] : undefined;
/** Anything that isn't plainly off counts as on. */
const isOn = (value: unknown) =>
	value !== undefined && value !== null && value !== false;
/** The number, or the most it can be when it isn't one. */
const upTo = (value: unknown, usual: number, max: number) => {
	if (value === undefined) return usual;
	const number = typeof value === "number" ? Math.ceil(value) : max;
	return number >= 1 && number <= max ? number : max;
};
const tens = (value: unknown, max: number) =>
	Math.ceil(upTo(value, 10, max) / 10);

/** Pages from `start` to `end`. Nobody knows how long a file is without an end. */
function pages(start: unknown, end: unknown): number | null {
	if (typeof end !== "number") return null;
	const first = typeof start === "number" ? start : 1;
	const count = Math.floor(end) - Math.floor(first) + 1;
	return Number.isFinite(count) ? Math.max(1, count) : null;
}

function scrape(input: Input): Most {
	const { formats, sharedParams } = input;
	const pdf = part(part(sharedParams, "parsers"), "pdf");
	const actions = part(sharedParams, "actions");
	const base =
		1 +
		(Array.isArray(actions) && actions.length === 0
			? 0
			: Number(isOn(actions)));
	const extra =
		Number(isOn(part(formats, "highlights"))) +
		Number(isOn(part(formats, "product"))) +
		Number(isOn(part(formats, "network"))) +
		4 * Number(isOn(part(formats, "json")));
	const ocr = part(pdf, "ocr");
	if (!isOn(ocr) || ocr === "off") return base + extra;
	const read = pages(part(pdf, "startPage"), part(pdf, "endPage"));
	return read === null
		? { needs: "Reading scanned pages costs a credit each. Set the end page." }
		: base + extra + read;
}

const ONE_PAGE = ["png", "jpg", "jpeg", "webp", "gif", "bmp"];

function parse({
	extension,
	ocr,
	forceOcr,
	describeFigures,
	pdf,
}: Input): Most {
	const times =
		Number(isOn(ocr) || isOn(forceOcr)) + Number(isOn(describeFigures));
	if (times === 0) return 1;
	const read =
		typeof extension === "string" && ONE_PAGE.includes(extension)
			? 1
			: pages(part(pdf, "start"), part(pdf, "end"));
	return read === null
		? {
				needs:
					"Reading scans and describing figures cost a credit a page. Set the PDF’s end page.",
			}
		: 1 + times * read;
}

function search({ index, limit }: Input): Most {
	const id = part(index, "id") ?? "web";
	const ultra =
		part(index, "mode") !== undefined && part(index, "mode") !== "fast";
	const each =
		id === "web" || id === "news" || id === "scholar"
			? 1
			: id === "companies"
				? ultra
					? 10
					: 2
				: id === "people" && !ultra
					? 10
					: 50;
	return tens(limit, 100) * (each + Number(isOn(part(index, "highlights"))));
}

const byMode =
	(fast: number, ultra: number, usual: "fast" | "ultra") =>
	({ mode = usual }: Input): Most =>
		mode === "fast" ? fast : ultra;

const MOST = new Map<string, (input: Input) => Most>([
	["POST /web/scrape", scrape],
	["POST /web/crawl", ({ maxPages }) => upTo(maxPages, 100, 500)],
	["GET /web/urls", ({ search }) => 1 + Number(isOn(search))],
	["POST /parse", parse],
	["POST /search", search],
	["POST /web/answers", byMode(10, 100, "ultra")],
	["POST /news/search", ({ limit }) => tens(limit, 100)],
	["POST /scholar/search", ({ limit }) => tens(limit, 250)],
	["POST /brand", () => 10],
	["GET /brand/search", () => 1],
	["POST /utility/prefetch", () => 0],
	["POST /company/search", byMode(2, 10, "fast")],
	["POST /people/search", byMode(10, 50, "fast")],
	["POST /people/enrich", () => 20],
	["GET /web/naics", () => 10],
	["GET /web/sic", () => 10],
]);

export const isOpen = (endpoint: string) => MOST.has(endpoint);

/** The most a request can cost. Null when customers can't use the endpoint. */
export const mostOf = (endpoint: string, input: Input): Most | null =>
	MOST.get(endpoint)?.(input) ?? null;

/**
 * Inputs that belong to our Context.dev account, which every customer shares:
 * saved logins, labels, rules, and what a page looked like to whoever read it
 * before.
 */
const OURS = [
	"sharedParams.profile",
	"formats.changes",
	"changesParams",
	"policies",
	"tags",
	"client",
	"zdr",
];

/** The first input that only an owner may use. */
export const oursIn = (input: Input): string | undefined =>
	OURS.find((path) =>
		isOn(
			path
				.split(".")
				.reduce<unknown>((value, name) => part(value, name), input),
		),
	);

/** The form without those inputs. */
export function forCustomers(shape: Shape, at = ""): Shape {
	if (shape.kind === "variants") {
		return {
			...shape,
			variants: shape.variants.map((one) => ({
				...one,
				shape: forCustomers(one.shape, at),
			})),
		};
	}
	if (shape.kind !== "group") return shape;
	return {
		...shape,
		fields: shape.fields
			.filter(({ name }) => !OURS.includes(at + name))
			.map((field) => ({
				...field,
				shape: forCustomers(field.shape, `${at}${field.name}.`),
			})),
	};
}
