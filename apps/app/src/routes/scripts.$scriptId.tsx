import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { sourcesFile } from "@better-context/backend/lib/cite";
import { MAX_SCRIPT } from "@better-context/backend/lib/input";
import type { Span } from "@better-context/backend/lib/locate";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Loader } from "@cloudflare/kumo/components/loader";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import {
	ClockCounterClockwiseIcon,
	CopyIcon,
	DotsThreeIcon,
	DownloadSimpleIcon,
	PaperPlaneTiltIcon,
} from "@phosphor-icons/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { claimButton, type Decide, LOOKS } from "../components/claim-row";
import { ClaimsPanel, HEADLINE } from "../components/claims-panel";
import { Finish } from "../components/finish";
import { PageTitle } from "../components/page-title";
import { LoadingText, Split, TopBar } from "../components/screen";
import { ScriptEditor } from "../components/script-editor";
import { useCheckBlocked } from "../lib/access";
import {
	attempt,
	copy,
	download,
	fileName,
	offerUndo,
	toasts,
} from "../lib/act";
import {
	citesOf,
	needsYou,
	type PlacedClaim,
	placeClaims,
} from "../lib/claims";
import { useLasting, useOffline } from "../lib/connection";
import { useKeepLine, useRenameScript } from "../lib/optimistic";
import { type SaveState, useScriptText } from "../lib/script-text";
import { cutRange } from "../lib/words";

export const Route = createFileRoute("/scripts/$scriptId")({
	validateSearch: z.object({
		/** Set when the draft was just pasted to be checked. */
		check: z.literal(1).optional().catch(undefined),
		/** The claim that is open, so coming back from its source finds it again. */
		claim: z.string().optional().catch(undefined),
	}),
	component: ScriptPage,
});

type Script = FunctionReturnType<typeof api.scripts.get>;

function ScriptPage() {
	const scriptId = Route.useParams().scriptId as Id<"scripts">;
	const script = useQuery(api.scripts.get, { scriptId });
	if (script === undefined) {
		return (
			<>
				<TopBar>{null}</TopBar>
				<LoadingText label="Opening the draft" />
			</>
		);
	}
	return <Editor key={scriptId} script={script} />;
}

function Editor({ script }: { script: Script }) {
	const scriptId = script._id;
	const editing = useScriptText(script);
	const { text, setText } = editing;
	const claims = useQuery(api.scripts.claims, { scriptId });
	const startCheck = useMutation(api.checks.start);
	const blocked = useCheckBlocked(scriptId);
	const offline = useOffline();
	const navigate = useNavigate();
	const { check: checkOnArrival, claim: wanted } = Route.useSearch();
	const setCurrent = (claim: string | null) =>
		void navigate({
			to: "/scripts/$scriptId",
			params: { scriptId },
			search: claim ? { claim } : {},
			replace: true,
			resetScroll: false,
		});
	const keepLine = useKeepLine();
	const [starting, setStarting] = useState(false);
	const [history, setHistory] = useState(false);
	const [finishing, setFinishing] = useState(false);
	/** Which side a narrow screen shows; a wide one has both. */
	const [side, setSide] = useState<"work" | "panel">("work");
	const field = useRef<HTMLTextAreaElement>(null);
	const placed = useMemo(() => placeClaims(text, claims ?? []), [text, claims]);
	/** The open claim. A new check can drop the one the address still names. */
	const picked = placed.find(({ claim }) => claim._id === wanted);
	const current = picked?.claim._id ?? null;

	const spotting = script.check?.state === "spotting";
	const working = spotting || placed.some((one) => one.standing === "working");
	const unchanged =
		script.check?.state === "spotted" &&
		script.check.revision === script.revision &&
		script.body === text &&
		!script.check.skipped &&
		!script.check.left;

	// When a check ends, open the first line that needs a decision.
	const wasWorking = useRef(false);
	useEffect(() => {
		if (wasWorking.current && !working && current === null) {
			const problem = placed.find(needsYou);
			if (problem) setCurrent(problem.claim._id);
		}
		wasWorking.current = working;
	});

	const check = async () => {
		setStarting(true);
		setSide("panel");
		await attempt(
			"The check didn’t start",
			startCheck({ scriptId, body: text, from: editing.revision() }),
		);
		setStarting(false);
	};

	const arrived = useRef(false);
	useEffect(() => {
		if (!checkOnArrival || arrived.current) return;
		arrived.current = true;
		void navigate({
			to: "/scripts/$scriptId",
			params: { scriptId },
			replace: true,
		});
		if (!script.check) void check();
	});

	/** Edits like typing would, so ⌘Z takes it back. */
	const replaceSpan = ({ start, end }: Span, words: string) => {
		const input = field.current;
		if (!input) return;
		input.focus({ preventScroll: true });
		input.setSelectionRange(start, end);
		// On a narrow screen the draft may be out of view, and can't be typed in.
		const typed =
			document.activeElement === input &&
			document.execCommand(
				words === "" ? "delete" : "insertText",
				false,
				words,
			);
		if (!typed) {
			input.setRangeText(words, start, end, "end");
			setText(input.value);
		}
	};

	/** On to the next line that needs a decision, or back to the top. */
	const goOn = (from: PlacedClaim) => {
		const after = placed.slice(placed.indexOf(from) + 1).find(needsYou);
		const next = after ?? placed.find((one) => one !== from && needsYou(one));
		setCurrent(next?.claim._id ?? null);
		// The button that was pressed goes away with its line.
		requestAnimationFrame(() => {
			const target = next ? claimButton(next.claim._id) : HEADLINE;
			document.getElementById(target)?.focus({ preventScroll: true });
		});
	};

	/** Changes a line from the panel, and offers to take it back. */
	const change = (
		one: PlacedClaim,
		range: Span,
		words: string,
		said: string,
	) => {
		if (editing.conflict) {
			toasts.add({ title: "Choose which text to keep first" });
			return;
		}
		const was = text.slice(range.start, range.end);
		editing.replaceBecause("fix");
		replaceSpan(range, words);
		const changed = field.current?.value;
		if (needsYou(one)) goOn(one);
		offerUndo(said, () => {
			if (changed === undefined || field.current?.value !== changed) {
				toasts.add({
					title: field.current
						? "The draft has changed since"
						: "That draft isn’t open any more",
					description: "What it said before is in Earlier versions.",
				});
				return;
			}
			replaceSpan({ start: range.start, end: range.start + words.length }, was);
			setCurrent(one.claim._id);
		});
	};

	const decide: Decide = {
		reword: (one, words) => {
			if (!one.span) return;
			change(
				one,
				one.span,
				words,
				words === one.claim.text ? "Your line is back" : "Line changed",
			);
		},
		cut: (one) => {
			if (one.span) change(one, cutRange(text, one.span), "", "Line cut");
		},
		keep: (one, kept) => {
			void attempt(
				"That wasn’t saved",
				keepLine({ claimId: one.claim._id, kept }),
			);
			if (kept) goOn(one);
		},
	};

	const open = placed.filter(needsYou).length;

	const reason = blocked
		? `${blocked}.`
		: text.trim() === ""
			? "Write or paste something to check."
			: text.length > MAX_SCRIPT
				? `${(text.length - MAX_SCRIPT).toLocaleString("en")} characters too long to check.`
				: working
					? null
					: unchanged
						? "Checked. Nothing has changed since."
						: null;

	return (
		<>
			<PageTitle>{script.title}</PageTitle>
			<TopBar
				actions={
					<>
						<Button
							size="sm"
							variant="primary"
							loading={starting || working}
							disabled={reason !== null || editing.conflict !== null}
							title={
								editing.conflict
									? "Choose which text to keep first"
									: (reason ?? undefined)
							}
							onClick={check}
						>
							{working
								? "Checking"
								: script.check?.state === "spotted" && !unchanged
									? "Check changes"
									: "Check draft"}
						</Button>
						<Button
							size="sm"
							className="max-@3xl:hidden"
							icon={PaperPlaneTiltIcon}
							disabled={text.trim() === "" || editing.conflict !== null}
							title={
								text.trim() === ""
									? "Write or paste something first"
									: undefined
							}
							onClick={() => setFinishing(true)}
						>
							Finish
						</Button>
						<ScriptMenu
							title={script.title}
							text={text}
							placed={placed}
							openFinish={() => setFinishing(true)}
							openHistory={() => setHistory(true)}
						/>
					</>
				}
			>
				<h1 className="sr-only">{script.title}</h1>
				<Title script={script} />
				{!editing.conflict && <Saved state={editing.state} offline={offline} />}
			</TopBar>
			{editing.conflict && (
				<div className="px-4 py-3">
					<Banner
						variant="alert"
						title="This draft was changed somewhere else"
						description="Choose which one to keep. The other stays in Earlier versions."
						action={
							<div className="flex gap-2">
								<Button size="sm" onClick={editing.keepMine}>
									Keep this one
								</Button>
								<Button size="sm" onClick={editing.useOther}>
									Use the other
								</Button>
							</div>
						}
					/>
				</div>
			)}
			{editing.state === "failed" && !editing.conflict && (
				<div className="px-4 py-3">
					<Banner
						role="alert"
						variant="error"
						title="Not saved"
						description={editing.error}
						action={
							<Button size="sm" onClick={editing.retry}>
								Try again
							</Button>
						}
					/>
				</div>
			)}
			<div className="border-b border-kumo-hairline px-4 py-2 @4xl:hidden">
				<Tabs
					size="sm"
					className="w-full"
					tabs={[
						{ value: "work", label: "Draft" },
						{
							value: "panel",
							label: open > 0 ? `Claims, ${open} to do` : "Claims",
						},
					]}
					value={side}
					onValueChange={(next) => setSide(next === "panel" ? next : "work")}
				/>
			</div>
			<Split
				shown={side}
				panel={
					<ClaimsPanel
						check={script.check}
						placed={placed}
						loading={claims === undefined}
						note={unchanged && !blocked ? null : reason}
						again={reason === null && !editing.conflict ? check : null}
						current={current}
						setCurrent={setCurrent}
						decide={decide}
						finish={() => setFinishing(true)}
						download={() => downloadSources(script.title, placed)}
					/>
				}
			>
				<ScriptEditor
					text={text}
					onChange={setText}
					claims={placed}
					current={current}
					onPick={setCurrent}
					field={field}
					readOnly={editing.conflict !== null}
				/>
			</Split>
			{side === "work" && picked && (
				<div className="flex items-center gap-3 border-t border-kumo-hairline px-4 py-2 @4xl:hidden">
					<span className="text-xl leading-none">
						{LOOKS[picked.standing].icon}
					</span>
					<span className="flex-1 font-medium">
						{LOOKS[picked.standing].label || "Checking this line"}
					</span>
					<Button size="sm" onClick={() => setSide("panel")}>
						See why
					</Button>
				</div>
			)}
			{finishing && (
				<Finish
					scriptId={scriptId}
					title={script.title}
					caption={script.caption ?? ""}
					text={text}
					placed={placed}
					close={() => setFinishing(false)}
				/>
			)}
			{history && (
				<History
					scriptId={scriptId}
					now={text}
					restore={(body) => {
						editing.replaceBecause("restore");
						replaceSpan({ start: 0, end: text.length }, body);
						setHistory(false);
					}}
					close={() => setHistory(false)}
				/>
			)}
		</>
	);
}

function Title({ script }: { script: Script }) {
	const [title, setTitle] = useState(script.title);
	const rename = useRenameScript();
	useEffect(() => setTitle(script.title), [script.title]);
	return (
		<input
			aria-label="Draft title"
			className="field-sizing-content max-w-full min-w-24 truncate rounded-md px-1.5 py-1 text-base font-semibold outline-none hover:bg-kumo-tint focus:bg-kumo-base focus:ring focus:ring-kumo-line"
			value={title}
			maxLength={200}
			onChange={(event) => setTitle(event.target.value)}
			onKeyDown={(event) => {
				if (event.key === "Enter") event.currentTarget.blur();
			}}
			onBlur={() => {
				if (title === script.title) return;
				void attempt(
					"The title wasn’t saved",
					rename({ scriptId: script._id, title }),
				);
			}}
		/>
	);
}

/** When saving fails, the screen says so in a banner instead. */
function Saved({ state, offline }: { state: SaveState; offline: boolean }) {
	const slow = useLasting(state === "saving", 5_000);
	return (
		<p
			className="sr-only shrink-0 text-sm text-kumo-subtle @2xl:not-sr-only"
			role="status"
		>
			{state === "saved" && "Saved"}
			{state === "saving" &&
				(offline
					? "Offline, kept in this browser"
					: slow
						? "Still saving, kept in this browser"
						: "Saving…")}
		</p>
	);
}

function ScriptMenu({
	title,
	text,
	placed,
	openFinish,
	openHistory,
}: {
	title: string;
	text: string;
	placed: readonly PlacedClaim[];
	openFinish: () => void;
	openHistory: () => void;
}) {
	const cites = usedSources(placed);
	return (
		<DropdownMenu>
			<DropdownMenu.Trigger
				render={
					<Button
						size="sm"
						variant="ghost"
						shape="square"
						icon={<DotsThreeIcon weight="bold" />}
						aria-label="More for this draft"
					/>
				}
			/>
			<DropdownMenu.Content>
				<DropdownMenu.Item
					icon={PaperPlaneTiltIcon}
					disabled={text.trim() === ""}
					onClick={openFinish}
				>
					Finish
				</DropdownMenu.Item>
				<DropdownMenu.Item
					icon={CopyIcon}
					onClick={() => copy(text, "Draft copied")}
				>
					Copy draft
				</DropdownMenu.Item>
				<DropdownMenu.Item
					icon={DownloadSimpleIcon}
					disabled={cites.length === 0}
					onClick={() => downloadSources(title, placed)}
				>
					{cites.length === 0
						? "No sources to download yet"
						: "Download sources (.md)"}
				</DropdownMenu.Item>
				<DropdownMenu.Item
					icon={ClockCounterClockwiseIcon}
					onClick={openHistory}
				>
					Earlier versions
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu>
	);
}

function downloadSources(title: string, placed: readonly PlacedClaim[]) {
	download(
		fileName(`${title} sources`, "md"),
		new Blob([sourcesFile(title, usedSources(placed))], {
			type: "text/markdown",
		}),
	);
}

/** What the lines still in the draft rest on, each quote once. */
const usedSources = (placed: readonly PlacedClaim[]) => [
	...new Map(
		placed
			.filter(({ span }) => span !== null)
			.flatMap(citesOf)
			.map((cite) => [`${cite.publisher} ${cite.text}`, cite]),
	).values(),
];

const REASONS = {
	check: "Checked",
	fix: "Before a rewording",
	restore: "Before a restore",
	conflict: "Changed in two places",
} as const;

function History({
	scriptId,
	now,
	restore,
	close,
}: {
	scriptId: Id<"scripts">;
	now: string;
	restore: (body: string) => void;
	close: () => void;
}) {
	const versions = useQuery(api.scripts.versions, { scriptId });
	return (
		<Dialog.Root open onOpenChange={(open) => !open && close()}>
			<Dialog
				size="lg"
				className="max-h-[calc(100dvh-4rem)] overflow-y-auto p-6"
			>
				<Dialog.Title className="text-lg font-semibold">
					Earlier versions
				</Dialog.Title>
				<Dialog.Description className="mt-1 text-sm text-kumo-subtle">
					Kept each time you check, reword or restore.
				</Dialog.Description>
				{versions === undefined && (
					<Loader className="mt-6" aria-label="Loading versions" />
				)}
				{versions?.length === 0 && (
					<p className="mt-6">None yet. The first is kept when you check.</p>
				)}
				<ul className="mt-6 flex flex-col gap-3">
					{versions?.map((version) => (
						<li
							key={version._id}
							className="flex items-start gap-4 rounded-md p-3 ring ring-kumo-hairline"
						>
							<div className="min-w-0 flex-1">
								<p className="text-sm text-kumo-subtle">
									{new Date(version._creationTime).toLocaleString("en-GB", {
										dateStyle: "medium",
										timeStyle: "short",
									})}{" "}
									· {REASONS[version.reason]}
								</p>
								<p className="mt-1 line-clamp-4 whitespace-pre-line">
									{version.body}
								</p>
							</div>
							{version.body === now ? (
								<span className="text-sm text-kumo-subtle">Same as now</span>
							) : (
								<Button size="sm" onClick={() => restore(version.body)}>
									Restore
								</Button>
							)}
						</li>
					))}
				</ul>
			</Dialog>
		</Dialog.Root>
	);
}
