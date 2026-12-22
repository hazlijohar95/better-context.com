import { api } from "@better-context/backend/api";
import { citation, formatDay, when } from "@better-context/backend/lib/cite";
import type { QuoteView } from "@better-context/backend/lib/views";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { InputArea } from "@cloudflare/kumo/components/input";
import { Tooltip } from "@cloudflare/kumo/components/tooltip";
import {
	CopyIcon,
	DotsThreeIcon,
	FilmStripIcon,
	NotePencilIcon,
	TrashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type ReactNode, useState } from "react";
import { attempt, copy, offerUndo } from "../lib/act";
import { ClipMaker } from "./clip-maker";

/** A quote with everything that must stay beside it: source, date, caveat. */
export function QuoteCard({
	quote,
	label,
	showSource = false,
	action,
}: {
	quote: QuoteView;
	/** What the quote does for a claim. */
	label?: string;
	/** Name the page, where the page itself isn't on screen. */
	showSource?: boolean;
	/** Replaces the menu's place for quotes that aren't in the Library. */
	action?: ReactNode;
}) {
	const [editing, setEditing] = useState(false);
	const [clip, setClip] = useState(false);
	const { cite, caveat } = quote;
	return (
		<article className="flex flex-col gap-3 rounded-lg bg-kumo-base p-4 ring ring-kumo-hairline">
			{(label || showSource) && (
				<header className="flex items-baseline justify-between gap-3 text-sm">
					{showSource && (
						<Link
							to="/sources/$sourceId"
							params={{ sourceId: quote.sourceId }}
							search={{ copy: quote.snapshotId, quote: quote._id }}
							className="min-w-0 truncate font-medium hover:underline"
						>
							{cite.publisher}
						</Link>
					)}
					{label && <span className="shrink-0 text-kumo-subtle">{label}</span>}
				</header>
			)}
			<blockquote className="font-serif text-base leading-relaxed whitespace-pre-line">
				“<span className="marker">{cite.text}</span>”
			</blockquote>
			{caveat && !editing && (
				<p className="flex gap-2 text-sm">
					<WarningCircleIcon
						className="mt-0.5 size-4 shrink-0 text-kumo-warning"
						weight="fill"
						aria-label="Caveat"
					/>
					<span>{caveat.text}</span>
				</p>
			)}
			{editing && <CaveatForm quote={quote} close={() => setEditing(false)} />}
			<div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-kumo-subtle">
				<span>{when(cite)}</span>
				<Standing quote={quote} />
			</div>
			<footer className="flex items-center gap-2">
				<Button
					size="sm"
					icon={CopyIcon}
					onClick={() => copy(citation(cite), "Citation copied")}
				>
					Copy citation
				</Button>
				<Button size="sm" icon={FilmStripIcon} onClick={() => setClip(true)}>
					Clip
				</Button>
				<div className="ml-auto">
					{action ?? <QuoteMenu quote={quote} edit={() => setEditing(true)} />}
				</div>
			</footer>
			{clip && (
				<ClipMaker
					title={cite.title ?? cite.publisher}
					quotes={[cite]}
					close={() => setClip(false)}
				/>
			)}
		</article>
	);
}

/** How the words stand against the live page. */
function Standing({ quote }: { quote: QuoteView }) {
	if (quote.cite.pasted) {
		return (
			<Tooltip content="You pasted this text. We haven’t seen it on the page.">
				<Badge variant="neutral">Not matched to the live page</Badge>
			</Tooltip>
		);
	}
	if (quote.goneSince !== undefined) {
		return (
			<Tooltip content="Our copy still has these words. The live page doesn’t.">
				<Badge variant="warning">
					No longer on the page, {formatDay(quote.goneSince)}
				</Badge>
			</Tooltip>
		);
	}
	return (
		<Tooltip content="Every word matches the page we read.">
			<Badge variant="success">Exact match</Badge>
		</Tooltip>
	);
}

function QuoteMenu({ quote, edit }: { quote: QuoteView; edit: () => void }) {
	const remove = useMutation(api.quotes.remove);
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
						icon={DotsThreeIcon}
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

function CaveatForm({ quote, close }: { quote: QuoteView; close: () => void }) {
	const [text, setText] = useState(quote.caveat?.text ?? "");
	const [saving, setSaving] = useState(false);
	const setCaveat = useMutation(api.quotes.setCaveat);
	return (
		<form
			className="flex flex-col gap-2"
			onSubmit={async (event) => {
				event.preventDefault();
				setSaving(true);
				const done = await attempt(
					"The caveat wasn’t saved",
					setCaveat({ quoteId: quote._id, text }),
				);
				setSaving(false);
				if (done !== undefined) close();
			}}
		>
			<InputArea
				autoFocus
				label="Caveat"
				description="Goes wherever this quote goes: citations, files and clips."
				value={text}
				maxLength={500}
				autoResize
				minRows={2}
				onValueChange={setText}
				onKeyDown={(event) => {
					if (event.key === "Escape") close();
				}}
			/>
			<div className="flex gap-2">
				<Button size="sm" variant="primary" type="submit" loading={saving}>
					Save
				</Button>
				<Button size="sm" variant="ghost" onClick={close}>
					Cancel
				</Button>
			</div>
		</form>
	);
}
