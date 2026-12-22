import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import {
	formatDate,
	formatDay,
	sourcesFile,
} from "@better-context/backend/lib/cite";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Input, InputArea } from "@cloudflare/kumo/components/input";
import { Loader } from "@cloudflare/kumo/components/loader";
import { Popover } from "@cloudflare/kumo/components/popover";
import {
	ArrowSquareOutIcon,
	ArrowsClockwiseIcon,
	DotsThreeIcon,
	DownloadSimpleIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { z } from "zod";
import { PageTitle } from "../components/page-title";
import { QuoteCard } from "../components/quote-card";
import { Reader } from "../components/reader";
import { NEEDS_PLAN, useCanWork } from "../lib/access";
import { attempt, download, fileName, offerUndo, toasts } from "../lib/act";
import { FAILURES } from "../lib/failures";

export const Route = createFileRoute("/sources/$sourceId")({
	validateSearch: z.object({
		/** An older copy of the page. */
		copy: z.string().optional().catch(undefined),
		/** The quote to bring into view. */
		quote: z.string().optional().catch(undefined),
	}),
	component: SourcePage,
});

type Source = FunctionReturnType<typeof api.sources.get>;

function SourcePage() {
	const sourceId = Route.useParams().sourceId as Id<"sources">;
	const { copy, quote } = Route.useSearch();
	const source = useQuery(api.sources.get, { sourceId });
	if (source === undefined) {
		return (
			<div className="grid place-items-center py-24">
				<Loader aria-label="Opening the page" />
			</div>
		);
	}
	const shown = (copy as Id<"snapshots"> | undefined) ?? source.snapshotId;
	return (
		<div className="flex flex-col gap-8">
			<PageTitle>{source.title ?? source.publisher}</PageTitle>
			<Header source={source} />
			{source.status === "reading" && <Reading host={source.publisher} />}
			{source.status === "failed" && <Failed source={source} />}
			{source.status === "ready" && shown && (
				<div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
					<Reader
						key={shown}
						snapshotId={shown}
						newest={source.snapshotId}
						sourceId={source._id}
						quotes={source.quotes}
						focus={quote}
					/>
					<Quotes source={source} />
				</div>
			)}
		</div>
	);
}

function Header({ source }: { source: Source }) {
	return (
		<header className="flex items-start gap-4">
			<div className="flex min-w-0 flex-1 flex-col gap-2">
				<h1 className="max-w-[40ch] text-2xl font-semibold tracking-tight text-balance">
					{source.title ?? source.publisher}
				</h1>
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-kumo-subtle">
					{source.title && <span>{source.publisher}</span>}
					{source.status === "ready" && <DateEditor source={source} />}
					{source.checkedAt && !source.unreachable && (
						<span>Last checked {formatDay(source.checkedAt)}</span>
					)}
					{source.unreachable && source.checkedAt && (
						<span>Couldn’t open it on {formatDay(source.checkedAt)}</span>
					)}
					{source.url && (
						<a
							href={source.url}
							target="_blank"
							rel="noreferrer"
							className="inline-flex items-center gap-1 underline"
						>
							Original <ArrowSquareOutIcon />
						</a>
					)}
				</div>
			</div>
			<SourceMenu source={source} />
		</header>
	);
}

function SourceMenu({ source }: { source: Source }) {
	const sourceId = source._id;
	const canWork = useCanWork();
	const navigate = useNavigate();
	const checkNow = useMutation(api.recheck.now);
	const remove = useMutation(api.sources.remove);
	const restore = useMutation(api.sources.restore);
	const name = source.title ?? source.publisher;
	return (
		<DropdownMenu>
			<DropdownMenu.Trigger
				render={
					<Button
						shape="square"
						icon={DotsThreeIcon}
						aria-label="More for this page"
					/>
				}
			/>
			<DropdownMenu.Content>
				{source.quotes.length > 0 && (
					<DropdownMenu.Item
						icon={DownloadSimpleIcon}
						onClick={() =>
							download(
								fileName(name, "md"),
								new Blob(
									[
										sourcesFile(
											name,
											source.quotes.map((q) => q.cite),
										),
									],
									{ type: "text/markdown" },
								),
							)
						}
					>
						Download quotes (.md)
					</DropdownMenu.Item>
				)}
				{source.origin === "web" && source.status === "ready" && (
					<DropdownMenu.Item
						icon={ArrowsClockwiseIcon}
						disabled={!canWork}
						onClick={async () => {
							const started = await attempt(
								"The check didn’t start",
								checkNow({ sourceId }),
							);
							if (started === undefined) return;
							toasts.add({
								title: "Reading the page again",
								description:
									"If your quotes are no longer on it, they’ll say so.",
							});
						}}
					>
						Check the live page now
					</DropdownMenu.Item>
				)}
				<DropdownMenu.Item
					icon={TrashIcon}
					variant="danger"
					onClick={async () => {
						const done = await attempt(
							"The page wasn’t removed",
							remove({ sourceId }),
						);
						if (done === undefined) return;
						offerUndo("Page and its quotes removed", () => {
							void attempt("The page wasn’t restored", restore({ sourceId }));
						});
						await navigate({ to: "/" });
					}}
				>
					Remove
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu>
	);
}

/** The date, and a way to add one the page didn't state. */
function DateEditor({ source }: { source: Source }) {
	const [open, setOpen] = useState(false);
	const [value, setValue] = useState(source.date?.value ?? "");
	const [kind, setKind] = useState(source.date?.kind ?? "published");
	const setDate = useMutation(api.sources.setDate);
	const save = async (date: { value: string; kind: typeof kind } | null) => {
		const done = await attempt(
			"The date wasn’t saved",
			setDate({ sourceId: source._id, date }),
		);
		if (done !== undefined) setOpen(false);
	};
	return (
		<Popover.Root open={open} onOpenChange={setOpen}>
			<Popover.Trigger
				render={
					<button type="button" className="underline decoration-dotted">
						{source.date
							? `${formatDate(source.date)}${source.date.from === "you" ? " (set by you)" : ""}`
							: "No date found. Add one"}
					</button>
				}
			/>
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup className="w-72">
						<Popover.Title>Date of this page</Popover.Title>
						<form
							className="mt-3 flex flex-col gap-3"
							onSubmit={(event) => {
								event.preventDefault();
								void save({ value, kind });
							}}
						>
							<Input
								type="date"
								label="Date"
								required
								value={value}
								onChange={(event) => setValue(event.target.value)}
							/>
							<fieldset className="flex gap-4 text-sm">
								<legend className="sr-only">What the date means</legend>
								{(["published", "effective"] as const).map((option) => (
									<label key={option} className="flex items-center gap-1.5">
										<input
											type="radio"
											name="kind"
											checked={kind === option}
											onChange={() => setKind(option)}
										/>
										{option === "published" ? "Published" : "Took effect"}
									</label>
								))}
							</fieldset>
							<div className="flex gap-2">
								<Button size="sm" variant="primary" type="submit">
									Save date
								</Button>
								{source.date && (
									<Button size="sm" variant="ghost" onClick={() => save(null)}>
										Remove
									</Button>
								)}
							</div>
						</form>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

function Reading({ host }: { host: string }) {
	return (
		<div className="flex max-w-[68ch] flex-col gap-6" role="status">
			<p className="flex items-center gap-2 text-kumo-subtle">
				<Loader size={16} /> Reading {host}. This takes a few seconds.
			</p>
			<div aria-hidden="true" className="flex animate-pulse flex-col gap-3">
				{["w-full", "w-11/12", "w-full", "w-4/5", "w-full", "w-2/3"].map(
					(width, index) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
							key={index}
							className={`h-3 rounded-full bg-kumo-tint ${width}`}
						/>
					),
				)}
			</div>
		</div>
	);
}

function Failed({ source }: { source: Source }) {
	const { title, description, retry } =
		FAILURES[source.failure ?? "unavailable"];
	const [text, setText] = useState("");
	const [busy, setBusy] = useState<"retry" | "paste" | null>(null);
	const canWork = useCanWork();
	const again = useMutation(api.sources.retry);
	const paste = useMutation(api.sources.savePasted);
	const sourceId = source._id;
	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<Banner
				variant="error"
				title={title}
				description={description}
				action={
					retry && (
						<Button
							size="sm"
							disabled={!canWork}
							loading={busy === "retry"}
							onClick={async () => {
								setBusy("retry");
								await attempt("We couldn’t try again", again({ sourceId }));
								setBusy(null);
							}}
						>
							Try again
						</Button>
					)
				}
			/>
			<form
				className="flex flex-col gap-3"
				onSubmit={async (event) => {
					event.preventDefault();
					setBusy("paste");
					await attempt("The text wasn’t saved", paste({ sourceId, text }));
					setBusy(null);
				}}
			>
				<InputArea
					label="Paste the text"
					description="Quotes from it are marked “Not matched to the live page”."
					className="w-full"
					autoResize
					minRows={6}
					maxRows={18}
					value={text}
					onValueChange={setText}
				/>
				<div className="flex items-center gap-3">
					<Button
						type="submit"
						variant="primary"
						disabled={text.trim() === "" || !canWork}
						loading={busy === "paste"}
					>
						Use this text
					</Button>
					{!canWork && (
						<p className="text-sm text-kumo-subtle">{NEEDS_PLAN}.</p>
					)}
				</div>
			</form>
		</div>
	);
}

function Quotes({ source }: { source: Source }) {
	return (
		<aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:p-px lg:pr-2 lg:[scrollbar-width:thin]">
			<h2 className="font-semibold">
				{source.quotes.length === 0
					? "Quotes"
					: `Quotes (${source.quotes.length})`}
			</h2>
			{source.quotes.length === 0 && (
				<p className="text-sm text-kumo-subtle">
					Select words on the page to save them with their source and date.
				</p>
			)}
			{source.quotes.map((quote) => (
				<div key={quote._id} className="flex flex-col gap-1.5">
					<QuoteCard quote={quote} />
					{quote.snapshotId !== source.snapshotId && (
						<Link
							to="/sources/$sourceId"
							params={{ sourceId: source._id }}
							search={{ copy: quote.snapshotId, quote: quote._id }}
							className="text-sm text-kumo-subtle underline"
						>
							See the copy from {formatDay(quote.cite.retrievedAt)}
						</Link>
					)}
				</div>
			))}
		</aside>
	);
}
