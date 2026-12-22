import { api } from "@better-context/backend/api";
import type { QuoteView } from "@better-context/backend/lib/views";
import type { OptimisticLocalStore } from "convex/browser";
import { useMutation } from "convex/react";

// What the user did shows at once and is taken back if the server refuses. Only
// their own actions: a verdict or "Exact match" waits for the server.

/** Changes one quote wherever it is on screen. `null` takes it out of the Library. */
function editQuote(
	store: OptimisticLocalStore,
	quoteId: QuoteView["_id"],
	edit: <Q extends QuoteView>(quote: Q) => Q | null,
) {
	const inLibrary = <Q extends QuoteView>(quotes: readonly Q[]): Q[] =>
		quotes.flatMap((quote) =>
			quote._id === quoteId ? (edit(quote) ?? []) : [quote],
		);
	for (const { args, value } of store.getAllQueries(api.sources.list)) {
		if (!value) continue;
		const page = value.page.map((source) => ({
			...source,
			quotes: inLibrary(source.quotes),
		}));
		store.setQuery(api.sources.list, args, { ...value, page });
	}
	for (const { args, value } of store.getAllQueries(api.sources.get)) {
		if (!value) continue;
		const quotes = inLibrary(value.quotes);
		store.setQuery(api.sources.get, args, { ...value, quotes });
	}
	for (const { args, value } of store.getAllQueries(api.sources.search)) {
		if (value) store.setQuery(api.sources.search, args, inLibrary(value));
	}
	// A draft keeps its evidence whether or not the Library has it.
	for (const { args, value } of store.getAllQueries(api.scripts.claims)) {
		if (!value) continue;
		const claims = value.map((claim) => ({
			...claim,
			...(claim.newer?._id === quoteId
				? { newer: edit(claim.newer) ?? { ...claim.newer, kept: false } }
				: {}),
			evidence: claim.evidence.map((quote) =>
				quote._id === quoteId
					? (edit(quote) ?? { ...quote, kept: false })
					: quote,
			),
			quotations: claim.quotations.map((quotation) => {
				const { found } = quotation;
				if (found?.quote._id !== quoteId) return quotation;
				const quote = edit(found.quote) ?? { ...found.quote, kept: false };
				return { ...quotation, found: { ...found, quote } };
			}),
		}));
		store.setQuery(api.scripts.claims, args, claims);
	}
}

export const useRemoveQuote = () =>
	useMutation(api.quotes.remove).withOptimisticUpdate((store, { quoteId }) =>
		editQuote(store, quoteId, () => null),
	);

export const useKeepQuote = () =>
	useMutation(api.quotes.keep).withOptimisticUpdate((store, { quoteId }) =>
		editQuote(store, quoteId, (quote) => ({ ...quote, kept: true })),
	);

export const useKeepLine = () =>
	useMutation(api.checks.keep).withOptimisticUpdate(
		(store, { claimId, kept, doubt }) => {
			const answer =
				kept && doubt ? { agreed: doubt } : { kept, agreed: undefined };
			for (const { args, value } of store.getAllQueries(api.scripts.claims)) {
				store.setQuery(
					api.scripts.claims,
					args,
					value?.map((claim) =>
						claim._id === claimId ? { ...claim, ...answer } : claim,
					),
				);
			}
		},
	);

export const useSetCaveat = () =>
	useMutation(api.quotes.setCaveat).withOptimisticUpdate(
		(store, { quoteId, text: raw }) => {
			const text = raw.trim();
			editQuote(store, quoteId, (quote) => ({
				...quote,
				caveat: text ? { text, from: "you" as const } : undefined,
				cite: { ...quote.cite, caveat: text || undefined },
			}));
		},
	);

export const useRemoveSource = () =>
	useMutation(api.sources.remove).withOptimisticUpdate(
		(store, { sourceId }) => {
			for (const { args, value } of store.getAllQueries(api.sources.list)) {
				if (!value) continue;
				const page = value.page.filter((source) => source._id !== sourceId);
				store.setQuery(api.sources.list, args, { ...value, page });
			}
		},
	);

export const useRemoveScript = () =>
	useMutation(api.scripts.remove).withOptimisticUpdate(
		(store, { scriptId }) => {
			const scripts = store.getQuery(api.scripts.list, {});
			store.setQuery(
				api.scripts.list,
				{},
				scripts?.filter((script) => script._id !== scriptId),
			);
		},
	);

export const useRenameScript = () =>
	useMutation(api.scripts.rename).withOptimisticUpdate(
		(store, { scriptId, title: raw }) => {
			const title = raw.trim() || "Untitled draft";
			const scripts = store.getQuery(api.scripts.list, {});
			store.setQuery(
				api.scripts.list,
				{},
				scripts?.map((one) => (one._id === scriptId ? { ...one, title } : one)),
			);
			const script = store.getQuery(api.scripts.get, { scriptId });
			if (script) {
				store.setQuery(api.scripts.get, { scriptId }, { ...script, title });
			}
		},
	);
