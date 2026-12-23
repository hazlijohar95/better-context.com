import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { Citable } from "./cite";
import type { Checked } from "./fixes";

/** What the app shows and exports for a quote. */
export type QuoteView = Pick<
	Doc<"quotes">,
	"_id" | "sourceId" | "snapshotId" | "start" | "end" | "caveat" | "goneSince"
> & { kept: boolean; cite: Citable };

export function citable(
	source: Pick<
		Doc<"sources">,
		"publisher" | "title" | "url" | "date" | "origin"
	>,
	quote: Pick<Doc<"quotes">, "text" | "caveat" | "date" | "retrievedAt">,
): Citable {
	const date = quote.date ?? source.date;
	return {
		text: quote.text,
		publisher: source.publisher,
		retrievedAt: quote.retrievedAt,
		pasted: source.origin === "pasted",
		...(source.origin === "file" ? { file: true as const } : {}),
		...(quote.caveat ? { caveat: quote.caveat.text } : {}),
		...(date ? { date } : {}),
		...(source.title ? { title: source.title } : {}),
		...(source.url ? { url: source.url } : {}),
	};
}

export function quoteView(
	source: Doc<"sources">,
	quote: Doc<"quotes">,
): QuoteView {
	return {
		_id: quote._id,
		sourceId: quote.sourceId,
		snapshotId: quote.snapshotId,
		start: quote.start,
		end: quote.end,
		caveat: quote.caveat,
		goneSince: quote.goneSince,
		kept: quote.savedAt !== undefined && quote.deletedAt === undefined,
		cite: citable(source, quote),
	};
}

/** The quotes a user kept from a source, in page order. */
export async function keptQuotes(
	ctx: Pick<QueryCtx, "db">,
	source: Doc<"sources">,
): Promise<QuoteView[]> {
	const quotes = await ctx.db
		.query("quotes")
		.withIndex("by_source", (q) => q.eq("sourceId", source._id))
		.take(200);
	return quotes
		.map((quote) => quoteView(source, quote))
		.filter((quote) => quote.kept)
		.sort((a, b) => a.start - b.start);
}

export type SourceView = Omit<Doc<"sources">, "userId" | "nextCheckAt">;

export function sourceView({
	userId: _user,
	nextCheckAt: _next,
	...source
}: Doc<"sources">): SourceView {
	return source;
}

/** A claim with everything found for it, as the app shows it. */
export async function claimView(
	ctx: Pick<QueryCtx, "db">,
	{
		userId: _user,
		queries: _queries,
		nearby: _nearby,
		given: _given,
		newer,
		...claim
	}: Doc<"claims">,
) {
	const shown = async (quoteId: Id<"quotes">) => {
		const quote = await ctx.db.get("quotes", quoteId);
		const source = quote && (await ctx.db.get("sources", quote.sourceId));
		return quote && source ? quoteView(source, quote) : null;
	};
	const rows = await ctx.db
		.query("evidence")
		.withIndex("by_claim", (q) => q.eq("claimId", claim._id))
		.take(20);
	const quotes = await Promise.all(
		rows.map(async ({ role, said, match, quoteId }) => {
			const quote = await shown(quoteId);
			return quote && { role, said, match, ...quote };
		}),
	);
	const found = quotes.filter((quote) => quote !== null);
	const newerQuote = newer && (await shown(newer));
	return {
		...claim,
		...(newerQuote ? { newer: newerQuote } : {}),
		links: claim.links ?? [],
		quotations: (claim.quotations ?? []).map((said) => {
			const row = found.find((quote) => quote.said === said);
			return row?.match
				? { said, found: { match: row.match, quote: row } }
				: { said, found: undefined };
		}),
		evidence: found.filter((quote) => quote.said === undefined),
	};
}

export type ClaimView = Awaited<ReturnType<typeof claimView>>;

/** The same claim as fixes.ts looks at it. */
export function checked(claim: ClaimView): Checked {
	return {
		text: claim.text,
		verdict: claim.verdict,
		suggestion: claim.suggestion,
		links: claim.links,
		quotations: claim.quotations.map(({ said, found }) => ({
			said,
			found: found && { match: found.match, words: found.quote.cite.text },
		})),
		evidence: claim.evidence.map(({ role, cite }) => ({ role, url: cite.url })),
		unsure: claim.unsure,
		newer: claim.newer !== undefined,
		agreed: claim.agreed,
	};
}

/** How someone signs their clips. */
export type BrandView = Pick<Doc<"brands">, "name" | "color" | "logo">;
