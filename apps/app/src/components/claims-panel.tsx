import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import {
	CLAIM_DAYS,
	CLAIMS,
	CLAIMS_AT_ONCE,
	FREE_CLAIMS,
} from "@better-context/backend/lib/plan";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import {
	CaretDownIcon,
	DownloadSimpleIcon,
	PaperPlaneTiltIcon,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import chatWithDoc from "wobli/icons/chat-with-doc";
import searchMagnifier from "wobli/icons/search-magnifier";
import smartSummary from "wobli/icons/smart-summary";
import taskChecklist from "wobli/icons/task-checklist";
import { useAccess, useClaimsLeft } from "../lib/access";
import { attempt } from "../lib/act";
import { needsYou, type PlacedClaim, summary } from "../lib/claims";
import { useOffline } from "../lib/connection";
import { ClaimRow, type Decide, LOOKS } from "./claim-row";
import { Picture } from "./picture";
import { Panel } from "./screen";

type Check = FunctionReturnType<typeof api.scripts.get>["check"];

/** Takes the focus once nothing in the list needs it. */
export const HEADLINE = "claims-headline";

/** The check as an editor would hand it back: the result, then what to fix. */
export function ClaimsPanel({
	check,
	placed,
	loading,
	note,
	again,
	current,
	setCurrent,
	decide,
	finish,
	download,
}: {
	check: Check;
	placed: readonly PlacedClaim[];
	loading: boolean;
	/** Why the draft can't be checked right now. */
	note: string | null;
	/** Runs the check again, when it can be. */
	again: (() => void) | null;
	current: string | null;
	setCurrent: (id: string | null) => void;
	decide: Decide;
	finish: () => void;
	download: () => void;
}) {
	const { state } = useAccess();
	const claims = useClaimsLeft();
	const [unfolded, setUnfolded] = useState(false);
	const todo = placed.filter(
		(one) => needsYou(one) || one.standing === "working",
	);
	const settled = placed.filter((one) => !todo.includes(one));
	const failed = placed.filter(({ standing }) => standing === "failed");
	const finished =
		check?.state === "spotted" && placed.length > 0 && todo.length === 0;
	const showSettled =
		unfolded || settled.some(({ claim }) => claim._id === current);

	const rows = (some: readonly PlacedClaim[]) =>
		some.map((one) => (
			<ClaimRow
				key={one.claim._id}
				placed={one}
				open={current === one.claim._id}
				onOpen={() =>
					setCurrent(current === one.claim._id ? null : one.claim._id)
				}
				decide={decide}
			/>
		));

	const { title, detail } = headline(check, placed, loading);
	const none = !loading && placed.length === 0;
	const spotting = check?.state === "spotting";
	return (
		<Panel title="Claims" roomy>
			<div className="flex flex-col gap-6 px-5 pt-8 pb-12 @6xl:px-7">
				<div>
					{none && !check && <Picture icon={chatWithDoc} />}
					{none && spotting && <Picture icon={searchMagnifier} busy />}
					{none && check?.state === "spotted" && !check.skipped && (
						<Picture icon={smartSummary} />
					)}
					{finished && <Picture icon={taskChecklist} />}
					<h2
						id={HEADLINE}
						tabIndex={-1}
						className="text-2xl font-semibold tracking-tight text-balance outline-none"
					>
						{title}
					</h2>
					{detail && (
						<p className="mt-1.5 text-pretty text-kumo-subtle" role="status">
							{detail}
						</p>
					)}
					{note && <p className="mt-1.5 text-kumo-subtle">{note}</p>}
					{placed.length > 0 && (
						<div
							aria-hidden="true"
							className="mt-4 flex h-2 items-center gap-1"
						>
							{placed.map(({ claim, standing }) => (
								<span
									key={claim._id}
									className={`flex-1 rounded-full transition-[height,background-color] duration-300 ${LOOKS[standing].line} ${claim._id === current ? "h-2" : "h-1"}`}
								/>
							))}
						</div>
					)}
				</div>
				{!check && !loading && <HowItWorks />}
				{check?.state === "failed" && (
					<Banner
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
								: `you’ve used your ${CLAIMS} claims for these ${CLAIM_DAYS} days.${claims?.fullAt ? ` You get ${CLAIMS} more on ${formatDay(claims.fullAt)}.` : ""}`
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
				{failed.length > 1 && <RetryAll placed={failed} />}
				{finished && (
					<div className="flex flex-wrap gap-2">
						<Button
							variant="primary"
							data-tour="copy"
							icon={PaperPlaneTiltIcon}
							onClick={finish}
						>
							Copy it with its sources
						</Button>
						<Button icon={DownloadSimpleIcon} onClick={download}>
							Download sources
						</Button>
					</div>
				)}
				{todo.length > 0 && (
					<ul className="flex flex-col gap-1">{rows(todo)}</ul>
				)}
				{settled.length > 0 && (
					<div className="border-t border-kumo-hairline pt-3">
						<button
							type="button"
							aria-expanded={showSettled}
							className="flex min-h-11 w-full items-center gap-3 rounded-md text-left"
							onClick={() => {
								if (showSettled && current) setCurrent(null);
								setUnfolded(!showSettled);
							}}
						>
							<span className="shrink-0 text-xl leading-none">
								{LOOKS.supported.icon}
							</span>
							<span className="flex-1">{settledLine(settled)}</span>
							<CaretDownIcon
								className={`text-kumo-subtle transition-transform ${showSettled ? "rotate-180" : ""}`}
							/>
						</button>
						{showSettled && (
							<ul className="mt-1 flex flex-col gap-1">{rows(settled)}</ul>
						)}
					</div>
				)}
			</div>
		</Panel>
	);
}

function settledLine(settled: readonly PlacedClaim[]): string {
	const asWritten = settled.filter((one) => one.standing === "supported");
	const yours = settled.length - asWritten.length;
	return [
		...(asWritten.length > 0
			? [
					`${asWritten.length} ${asWritten.length === 1 ? "holds" : "hold"} up as written`,
				]
			: []),
		...(yours > 0 ? [`${yours} settled by you`] : []),
	].join(", ");
}

/** The one thing to know now, and a line about it. */
function headline(
	check: Check,
	placed: readonly PlacedClaim[],
	loading: boolean,
): { title: string; detail?: string } {
	const working = placed.filter(({ standing }) => standing === "working");
	const open = placed.filter(needsYou).length;
	const spotting = check?.state === "spotting";
	if (loading) return { title: "Claims" };
	if (spotting && placed.length === 0) {
		return {
			title: "Finding the claims",
			detail: "Each one shows up here as soon as it’s found.",
		};
	}
	if (spotting || working.length > 0) {
		const done = placed.length - working.length;
		return {
			title: `Checking ${placed.length} ${placed.length === 1 ? "claim" : "claims"}`,
			detail: [
				spotting ? "Still looking for more." : `${done} done.`,
				...(open > 0 ? ["You can start on the ones that are done."] : []),
			].join(" "),
		};
	}
	if (placed.length === 0) {
		if (check?.skipped) return { title: "Nothing was checked" };
		if (check?.state === "spotted") {
			return {
				title: "Nothing to source",
				detail: "There are no factual claims in this draft.",
			};
		}
		return { title: check ? "Check your draft" : "How a check works" };
	}
	if (open > 0) {
		return {
			title: `${open} ${open === 1 ? "line needs" : "lines need"} you`,
			detail: summary(placed),
		};
	}
	const changed = placed.some(({ standing }) => standing === "changed");
	const more = Boolean(check?.left || check?.skipped);
	if (more)
		return { title: "Nothing left to look at", detail: summary(placed) };
	return changed
		? {
				title: "Nothing left to look at",
				detail:
					"Some lines aren’t the ones we checked any more. Check the changes to be sure of them.",
			}
		: { title: "Every claim we found is settled", detail: summary(placed) };
}

/** What pressing the button does, and costs, for a draft that wasn’t checked. */
function HowItWorks() {
	const claims = useClaimsLeft();
	const steps = [
		{
			title: "Paste your draft, links and all",
			body: "The finished text you’re about to post.",
		},
		{
			title: "Press “Check draft”",
			body: "Claude, Anthropic’s AI, picks out every fact, number and quote. Each one is compared with the page you link to, your Library and the web.",
		},
		{
			title: "Fix the lines that don’t hold up",
			body: "You see what the source says and a wording that fits it. Then copy the draft with its sources.",
		},
	];
	return (
		<>
			<ol className="flex flex-col gap-5">
				{steps.map(({ title, body }, n) => (
					<li key={title} className="flex gap-3">
						<span
							aria-hidden="true"
							className="flex size-6 shrink-0 items-center justify-center rounded-full bg-kumo-tint text-sm font-medium tabular-nums"
						>
							{n + 1}
						</span>
						<div>
							<p className="font-medium">{title}</p>
							<p className="mt-0.5 text-pretty text-kumo-subtle">{body}</p>
						</div>
					</li>
				))}
			</ol>
			<div className="flex flex-col gap-2 border-t border-kumo-hairline pt-4 text-sm text-kumo-subtle">
				{claims && (
					<p>
						Each fact, number or quote uses 1 claim. You have {claims.left} of{" "}
						{CLAIMS} left. Lines already checked don’t count again.
					</p>
				)}
				<p>
					Your draft goes to Anthropic. Only searches about its claims go to a
					search engine.
				</p>
				<p>
					<Link to="/example" className="text-kumo-link underline">
						See a finished check
					</Link>
				</p>
			</div>
		</>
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
