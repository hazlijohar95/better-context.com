import ContextDev from "context.dev";
import type { Infer } from "convex/values";
import { env } from "../_generated/server";
import type { vReadFailure } from "../schema";
import type { SourceDate } from "./cite";
import { locator } from "./locate";
import { type Block, fitsInSnapshot, pageText } from "./pageText";

export type Page = {
	url: string;
	text: string;
	blocks: Block[];
	title?: string;
	publisher: string;
	date?: SourceDate;
	retrievedAt: number;
};

export type ReadFailure = Infer<typeof vReadFailure>;
export type Reading =
	{ ok: true; page: Page } | { ok: false; failure: ReadFailure };

const client = () => new ContextDev({ apiKey: env.CONTEXT_DEV_API_KEY });

export const hostOf = (url: string) =>
	new URL(url).hostname.replace(/^www\./, "");

function publishedDate(raw: string | undefined): SourceDate | undefined {
	// Keep the day the page states; converting time zones could shift it.
	const day = raw?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
	const time = raw === undefined ? Number.NaN : Date.parse(raw);
	const value =
		day ??
		(Number.isNaN(time) ? null : new Date(time).toISOString().slice(0, 10));
	return value === null || value === undefined
		? undefined
		: { value, kind: "published", from: "page" };
}

type Patience = { timeout: number; maxRetries: number };
/** For a page someone asked for. */
const PATIENT: Patience = { timeout: 60_000, maxRetries: 1 };
/** For one page of several, where a slow one would hold up the rest. */
export const BRIEF: Patience = { timeout: 20_000, maxRetries: 0 };

/**
 * Reads a public page without its menus and footers. Working out which part is
 * the article can go wrong, so if that leaves nothing, or drops `words` that
 * should be on the page, the whole page is read too and wins if it has more.
 */
export async function readPage(
	url: string,
	maxAgeMs: number,
	words: readonly string[] = [],
	patience = PATIENT,
): Promise<Reading> {
	const found = (reading: Reading) => {
		if (!reading.ok) return -1;
		const find = locator(reading.page.text);
		return words.filter((one) => find(one) !== null).length;
	};
	const article = await scrape(url, maxAgeMs, true, patience);
	if (!article.ok && article.failure !== "empty") return article;
	if (found(article) === words.length) return article;
	const whole = await scrape(url, maxAgeMs, false, patience);
	return found(whole) > found(article) ? whole : article;
}

/**
 * Lasting problems come back as a failure to explain to the user; passing ones
 * (rate limits, outages) throw, so the job is retried.
 */
async function scrape(
	url: string,
	maxAgeMs: number,
	mainContentOnly: boolean,
	patience: Patience,
): Promise<Reading> {
	let response: ContextDev.WebScrapeResponse;
	try {
		response = await client().web.scrape(
			{
				url,
				maxAgeMs,
				formats: { markdown: true },
				markdownParams: { includeLinks: false, includeImages: false },
				sharedParams: { mainContentOnly },
			},
			patience,
		);
	} catch (error) {
		// 400 and 403: this address can't be read, now or later.
		if (
			error instanceof ContextDev.BadRequestError ||
			error instanceof ContextDev.PermissionDeniedError
		) {
			return { ok: false, failure: "blocked" };
		}
		throw error;
	}
	const { markdown, metadata } = response;
	if (!markdown.success || !markdown.data) {
		return { ok: false, failure: failureOf(markdown.error_code) };
	}
	const { text, blocks } = pageText(markdown.data);
	if (text === "") return { ok: false, failure: "empty" };
	if (!fitsInSnapshot({ text, blocks })) {
		return { ok: false, failure: "too_long" };
	}
	const title = metadata.title?.trim();
	const date = publishedDate(metadata.publishedTime);
	return {
		ok: true,
		page: {
			url: response.url,
			text,
			blocks,
			publisher: metadata.siteName?.trim() || hostOf(response.url),
			retrievedAt: Date.now() - response.cache_metadata.age_ms,
			...(title ? { title } : {}),
			...(date ? { date } : {}),
		},
	};
}

function failureOf(code: string | undefined): ReadFailure {
	if (code?.includes("NOT_FOUND")) return "not_found";
	if (code === "WEBSITE_BLOCKED") return "blocked";
	if (code === undefined || code === "UNSUPPORTED_CONTENT") return "empty";
	return "unavailable";
}

export type Found = {
	url: string;
	title: string;
	summary: string;
	/** When it was published, as YYYY-MM-DD, if known. */
	date?: string;
	/** The parts of the page that answer the search, as Markdown. */
	passages?: string;
	/** On a site this person trusts. */
	trusted?: true;
};

/** Sites with everything under them: "bbc.com" is also news.bbc.com. */
export type Sites = {
	/** Searched first. */
	trusted?: readonly string[];
	/** Never searched. */
	blocked?: readonly string[];
};

export const isOn = (url: string, sites: readonly string[] = []) => {
	const host = hostOf(url);
	return sites.some((site) => host === site || host.endsWith(`.${site}`));
};

export async function searchWeb(
	query: string,
	{
		only = [],
		without = [],
		from,
	}: {
		only?: readonly string[] | undefined;
		without?: readonly string[] | undefined;
		/** Leaves out pages from before this day, and pages without a date. */
		from?: string;
	} = {},
): Promise<Found[]> {
	const { results } = await client().search(
		{
			query,
			index: {
				id: "web",
				highlights: { maxCharacters: 1_500 },
				...(only.length > 0 ? { includeDomains: [...only] } : {}),
				...(without.length > 0 ? { excludeDomains: [...without] } : {}),
				...(from ? { date: { from } } : {}),
			},
			limit: 8,
		},
		{ timeout: 30_000, maxRetries: 1 },
	);
	return results.map(
		({ url, title, description, published_at, highlights = [] }) => {
			const date = publishedDate(published_at ?? undefined)?.value;
			const passages = highlights.join("\n\n");
			return {
				url,
				title,
				summary: description,
				...(date ? { date } : {}),
				...(passages ? { passages } : {}),
			};
		},
	);
}
