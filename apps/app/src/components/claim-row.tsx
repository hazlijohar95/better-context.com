import { api } from "@better-context/backend/api";
import { plainText } from "@better-context/backend/lib/draft";
import { emptyLinks, isDoubt } from "@better-context/backend/lib/fixes";
import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	ArrowSquareOutIcon,
	CheckCircleIcon,
	CircleIcon,
	ClockCounterClockwiseIcon,
	FilmStripIcon,
	LinkBreakIcon,
	PencilSimpleIcon,
	PlusIcon,
	QuestionIcon,
	QuotesIcon,
	WarningCircleIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
	NEEDS_PLAN,
	useBlocked,
	useCanWork,
	useIsExample,
} from "../lib/access";
import { attempt } from "../lib/act";
import {
	byWeight,
	type Claim,
	type Fix,
	fixFor,
	needsYou,
	type PlacedClaim,
	type Standing,
} from "../lib/claims";
import { useOffline } from "../lib/connection";
import { useAddFile } from "../lib/files";
import { useKeepQuote } from "../lib/optimistic";
import { ClipMaker } from "./clip-maker";
import { FileButton } from "./file-button";
import { Proof } from "./quote";
import { Rewrite } from "./rewrite";
import { glide, ownPane } from "./screen";

/** What the user can do with a line. The draft page carries it out. */
export type Decide = {
	/** Puts other words in the line's place. */
	reword: (placed: PlacedClaim, words: string) => void;
	cut: (placed: PlacedClaim) => void;
	/** Leaves it as it is, or takes that back. */
	keep: (placed: PlacedClaim, kept: boolean) => void;
};

const good = <CheckCircleIcon weight="fill" className="text-kumo-success" />;
const quiet = <CheckCircleIcon weight="fill" className="text-kumo-subtle" />;

/** How each standing looks and reads. `line` is for the strip of all claims. */
export const LOOKS: Record<
	Standing,
	{ label: string; icon: ReactNode; ink: string; line: string }
> = {
	contradicted: {
		label: "Contradicted",
		icon: <XCircleIcon weight="fill" className="text-kumo-danger" />,
		ink: "text-kumo-danger",
		line: "bg-(--text-color-kumo-danger)",
	},
	misquoted: {
		label: "The quote’s words differ",
		icon: <QuotesIcon weight="fill" className="text-kumo-danger" />,
		ink: "text-kumo-danger",
		line: "bg-(--text-color-kumo-danger)",
	},
	link: {
		label: "Your link doesn’t say this",
		icon: <LinkBreakIcon weight="bold" className="text-kumo-danger" />,
		ink: "text-kumo-danger",
		line: "bg-(--text-color-kumo-danger)",
	},
	unquoted: {
		label: "Quote not found",
		icon: <QuotesIcon weight="fill" className="text-kumo-subtle" />,
		ink: "text-kumo-subtle",
		line: "bg-(--text-color-kumo-subtle)",
	},
	needs_context: {
		label: "Needs context",
		icon: <WarningCircleIcon weight="fill" className="text-kumo-warning" />,
		ink: "text-kumo-warning",
		line: "bg-kumo-warning",
	},
	no_source: {
		label: "No source found",
		icon: <QuestionIcon weight="fill" className="text-kumo-subtle" />,
		ink: "text-kumo-subtle",
		line: "bg-(--text-color-kumo-subtle)",
	},
	unsure: {
		label: "We’re not sure",
		icon: <QuestionIcon weight="fill" className="text-kumo-warning" />,
		ink: "text-kumo-warning",
		line: "bg-kumo-warning",
	},
	newer: {
		label: "There may be a newer figure",
		icon: (
			<ClockCounterClockwiseIcon weight="bold" className="text-kumo-warning" />
		),
		ink: "text-kumo-warning",
		line: "bg-kumo-warning",
	},
	failed: {
		label: "Couldn’t check this one",
		icon: <XCircleIcon className="text-kumo-danger" />,
		ink: "",
		line: "bg-kumo-line",
	},
	working: {
		label: "",
		icon: <Loader size={20} />,
		ink: "",
		line: "bg-kumo-line",
	},
	supported: {
		label: "Holds up",
		icon: good,
		ink: "",
		line: "bg-kumo-success",
	},
	reworded: {
		label: "Fixed",
		icon: good,
		ink: "",
		line: "bg-kumo-success",
	},
	kept: {
		label: "Kept as it is",
		icon: quiet,
		ink: "",
		line: "bg-(--text-color-kumo-subtle)",
	},
	changed: {
		label: "Changed or cut since the check",
		icon: <PencilSimpleIcon className="text-kumo-subtle" />,
		ink: "",
		line: "bg-kumo-line",
	},
};

const ROLES = {
	supports: "Backs it",
	limits: "Changes how to read it",
	contradicts: "Goes against it",
} as const;

type Quote = Claim["evidence"][number];

export const claimButton = (claimId: string) => `claim-${claimId}`;

export function ClaimRow({
	placed,
	open,
	onOpen,
	decide,
}: {
	placed: PlacedClaim;
	open: boolean;
	onOpen: () => void;
	decide: Decide;
}) {
	const { claim, line, standing } = placed;
	const row = useRef<HTMLLIElement>(null);
	useEffect(() => {
		// Only the panel moves. Scrolling anything else would take the draft away.
		if (!open || !row.current) return;
		ownPane(row.current)?.scrollTo({
			top: row.current.offsetTop - 12,
			behavior: glide(),
		});
	}, [open]);

	const { label, icon, ink } = LOOKS[standing];
	const waiting = standing === "working" && claim.status === "waiting";
	const shown = open && standing !== "working";
	return (
		<li ref={row} className="claim-arrives">
			<button
				type="button"
				id={claimButton(claim._id)}
				className="flex min-h-11 w-full items-start gap-3 rounded-md py-2.5 text-left"
				aria-expanded={shown}
				onClick={onOpen}
			>
				<span className="mt-0.5 shrink-0 text-xl leading-none">
					{waiting ? <CircleIcon className="text-kumo-subtle" /> : icon}
				</span>
				<span
					className="flex min-w-0 flex-col"
					role={standing === "working" ? "status" : undefined}
				>
					<span className={`font-semibold ${ink}`}>
						{standing === "working" ? step(claim) : label}
					</span>
					{!shown && (
						<span className="text-sm text-pretty text-kumo-subtle">
							{plainText(line)}
						</span>
					)}
				</span>
			</button>
			{shown && (
				<div className="flex flex-col gap-5 pt-1 pb-7">
					{standing === "failed" ? (
						<Retry claim={claim} />
					) : (
						<Finding placed={placed} decide={decide} />
					)}
				</div>
			)}
		</li>
	);
}

/** What is happening to a claim right now. */
function step({ status, sites = [], pages = 0 }: Claim): string {
	if (status === "waiting") return "Waiting its turn";
	if (status === "searching") return "Looking in your sources and searching";
	const named = sites.slice(0, 2);
	const more = sites.length - named.length;
	const whose =
		named.length === 0
			? `${pages} ${pages === 1 ? "page" : "pages"}`
			: more > 0
				? `${named.join(", ")} and ${more} more`
				: named.join(" and ");
	return status === "reading" ? `Reading ${whose}` : `Comparing with ${whose}`;
}

function Retry({ claim }: { claim: Claim }) {
	const [busy, setBusy] = useState(false);
	// Already counted, so it needs no plan.
	const offline = useOffline();
	const retry = useMutation(api.checks.retry);
	return (
		<>
			<p>{claim.plain ?? claim.text}</p>
			<p className="text-kumo-subtle">
				The pages or the check didn’t answer. The rest of your draft isn’t
				affected.
			</p>
			<Button
				className="self-start"
				loading={busy}
				disabled={offline}
				title={offline ? "You’re offline" : undefined}
				onClick={async () => {
					setBusy(true);
					await attempt("We couldn’t try again", retry({ claimId: claim._id }));
					setBusy(false);
				}}
			>
				Try again
			</Button>
		</>
	);
}

/** What to do about a line when there is no fix the sources would back. */
const NEXT: Partial<Record<Standing, string>> = {
	contradicted:
		"We don’t have a safe rewrite for this one. Correct the line, or cut it.",
	needs_context:
		"We don’t have a safe rewrite for this one. Add what’s missing, or cut the line.",
	misquoted: "Correct the quote, or cut it.",
	link: "Link to a page that says this, or cut the line.",
	unquoted:
		"None of the pages we read has these words. Check the quote, or add where it’s from.",
	unsure:
		"We read the sources twice and came to different answers. Read the quote, then decide.",
	newer:
		"Your source backs this line, but a page published after it gives another figure.",
	no_source: "Add a source you know, say it as your own view, or cut the line.",
};

function Finding({ placed, decide }: { placed: PlacedClaim; decide: Decide }) {
	const { claim, facts, line, standing } = placed;
	const open = needsYou(placed);
	const fix = open ? fixFor(placed) : undefined;
	// A new link changes nothing a reader sees, so there is nothing to compare.
	const rewrite = fix && fix.kind !== "link" ? fix.to : undefined;
	const empty = open ? emptyLinks(facts, line) : [];
	return (
		<>
			{rewrite ? (
				<Rewrite from={line} to={rewrite} />
			) : standing === "reworded" ? (
				<Rewrite from={facts.text} to={line} />
			) : (
				<p className={open ? "text-kumo-subtle" : ""}>{plainText(line)}</p>
			)}
			{empty.map(({ url, says }) => (
				<p key={url}>
					<a
						href={url}
						target="_blank"
						rel="noreferrer"
						className="text-kumo-link hover:underline"
					>
						{host(url)}
					</a>{" "}
					{says === "contradicts"
						? "says something else."
						: "doesn’t say this anywhere on the page."}
				</p>
			))}
			{open && !fix && (
				<p className="text-xl leading-snug font-medium tracking-tight text-pretty">
					{NEXT[standing]}
				</p>
			)}
			{open && <Choices placed={placed} fix={fix} decide={decide} />}
			{standing === "reworded" && (
				<Button
					className="self-start"
					onClick={() => decide.reword(placed, claim.text)}
				>
					Put my line back
				</Button>
			)}
			{standing === "kept" && (
				<p className="text-kumo-subtle">
					You stand behind this line yourself, so it goes out without a source.
				</p>
			)}
			{(standing === "kept" || (claim.agreed && !open)) && (
				<Button
					className="self-start"
					onClick={() => decide.keep(placed, false)}
				>
					Look at it again
				</Button>
			)}
			{claim.reason && <p className="text-pretty">{claim.reason}</p>}
			{open && claim.unsure && standing !== "unsure" && (
				<p className="text-pretty text-kumo-subtle">
					We read the sources twice and came to different answers, so read the
					quote before you change the line.
				</p>
			)}
			{claim.links
				.filter(({ says }) => says === "unread")
				.map(({ url }) => (
					<Unread key={url} url={url}>
						We couldn’t open your link to {host(url)}, so we don’t know what it
						says.
					</Unread>
				))}
			{claim.unopened?.map((url) => (
				<Unread key={url} url={url}>
					We couldn’t open the page you added on {host(url)}, so it wasn’t
					compared.
				</Unread>
			))}
			{claim.links
				.filter(({ says }) => says === "unsure")
				.map(({ url }) => (
					<p key={url} className="text-kumo-subtle">
						We couldn’t tell whether your link to {host(url)} says this.
					</p>
				))}
			{open && standing === "no_source" && (
				<a
					href={`https://www.google.com/search?q=${encodeURIComponent(claim.plain ?? claim.text)}`}
					target="_blank"
					rel="noreferrer"
					className="flex items-center gap-1 self-start text-kumo-link hover:underline"
				>
					Search Google for this line <ArrowSquareOutIcon />
				</a>
			)}
			{claim.newer && (
				<Proof
					quote={claim.newer}
					label="The newer figure"
					lead={standing === "newer"}
					action={<Keep quote={claim.newer} />}
				/>
			)}
			<Evidence placed={placed} />
		</>
	);
}

const host = (url: string) =>
	url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/s, "");
const bare = (url: string) =>
	url.replace(/^https?:\/\/(www\.)?/, "").replace(/[/?#]*$/, "");

/** A page we couldn't open says nothing, for or against. */
function Unread({ url, children }: { url: string; children: ReactNode }) {
	const save = useMutation(api.sources.save);
	const navigate = useNavigate();
	const blocked = useBlocked();
	const [busy, setBusy] = useState(false);
	return (
		<p className="text-kumo-subtle">
			{children}{" "}
			<button
				type="button"
				className="underline disabled:no-underline"
				disabled={blocked !== null || busy}
				title={blocked ?? undefined}
				onClick={async () => {
					setBusy(true);
					const saved = await attempt("The page wasn’t saved", save({ url }));
					setBusy(false);
					if (!saved) return;
					await navigate({
						to: "/sources/$sourceId",
						params: { sourceId: saved.sourceId },
					});
				}}
			>
				Paste its text
			</button>
		</p>
	);
}

const PRESS: Record<Fix["kind"], string> = {
	words: "Use the exact words",
	link: "Link to a page that says it",
	wording: "Use this wording",
};

function Choices({
	placed,
	fix,
	decide,
}: {
	placed: PlacedClaim;
	fix: Fix | undefined;
	decide: Decide;
}) {
	const { claim, facts, line, standing } = placed;
	const [doing, setDoing] = useState<"editing" | "adding" | null>(null);
	if (doing === "editing") {
		return (
			<LineEditor
				line={line}
				save={(words) => decide.reword(placed, words)}
				close={() => setDoing(null)}
			/>
		);
	}
	if (doing === "adding") {
		return <AddSource claim={claim} line={line} close={() => setDoing(null)} />;
	}
	const better = facts.evidence.find((e) => e.role === "supports" && e.url);
	const unsourced = standing === "no_source" || standing === "unquoted";
	const doubted = isDoubt(standing);
	return (
		<div className="flex flex-wrap gap-2">
			{fix && (
				<Button variant="primary" onClick={() => decide.reword(placed, fix.to)}>
					{fix.kind === "link" && better?.url
						? `Link to ${host(better.url)} instead`
						: PRESS[fix.kind]}
				</Button>
			)}
			{standing !== "misquoted" && (
				<Button
					variant={unsourced && !fix ? "primary" : "secondary"}
					onClick={() => setDoing("adding")}
				>
					Add a source
				</Button>
			)}
			<Button onClick={() => setDoing("editing")}>Edit the line</Button>
			<Button onClick={() => decide.cut(placed)}>Cut it</Button>
			<Button
				variant={doubted ? "primary" : "ghost"}
				className={doubted ? "order-first" : ""}
				onClick={() => decide.keep(placed, true)}
			>
				{unsourced
					? "It’s our own, keep it"
					: standing === "unsure"
						? "It holds up"
						: "Keep it as is"}
			</Button>
		</div>
	);
}

/** A page or a file that should settle the line. It is judged again with it. */
function AddSource({
	claim,
	line,
	close,
}: {
	claim: Claim;
	/** As it reads now, which is what gets judged. */
	line: string;
	close: () => void;
}) {
	const [url, setUrl] = useState("");
	const [busy, setBusy] = useState(false);
	const give = useMutation(api.checks.give);
	const file = useAddFile();
	const blocked = useBlocked();
	return (
		<form
			className="flex w-full flex-col gap-2"
			onSubmit={async (event) => {
				event.preventDefault();
				if (url.trim() === "" || busy) return;
				setBusy(true);
				const done = await attempt(
					"The source wasn’t added",
					give({ claimId: claim._id, line, source: { url } }),
				);
				setBusy(false);
				if (done !== undefined) close();
			}}
		>
			<Input
				autoFocus
				aria-label="Link to a source"
				placeholder="Paste a link"
				className="w-full"
				value={url}
				onChange={(event) => setUrl(event.target.value)}
			/>
			<div className="flex flex-wrap gap-2">
				<Button
					type="submit"
					variant="primary"
					loading={busy}
					disabled={blocked !== null || url.trim() === ""}
					title={
						blocked ?? (url.trim() === "" ? "Paste a link first" : undefined)
					}
				>
					Check with this
				</Button>
				<FileButton
					loading={file.reading}
					blocked={blocked}
					onFile={async (chosen) => {
						const sourceId = await file.add(chosen);
						if (!sourceId) return;
						const done = await attempt(
							"The file is in your Library, but the line wasn’t checked",
							give({ claimId: claim._id, line, source: { sourceId } }),
						);
						if (done !== undefined) close();
					}}
				>
					Use a file
				</FileButton>
				<Button variant="ghost" onClick={close}>
					Cancel
				</Button>
			</div>
			{blocked && <p className="text-sm text-kumo-subtle">{blocked}.</p>}
		</form>
	);
}

function LineEditor({
	line,
	save,
	close,
}: {
	line: string;
	save: (words: string) => void;
	close: () => void;
}) {
	const [words, setWords] = useState(line);
	const id = useId();
	const ready = words.trim() !== "" && words.trim() !== line;
	return (
		<form
			className="flex flex-col gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				if (ready) save(words.trim());
			}}
		>
			<label htmlFor={id} className="text-sm text-kumo-subtle">
				Your new line
			</label>
			<textarea
				id={id}
				// biome-ignore lint/a11y/noAutofocus: they just asked to type here
				autoFocus
				className="field-sizing-content min-h-20 w-full resize-none rounded-lg bg-kumo-base px-3 py-2 text-base ring ring-kumo-line outline-none focus:ring-2 focus:ring-kumo-brand"
				value={words}
				onChange={(event) => setWords(event.target.value)}
				onFocus={(event) => {
					const { length } = event.currentTarget.value;
					event.currentTarget.setSelectionRange(length, length);
				}}
				onKeyDown={(event) => {
					if (event.key === "Escape") close();
					if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
						event.currentTarget.form?.requestSubmit();
					}
				}}
			/>
			<div className="flex gap-2">
				<Button type="submit" variant="primary" disabled={!ready}>
					Save the line
				</Button>
				<Button variant="ghost" onClick={close}>
					Cancel
				</Button>
			</div>
		</form>
	);
}

/** The quote that decides it, in full view. The others wait behind a button. */
function Evidence({ placed }: { placed: PlacedClaim }) {
	const { claim } = placed;
	const [all, setAll] = useState(false);
	const [clip, setClip] = useState<readonly Quote[] | null>(null);
	const [lead, ...rest] = byWeight(placed);
	if (!lead) return null;
	const unsettled = claim.verdict === "no_source";
	const labelOf = ({ said, role, cite }: Quote) => {
		if (said !== undefined) return "Where the quote is";
		if (unsettled) return undefined;
		const theirs = claim.links.some(
			({ url }) => cite.url && bare(url) === bare(cite.url),
		);
		return theirs ? `${ROLES[role]}, from your link` : ROLES[role];
	};
	return (
		<>
			<Proof
				quote={lead}
				label={
					unsettled && lead.said === undefined
						? "The closest we found"
						: labelOf(lead)
				}
				lead
				action={<Keep quote={lead} />}
			/>
			{rest.length > 0 && (
				<div className="flex flex-wrap items-center gap-2">
					<Button size="sm" aria-expanded={all} onClick={() => setAll(!all)}>
						{all
							? "Hide the others"
							: `${rest.length} more ${rest.length === 1 ? "quote" : "quotes"}`}
					</Button>
					<Button
						size="sm"
						variant="ghost"
						icon={FilmStripIcon}
						onClick={() => setClip(byDate([lead, ...rest]))}
					>
						Make a clip of all {rest.length + 1}
					</Button>
				</div>
			)}
			{all &&
				rest.map((quote) => (
					<Proof
						key={quote._id}
						quote={quote}
						label={labelOf(quote)}
						action={<Keep quote={quote} />}
					/>
				))}
			{clip && (
				<ClipMaker
					title={claim.plain ?? claim.text}
					quotes={clip}
					about={claim._id}
					close={() => setClip(null)}
				/>
			)}
		</>
	);
}

/** Oldest first when every quote is dated, so a change reads as a change. */
function byDate(evidence: readonly Quote[]): readonly Quote[] {
	return evidence.every(({ cite }) => cite.date)
		? [...evidence].sort((a, b) =>
				(a.cite.date?.value ?? "").localeCompare(b.cite.date?.value ?? ""),
			)
		: evidence;
}

function Keep({ quote }: { quote: Pick<Quote, "_id" | "kept"> }) {
	const keep = useKeepQuote();
	const canWork = useCanWork();
	// Its pages aren't in anyone's account, so there is nothing to save.
	if (useIsExample()) return null;
	if (quote.kept) {
		return (
			<span className="px-2 text-sm text-kumo-subtle" role="status">
				Saved
			</span>
		);
	}
	return (
		<Button
			size="sm"
			variant="ghost"
			icon={PlusIcon}
			disabled={!canWork}
			title={canWork ? undefined : NEEDS_PLAN}
			onClick={() =>
				attempt("The quote wasn’t saved", keep({ quoteId: quote._id }))
			}
		>
			Save to Library
		</Button>
	);
}
