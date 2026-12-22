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
import { Button } from "@cloudflare/kumo/components/button";
import { InputArea } from "@cloudflare/kumo/components/input";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { CopyIcon } from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import liveCaptions from "wobli/icons/live-captions";
import { attempt, copy } from "../lib/act";
import { Picture } from "./picture";

const NAMES = Object.keys(PLACES) as PlaceName[];
const TABS = NAMES.map((value) => ({ value, label: PLACES[value].label }));

/**
 * The text that goes up with a video. The writer adds the first part; under it
 * are the pages that back the draft as it now is.
 */
export function VideoCaption({
	scriptId,
	caption: saved,
	quotes,
	onCopy,
}: {
	scriptId: Id<"scripts">;
	caption: string;
	/** Only pages that readers can open. */
	quotes: readonly Citable[];
	onCopy: () => void;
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
	// Closing with Escape takes the field away before it loses the focus.
	const latest = useRef(keep);
	latest.current = keep;
	useEffect(() => () => latest.current(), []);

	return (
		<div className="flex flex-col gap-4">
			<Tabs
				size="sm"
				variant="underline"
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
				aria-label="Sources in this caption"
				className="flex flex-col gap-2"
			>
				{quotes.length > 0 ? (
					<>
						<p className="max-h-[30dvh] overflow-y-auto rounded-md bg-kumo-canvas p-4 text-sm whitespace-pre-line [overflow-wrap:anywhere] ring ring-kumo-hairline">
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
					<div className="flex items-center gap-4">
						<Picture icon={liveCaptions} size={96} />
						<p className="text-sm text-kumo-subtle">
							No sources yet. They appear here once a check backs a line of your
							draft.
						</p>
					</div>
				)}
			</section>
			<div className="flex flex-wrap items-center gap-3">
				<Button
					variant="primary"
					icon={CopyIcon}
					disabled={text === "" || problem !== null}
					onClick={() => {
						keep();
						onCopy();
						void copy(text, `Copied for ${label}`);
					}}
				>
					Copy for {label}
				</Button>
				<p
					className={`text-sm tabular-nums ${problem ? "text-kumo-danger" : "text-kumo-subtle"}`}
					role="status"
				>
					{problem ?? `${left.toLocaleString("en")} ${unit} left`}
				</p>
			</div>
		</div>
	);
}
