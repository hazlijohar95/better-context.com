import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import type { Citable } from "@better-context/backend/lib/cite";
import { MAX_CAPTION } from "@better-context/backend/lib/input";
import {
	PLACES,
	type PlaceName,
	postText,
	refused,
	roomLeft,
	sourceLines,
} from "@better-context/backend/lib/post";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { InputArea } from "@cloudflare/kumo/components/input";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { CopyIcon } from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { useState } from "react";
import { attempt, copy } from "../lib/act";

const NAMES = Object.keys(PLACES) as PlaceName[];
const TABS = NAMES.map((value) => ({ value, label: PLACES[value].label }));

/**
 * The text that goes up with the video. The user writes the first part; the
 * sources under it are the pages that back the script as it now is.
 */
export function PostDialog({
	scriptId,
	caption: saved,
	quotes,
	open: undecided,
	close,
}: {
	scriptId: Id<"scripts">;
	caption: string;
	quotes: readonly Citable[];
	/** How many lines still need a decision. */
	open: number;
	close: () => void;
}) {
	const [place, setPlace] = useState<PlaceName>("youtube");
	const [caption, setCaption] = useState(saved);
	const save = useMutation(api.scripts.setCaption);
	const { label, unit } = PLACES[place];
	const text = postText(caption, quotes, place);
	const left = roomLeft(text, place);
	const bad = refused(caption, place);
	const problem =
		left < 0
			? `${(-left).toLocaleString("en")} ${unit} too long for ${label}.`
			: bad.length > 0
				? `${label} doesn’t accept ${bad.join(" or ")}.`
				: null;

	const keep = () => {
		if (caption === saved) return;
		void attempt("Your text wasn’t saved", save({ scriptId, text: caption }));
	};
	const done = () => {
		keep();
		close();
	};

	return (
		<Dialog.Root open onOpenChange={(open) => !open && done()}>
			<Dialog
				size="lg"
				className="flex max-h-[calc(100dvh-4rem)] flex-col gap-5 overflow-y-auto p-6"
			>
				<div>
					<Dialog.Title className="text-lg font-semibold">
						Write the post
					</Dialog.Title>
					<Dialog.Description className="mt-1 text-sm text-kumo-subtle">
						Your words, then the sources your script stands on. Copy it and
						paste it with your video.
					</Dialog.Description>
				</div>
				{undecided > 0 && (
					<Banner
						variant="alert"
						title={`${undecided} ${undecided === 1 ? "line still needs" : "lines still need"} you`}
						description="They aren’t in the sources below."
					/>
				)}
				<Tabs
					size="sm"
					className="self-start"
					tabs={TABS}
					value={place}
					onValueChange={(next) => {
						const name = NAMES.find((one) => one === next);
						if (name) setPlace(name);
					}}
				/>
				<InputArea
					label="Your words"
					placeholder="What’s the video about?"
					className="w-full"
					value={caption}
					maxLength={MAX_CAPTION}
					autoResize
					minRows={3}
					onValueChange={setCaption}
					onBlur={keep}
				/>
				<section
					aria-label="Sources in this post"
					className="flex flex-col gap-2"
				>
					{quotes.length > 0 ? (
						<>
							<p className="rounded-lg bg-kumo-tint p-4 text-sm whitespace-pre-line [overflow-wrap:anywhere]">
								{sourceLines(quotes, place)}
							</p>
							{!PLACES[place].links && (
								<p className="text-sm text-kumo-subtle">
									Links can’t be opened in a {label} caption, so this names the
									sites.
								</p>
							)}
						</>
					) : (
						<p className="text-sm text-kumo-subtle">
							No sources yet. They appear here once a check backs a line of your
							script.
						</p>
					)}
				</section>
				<div className="flex flex-wrap items-center justify-end gap-2">
					<p
						className={`mr-auto text-sm tabular-nums ${problem ? "text-kumo-danger" : "text-kumo-subtle"}`}
						role="status"
					>
						{problem ?? `${left.toLocaleString("en")} ${unit} left`}
					</p>
					<Button onClick={done}>Close</Button>
					<Button
						variant="primary"
						icon={CopyIcon}
						disabled={text === "" || problem !== null}
						onClick={() => {
							keep();
							void copy(text, `Copied for ${label}`);
						}}
					>
						Copy for {label}
					</Button>
				</div>
			</Dialog>
		</Dialog.Root>
	);
}
