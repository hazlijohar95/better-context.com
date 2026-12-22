import { api } from "@better-context/backend/api";
import { formatDay, sourcesFile } from "@better-context/backend/lib/cite";
import type { ConvexReactClient } from "convex/react";
import type { PaginationResult } from "convex/server";

const AT_ONCE = 50;

async function every<T>(
	read: (cursor: string | null) => Promise<PaginationResult<T>>,
): Promise<T[]> {
	const all: T[] = [];
	let cursor: string | null = null;
	for (;;) {
		const { page, isDone, continueCursor }: PaginationResult<T> =
			await read(cursor);
		all.push(...page);
		if (isDone) return all;
		cursor = continueCursor;
	}
}

/** Every draft, then every page with its quotes, as one Markdown file. */
export async function everything(convex: ConvexReactClient): Promise<string> {
	const [drafts, sources] = await Promise.all([
		every((cursor) =>
			convex.query(api.account.drafts, {
				paginationOpts: { numItems: AT_ONCE, cursor },
			}),
		),
		every((cursor) =>
			convex.query(api.sources.list, {
				paginationOpts: { numItems: AT_ONCE, cursor },
			}),
		),
	]);
	const pages = sources.map(({ title, publisher, url }) =>
		[`- ${title ?? publisher}`, url].filter(Boolean).join(": "),
	);
	const quotes = sources.flatMap((source) =>
		source.quotes.map(({ cite }) => cite),
	);
	return [
		`# Better Context, ${formatDay(Date.now())}`,
		...drafts.map(
			({ title, body, updatedAt }) =>
				`# Draft: ${title}\n\nChanged ${formatDay(updatedAt)}\n\n${body}`,
		),
		`# Pages and files in your Library\n\n${pages.join("\n") || "None"}`,
		...(quotes.length > 0 ? [sourcesFile("your quotes", quotes)] : []),
	].join("\n\n");
}
