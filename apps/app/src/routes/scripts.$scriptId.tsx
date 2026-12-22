import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { sourcesFile } from "@better-context/backend/lib/cite";
import { MAX_SCRIPT } from "@better-context/backend/lib/input";
import { locate } from "@better-context/backend/lib/locate";
import {
	CLAIM_DAYS,
	CLAIMS,
	CLAIMS_AT_ONCE,
	FREE_CLAIMS,
} from "@better-context/backend/lib/plan";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	CheckCircleIcon,
	CheckFatIcon,
	ClockCounterClockwiseIcon,
	CopyIcon,
	DotsThreeIcon,
	DownloadSimpleIcon,
} from "@phosphor-icons/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { ClaimRow } from "../components/claim-row";
import { Finish } from "../components/finish";
import { PageTitle } from "../components/page-title";
import { LoadingText, Panel, Split, TopBar } from "../components/screen";
import { ScriptEditor } from "../components/script-editor";
import { useAccess, useCheckBlocked } from "../lib/access";
import { attempt, copy, download, fileName } from "../lib/act";
import {
	citesOf,
	isWorking,
	needsDecision,
	notChecked,
	type PlacedClaim,
	placeClaims,
	settled,
} from "../lib/claims";
import { useLasting, useOffline } from "../lib/connection";
import { useRenameScript } from "../lib/optimistic";
import { type SaveState, useScriptText } from "../lib/script-text";

export const Route = createFileRoute("/scripts/$scriptId")({
	/** Set when the draft was just pasted to be checked. */
	validateSearch: z.object({ check: z.literal(1).optional().catch(undefined) }),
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
	const { check: checkOnArrival } = Route.useSearch();
	const [current, setCurrent] = useState<string | null>(null);
	const [starting, setStarting] = useState(false);
	const [history, setHistory] = useState(false);
	const [finishing, setFinishing] = useState(false);
	const field = useRef<HTMLTextAreaElement>(null);
	const placed = useMemo(() => placeClaims(text, claims ?? []), [text, claims]);

	const spotting = script.check?.state === "spotting";
	const working = spotting || placed.some(({ claim }) => isWorking(claim));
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
			const problem = placed.find(needsDecision);
			if (problem) setCurrent(problem.claim._id);
		}
		wasWorking.current = working;
	}, [working, current, placed]);

	const check = async () => {
		setStarting(true);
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
	const replaceSpan = (start: number, end: number, words: string) => {
		const input = field.current;
		if (!input) return;
		input.focus({ preventScroll: true });
		input.setSelectionRange(start, end);
		if (!document.execCommand("insertText", false, words)) {
			input.setRangeText(words, start, end, "end");
			setText(input.value);
		}
	};
	const replace = (from: string, to: string) => {
		const span = locate(text, from);
		if (!span) return;
		editing.replaceBecause("fix");
		replaceSpan(span.start, span.end, to);
	};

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
							icon={CheckFatIcon}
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
			<Split
				panel={
					<Claims
						check={script.check}
						placed={placed}
						loading={claims === undefined}
						note={unchanged && !blocked ? null : reason}
						again={reason === null && !editing.conflict ? check : null}
						finish={() => setFinishing(true)}
						current={current}
						setCurrent={setCurrent}
						replace={replace}
					/>
				}
			>
				<ScriptEditor
					text={text}
					onChange={setText}
					claims={placed}
					current={current}
					onPick={(id) => id && setCurrent(id)}
					field={field}
					readOnly={editing.conflict !== null}
				/>
			</Split>
			{finishing && (
				<Finish
					scriptId={scriptId}
					title={script.title}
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
						replaceSpan(0, text.length, body);
						setHistory(false);
					}}
					close={() => setHistory(false)}
				/>
			)}
		</>
	);
}

function Claims({
	check,
	placed,
	loading,
	note,
	again,
	finish,
	current,
	setCurrent,
	replace,
}: {
	check: Script["check"];
	placed: PlacedClaim[];
	loading: boolean;
	note: string | null;
	/** Runs the check again, when it can be. */
	again: (() => void) | null;
	finish: () => void;
	current: string | null;
	setCurrent: (id: string | null) => void;
	replace: (from: string, to: string) => void;
}) {
	const { state } = useAccess();
	const unread = placed.filter(notChecked);
	const clear =
		check?.state === "spotted" &&
		!check.skipped &&
		!check.left &&
		placed.length > 0 &&
		placed.every(settled);
	return (
		<Panel title="Claims" status={<Tally placed={placed} />}>
			<div className="flex flex-col gap-3 border-b border-kumo-hairline px-4 py-3 text-sm empty:hidden">
				{note && <p className="text-kumo-subtle">{note}</p>}
				{check?.state === "spotting" && (
					<p className="flex items-center gap-2 text-kumo-subtle" role="status">
						<Loader size={16} /> Finding the claims in your draft
					</p>
				)}
				{check?.state === "failed" && (
					<Banner
						role="alert"
						variant="error"
						title="The check didn’t finish"
						description="Your draft is safe."
						action={
							again && (
								<Button size="sm" onClick={again}>
									Try again
								</Button>
							)
						}
					/>
				)}
				{check?.skipped && (
					<Banner
						variant="alert"
						description={`${check.skipped} ${check.skipped === 1 ? "claim wasn’t" : "claims weren’t"} checked: ${
							state === "none"
								? `the free check covers ${FREE_CLAIMS}.`
								: `you’ve used your ${CLAIMS} claims for these ${CLAIM_DAYS} days.`
						}`}
					/>
				)}
				{check?.left && !check.skipped && (
					<Banner
						title={`${check.left} more ${check.left === 1 ? "claim" : "claims"} to check`}
						description={`One check covers ${CLAIMS_AT_ONCE} new claims.`}
						action={
							again && (
								<Button size="sm" onClick={again}>
									{check.left > CLAIMS_AT_ONCE
										? `Check the next ${CLAIMS_AT_ONCE}`
										: "Check the rest"}
								</Button>
							)
						}
					/>
				)}
				{unread.length > 1 && <RetryAll placed={unread} />}
				{clear && (
					<div className="flex flex-col items-start gap-2" role="status">
						<p className="flex items-center gap-2 font-medium">
							<CheckCircleIcon weight="fill" className="text-kumo-success" />
							Every claim we found is settled
						</p>
						<Button size="sm" variant="primary" onClick={finish}>
							Copy it with its sources
						</Button>
					</div>
				)}
				{!check && !loading && !note && (
					<p className="text-kumo-subtle">
						Each factual claim is checked against the page you link to, your
						Library and the web. Quotes are compared word for word. Your draft
						goes to Anthropic’s AI; only searches about its claims go to a
						search engine.
					</p>
				)}
				{check?.state === "spotted" && placed.length === 0 && !loading && (
					<p className="text-kumo-subtle">
						No factual claims here, so there’s nothing to source.
					</p>
				)}
			</div>
			<ul>
				{placed.map((one) => (
					<ClaimRow
						key={one.claim._id}
						placed={one}
						open={current === one.claim._id}
						onOpen={() =>
							setCurrent(current === one.claim._id ? null : one.claim._id)
						}
						replace={replace}
					/>
				))}
			</ul>
		</Panel>
	);
}

/** Claims fail together when something was down, so they go again together. */
function RetryAll({ placed }: { placed: readonly PlacedClaim[] }) {
	const [busy, setBusy] = useState(false);
	const offline = useOffline();
	const retry = useMutation(api.checks.retry);
	return (
		<Banner
			variant="alert"
			title={`${placed.length} claims weren’t checked`}
			description="The pages or the check didn’t answer."
			action={
				<Button
					size="sm"
					loading={busy}
					disabled={offline}
					title={offline ? "You’re offline" : undefined}
					onClick={async () => {
						setBusy(true);
						await attempt(
							"We couldn’t try again",
							Promise.all(
								placed.map(({ claim }) => retry({ claimId: claim._id })),
							),
						);
						setBusy(false);
					}}
				>
					Try again
				</Button>
			}
		/>
	);
}

/** Progress while checking, then how many lines still need a decision. */
function Tally({ placed }: { placed: readonly PlacedClaim[] }) {
	if (placed.length === 0) return null;
	const working = placed.filter(({ claim }) => isWorking(claim)).length;
	const open = placed.filter(
		(one) => needsDecision(one) || notChecked(one),
	).length;
	return (
		<p className="text-kumo-subtle tabular-nums" role="status">
			{working > 0
				? `${placed.length - working} of ${placed.length} checked`
				: open > 0
					? `${open} of ${placed.length} to look at`
					: `${placed.length} checked`}
		</p>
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
	openHistory,
}: {
	title: string;
	text: string;
	placed: readonly PlacedClaim[];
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
	fix: "Before a fix",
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
					Kept each time you check, fix or restore.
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
