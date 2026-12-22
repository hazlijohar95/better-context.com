import { ENDPOINTS } from "./endpoints.gen";
import { isOpen } from "./most";

// What goes into someone's history in Labs, and what never does.

type Input = Record<string, unknown>;

const isObject = (value: unknown): value is Input =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Only what looks something up and costs something. Monitors, batches and the
 * account have lists of their own. Asking for no trace leaves none here either.
 */
export const isKept = (endpoint: string, input: Input) =>
	isOpen(endpoint) &&
	ENDPOINTS[endpoint]?.cost !== "0 credits" &&
	(input.zdr === undefined || input.zdr === "disabled" || input.zdr === false);

/**
 * Inputs that can sign in somewhere: cookies, tokens, a proxy's password, and
 * steps on a page, which can say what to type into it.
 */
const SECRETS = new Set([
	"headers",
	"customProxy",
	"profile",
	"password",
	"actions",
]);

export function withoutSecrets(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(withoutSecrets);
	if (!isObject(value)) return value;
	return Object.fromEntries(
		Object.entries(value)
			.filter(([name]) => !SECRETS.has(name))
			.map(([name, one]) => [name, withoutSecrets(one)]),
	);
}

/** Inputs that say what a request is about, the most telling first. */
const TELLING = [
	"task",
	"query",
	"url",
	"domain",
	"direct_url",
	"email",
	"name",
	"ticker",
	"isin",
	"transaction_info",
	"input",
	"titles",
	"social_urls",
	"company",
	"searchBy",
];
const MAX_ABOUT = 200;

/** A request in a few words, to know it by in a list. */
export function aboutOf(input: Input, name?: string): string {
	const say = (value: unknown): string => {
		if (typeof value === "string") return value.trim();
		if (Array.isArray(value)) {
			return value.map(say).filter(Boolean).join(", ");
		}
		if (!isObject(value)) return "";
		for (const one of TELLING) {
			const said = say(value[one]);
			if (said) return said;
		}
		return "";
	};
	return (name?.trim() || say(input)).slice(0, MAX_ABOUT);
}
