import { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	ArrowSquareOutIcon,
	CheckCircleIcon,
	CircleIcon,
	FilmStripIcon,
	PencilSimpleIcon,
	PlusIcon,
	QuestionIcon,
	WarningCircleIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import {
	type ReactNode,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { NEEDS_PLAN, useBlocked, useCanWork } from "../lib/access";
import { attempt } from "../lib/act";
import {
	byWeight,
	type Claim,
	needsYou,
	type PlacedClaim,
	type Standing,
} from "../lib/claims";
import { useKeepQuote } from "../lib/optimistic";
import { compare, type Piece } from "../lib/words";
import { ClipMaker } from "./clip-maker";
import { Proof } from "./quote";
import { glide, ownPane } from "./screen";

/** What the user can do with a line. The script page carries it out. */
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
		line: "bg-kumo-danger",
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
		label: "Reworded",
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
		label: "Not in your script any more",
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
	const { claim, standing } = placed;
	const row = useRef<HTMLLIElement>(null);
	useEffect(() => {
		// Only the panel moves. Scrolling anything else would take the script away.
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
							{claim.text}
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
	if (status === "searching") return "Searching for the original";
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
	const blocked = useBlocked();
	const retry = useMutation(api.checks.retry);
	return (
		<>
			<p>{claim.text}</p>
			<p className="text-kumo-subtle">
				The pages or the check didn’t answer. The rest of your script isn’t
				affected.
			</p>
			<Button
				className="self-start"
				loading={busy}
				disabled={blocked !== null}
				title={blocked ?? undefined}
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

/** What to do about a line when there is no rewrite the sources would back. */
const NEXT: Partial<Record<Standing, string>> = {
	contradicted:
		"We don’t have a safe rewrite for this one. Correct the line, or cut it.",
	needs_context:
		"We don’t have a safe rewrite for this one. Add what’s missing, or cut the line.",
	no_source: "Say it as your own view, find a source, or cut the line.",
};

function Finding({ placed, decide }: { placed: PlacedClaim; decide: Decide }) {
	const { claim, standing } = placed;
	const open = needsYou(placed);
	const rewrite =
		open || standing === "reworded" ? claim.suggestion : undefined;
	return (
		<>
			{rewrite ? (
				<Rewrite from={claim.text} to={rewrite} />
			) : (
				<p className={open ? "text-kumo-subtle" : ""}>{claim.text}</p>
			)}
			{open && !rewrite && (
				<p className="text-xl leading-snug font-medium tracking-tight text-pretty">
					{NEXT[standing]}
				</p>
			)}
			{open && <Choices placed={placed} decide={decide} />}
			{standing === "reworded" && (
				<Button
					className="self-start"
					onClick={() => decide.reword(placed, claim.text)}
				>
					Put my line back
				</Button>
			)}
			{standing === "kept" && (
				<Button
					className="self-start"
					onClick={() => decide.keep(placed, false)}
				>
					Look at it again
				</Button>
			)}
			<p className="text-pretty">{claim.reason}</p>
			{open && standing === "no_source" && (
				<a
					href={`https://www.google.com/search?q=${encodeURIComponent(claim.text)}`}
					target="_blank"
					rel="noreferrer"
					className="flex items-center gap-1 self-start text-kumo-link hover:underline"
				>
					Search Google for this line <ArrowSquareOutIcon />
				</a>
			)}
			<Evidence claim={claim} />
		</>
	);
}

/** The line as it is above the line as it could be, with the changes marked. */
function Rewrite({ from, to }: { from: string; to: string }) {
	const marks = useMemo(() => compare(from, to), [from, to]);
	return (
		<div className="flex flex-col gap-2">
			<p className="text-kumo-subtle">
				<span className="sr-only">Your line: </span>
				{marks ? <Marked pieces={marks.from} as="del" /> : from}
			</p>
			<p className="text-xl leading-snug font-medium tracking-tight text-pretty">
				<span className="sr-only">Rewrite: </span>
				{marks ? <Marked pieces={marks.to} as="ins" /> : to}
			</p>
		</div>
	);
}

function Marked({
	pieces,
	as: Tag,
}: {
	pieces: readonly Piece[];
	as: "del" | "ins";
}) {
	let at = 0;
	return pieces.map(({ text, changed }) => {
		const key = at;
		at += text.length;
		if (!changed) return <span key={key}>{text}</span>;
		return (
			<Tag
				key={key}
				className={
					Tag === "del"
						? "decoration-kumo-danger"
						: "marker rounded-sm no-underline"
				}
			>
				{text}
			</Tag>
		);
	});
}

function Choices({ placed, decide }: { placed: PlacedClaim; decide: Decide }) {
	const { claim } = placed;
	const [editing, setEditing] = useState(false);
	if (editing) {
		return (
			<LineEditor
				line={claim.text}
				save={(words) => decide.reword(placed, words)}
				close={() => setEditing(false)}
			/>
		);
	}
	const { suggestion } = claim;
	return (
		<div className="flex flex-wrap gap-2">
			{suggestion && (
				<Button
					variant="primary"
					onClick={() => decide.reword(placed, suggestion)}
				>
					Use this wording
				</Button>
			)}
			<Button onClick={() => setEditing(true)}>Edit the line</Button>
			<Button onClick={() => decide.cut(placed)}>Cut it</Button>
			<Button variant="ghost" onClick={() => decide.keep(placed, true)}>
				Keep it as is
			</Button>
		</div>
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
function Evidence({ claim }: { claim: Claim }) {
	const [all, setAll] = useState(false);
	const [clip, setClip] = useState(false);
	const [lead, ...rest] = byWeight(claim);
	if (!lead) return null;
	const unsettled = claim.verdict === "no_source";
	return (
		<>
			<Proof
				quote={lead}
				label={unsettled ? "The closest we found" : undefined}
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
						onClick={() => setClip(true)}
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
						label={unsettled ? undefined : ROLES[quote.role]}
						action={<Keep quote={quote} />}
					/>
				))}
			{clip && (
				<ClipMaker
					title={claim.text}
					quotes={byDate(claim.evidence)}
					close={() => setClip(false)}
				/>
			)}
		</>
	);
}

/** Oldest first when every quote is dated, so a change reads as a change. */
function byDate(evidence: Claim["evidence"]) {
	const cites = evidence.map((quote) => quote.cite);
	return cites.every((cite) => cite.date)
		? [...cites].sort((a, b) =>
				(a.date?.value ?? "").localeCompare(b.date?.value ?? ""),
			)
		: cites;
}

function Keep({ quote }: { quote: Claim["evidence"][number] }) {
	const keep = useKeepQuote();
	const canWork = useCanWork();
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
