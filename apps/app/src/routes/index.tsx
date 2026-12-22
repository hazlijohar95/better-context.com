import { api } from "@better-context/backend/api";
import { formatDate, formatDay } from "@better-context/backend/lib/cite";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";
import { Loader } from "@cloudflare/kumo/components/loader";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useDeferredValue, useState } from "react";
import { AddBox } from "../components/add-box";
import { PageTitle } from "../components/page-title";
import { QuoteCard } from "../components/quote-card";
import { FAILURES } from "../lib/failures";

export const Route = createFileRoute("/")({ component: Library });

type Source = FunctionReturnType<typeof api.sources.list>["page"][number];

function Library() {
	const [term, setTerm] = useState("");
	const search = useDeferredValue(term.trim());
	const sources = usePaginatedQuery(
		api.sources.list,
		{},
		{ initialNumItems: 20 },
	);
	const empty = sources.status === "Exhausted" && sources.results.length === 0;

	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-10">
			<PageTitle>Library</PageTitle>
			<AddBox first={empty} />
			{sources.status === "LoadingFirstPage" ? (
				<div className="grid place-items-center py-10">
					<Loader aria-label="Loading your Library" />
				</div>
			) : (
				!empty && (
					<section className="flex flex-col gap-6" aria-label="Library">
						<div className="flex items-center gap-3">
							<h1 className="text-lg font-semibold">Library</h1>
							<div className="relative ml-auto w-full max-w-60">
								<MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2 text-kumo-subtle" />
								<Input
									type="search"
									aria-label="Search your quotes"
									placeholder="Search your quotes"
									className="w-full pl-8"
									value={term}
									onChange={(event) => setTerm(event.target.value)}
								/>
							</div>
						</div>
						{search ? (
							<Results term={search} clear={() => setTerm("")} />
						) : (
							<>
								<ul className="flex flex-col gap-8">
									{sources.results.map((source) => (
										<SourceRow key={source._id} source={source} />
									))}
								</ul>
								{sources.status !== "Exhausted" && (
									<Button
										className="self-center"
										loading={sources.status === "LoadingMore"}
										onClick={() => sources.loadMore(20)}
									>
										Show more
									</Button>
								)}
							</>
						)}
					</section>
				)
			)}
		</div>
	);
}

function Results({ term, clear }: { term: string; clear: () => void }) {
	const found = useQuery(api.sources.search, { text: term });
	if (found === undefined) return <Loader aria-label="Searching" />;
	if (found.length === 0) {
		return (
			<p className="text-kumo-subtle" role="status">
				No quote has “{term}”.{" "}
				<button type="button" className="underline" onClick={clear}>
					Show everything
				</button>
			</p>
		);
	}
	return (
		<ul className="flex flex-col gap-4">
			{found.map((quote) => (
				<li key={quote._id}>
					<QuoteCard quote={quote} showSource />
				</li>
			))}
		</ul>
	);
}

function SourceRow({ source }: { source: Source }) {
	return (
		<li className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
				<Link
					to="/sources/$sourceId"
					params={{ sourceId: source._id }}
					className="min-w-0 truncate font-medium hover:underline"
				>
					{source.title ?? source.url ?? source.publisher}
				</Link>
				<span className="text-sm text-kumo-subtle">
					{source.title && `${source.publisher} · `}
					{source.date
						? formatDate(source.date)
						: `Saved ${formatDay(source.savedAt ?? source._creationTime)}`}
				</span>
				<Status source={source} />
			</div>
			{source.quotes.map((quote) => (
				<QuoteCard key={quote._id} quote={quote} />
			))}
			{source.status === "ready" && source.quotes.length === 0 && (
				<Link
					to="/sources/$sourceId"
					params={{ sourceId: source._id }}
					className="self-start text-sm text-kumo-subtle underline"
				>
					No quotes yet. Open it and select the words you want.
				</Link>
			)}
		</li>
	);
}

function Status({ source }: { source: Source }) {
	if (source.status === "reading") {
		return (
			<span className="flex items-center gap-1.5 text-sm text-kumo-subtle">
				<Loader size={14} /> Reading
			</span>
		);
	}
	if (source.status === "failed") {
		return (
			<Badge variant="error">
				{FAILURES[source.failure ?? "unavailable"].title}
			</Badge>
		);
	}
	return null;
}
