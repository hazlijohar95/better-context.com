import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import {
	formatDate,
	formatDay,
	sourcesFile,
} from "@better-context/backend/lib/cite";
import { MAX_QUOTE } from "@better-context/backend/lib/input";
import { locate } from "@better-context/backend/lib/locate";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Input, InputArea } from "@cloudflare/kumo/components/input";
import { Popover } from "@cloudflare/kumo/components/popover";
import {
	ArrowSquareOutIcon,
	ArrowsClockwiseIcon,
	DotsThreeIcon,
	DownloadSimpleIcon,
	PlusIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import documentScan from "wobli/icons/document-scan";
import { z } from "zod";
import { PageTitle } from "../components/page-title";
import { Picture } from "../components/picture";
import { QuoteItem } from "../components/quote";
import { Reader } from "../components/reader";
import {
	LoadingText,
	Page,
	Panel,
	ScreenTitle,
	Split,
	TopBar,
} from "../components/screen";
import { NEEDS_PLAN, useBlocked, useCanWork } from "../lib/access";
import { attempt, download, fileName, offerUndo, toasts } from "../lib/act";
import { FAILURES } from "../lib/failures";
import { useRemoveSource } from "../lib/optimistic";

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
			<>
				<TopBar>{null}</TopBar>
				<LoadingText label="Opening the page" />
			</>
		);
	}
	const shown = (copy as Id<"snapshots"> | undefined) ?? source.snapshotId;
	return (
		<>
			<PageTitle>{source.title ?? source.publisher}</PageTitle>
			<TopBar actions={<SourceMenu source={source} />}>
				<Link
					to="/"
					className="shrink-0 text-kumo-subtle hover:text-kumo-default max-sm:hidden"
				>
					Library
				</Link>
				<span aria-hidden="true" className="text-kumo-subtle max-sm:hidden">
					/
				</span>
				<ScreenTitle>{source.title ?? source.publisher}</ScreenTitle>
			</TopBar>
			{source.status === "ready" && shown ? (
				<Split panel={<About source={source} />}>
					<Reader
						key={shown}
						snapshotId={shown}
						newest={source.snapshotId}
						sourceId={source._id}
						quotes={source.quotes}
						focus={quote}
					/>
				</Split>
			) : (
				<Page>
					<div className="mx-auto max-w-3xl p-6">
						{source.status === "failed" ? (
							<Failed source={source} />
						) : (
							<Reading host={source.publisher} />
						)}
					</div>
				</Page>
			)}
		</>
	);
}

/** What was kept from the page, under what we know about it. */
function About({ source }: { source: Source }) {
	return (
		<Panel
			title="Quotes"
			status={
				source.quotes.length > 0 && (
					<span className="text-kumo-subtle tabular-nums">
						{source.quotes.length}
					</span>
				)
			}
		>
			<dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-y-1.5 border-b border-kumo-hairline px-4 py-3 text-sm [&_dt]:text-kumo-subtle">
				<dt>Publisher</dt>
				<dd className="truncate">{source.publisher}</dd>
				<dt>Date</dt>
				<dd>
					<DateEditor source={source} />
				</dd>
				{source.checkedAt && (
					<>
						<dt>Live page</dt>
						<dd>
							{source.unreachable ? "Didn’t open" : "Checked"}{" "}
							{formatDay(source.checkedAt)}
						</dd>
					</>
				)}
				{source.url && (
					<>
						<dt>Original</dt>
						<dd className="min-w-0">
							<a
								href={source.url}
								target="_blank"
								rel="noreferrer"
								className="flex items-center gap-1 text-kumo-link hover:underline"
							>
								<span className="truncate">
									{source.url.replace(/^https?:\/\/(www\.)?/, "")}
								</span>
								<ArrowSquareOutIcon className="shrink-0" />
							</a>
						</dd>
					</>
				)}
			</dl>
			{source.snapshotId && <TypeQuote snapshotId={source.snapshotId} />}
			<ul>
				{source.quotes.map((quote) => (
					<li
						key={quote._id}
						className="flex flex-col gap-1 border-b border-kumo-hairline px-4 py-3"
					>
						<QuoteItem quote={quote} />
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
					</li>
				))}
			</ul>
		</Panel>
	);
}

/** Saves a quote without a mouse. The words are looked for as they are typed. */
function TypeQuote({ snapshotId }: { snapshotId: Id<"snapshots"> }) {
	const [open, setOpen] = useState(false);
	const [words, setWords] = useState("");
	/** The form had the focus, so the button that replaces it takes it. */
	const [closed, setClosed] = useState(false);
	const [busy, setBusy] = useState(false);
	const canWork = useCanWork();
	const snapshot = useQuery(
		api.sources.snapshot,
		open ? { snapshotId } : "skip",
	);
	const save = useMutation(api.quotes.save);
	const span =
		snapshot && words.trim() ? locate(snapshot.text, words) : undefined;
	const problem =
		span === null
			? "Those exact words aren’t on this page."
			: span && span.end - span.start > MAX_QUOTE
				? `Too long. A quote holds ${MAX_QUOTE.toLocaleString("en")} characters.`
				: undefined;
	if (!open) {
		return (
			<div className="border-b border-kumo-hairline px-4 py-2">
				<Button
					size="sm"
					variant="ghost"
					icon={PlusIcon}
					autoFocus={closed}
					disabled={!canWork}
					title={canWork ? undefined : NEEDS_PLAN}
					onClick={() => setOpen(true)}
				>
					Type a quote
				</Button>
			</div>
		);
	}
	const close = () => {
		setWords("");
		setClosed(true);
		setOpen(false);
	};
	return (
		<form
			className="flex flex-col gap-2 border-b border-kumo-hairline px-4 py-3"
			onSubmit={async (event) => {
				event.preventDefault();
				if (!span || problem || busy) return;
				setBusy(true);
				const saved = await attempt(
					"The quote wasn’t saved",
					save({ snapshotId, start: span.start, end: span.end }),
				);
				setBusy(false);
				if (saved !== undefined) close();
			}}
		>
			<InputArea
				autoFocus
				aria-label="Words from this page"
				placeholder="Words from this page"
				className="w-full"
				autoResize
				minRows={2}
				value={words}
				aria-invalid={problem !== undefined}
				aria-describedby="typed-quote-note"
				onValueChange={setWords}
			/>
			<p id="typed-quote-note" role="status" className="text-sm">
				{problem ? (
					<span className="text-kumo-danger">{problem}</span>
				) : span ? (
					<span className="text-kumo-subtle">Found on the page.</span>
				) : null}
			</p>
			<div className="flex gap-2">
				<Button
					type="submit"
					size="sm"
					variant="primary"
					loading={busy}
					disabled={!span || problem !== undefined}
					title={problem ?? (span ? undefined : "Type the words first")}
				>
					Save quote
				</Button>
				<Button size="sm" onClick={close}>
					Cancel
				</Button>
			</div>
		</form>
	);
}

function SourceMenu({ source }: { source: Source }) {
	const sourceId = source._id;
	const blocked = useBlocked();
	const navigate = useNavigate();
	const checkNow = useMutation(api.recheck.now);
	const remove = useRemoveSource();
	const restore = useMutation(api.sources.restore);
	const name = source.title ?? source.publisher;
	return (
		<DropdownMenu>
			<DropdownMenu.Trigger
				render={
					<Button
						size="sm"
						variant="ghost"
						shape="square"
						icon={<DotsThreeIcon weight="bold" />}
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
						disabled={blocked !== null}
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
						{blocked ?? "Check the live page now"}
					</DropdownMenu.Item>
				)}
				<DropdownMenu.Item
					icon={TrashIcon}
					variant="danger"
					onClick={async () => {
						// Leave first: this screen can't show a page that is gone.
						await navigate({ to: "/" });
						const done = await attempt(
							"The page wasn’t removed",
							remove({ sourceId }),
						);
						if (done === undefined) return;
						offerUndo("Page and its quotes removed", () => {
							void attempt("The page wasn’t restored", restore({ sourceId }));
						});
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
	const [busy, setBusy] = useState(false);
	const save = async (date: { value: string; kind: typeof kind } | null) => {
		setBusy(true);
		const done = await attempt(
			"The date wasn’t saved",
			setDate({ sourceId: source._id, date }),
		);
		setBusy(false);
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
								<Button
									size="sm"
									variant="primary"
									type="submit"
									loading={busy}
								>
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
		<div className="flex flex-col items-center py-12 text-center" role="status">
			<Picture icon={documentScan} busy />
			<p className="text-kumo-subtle">
				Reading {host}. You can leave, it carries on.
			</p>
		</div>
	);
}

function Failed({ source }: { source: Source }) {
	const { title, description, retry } =
		FAILURES[source.failure ?? "unavailable"];
	const [text, setText] = useState("");
	const [busy, setBusy] = useState<"retry" | "paste" | null>(null);
	const blocked = useBlocked();
	const again = useMutation(api.sources.retry);
	const paste = useMutation(api.sources.savePasted);
	const sourceId = source._id;
	return (
		<div className="flex flex-col gap-6">
			<Banner
				variant="error"
				title={title}
				description={description}
				action={
					retry && (
						<Button
							size="sm"
							disabled={blocked !== null}
							title={blocked ?? undefined}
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
					description="Quotes from it are marked “Not matched”."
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
						disabled={text.trim() === "" || blocked !== null}
						title={
							blocked ?? (text.trim() ? undefined : "Paste the text first")
						}
						loading={busy === "paste"}
					>
						Use this text
					</Button>
					{blocked && <p className="text-sm text-kumo-subtle">{blocked}.</p>}
				</div>
			</form>
		</div>
	);
}
