import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { parseLink } from "@better-context/backend/lib/input";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { NotHere } from "../components/not-here";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { useBlocked } from "../lib/access";
import { attempt, toasts } from "../lib/act";

/**
 * Where the browser extension sends a page and the words selected on it. They
 * travel after the `#`, which browsers don't send to any server. Nothing is
 * saved until the button is pressed: any website can link here.
 */
export const Route = createFileRoute("/save")({ component: SavePage });

function SavePage() {
	const [sent] = useState(() => {
		const params = new URLSearchParams(window.location.hash.slice(1));
		return {
			link: parseLink(params.get("url") ?? ""),
			words: (params.get("text") ?? "").trim(),
		};
	});
	const [sourceId, setSourceId] = useState<Id<"sources"> | null>(null);
	const [busy, setBusy] = useState(false);
	const blocked = useBlocked();
	const save = useMutation(api.sources.save);
	const { link, words } = sent;

	if (link.kind !== "link") {
		return (
			<NotHere
				title="Nothing to save"
				description="Select words on a page, right-click and choose Save quote."
			/>
		);
	}
	if (sourceId) return <Placing sourceId={sourceId} words={words} />;
	return (
		<>
			<PageTitle>Save</PageTitle>
			<TopBar>
				<ScreenTitle>
					{words ? "Save this quote" : "Save this page"}
				</ScreenTitle>
			</TopBar>
			<Page>
				<form
					className="flex max-w-2xl flex-col gap-4 p-6"
					onSubmit={async (event) => {
						event.preventDefault();
						setBusy(true);
						const saved = await attempt(
							"It wasn’t saved",
							save({ url: link.url, ...(words ? { words } : {}) }),
						);
						setBusy(false);
						if (saved) setSourceId(saved.sourceId);
					}}
				>
					{words && (
						<blockquote className="max-h-60 overflow-y-auto border-l-2 border-kumo-line pl-3 whitespace-pre-line">
							“{words}”
						</blockquote>
					)}
					<p className="truncate text-sm text-kumo-subtle">{link.url}</p>
					<div className="flex items-center gap-3">
						<Button
							type="submit"
							variant="primary"
							autoFocus
							disabled={blocked !== null}
							title={blocked ?? undefined}
							loading={busy}
						>
							Save
						</Button>
						{blocked && <p className="text-sm text-kumo-subtle">{blocked}.</p>}
					</div>
				</form>
			</Page>
		</>
	);
}

/** Waits for the page to be read, then looks for the words in it. */
function Placing({
	sourceId,
	words,
}: {
	sourceId: Id<"sources">;
	words: string;
}) {
	const source = useQuery(api.sources.get, { sourceId });
	const saveWords = useMutation(api.quotes.saveWords);
	const navigate = useNavigate();
	const placing = useRef(false);
	const status = source?.status;

	useEffect(() => {
		if (!status || status === "reading" || placing.current) return;
		placing.current = true;
		void (async () => {
			let quote: string | undefined;
			if (status === "ready" && words) {
				const id = await attempt(
					"The quote wasn’t saved",
					saveWords({ sourceId, words }),
				);
				if (id) quote = id;
				else if (id === null) {
					toasts.add({
						variant: "warning",
						title: "Those exact words aren’t in our copy",
						description:
							"The page may show different text when you’re signed in. Select the words here instead.",
						timeout: 12_000,
					});
				}
			}
			await navigate({
				to: "/sources/$sourceId",
				params: { sourceId },
				search: quote ? { quote } : {},
				replace: true,
			});
		})();
	}, [status, words, sourceId, saveWords, navigate]);

	return (
		<>
			<TopBar>
				<ScreenTitle>Save</ScreenTitle>
			</TopBar>
			<p className="flex items-center gap-2 p-6 text-kumo-subtle" role="status">
				<Loader size={16} />
				{status === "ready"
					? "Matching your words to the page"
					: words
						? "Reading the page. Keep this open until your quote is saved."
						: "Reading the page"}
			</p>
		</>
	);
}
