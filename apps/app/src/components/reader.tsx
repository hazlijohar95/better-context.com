import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { formatDay } from "@better-context/backend/lib/cite";
import type { Span } from "@better-context/backend/lib/locate";
import type { QuoteView } from "@better-context/backend/lib/views";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import { QuotesIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { NEEDS_PLAN, useCanWork } from "../lib/access";
import { attempt } from "../lib/act";

type Snapshot = FunctionReturnType<typeof api.sources.snapshot>;
type Block = Snapshot["blocks"][number];
type Mark = Span & { id: string; saving: boolean };
type Picked = Span & { top: number; left: number };

/** The saved text of a page. Selecting words offers to keep them. */
export function Reader({
	snapshotId,
	newest,
	sourceId,
	quotes,
	focus,
}: {
	snapshotId: Id<"snapshots">;
	newest: Id<"snapshots"> | undefined;
	sourceId: Id<"sources">;
	quotes: readonly QuoteView[];
	focus: string | undefined;
}) {
	const snapshot = useQuery(api.sources.snapshot, { snapshotId });
	const save = useMutation(api.quotes.save);
	const canWork = useCanWork();
	const root = useRef<HTMLDivElement>(null);
	const [picked, setPicked] = useState<Picked | null>(null);
	/** Highlighted at once; called a quote only when the server has saved it. */
	const [saving, setSaving] = useState<Mark[]>([]);

	useEffect(() => {
		const update = () => setPicked(readSelection(root.current));
		document.addEventListener("selectionchange", update);
		return () => document.removeEventListener("selectionchange", update);
	}, []);

	const loaded = snapshot !== undefined;
	useEffect(() => {
		if (!loaded || !focus) return;
		document
			.getElementById(`quote-${focus}`)
			?.scrollIntoView({ block: "center" });
	}, [loaded, focus]);

	const marks = useMemo<Mark[]>(
		() => [
			...quotes
				.filter((quote) => quote.snapshotId === snapshotId)
				.map((q) => ({ id: q._id, start: q.start, end: q.end, saving: false })),
			...saving,
		],
		[quotes, saving, snapshotId],
	);

	if (!snapshot) return <Loader aria-label="Opening the text" />;

	const keep = async (span: Span) => {
		const { start, end } = wholeWords(snapshot.text, span);
		const mark = { id: `saving-${start}-${end}`, start, end, saving: true };
		setSaving((all) => [...all, mark]);
		window.getSelection()?.removeAllRanges();
		await attempt("The quote wasn’t saved", save({ snapshotId, start, end }));
		setSaving((all) => all.filter((other) => other !== mark));
	};

	return (
		<div className="flex min-w-0 flex-col gap-6">
			{snapshotId !== newest && (
				<Banner
					description={`This is the copy from ${formatDay(snapshot.retrievedAt)}. The page has changed since.`}
					action={
						<Link
							to="/sources/$sourceId"
							params={{ sourceId }}
							className="text-sm underline"
						>
							See the newest copy
						</Link>
					}
				/>
			)}
			<div
				ref={root}
				className="relative max-w-[68ch] font-serif text-[1.0625rem] leading-[1.7]"
			>
				{snapshot.blocks.map((block) => (
					<BlockText
						key={block.start}
						block={block}
						text={snapshot.text}
						marks={touching(marks, block)}
					/>
				))}
				{picked && (
					<div
						className="absolute z-10 -translate-x-1/2 pt-2 font-sans"
						style={{ top: picked.top, left: picked.left }}
					>
						<Button
							variant="primary"
							icon={QuotesIcon}
							className="shadow-lg"
							disabled={!canWork}
							// Keep the selection while pressing.
							onPointerDown={(event) => event.preventDefault()}
							onClick={() => keep(picked)}
						>
							{canWork ? "Save quote" : NEEDS_PLAN}
						</Button>
					</div>
				)}
			</div>
		</div>
	);
}

const NONE: readonly Mark[] = [];

function touching(marks: readonly Mark[], block: Block): readonly Mark[] {
	const inside = marks.filter(
		(mark) => mark.start < block.end && mark.end > block.start,
	);
	return inside.length === 0 ? NONE : inside;
}

const STYLES: Record<Block["kind"], string> = {
	heading: "mt-8 mb-3 font-sans text-lg font-semibold leading-snug",
	paragraph: "my-4",
	item: "my-2 ml-5 list-item list-disc",
	quote: "my-4 border-l-2 border-kumo-line pl-4",
	code: "my-4 overflow-x-auto rounded-md bg-kumo-tint p-3 font-mono text-sm",
	row: "border-b border-kumo-hairline py-1.5 font-sans text-sm",
};

/** Memoised: pages run to thousands of blocks and only marked ones change. */
const BlockText = memo(function BlockText({
	block,
	text,
	marks,
}: {
	block: Block;
	text: string;
	marks: readonly Mark[];
}) {
	return (
		<div
			className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${STYLES[block.kind]}`}
			{...(block.kind === "heading"
				? { role: "heading", "aria-level": 2 }
				: {})}
		>
			{pieces(block, marks).map(({ start, end, mark }) => (
				<span
					key={start}
					data-at={start}
					{...(mark
						? {
								className: mark.saving ? "marker-saving" : "marker",
								...(mark.start === start ? { id: `quote-${mark.id}` } : {}),
							}
						: {})}
				>
					{text.slice(start, end)}
				</span>
			))}
		</div>
	);
});

/** Cuts a block where highlights start and end. */
function pieces(block: Block, marks: readonly Mark[]) {
	const cuts = new Set([block.start, block.end]);
	for (const mark of marks) {
		if (mark.start > block.start) cuts.add(mark.start);
		if (mark.end < block.end) cuts.add(mark.end);
	}
	const sorted = [...cuts].sort((a, b) => a - b);
	return sorted.slice(0, -1).map((start, index) => ({
		start,
		end: sorted[index + 1] ?? block.end,
		mark: marks.find((mark) => mark.start <= start && mark.end > start),
	}));
}

const words = new Intl.Segmenter(undefined, { granularity: "word" });

/** Half a selected word would misquote the page, so take all of it. */
function wholeWords(text: string, { start, end }: Span): Span {
	while (start < end && /\s/.test(text.charAt(start))) start++;
	while (end > start && /\s/.test(text.charAt(end - 1))) end--;
	const from = text.lastIndexOf("\n", start - 1) + 1;
	const to = text.indexOf("\n", end);
	const near = words.segment(text.slice(from, to === -1 ? undefined : to));
	const first = near.containing(start - from);
	const last = near.containing(end - 1 - from);
	return {
		start: first?.isWordLike ? from + first.index : start,
		end: last?.isWordLike ? from + last.index + last.segment.length : end,
	};
}

/** The selection as a position in the saved text, not as copied words. */
function readSelection(root: HTMLElement | null): Picked | null {
	const selection = window.getSelection();
	if (!root || !selection || selection.isCollapsed) return null;
	const range = selection.getRangeAt(0);
	if (!root.contains(range.commonAncestorContainer)) return null;
	let start: number | null = null;
	let end: number | null = null;
	for (const piece of root.querySelectorAll<HTMLElement>("[data-at]")) {
		const node = piece.firstChild;
		if (!node || !range.intersectsNode(node)) continue;
		const at = Number(piece.dataset.at);
		const length = node.textContent?.length ?? 0;
		const from = node === range.startContainer ? range.startOffset : 0;
		const to = node === range.endContainer ? range.endOffset : length;
		if (to <= from) continue;
		start ??= at + from;
		end = at + to;
	}
	if (start === null || end === null) return null;
	if (selection.toString().trim() === "") return null;
	const lines = range.getClientRects();
	const last = lines[lines.length - 1] ?? range.getBoundingClientRect();
	const frame = root.getBoundingClientRect();
	const half = 80;
	return {
		start,
		end,
		top: last.bottom - frame.top,
		left: Math.min(
			Math.max(last.left + last.width / 2 - frame.left, half),
			Math.max(frame.width - half, half),
		),
	};
}
