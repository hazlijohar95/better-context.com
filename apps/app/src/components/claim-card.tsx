import { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	CheckCircleIcon,
	CheckIcon,
	FilmStripIcon,
	PlusIcon,
	QuestionIcon,
	WarningCircleIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { NEEDS_PLAN, useCanWork } from "../lib/access";
import { attempt, toasts } from "../lib/act";
import { type Claim, isWorking, type PlacedClaim } from "../lib/claims";
import { ClipMaker } from "./clip-maker";
import { QuoteCard } from "./quote-card";

type Verdict = NonNullable<Claim["verdict"]>;

const VERDICTS: Record<Verdict, { label: string; icon: ReactNode }> = {
	supported: {
		label: "Supported",
		icon: <CheckCircleIcon weight="fill" className="text-kumo-success" />,
	},
	needs_context: {
		label: "Needs context",
		icon: <WarningCircleIcon weight="fill" className="text-kumo-warning" />,
	},
	contradicted: {
		label: "Contradicted",
		icon: <XCircleIcon weight="fill" className="text-kumo-danger" />,
	},
	no_source: {
		label: "No source found",
		icon: <QuestionIcon weight="fill" className="text-kumo-subtle" />,
	},
};

const ROLES = {
	supports: "Backs it",
	limits: "Changes how to read it",
	contradicts: "Goes against it",
} as const;

export function ClaimCard({
	placed: { claim, span, fixed },
	open,
	onOpen,
	replace,
}: {
	placed: PlacedClaim;
	open: boolean;
	onOpen: () => void;
	/** Swaps one wording for another in the script. */
	replace: (from: string, to: string) => void;
}) {
	const card = useRef<HTMLLIElement>(null);
	useEffect(() => {
		// Only the panel moves. Scrolling the page would take the script away.
		const panel = card.current?.closest("section");
		if (open && card.current && panel) {
			panel.scrollTo({ top: card.current.offsetTop - 12, behavior: "smooth" });
		}
	}, [open]);

	const working = isWorking(claim);
	return (
		<li
			ref={card}
			className={`scroll-m-20 rounded-lg bg-kumo-base ring ${open ? "ring-kumo-line" : "ring-kumo-hairline"}`}
		>
			<button
				type="button"
				className="flex w-full flex-col gap-1.5 rounded-lg p-4 text-left hover:bg-kumo-tint"
				aria-expanded={open}
				onClick={onOpen}
			>
				<Heading claim={claim} edited={span === null} fixed={fixed} />
				<span className="line-clamp-2 text-sm text-kumo-subtle">
					{claim.text}
				</span>
			</button>
			{open && !working && (
				<div className="flex flex-col gap-4 px-4 pt-2 pb-4">
					{claim.status === "failed" ? (
						<Retry claim={claim} />
					) : (
						<Finding
							claim={claim}
							edited={span === null}
							fixed={fixed}
							replace={replace}
						/>
					)}
				</div>
			)}
		</li>
	);
}

function Heading({
	claim,
	edited,
	fixed,
}: {
	claim: Claim;
	edited: boolean;
	fixed: boolean;
}) {
	const row = "flex items-center gap-2 font-medium";
	if (isWorking(claim)) {
		return (
			<span className={`${row} text-kumo-subtle`} role="status">
				<Loader size={16} /> {STEPS[claim.status](claim.pages)}
			</span>
		);
	}
	if (claim.status === "failed") {
		return (
			<span className={row}>
				<XCircleIcon className="text-kumo-danger" /> Couldn’t check this one
			</span>
		);
	}
	if (fixed) {
		return (
			<span className={row}>
				<CheckIcon weight="bold" className="text-kumo-success" /> Reworded
			</span>
		);
	}
	if (edited) {
		return (
			<span className={`${row} text-kumo-subtle`}>
				You changed this line since the check
			</span>
		);
	}
	const { icon, label } = VERDICTS[claim.verdict ?? "no_source"];
	return (
		<span className={row}>
			{icon} {label}
		</span>
	);
}

const pageCount = (pages = 0) => `${pages} ${pages === 1 ? "page" : "pages"}`;

const STEPS: Record<Claim["status"], (pages?: number) => string> = {
	waiting: () => "Waiting its turn",
	searching: () => "Searching for the original",
	reading: (pages) => `Reading ${pageCount(pages)}`,
	comparing: (pages) => `Comparing with ${pageCount(pages)}`,
	done: () => "",
	failed: () => "",
};

function Retry({ claim }: { claim: Claim }) {
	const [busy, setBusy] = useState(false);
	const canWork = useCanWork();
	const retry = useMutation(api.checks.retry);
	return (
		<>
			<p className="text-sm">
				The pages or the check didn’t answer. The rest of your script isn’t
				affected.
			</p>
			<Button
				className="self-start"
				size="sm"
				loading={busy}
				disabled={!canWork}
				title={canWork ? undefined : NEEDS_PLAN}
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

function Finding({
	claim,
	edited,
	fixed,
	replace,
}: {
	claim: Claim;
	edited: boolean;
	fixed: boolean;
	replace: (from: string, to: string) => void;
}) {
	const [clip, setClip] = useState(false);
	const { suggestion } = claim;
	return (
		<>
			<p className="text-base leading-relaxed">{claim.reason}</p>
			{suggestion && !edited && (
				<div className="flex flex-col gap-3 rounded-md bg-kumo-tint p-3">
					<p className="text-sm text-kumo-subtle">
						{fixed ? "Your script now says" : "Say it like this"}
					</p>
					<p className="text-base leading-relaxed">{suggestion}</p>
					{fixed ? (
						<Button
							size="sm"
							className="self-start"
							onClick={() => replace(suggestion, claim.text)}
						>
							Put my line back
						</Button>
					) : (
						<Button
							size="sm"
							variant="primary"
							className="self-start"
							onClick={() => replace(claim.text, suggestion)}
						>
							Use this wording
						</Button>
					)}
				</div>
			)}
			{claim.evidence.map((quote) => (
				<QuoteCard
					key={quote._id}
					quote={quote}
					label={ROLES[quote.role]}
					showSource
					action={<Keep quote={quote} />}
				/>
			))}
			{claim.evidence.length > 1 && (
				<Button
					icon={FilmStripIcon}
					className="self-start"
					onClick={() => setClip(true)}
				>
					Make a clip of all {claim.evidence.length}
				</Button>
			)}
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
	const keep = useMutation(api.quotes.keep);
	const canWork = useCanWork();
	const [busy, setBusy] = useState(false);
	if (quote.kept) {
		return <span className="text-sm text-kumo-subtle">In your Library</span>;
	}
	return (
		<Button
			size="sm"
			variant="ghost"
			icon={PlusIcon}
			loading={busy}
			disabled={!canWork}
			title={canWork ? undefined : NEEDS_PLAN}
			onClick={async () => {
				setBusy(true);
				const done = await attempt(
					"The quote wasn’t saved",
					keep({ quoteId: quote._id }),
				);
				setBusy(false);
				if (done !== undefined) toasts.add({ title: "Saved to your Library" });
			}}
		>
			Save to Library
		</Button>
	);
}
