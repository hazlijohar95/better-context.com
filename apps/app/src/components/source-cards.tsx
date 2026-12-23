import type { api } from "@better-context/backend/api";
import { formatDate } from "@better-context/backend/lib/cite";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Loader } from "@cloudflare/kumo/components/loader";
import { QuotesIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { FAILURES } from "../lib/failures";
import { onDay } from "../lib/sheet";
import { LIFTS, SHEETS } from "./sheets";
import { SiteMark } from "./site-mark";

export type Source = FunctionReturnType<
	typeof api.sources.list
>["page"][number];

/** The saved pages, each with whose it is and the first words kept from it. */
export function SourceCards({ sources }: { sources: readonly Source[] }) {
	return (
		<ul className={SHEETS}>
			{sources.map((source) => (
				<li key={source._id} className="min-w-0">
					<SourceCard source={source} />
				</li>
			))}
		</ul>
	);
}

function SourceCard({ source }: { source: Source }) {
	const { title, url, publisher, date, origin, quotes } = source;
	const [first] = quotes;
	return (
		<Link
			to="/sources/$sourceId"
			params={{ sourceId: source._id }}
			className={`${LIFTS} flex min-h-48 w-full @xl:h-72 flex-col gap-3 rounded-[28px]! bg-kumo-base p-6 shadow-md shadow-navy/5 ring ring-navy/5`}
		>
			<span className="flex shrink-0 items-center gap-3 text-sm">
				<SiteMark url={url} file={origin === "file"} publisher={publisher} />
				<span className="flex min-w-0 flex-col">
					<span className="truncate font-medium">{publisher}</span>
					{date && (
						<span className="truncate text-kumo-subtle">
							{formatDate(date)}
						</span>
					)}
				</span>
			</span>
			<span className="line-clamp-2 shrink-0 text-lg leading-snug font-semibold tracking-tight break-words text-balance">
				{title ?? url ?? publisher}
			</span>
			{first && (
				<span className="line-clamp-3 font-serif leading-relaxed text-pretty text-kumo-subtle">
					“{first.cite.text}”
				</span>
			)}
			<span className="mt-auto flex shrink-0 items-center justify-between gap-3 text-sm text-kumo-subtle">
				<span className="flex items-center gap-1.5 tabular-nums">
					<QuotesIcon aria-hidden="true" className="text-base" />
					{quotes.length === 0
						? "No quotes yet"
						: `${quotes.length} ${quotes.length === 1 ? "quote" : "quotes"}`}
				</span>
				<LivePage source={source} />
			</span>
		</Link>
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
	if (gone > 0) return <Badge variant="warning">{gone} gone</Badge>;
	if (!source.checkedAt) return null;
	return source.unreachable
		? `Didn’t open ${onDay(source.checkedAt)}`
		: `Checked ${onDay(source.checkedAt)}`;
}
