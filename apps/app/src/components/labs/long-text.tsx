import { Button } from "@cloudflare/kumo/components/button";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { CopyIcon } from "@phosphor-icons/react";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { useMemo, useState } from "react";
import { copy } from "../../lib/act";

/** More than this in one piece makes the browser slow. The file has it all. */
const MAX_TEXT = 50_000;
/** HTML is mostly markup, so it takes more of it to fill a page. */
const MAX_HTML = 2_000_000;

/** A page's text: as it reads, or as it is. */
export function LongText({
	text,
	kind,
	name,
}: {
	text: string;
	kind: "markdown" | "html" | "plain";
	name: string;
}) {
	const [view, setView] = useState("preview");
	const previews =
		kind === "markdown" || (kind === "html" && text.length <= MAX_HTML);
	const isPreview = previews && view === "preview";
	const isCut = text.length > MAX_TEXT && !(isPreview && kind === "html");
	const shown = isCut ? text.slice(0, MAX_TEXT) : text;
	return (
		<div className="flex min-w-0 flex-col gap-2">
			<div className="flex items-center justify-between gap-3">
				{previews ? (
					<Tabs
						size="sm"
						tabs={[
							{ value: "preview", label: "Preview" },
							{ value: "source", label: "Source" },
						]}
						value={view}
						onValueChange={setView}
					/>
				) : (
					<span />
				)}
				<Button
					size="sm"
					variant="ghost"
					icon={CopyIcon}
					onClick={() => copy(text, `${name} copied`)}
				>
					Copy text
				</Button>
			</div>
			{isPreview && kind === "html" ? (
				// Without any permission in `sandbox`, nothing in the page can run,
				// open a window, or reach ours.
				<iframe
					title={`${name}, without its scripts`}
					sandbox=""
					referrerPolicy="no-referrer"
					srcDoc={text}
					className="h-[36rem] w-full rounded-md bg-white ring ring-kumo-hairline"
				/>
			) : (
				<section
					// biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys scroll it only from inside
					tabIndex={0}
					aria-label={name}
					className={`${kind === "plain" ? "max-h-60" : "max-h-[36rem]"} overflow-y-auto rounded-md bg-kumo-canvas p-4 text-sm [overflow-wrap:anywhere] ring ring-kumo-hairline`}
				>
					{isPreview ? (
						<Markdown text={shown} />
					) : (
						<div className="whitespace-pre-wrap">{shown}</div>
					)}
				</section>
			)}
			{isCut && (
				<p className="text-sm text-kumo-subtle">
					This is the first {MAX_TEXT.toLocaleString("en")} of{" "}
					{text.length.toLocaleString("en")} characters. Copy or download it for
					the rest.
				</p>
			)}
		</div>
	);
}

function Markdown({ text }: { text: string }) {
	const html = useMemo(
		() =>
			micromark(text, {
				extensions: [gfm()],
				htmlExtensions: [gfmHtml()],
			})
				// Anything that looked like a tag in the text is escaped by now.
				.replaceAll('<a href="', '<a target="_blank" rel="noreferrer" href="')
				.replaceAll(
					'<img src="',
					'<img loading="lazy" referrerpolicy="no-referrer" src="',
				),
		[text],
	);
	return (
		<div
			className="page-text"
			// biome-ignore lint/security/noDangerouslySetInnerHtml: micromark escapes HTML in the text and drops links that aren't to a page
			dangerouslySetInnerHTML={{ __html: html }}
		/>
	);
}
