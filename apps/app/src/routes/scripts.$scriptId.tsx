import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { type Citable, sourcesFile } from "@better-context/backend/lib/cite";
import { MAX_SCRIPT } from "@better-context/backend/lib/input";
import { locate } from "@better-context/backend/lib/locate";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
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
import { ClaimCard } from "../components/claim-card";
import { PageTitle } from "../components/page-title";
import { ScriptEditor } from "../components/script-editor";
import { NEEDS_PLAN, useCanWork } from "../lib/access";
import { attempt, copy, download, fileName } from "../lib/act";
import { isWorking, type PlacedClaim, placeClaims } from "../lib/claims";
import { type SaveState, useScriptText } from "../lib/script-text";

export const Route = createFileRoute("/scripts/$scriptId")({
	/** Set when the script was just pasted to be checked. */
	validateSearch: z.object({ check: z.literal(1).optional().catch(undefined) }),
	component: ScriptPage,
});

type Script = FunctionReturnType<typeof api.scripts.get>;

function ScriptPage() {
	const scriptId = Route.useParams().scriptId as Id<"scripts">;
	const script = useQuery(api.scripts.get, { scriptId });
	if (script === undefined) {
		return (
			<div className="grid place-items-center py-24">
				<Loader aria-label="Opening the script" />
			</div>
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
	const canWork = useCanWork();
	const navigate = useNavigate();
	const { check: checkOnArrival } = Route.useSearch();
	const [current, setCurrent] = useState<string | null>(null);
	const [starting, setStarting] = useState(false);
	const [history, setHistory] = useState(false);
	const field = useRef<HTMLTextAreaElement>(null);
	const placed = useMemo(() => placeClaims(text, claims ?? []), [text, claims]);

	const spotting = script.check?.state === "spotting";
	const working = spotting || placed.some(({ claim }) => isWorking(claim));
	const unchanged =
		script.check?.state === "spotted" &&
		script.check.revision === script.revision &&
		script.body === text &&
		!script.check.skipped;

	// When a check ends, open the first line that needs a decision.
	const wasWorking = useRef(false);
	useEffect(() => {
		if (wasWorking.current && !working && current === null) {
			const problem = placed.find(
				({ claim, span }) =>
					span && claim.status === "done" && claim.verdict !== "supported",
			);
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

	const reason = !canWork
		? `${NEEDS_PLAN}.`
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
		<div className="flex flex-col gap-6">
			<PageTitle>{script.title}</PageTitle>
			<div className="flex flex-wrap items-center gap-x-4 gap-y-3">
				<Title script={script} />
				{!editing.conflict && (
					<Saved
						state={editing.state}
						error={editing.error}
						retry={editing.retry}
					/>
				)}
				<div className="ml-auto flex items-center gap-2">
					<Button
						variant="primary"
						loading={starting || working}
						disabled={reason !== null || editing.conflict !== null}
						onClick={check}
					>
						{working
							? "Checking"
							: script.check && !unchanged
								? "Check changes"
								: "Check script"}
					</Button>
					<ScriptMenu
						title={script.title}
						text={text}
						placed={placed}
						openHistory={() => setHistory(true)}
					/>
				</div>
			</div>
			{editing.conflict && (
				<Banner
					variant="alert"
					title="This script was changed somewhere else"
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
			)}
			<div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_25rem]">
				<ScriptEditor
					text={text}
					onChange={setText}
					claims={placed}
					current={current}
					onPick={(id) => id && setCurrent(id)}
					field={field}
					readOnly={editing.conflict !== null}
				/>
				<Claims
					check={script.check}
					placed={placed}
					loading={claims === undefined}
					note={reason}
					current={current}
					setCurrent={setCurrent}
					replace={replace}
				/>
			</div>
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
		</div>
	);
}

function Claims({
	check,
	placed,
	loading,
	note,
	current,
	setCurrent,
	replace,
}: {
	check: Script["check"];
	placed: PlacedClaim[];
	loading: boolean;
	note: string | null;
	current: string | null;
	setCurrent: (id: string | null) => void;
	replace: (from: string, to: string) => void;
}) {
	const working = placed.filter(({ claim }) => isWorking(claim)).length;
	const done = placed.length - working;
	return (
		<section
			aria-label="Claims"
			className="flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:p-px lg:pr-2 lg:[scrollbar-width:thin]"
		>
			<div className="flex items-baseline justify-between gap-3">
				<h2 className="font-semibold">Claims</h2>
				{placed.length > 0 && (
					<p className="text-sm text-kumo-subtle tabular-nums" role="status">
						{working > 0
							? `${done} of ${placed.length} checked`
							: `${placed.length} checked`}
					</p>
				)}
			</div>
			{note && <p className="text-sm text-kumo-subtle">{note}</p>}
			{check?.state === "spotting" && (
				<p
					className="flex items-center gap-2 text-sm text-kumo-subtle"
					role="status"
				>
					<Loader size={16} /> Finding the claims in your script
				</p>
			)}
			{check?.state === "failed" && (
				<Banner
					variant="error"
					title="The check didn’t finish"
					description="Your script is safe. Press Check to try again."
				/>
			)}
			{check?.skipped && (
				<Banner
					variant="alert"
					description={`${check.skipped} ${check.skipped === 1 ? "claim wasn’t" : "claims weren’t"} checked: you’ve used this month’s allowance.`}
				/>
			)}
			{!check && !loading && !note && (
				<p className="text-sm text-kumo-subtle">
					Check your script and each factual claim gets a verdict, with the
					exact words behind it.
				</p>
			)}
			{check?.state === "spotted" && placed.length === 0 && !loading && (
				<p className="text-sm text-kumo-subtle">
					No factual claims here, so there’s nothing to source.
				</p>
			)}
			<ul className="flex flex-col gap-3">
				{placed.map((one) => (
					<ClaimCard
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
		</section>
	);
}

function Title({ script }: { script: Script }) {
	const [title, setTitle] = useState(script.title);
	const rename = useMutation(api.scripts.rename);
	useEffect(() => setTitle(script.title), [script.title]);
	return (
		<input
			aria-label="Script title"
			className="-mx-2 min-w-0 flex-1 truncate rounded-md px-2 py-1 text-xl font-semibold tracking-tight outline-none hover:bg-kumo-tint focus:bg-kumo-base focus:ring focus:ring-kumo-line sm:max-w-md"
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

function Saved({
	state,
	error,
	retry,
}: {
	state: SaveState;
	error: string | null;
	retry: () => void;
}) {
	return (
		<p className="text-sm text-kumo-subtle" role="status">
			{state === "saved" && "Saved"}
			{state === "saving" && "Saving…"}
			{state === "failed" && (
				<span className="text-kumo-danger">
					Not saved. {error}{" "}
					<button type="button" className="underline" onClick={retry}>
						Try again
					</button>
				</span>
			)}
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
						shape="square"
						icon={DotsThreeIcon}
						aria-label="More for this script"
					/>
				}
			/>
			<DropdownMenu.Content>
				<DropdownMenu.Item
					icon={CopyIcon}
					onClick={() => copy(text, "Script copied")}
				>
					Copy script
				</DropdownMenu.Item>
				<DropdownMenu.Item
					icon={DownloadSimpleIcon}
					disabled={cites.length === 0}
					onClick={() =>
						download(
							fileName(`${title} sources`, "md"),
							new Blob([sourcesFile(title, cites)], { type: "text/markdown" }),
						)
					}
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

/** Evidence for the lines still in the script, each quote once. */
function usedSources(placed: readonly PlacedClaim[]): Citable[] {
	const byId = new Map<string, Citable>();
	for (const { claim, span } of placed) {
		if (!span) continue;
		for (const quote of claim.evidence) byId.set(quote._id, quote.cite);
	}
	return [...byId.values()];
}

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
