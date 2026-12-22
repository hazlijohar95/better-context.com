import { api } from "@better-context/backend/api";
import { citation, formatDay, when } from "@better-context/backend/lib/cite";
import type { QuoteView } from "@better-context/backend/lib/views";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { InputArea } from "@cloudflare/kumo/components/input";
import { Table } from "@cloudflare/kumo/components/table";
import { Tooltip } from "@cloudflare/kumo/components/tooltip";
import {
	CheckIcon,
	CopyIcon,
	DotsThreeIcon,
	FilmStripIcon,
	ImageIcon,
	NotePencilIcon,
	TrashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type ReactNode, useState } from "react";
import { useIsExample } from "../lib/access";
import { attempt, copy, offerUndo } from "../lib/act";
import { useRemoveQuote, useSetCaveat } from "../lib/optimistic";
import { compare } from "../lib/words";
import { CardMaker } from "./card-maker";
import { ClipMaker } from "./clip-maker";
import { DataTable, OpenRow } from "./data-table";
import { Marked } from "./rewrite";

/** A quote beside its page, with what must stay with it: date and caveat. */
export function QuoteItem({ quote }: { quote: QuoteView }) {
	const { cite } = quote;
	return (
		<article className="flex flex-col gap-2">
			<blockquote className="border-l-2 border-kumo-line pl-3 whitespace-pre-line">
				“{cite.text}”
			</blockquote>
			<Caveat quote={quote} />
			<footer className="flex min-h-7 flex-wrap items-center gap-x-2 text-sm text-kumo-subtle">
				<span>{when(cite)}</span>
				<Standing quote={quote} />
				<div className="ml-auto flex items-center">
					<QuoteActions quote={quote} />
				</div>
			</footer>
		</article>
	);
}

/**
 * A quote as the proof for a verdict. The words come first and look like words
 * from somewhere else; where they are from follows.
 */
export function Proof({
	quote,
	label,
	lead = false,
	corrects,
	action,
}: {
	quote: QuoteView;
	/** What the quote does for the claim. */
	label?: string | undefined;
	/** The one that decides it. */
	lead?: boolean;
	/** What the draft says instead of its words. Where they differ is marked. */
	corrects?: string | undefined;
	/** What can be done with it. Without one it is only shown. */
	action?: ReactNode;
}) {
	const { cite } = quote;
	const host = cite.url && new URL(cite.url).hostname.replace(/^www\./, "");
	const marks =
		corrects === undefined ? undefined : compare(corrects, cite.text)?.to;
	return (
		<figure className="flex flex-col gap-2">
			{label && <p className="text-sm text-kumo-subtle">{label}</p>}
			<blockquote
				className={`font-serif whitespace-pre-line text-pretty ${lead ? "text-xl leading-normal" : "text-base leading-relaxed"}`}
			>
				“{marks ? <Marked pieces={marks} as="ins" /> : cite.text}”
			</blockquote>
			{/* A check's own caveat is the reason, which is already above. */}
			{quote.caveat?.from !== "check" && <Caveat quote={quote} />}
			<figcaption className="flex flex-col gap-1 text-sm text-kumo-subtle">
				<div className="flex flex-wrap items-center gap-x-1.5">
					<SourceLink quote={quote} className="font-semibold text-kumo-default">
						{cite.publisher}
					</SourceLink>
					{host && host !== cite.publisher && <span>{host} ·</span>}
					<span>{when(cite)}</span>
				</div>
				<div
					className={`flex flex-wrap items-center gap-x-1 ${corrects === undefined ? "min-h-7" : ""}`}
				>
					<span className="mr-auto">
						{/* "Exact match" would seem to be about the line it corrects. */}
						<Standing quote={quote} onlyProblems={corrects !== undefined} />
					</span>
					{action && <QuoteActions quote={quote} action={action} />}
				</div>
			</figcaption>
		</figure>
	);
}

/** Many quotes at once, for finding the one you need. */
export function QuoteTable({ quotes }: { quotes: readonly QuoteView[] }) {
	const navigate = useNavigate();
	return (
		<DataTable
			head={
				<>
					<Table.Head>Quote</Table.Head>
					<Table.Head className="hidden w-44 @4xl:table-cell">
						Source
					</Table.Head>
					<Table.Head className="hidden w-44 @4xl:table-cell">Date</Table.Head>
					<Table.Head className="hidden w-44 @4xl:table-cell">
						Live page
					</Table.Head>
					<Table.Head className="w-36">
						<span className="sr-only">Actions</span>
					</Table.Head>
				</>
			}
		>
			{quotes.map((quote) => (
				<OpenRow
					key={quote._id}
					open={() => navigate({ to: "/sources/$sourceId", ...place(quote) })}
				>
					<Table.Cell>
						<SourceLink quote={quote} className="line-clamp-2">
							{quote.cite.text}
						</SourceLink>
						<Caveat quote={quote} />
						<div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-kumo-subtle @4xl:hidden">
							<span>
								{quote.cite.publisher} · {when(quote.cite)}
							</span>
							<Standing quote={quote} />
						</div>
					</Table.Cell>
					<Table.Cell className="hidden truncate @4xl:table-cell">
						{quote.cite.publisher}
					</Table.Cell>
					<Table.Cell className="hidden truncate text-kumo-subtle @4xl:table-cell">
						{quote.cite.date ? when(quote.cite) : "No date found"}
					</Table.Cell>
					<Table.Cell className="hidden @4xl:table-cell">
						<Standing quote={quote} />
					</Table.Cell>
					<Table.Cell>
						<div className="flex justify-end">
							<QuoteActions quote={quote} />
						</div>
					</Table.Cell>
				</OpenRow>
			))}
		</DataTable>
	);
}

/** Where a quote is: its page, the copy it came from, and its place in it. */
const place = (quote: QuoteView) => ({
	params: { sourceId: quote.sourceId },
	search: { copy: quote.snapshotId, quote: quote._id },
});

function SourceLink({
	quote,
	className,
	children,
}: {
	quote: QuoteView;
	className: string;
	children: string;
}) {
	// The example's pages have no copy in the app, but they are on the web.
	if (useIsExample()) {
		return (
			<a
				href={quote.cite.url}
				target="_blank"
				rel="noreferrer"
				className={`min-w-0 hover:underline ${className}`}
			>
				{children}
			</a>
		);
	}
	return (
		<Link
			to="/sources/$sourceId"
			{...place(quote)}
			className={`min-w-0 hover:underline ${className}`}
		>
			{children}
		</Link>
	);
}

function Caveat({ quote: { caveat } }: { quote: QuoteView }) {
	if (!caveat) return null;
	return (
		<p className="flex gap-1.5 text-sm">
			<WarningCircleIcon
				className="mt-0.5 size-4 shrink-0 text-kumo-warning"
				weight="fill"
				aria-label="Caveat"
			/>
			<span>{caveat.text}</span>
		</p>
	);
}

/** How the words stand against the live page. Only a problem gets a badge. */
function Standing({
	quote,
	onlyProblems = false,
}: {
	quote: QuoteView;
	onlyProblems?: boolean;
}) {
	if (quote.cite.pasted) {
		return (
			<Tooltip content="You pasted this text. We haven’t matched it to the live page.">
				<Badge variant="outline">Not matched</Badge>
			</Tooltip>
		);
	}
	if (quote.cite.file) {
		return (
			<Tooltip content="Every word matches the file you added.">
				<Badge variant="outline">Your file</Badge>
			</Tooltip>
		);
	}
	if (quote.goneSince !== undefined) {
		return (
			<Tooltip content="Our copy still has these words. The live page doesn’t.">
				<Badge variant="warning">Gone since {formatDay(quote.goneSince)}</Badge>
			</Tooltip>
		);
	}
	if (onlyProblems) return null;
	return (
		<Tooltip content="Every word matches the page we read.">
			<span className="inline-flex items-center gap-1 text-sm text-kumo-subtle">
				<CheckIcon className="text-kumo-success" weight="bold" /> Exact match
			</span>
		</Tooltip>
	);
}

function QuoteActions({
	quote,
	action,
}: {
	quote: QuoteView;
	/** Replaces the menu for quotes that aren't in the Library. */
	action?: ReactNode;
}) {
	const [editing, setEditing] = useState(false);
	const [clip, setClip] = useState(false);
	const [card, setCard] = useState(false);
	const { cite } = quote;
	return (
		<>
			{action}
			<Button
				size="sm"
				variant="ghost"
				shape="square"
				icon={CopyIcon}
				aria-label="Copy citation"
				title="Copy citation"
				onClick={() => copy(citation(cite), "Citation copied")}
			/>
			<Button
				size="sm"
				variant="ghost"
				shape="square"
				icon={ImageIcon}
				aria-label="Make a source card"
				title="Make a source card"
				onClick={() => setCard(true)}
			/>
			<Button
				size="sm"
				variant="ghost"
				shape="square"
				icon={FilmStripIcon}
				aria-label="Make a clip"
				title="Make a clip"
				onClick={() => setClip(true)}
			/>
			{!action && <QuoteMenu quote={quote} edit={() => setEditing(true)} />}
			{editing && (
				<CaveatDialog quote={quote} close={() => setEditing(false)} />
			)}
			{card && <CardMaker cite={cite} close={() => setCard(false)} />}
			{clip && (
				<ClipMaker
					title={cite.title ?? cite.publisher}
					quotes={[cite]}
					close={() => setClip(false)}
				/>
			)}
		</>
	);
}

function QuoteMenu({ quote, edit }: { quote: QuoteView; edit: () => void }) {
	const remove = useRemoveQuote();
	const restore = useMutation(api.quotes.restore);
	const quoteId = quote._id;
	return (
		<DropdownMenu>
			<DropdownMenu.Trigger
				render={
					<Button
						size="sm"
						variant="ghost"
						shape="square"
						icon={<DotsThreeIcon weight="bold" />}
						aria-label="More for this quote"
					/>
				}
			/>
			<DropdownMenu.Content>
				<DropdownMenu.Item
					icon={CopyIcon}
					onClick={() =>
						copy(quote.cite.text, "Words copied, without the source")
					}
				>
					Copy only the words
				</DropdownMenu.Item>
				{quote.caveat?.from !== "check" && (
					<DropdownMenu.Item icon={NotePencilIcon} onClick={edit}>
						{quote.caveat ? "Edit caveat" : "Add a caveat"}
					</DropdownMenu.Item>
				)}
				<DropdownMenu.Item
					icon={TrashIcon}
					variant="danger"
					onClick={async () => {
						const done = await attempt(
							"The quote wasn’t removed",
							remove({ quoteId }),
						);
						if (done === undefined) return;
						offerUndo("Quote removed", () => {
							void attempt("The quote wasn’t restored", restore({ quoteId }));
						});
					}}
				>
					Remove
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu>
	);
}

/** What `quotes.setCaveat` keeps. */
const MAX_CAVEAT = 500;

function CaveatDialog({
	quote,
	close,
}: {
	quote: QuoteView;
	close: () => void;
}) {
	const [text, setText] = useState(quote.caveat?.text ?? "");
	const setCaveat = useSetCaveat();
	return (
		<Dialog.Root open onOpenChange={(open) => !open && close()}>
			<Dialog className="p-5">
				<Dialog.Title className="text-base font-semibold">Caveat</Dialog.Title>
				<Dialog.Description className="mt-1 text-sm text-kumo-subtle">
					Goes wherever this quote goes: citations, files and clips.
				</Dialog.Description>
				<form
					className="mt-4 flex flex-col gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						void attempt(
							"The caveat wasn’t saved",
							setCaveat({ quoteId: quote._id, text }),
						);
						close();
					}}
				>
					<InputArea
						autoFocus
						aria-label="Caveat"
						className="w-full"
						value={text}
						maxLength={MAX_CAVEAT}
						autoResize
						minRows={2}
						onValueChange={setText}
					/>
					<div className="flex items-center justify-end gap-2">
						{text.length > MAX_CAVEAT - 100 && (
							<p className="mr-auto text-sm text-kumo-subtle" role="status">
								{MAX_CAVEAT - text.length} characters left
							</p>
						)}
						<Button onClick={close}>Cancel</Button>
						<Button variant="primary" type="submit">
							Save
						</Button>
					</div>
				</form>
			</Dialog>
		</Dialog.Root>
	);
}
