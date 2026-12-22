import { api } from "@better-context/backend/api";
import { type Input, parseInput } from "@better-context/backend/lib/input";
import { Button } from "@cloudflare/kumo/components/button";
import { InputArea } from "@cloudflare/kumo/components/input";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type Ref, useRef, useState } from "react";
import { NEEDS_PLAN, useBlocked, useCheckBlocked } from "../lib/access";
import { attempt, toasts } from "../lib/act";
import { useAddFile } from "../lib/files";
import { pasteLinks } from "../lib/paste";
import { FileButton } from "./file-button";

/** The one place things come in. It says what it will do before you press. */
export function AddBox({
	ref,
	raw,
	setRaw,
	note,
	added,
	check,
	rehearsal = false,
}: {
	/** The box itself, for something that grows out of it. */
	ref?: Ref<HTMLFormElement>;
	/** Held by the screen, so closing the box by accident loses nothing. */
	raw: string;
	setRaw: (raw: string) => void;
	/** Shown in the box while it is empty. */
	note?: string | undefined;
	/** Called once it is saved, just before its page opens. */
	added?: () => void;
	/**
	 * Checks the draft on this screen, instead of opening its page. The box then
	 * says nothing about what else fits in here.
	 */
	check?: () => void | Promise<void>;
	/** That check is only played, so it costs nothing and saves nothing. */
	rehearsal?: boolean;
}) {
	const draftOnly = check !== undefined;
	/** The button that is still at work. */
	const [busy, setBusy] = useState<"submit" | "later" | null>(null);
	const field = useRef<HTMLTextAreaElement>(null);
	const cantSave = useBlocked();
	const checkBlocked = useCheckBlocked();
	const cantCheck = rehearsal ? null : checkBlocked;
	const file = useAddFile();
	const navigate = useNavigate();
	const save = useMutation(api.sources.save);
	const create = useMutation(api.scripts.create);
	const input = parseInput(raw);
	const blocked =
		input.kind !== "link"
			? cantCheck
			: cantSave === NEEDS_PLAN && cantCheck === null
				? "That’s a link. Paste the words of your draft to check it free. Saving pages comes with a subscription"
				: cantSave;

	async function savePage(url: string) {
		setBusy("submit");
		const saved = await attempt("The page wasn’t saved", save({ url }));
		setBusy(null);
		if (!saved) return;
		setRaw("");
		added?.();
		if (saved.already) toasts.add({ title: "You already saved this page" });
		await navigate({
			to: "/sources/$sourceId",
			params: { sourceId: saved.sourceId },
		});
	}

	async function openDraft(then: "check" | "save") {
		setBusy(then === "check" ? "submit" : "later");
		const scriptId = await attempt(
			"The draft wasn’t saved",
			create({ body: raw.trim() }),
		);
		setBusy(null);
		if (!scriptId) return;
		setRaw("");
		added?.();
		await navigate({
			to: "/scripts/$scriptId",
			params: { scriptId },
			search: then === "check" ? { check: 1 } : {},
		});
	}

	async function submit() {
		if (busy || (input.kind === "link" ? cantSave : cantCheck)) return;
		if (input.kind === "link") await savePage(input.url);
		else if (input.kind === "script") {
			if (!check) return await openDraft("check");
			setBusy("submit");
			await check();
			setBusy(null);
		} else field.current?.focus();
	}

	const invalid = input.kind === "invalid" ? input.reason : undefined;
	const ready = input.kind === "link" || input.kind === "script";
	return (
		<form
			ref={ref}
			className={`flex flex-col bg-kumo-base ring transition-shadow duration-300 motion-reduce:transition-none ${
				draftOnly
					? "rounded-[28px] shadow-xl shadow-navy/10 ring-navy/5 focus-within:shadow-2xl focus-within:shadow-navy/15 focus-within:ring-kumo-brand/40"
					: "rounded-2xl shadow-sm ring-kumo-line focus-within:shadow-lg focus-within:ring-[1.5px] focus-within:ring-kumo-brand"
			}`}
			onSubmit={(event) => {
				event.preventDefault();
				void submit();
			}}
		>
			{/* Its own error prop remounts the field, which moves the caret mid-word. */}
			<InputArea
				ref={field}
				aria-label={draftOnly ? "Your draft" : "A draft or a link"}
				placeholder={
					draftOnly
						? "Paste your draft, links and all"
						: "Paste a draft with its links, or one link to save"
				}
				className={`w-full bg-transparent ring-0 focus:ring-0 ${
					draftOnly
						? "rounded-[28px] px-6 pt-5 pb-1 text-lg leading-relaxed"
						: "rounded-2xl px-4 pt-3.5 pb-1"
				}`}
				autoFocus
				autoResize
				minRows={draftOnly ? 6 : 4}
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
				className={`flex min-h-14 flex-wrap items-center justify-end gap-2 ${draftOnly ? "p-3 pl-6" : "p-2.5 pl-4"}`}
			>
				<p
					id="add-box-note"
					className={`mr-auto text-sm ${invalid ? "text-kumo-danger" : "text-kumo-subtle"}`}
				>
					{invalid ??
						(raw === "" ? note : blocked ? `${blocked}.` : describe(input))}
				</p>
				{raw === "" && !draftOnly && (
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
				{ready && !blocked && (
					<span
						aria-hidden="true"
						className="text-sm text-kumo-subtle pointer-coarse:hidden"
					>
						{input.kind === "link" ? "↵" : SEND_KEYS}
					</span>
				)}
				{input.kind === "script" && !blocked && !rehearsal && (
					<Button
						variant="ghost"
						className={draftOnly ? "rounded-full" : ""}
						loading={busy === "later"}
						disabled={busy === "submit"}
						onClick={() => openDraft("save")}
					>
						Save for later
					</Button>
				)}
				{(ready ? !blocked : draftOnly && !invalid) && (
					// Grey until there is something to check. Pressed early, it shows where to start.
					<Button
						type="submit"
						variant={ready ? "primary" : "secondary"}
						className={draftOnly ? "rounded-full px-5" : ""}
						loading={busy === "submit"}
						disabled={busy === "later"}
						aria-keyshortcuts={
							input.kind === "link" ? "Enter" : "Meta+Enter Control+Enter"
						}
					>
						{input.kind === "link" ? "Save page" : "Check draft"}
					</Button>
				)}
			</div>
		</form>
	);
}

const SEND_KEYS = /mac|iphone|ipad/i.test(globalThis.navigator?.userAgent ?? "")
	? "⌘↵"
	: "Ctrl ↵";

function describe(input: Input): string {
	if (input.kind === "link") return input.host;
	if (input.kind === "script") {
		return `${input.words.toLocaleString("en")} ${input.words === 1 ? "word" : "words"}`;
	}
	return "";
}
