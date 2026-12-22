import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { Citable } from "./cite";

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
