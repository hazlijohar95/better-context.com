import { api } from "@better-context/backend/api";
import { type Input, parseInput } from "@better-context/backend/lib/input";
import { Button } from "@cloudflare/kumo/components/button";
import { InputArea } from "@cloudflare/kumo/components/input";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { useState } from "react";
import {
	NEEDS_PLAN,
	useBlocked,
	useCanWork,
	useCheckBlocked,
} from "../lib/access";
import { attempt, toasts } from "../lib/act";
import { useAddFile } from "../lib/files";
import { pasteLinks } from "../lib/paste";
import { FileButton } from "./file-button";

/** The one place things come in. It says what it will do before you press. */
export function AddBox({
	raw,
	setRaw,
	example = false,
	added,
}: {
	/** Held by the screen, so closing the box by accident loses nothing. */
	raw: string;
	setRaw: (raw: string) => void;
	/** Offer something to try, for someone with nothing saved. */
	example?: boolean;
	/** Called once it is saved, just before its page opens. */
	added?: () => void;
}) {
	const [busy, setBusy] = useState(false);
	const canWork = useCanWork();
	const cantSave = useBlocked();
	const cantCheck = useCheckBlocked();
	const file = useAddFile();
	const navigate = useNavigate();
	const save = useMutation(api.sources.save);
	const create = useMutation(api.scripts.create);
	const input = parseInput(raw);
	const blocked = input.kind === "link" ? cantSave : cantCheck;

	async function submit(text = raw) {
		const input = parseInput(text);
		if (busy || (input.kind === "link" ? cantSave : cantCheck)) return;
		if (input.kind === "link") {
			setBusy(true);
			const saved = await attempt(
				"The page wasn’t saved",
				save({ url: input.url }),
			);
			setBusy(false);
			if (!saved) return;
			setRaw("");
			added?.();
			if (saved.already) toasts.add({ title: "You already saved this page" });
			await navigate({
				to: "/sources/$sourceId",
				params: { sourceId: saved.sourceId },
			});
		} else if (input.kind === "script") {
			setBusy(true);
			const scriptId = await attempt(
				"The draft wasn’t saved",
				create({ body: text.trim() }),
			);
			setBusy(false);
			if (!scriptId) return;
			setRaw("");
			added?.();
			await navigate({
				to: "/scripts/$scriptId",
				params: { scriptId },
				search: { check: 1 },
			});
		}
	}

	const invalid = input.kind === "invalid" ? input.reason : undefined;
	return (
		<form
			className="flex flex-col gap-3"
			onSubmit={(event) => {
				event.preventDefault();
				void submit();
			}}
		>
			{/* Its own error prop remounts the field, which moves the caret mid-word. */}
			<InputArea
				aria-label="A draft or a link"
				placeholder="Paste a draft with its links, or one link to save"
				className="w-full"
				autoFocus
				autoResize
				minRows={4}
				maxRows={14}
				value={raw}
				disabled={cantCheck === NEEDS_PLAN}
				onPaste={pasteLinks}
				aria-invalid={invalid !== undefined}
				aria-describedby="add-box-note"
				onValueChange={setRaw}
				onKeyDown={(event) => {
					if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
					// Enter sends a link. In a draft it makes a new line, so ⌘ or Ctrl.
					if (input.kind === "link" || event.metaKey || event.ctrlKey) {
						event.preventDefault();
						void submit();
					}
				}}
			/>
			<div
				id="add-box-note"
				className="flex min-h-9 flex-wrap items-center gap-3"
			>
				{invalid && <p className="text-sm text-kumo-danger">{invalid}</p>}
				{/* Not before paying: it would use up the free check. */}
				{example && canWork && raw === "" && (
					<Button
						loading={busy}
						disabled={cantCheck !== null}
						title={cantCheck ?? undefined}
						onClick={() => submit(EXAMPLE)}
					>
						Check an example
					</Button>
				)}
				{raw === "" && (
					<FileButton
						loading={file.reading}
						blocked={cantSave}
						onFile={async (chosen) => {
							const sourceId = await file.add(chosen);
							if (!sourceId) return;
							added?.();
							await navigate({
								to: "/sources/$sourceId",
								params: { sourceId },
							});
						}}
					>
						Add a PDF of yours
					</FileButton>
				)}
				{blocked && raw !== "" ? (
					<p className="text-sm text-kumo-subtle">{blocked}.</p>
				) : (
					(input.kind === "link" || input.kind === "script") && (
						<>
							<Button
								type="submit"
								variant="primary"
								loading={busy}
								disabled={blocked !== null}
								title={blocked ?? undefined}
							>
								{input.kind === "link" ? "Save page" : "Check draft"}
							</Button>
							<p className="text-sm text-kumo-subtle">{describe(input)}</p>
						</>
					)
				)}
			</div>
		</form>
	);
}

const EXAMPLE =
	"YouTube Shorts grew from 70 billion daily views to over 200 billion in less than two years.";

function describe(input: Input): string {
	if (input.kind === "link") return input.host;
	if (input.kind === "script") {
		return `${input.words.toLocaleString("en")} ${input.words === 1 ? "word" : "words"}. Only its factual claims are searched.`;
	}
	return "";
}
