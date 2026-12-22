import { api } from "@better-context/backend/api";
import { formatDate, formatDay } from "@better-context/backend/lib/cite";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { Input } from "@cloudflare/kumo/components/input";
import { Loader } from "@cloudflare/kumo/components/loader";
import { Table } from "@cloudflare/kumo/components/table";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import {
	createFileRoute,
	Link,
	Navigate,
	useNavigate,
} from "@tanstack/react-router";
import { usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useDeferredValue, useEffect, useState } from "react";
import ebookReader from "wobli/icons/ebook-reader";
import folderOrganize from "wobli/icons/folder-organize";
import noResults from "wobli/icons/no-results";
import { z } from "zod";
import { AddBox } from "../components/add-box";
import { DataTable, LoadingRows, OpenRow } from "../components/data-table";
import { PageTitle } from "../components/page-title";
import { Picture } from "../components/picture";
import { QuoteTable } from "../components/quote";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { NEEDS_PLAN, useAccess, useCanWork } from "../lib/access";
import { FAILURES } from "../lib/failures";
import { richText } from "../lib/paste";

export const Route = createFileRoute("/")({
	validateSearch: z.object({
		view: z.literal("quotes").optional().catch(undefined),
	}),
	component: Library,
});

type Source = FunctionReturnType<typeof api.sources.list>["page"][number];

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
				<>
					<div className="flex h-12 pointer-coarse:h-14 shrink-0 items-center justify-between gap-3 border-b border-kumo-hairline px-4">
						<Tabs
							size="sm"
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
						<div className="relative w-full max-w-64">
							<MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2 text-kumo-subtle" />
							<Input
								type="search"
								size="sm"
								aria-label="Search your quotes"
								placeholder="Search your quotes"
								className="w-full pl-8"
								value={term}
								onChange={(event) => setTerm(event.target.value)}
							/>
						</div>
					</div>
					<Page>
						{search ? (
							<Results term={search} clear={() => setTerm("")} />
						) : sources.status === "LoadingFirstPage" ? (
							<LoadingRows label="Loading your Library" />
						) : view === "quotes" ? (
							<AllQuotes sources={sources.results} more={more} />
						) : (
							<Pages sources={sources.results} />
						)}
						{!search && more && (
							<div className="flex justify-center p-4">
								<Button
									loading={sources.status === "LoadingMore"}
									onClick={() => sources.loadMore(50)}
								>
									Show more
								</Button>
							</div>
						)}
					</Page>
				</>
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
		return <LoadingRows label="Searching" />;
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
			<QuoteTable quotes={found} />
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
	if (quotes.length > 0) return <QuoteTable quotes={quotes} />;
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

function Pages({ sources }: { sources: readonly Source[] }) {
	const navigate = useNavigate();
	return (
		<DataTable
			head={
				<>
					<Table.Head>Page</Table.Head>
					<Table.Head className="hidden w-48 @4xl:table-cell">
						Publisher
					</Table.Head>
					<Table.Head className="hidden w-44 @4xl:table-cell">Date</Table.Head>
					<Table.Head className="w-20 text-right">Quotes</Table.Head>
					<Table.Head className="hidden w-52 @4xl:table-cell">
						Live page
					</Table.Head>
				</>
			}
		>
			{sources.map((source) => {
				const to = {
					to: "/sources/$sourceId",
					params: { sourceId: source._id },
				} as const;
				return (
					<OpenRow key={source._id} open={() => navigate(to)}>
						<Table.Cell>
							<Link {...to} className="block truncate hover:underline">
								{source.title ?? source.url ?? source.publisher}
							</Link>
							<div className="mt-0.5 flex items-center gap-2 text-sm text-kumo-subtle @4xl:hidden">
								<span className="truncate">{source.publisher}</span>
								<span className="shrink-0">
									<LivePage source={source} />
								</span>
							</div>
						</Table.Cell>
						<Table.Cell className="hidden truncate @4xl:table-cell">
							{source.publisher}
						</Table.Cell>
						<Table.Cell className="hidden truncate text-kumo-subtle @4xl:table-cell">
							{source.date
								? formatDate(source.date)
								: source.status === "ready" && "No date found"}
						</Table.Cell>
						<Table.Cell className="text-right tabular-nums">
							{source.quotes.length}
						</Table.Cell>
						<Table.Cell className="hidden truncate text-kumo-subtle @4xl:table-cell">
							<LivePage source={source} />
						</Table.Cell>
					</OpenRow>
				);
			})}
		</DataTable>
	);
}

/** What we last saw at the page's address. Only a problem gets a badge. */
function LivePage({ source }: { source: Source }) {
	if (source.status === "reading") {
		return (
			<span className="flex items-center gap-1.5">
				<Loader size={14} /> Reading
			</span>
		);
	}
	if (source.status === "failed") {
		return (
			<Badge variant="error">
				{FAILURES[source.failure ?? "unavailable"].short}
			</Badge>
		);
	}
	if (source.origin === "pasted") return "Pasted text";
	if (source.origin === "file") return "Your file";
	const gone = source.quotes.filter((q) => q.goneSince !== undefined).length;
	if (gone > 0) {
		return (
			<Badge variant="warning">
				{gone} {gone === 1 ? "quote" : "quotes"} gone
			</Badge>
		);
	}
	if (!source.checkedAt) return "Not checked again yet";
	return source.unreachable
		? `Didn’t open ${formatDay(source.checkedAt)}`
		: `Checked ${formatDay(source.checkedAt)}`;
}
