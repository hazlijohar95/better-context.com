import { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { Input } from "@cloudflare/kumo/components/input";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import {
	createFileRoute,
	Link,
	Navigate,
	useNavigate,
} from "@tanstack/react-router";
import { usePaginatedQuery, useQuery } from "convex/react";
import { useDeferredValue, useEffect, useState } from "react";
import ebookReader from "wobli/icons/ebook-reader";
import folderOrganize from "wobli/icons/folder-organize";
import noResults from "wobli/icons/no-results";
import { z } from "zod";
import { AddBox } from "../components/add-box";
import { LoadingRows } from "../components/data-table";
import { PageTitle } from "../components/page-title";
import { Picture } from "../components/picture";
import { QuoteCards } from "../components/quote";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { LoadingSheets } from "../components/sheets";
import { type Source, SourceCards } from "../components/source-cards";
import { NEEDS_PLAN, useAccess, useCanWork } from "../lib/access";
import { richText } from "../lib/paste";

export const Route = createFileRoute("/")({
	validateSearch: z.object({
		view: z.literal("quotes").optional().catch(undefined),
	}),
	component: Library,
});

const VIEWS = [
	{ value: "pages", label: "Pages" },
	{ value: "quotes", label: "Quotes" },
];

function Library() {
	const { view } = Route.useSearch();
	const navigate = useNavigate();
	const [term, setTerm] = useState("");
	const [draft, setDraft] = useState("");
	const [adding, setAdding] = useState(false);
	const search = useDeferredValue(term.trim());
	const sources = usePaginatedQuery(
		api.sources.list,
		{},
		{ initialNumItems: 50 },
	);
	const empty = sources.status === "Exhausted" && sources.results.length === 0;
	const scripts = useQuery(api.scripts.list);
	const { free } = useAccess();
	const canWork = useCanWork();

	const more =
		sources.status === "CanLoadMore" || sources.status === "LoadingMore";

	// Pasting onto the Library is adding to it. The box opens to show what came in.
	useEffect(() => {
		if (empty) return;
		const paste = (event: ClipboardEvent) => {
			const { target } = event;
			if (
				target instanceof Element &&
				target.closest("input, textarea, [role=dialog]")
			) {
				return;
			}
			const text =
				richText(event.clipboardData) ??
				event.clipboardData?.getData("text/plain").trim();
			if (!text) return;
			setDraft(text);
			setAdding(true);
		};
		document.addEventListener("paste", paste);
		return () => document.removeEventListener("paste", paste);
	}, [empty]);

	const loading =
		scripts === undefined || sources.status === "LoadingFirstPage";
	if (!loading && empty && scripts.length === 0) {
		return <Navigate to="/scripts" replace />;
	}
	// Someone new shouldn't see a Library come and go before their first screen.
	if (loading && free?.scriptId === null) {
		return (
			<Page>
				<LoadingRows label="Loading" />
			</Page>
		);
	}

	return (
		<>
			<PageTitle>Library</PageTitle>
			<TopBar
				actions={
					!empty && (
						<Add
							open={adding}
							setOpen={setAdding}
							draft={draft}
							setDraft={setDraft}
						/>
					)
				}
			>
				<ScreenTitle>Library</ScreenTitle>
			</TopBar>
			{empty ? (
				<Page>
					<div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16">
						<div className="flex flex-col gap-1">
							<Picture icon={folderOrganize} />
							<h2 className="text-lg font-semibold">Nothing saved yet</h2>
							<p className="text-kumo-subtle">
								Your Library holds pages and PDFs you trust, word for word. Your
								drafts are checked against them first, and the pages you quote
								are read again every week.
							</p>
						</div>
						{canWork ? (
							<AddBox raw={draft} setRaw={setDraft} />
						) : (
							<p>
								Saving pages comes with a{" "}
								<Link to="/settings" className="text-kumo-link underline">
									subscription
								</Link>
								.{" "}
								<Link to="/scripts" className="text-kumo-link underline">
									Go to your drafts
								</Link>
							</p>
						)}
					</div>
				</Page>
			) : (
				<Page>
					<div className="draft-glow flex min-h-full flex-col items-center gap-8 px-4 pt-12 pb-16 @3xl:pt-20">
						<h2 className="text-center text-4xl font-semibold tracking-tight text-balance @3xl:text-5xl @3xl:tracking-[-0.035em]">
							Everything you trust
						</h2>
						<div className="relative w-full max-w-2xl">
							<MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-6 z-10 size-5 -translate-y-1/2 text-kumo-subtle" />
							<Input
								type="search"
								aria-label="Search your quotes"
								placeholder="Search your quotes"
								className="h-16 w-full rounded-full bg-kumo-base pr-6 pl-14 text-lg shadow-xl ring-navy/5 shadow-navy/10"
								value={term}
								onChange={(event) => setTerm(event.target.value)}
							/>
						</div>
						<Tabs
							className="shrink-0"
							tabs={VIEWS}
							value={search ? "quotes" : (view ?? "pages")}
							onValueChange={(next) => {
								setTerm("");
								void navigate({
									to: "/",
									search: next === "quotes" ? { view: "quotes" } : {},
								});
							}}
						/>
						{search ? (
							<Results term={search} clear={() => setTerm("")} />
						) : sources.status === "LoadingFirstPage" ? (
							<LoadingSheets label="Loading your Library" />
						) : view === "quotes" ? (
							<AllQuotes sources={sources.results} more={more} />
						) : (
							<SourceCards sources={sources.results} />
						)}
						{!search && more && (
							<Button
								className="rounded-full px-5"
								loading={sources.status === "LoadingMore"}
								onClick={() => sources.loadMore(50)}
							>
								Show more
							</Button>
						)}
					</div>
				</Page>
			)}
		</>
	);
}

function Add({
	open,
	setOpen,
	draft,
	setDraft,
}: {
	open: boolean;
	setOpen: (open: boolean) => void;
	draft: string;
	setDraft: (draft: string) => void;
}) {
	const canWork = useCanWork();
	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger
				render={
					<Button
						size="sm"
						variant="primary"
						icon={PlusIcon}
						disabled={!canWork}
						title={canWork ? undefined : NEEDS_PLAN}
					>
						Add
					</Button>
				}
			/>
			<Dialog size="lg" className="p-5">
				<Dialog.Title className="text-base font-semibold">
					Add a draft, a page or a PDF
				</Dialog.Title>
				<Dialog.Description className="mt-1 mb-4 text-sm text-kumo-subtle">
					A draft is checked line by line. A page or PDF is kept word for word,
					and drafts are checked against it first.
				</Dialog.Description>
				<AddBox raw={draft} setRaw={setDraft} added={() => setOpen(false)} />
			</Dialog>
		</Dialog.Root>
	);
}

/** As many as `sources.search` returns. */
const SEARCH_LIMIT = 30;

function Results({ term, clear }: { term: string; clear: () => void }) {
	const found = useQuery(api.sources.search, { text: term });
	if (found === undefined) {
		return <LoadingSheets label="Searching" />;
	}
	if (found.length === 0) {
		return (
			<div className="flex flex-col items-center px-4 py-12 text-center">
				<Picture icon={noResults} />
				<p className="text-kumo-subtle" role="status">
					No quote has “{term}”.{" "}
					<button type="button" className="underline" onClick={clear}>
						Show everything
					</button>
				</p>
			</div>
		);
	}
	return (
		<>
			<QuoteCards quotes={found} />
			{found.length >= SEARCH_LIMIT && (
				<p className="p-4 text-center text-sm text-kumo-subtle">
					These are the {SEARCH_LIMIT} best matches. Add a word to narrow it
					down.
				</p>
			)}
		</>
	);
}

function AllQuotes({
	sources,
	more,
}: {
	sources: readonly Source[];
	/** Older pages haven't been loaded yet, so this isn't everything. */
	more: boolean;
}) {
	const quotes = sources.flatMap((source) => source.quotes);
	if (quotes.length > 0) return <QuoteCards quotes={quotes} />;
	return (
		<div className="flex flex-col items-center px-4 py-12 text-center">
			<Picture icon={ebookReader} />
			<p className="text-kumo-subtle">
				{more
					? `No quotes in your ${sources.length} newest pages.`
					: "No quotes yet. Open a page and select the words you want."}{" "}
				{!more && (
					<Link to="/" className="text-kumo-link underline">
						See your pages
					</Link>
				)}
			</p>
		</div>
	);
}
