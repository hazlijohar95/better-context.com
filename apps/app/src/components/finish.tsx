import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import {
	asArticle,
	asPost,
	privateSources,
	publicSources,
} from "@better-context/backend/lib/finish";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import {
	CopyIcon,
	DownloadSimpleIcon,
	FilmStripIcon,
	ImageIcon,
	XIcon,
} from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { useMemo, useRef, useState } from "react";
import { useCanWork } from "../lib/access";
import { copy, download, fileName, toasts } from "../lib/act";
import {
	backedLines,
	isBacked,
	needsYou,
	type PlacedClaim,
	quotesOf,
} from "../lib/claims";
import { CardMaker } from "./card-maker";
import { ClipMaker } from "./clip-maker";
import { VideoCaption } from "./video-caption";

const HINTS: Record<string, string> = {
	post: "Plain text, for LinkedIn, X or an email.",
	article: "Numbered links and a source list, for a blog or newsletter.",
	video: "The text under a video: your words, then its sources.",
};
const FORMS = [
	{ value: "post", label: "Post" },
	{ value: "article", label: "Article" },
	{ value: "video", label: "Video" },
];

/** The finished text with its sources, ready to paste where it will be read. */
export function Finish({
	scriptId,
	title,
	caption = "",
	text,
	placed,
	close,
}: {
	/** Absent for the example, which isn’t kept anywhere. */
	scriptId?: Id<"scripts">;
	title: string;
	caption?: string;
	text: string;
	placed: readonly PlacedClaim[];
	close: () => void;
}) {
	const [form, setForm] = useState("post");
	const [card, setCard] = useState<number | null>(null);
	const [clip, setClip] = useState(false);
	const finish = useMutation(api.scripts.finish);
	const told = useRef(false);
	const canWork = useCanWork();
	const backed = useMemo(() => backedLines(placed), [placed]);
	const ready = useMemo(
		() => (form === "post" ? asPost(text, backed) : asArticle(text, backed)),
		[form, text, backed],
	);
	const hidden = privateSources(backed);
	const open = placed.filter(
		(one) => needsYou(one) || one.standing === "working",
	).length;
	const quotes = useMemo(
		() => [
			...new Map(
				placed
					.filter((one) => one.span && isBacked(one))
					.flatMap(quotesOf)
					.map((quote) => [
						`${quote.cite.publisher} ${quote.cite.text}`,
						quote,
					]),
			).values(),
		],
		[placed],
	);
	const chosen = card === null ? undefined : quotes[card]?.cite;

	// Keeping its sources is a favour, so a failure doesn't stop anyone.
	const done = () => {
		if (told.current || !scriptId) return;
		told.current = true;
		finish({ scriptId }).catch(console.error);
	};
	const copyIt = async () => {
		done();
		if (form === "post") return await copy(ready, "Post copied");
		// Editors take the formatted one; a plain field takes the Markdown.
		const html = micromark(ready, {
			extensions: [gfm()],
			htmlExtensions: [gfmHtml()],
		});
		try {
			await navigator.clipboard.write([
				new ClipboardItem({
					"text/html": new Blob([html], { type: "text/html" }),
					"text/plain": new Blob([ready], { type: "text/plain" }),
				}),
			]);
			toasts.add({ title: "Article copied", timeout: 2_500 });
		} catch {
			await copy(ready, "Article copied as Markdown");
		}
	};

	return (
		<Dialog.Root open onOpenChange={(next) => !next && close()}>
			<Dialog
				size="lg"
				className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto p-6"
			>
				<div className="flex items-start justify-between gap-4">
					<div className="flex flex-col gap-1">
						<Dialog.Title className="text-lg font-semibold">
							Finish
						</Dialog.Title>
						<Dialog.Description className="text-sm text-kumo-subtle">
							Your words with their sources.{" "}
							{canWork && scriptId && "We re-read those pages every week."}
						</Dialog.Description>
					</div>
					<Dialog.Close
						render={
							<Button
								variant="ghost"
								shape="square"
								icon={XIcon}
								aria-label="Close"
							/>
						}
					/>
				</div>
				{open > 0 && (
					<Banner
						variant="alert"
						description={`${open} ${open === 1 ? "line isn’t" : "lines aren’t"} settled yet.`}
					/>
				)}
				{placed.length === 0 && (
					<Banner
						variant="alert"
						description="This draft hasn’t been checked."
					/>
				)}
				<Tabs
					size="sm"
					className="self-start"
					tabs={
						scriptId ? FORMS : FORMS.filter(({ value }) => value !== "video")
					}
					value={form}
					onValueChange={setForm}
				/>
				<p className="text-sm text-kumo-subtle">{HINTS[form]}</p>
				{form === "video" && scriptId ? (
					<VideoCaption
						scriptId={scriptId}
						caption={caption}
						quotes={publicSources(backed)}
						onCopy={done}
					/>
				) : (
					<>
						<div className="max-h-[40dvh] overflow-y-auto rounded-md bg-kumo-canvas p-4 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] ring ring-kumo-hairline">
							{ready}
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<Button variant="primary" icon={CopyIcon} onClick={copyIt}>
								{form === "post" ? "Copy post" : "Copy article"}
							</Button>
							{form === "article" && (
								<Button
									icon={DownloadSimpleIcon}
									onClick={() => {
										done();
										download(
											fileName(title, "md"),
											new Blob([ready], { type: "text/markdown" }),
										);
									}}
								>
									Download .md
								</Button>
							)}
						</div>
					</>
				)}
				{hidden > 0 && (
					<p className="text-sm text-kumo-subtle">
						{hidden} {hidden === 1 ? "source is" : "sources are"} your own file
						or text, so readers don’t see {hidden === 1 ? "it" : "them"} listed.
					</p>
				)}
				{quotes.length > 0 && (
					<section className="flex flex-col gap-2 border-t border-kumo-hairline pt-4">
						<div className="flex items-center justify-between gap-3">
							<h3 className="text-sm font-medium">Post a source with it</h3>
							<Button
								size="sm"
								icon={FilmStripIcon}
								onClick={() => setClip(true)}
							>
								Make a clip
							</Button>
						</div>
						<ul className="flex flex-col">
							{quotes.map(({ _id, cite }, index) => (
								<li key={_id}>
									<button
										type="button"
										className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-kumo-tint"
										onClick={() => setCard(index)}
									>
										<ImageIcon className="size-4 shrink-0 text-kumo-subtle" />
										<span className="min-w-0 flex-1 truncate">
											{cite.publisher}: “{cite.text}”
										</span>
										<span className="shrink-0 text-kumo-link">Make a card</span>
									</button>
								</li>
							))}
						</ul>
					</section>
				)}
				{clip && (
					<ClipMaker
						title={title}
						quotes={quotes}
						{...(scriptId ? { about: scriptId } : {})}
						close={() => setClip(false)}
					/>
				)}
				{chosen && <CardMaker cite={chosen} close={() => setCard(null)} />}
			</Dialog>
		</Dialog.Root>
	);
}
