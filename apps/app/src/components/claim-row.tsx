import { api } from "@better-context/backend/api";
import { wordDiff } from "@better-context/backend/lib/draft";
import {
	emptyLinks,
	type Problem,
	relinked,
	requoted,
} from "@better-context/backend/lib/fixes";
import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	ArrowSquareOutIcon,
	CheckCircleIcon,
	CheckIcon,
	FilmStripIcon,
	LinkBreakIcon,
	PlusIcon,
	QuestionIcon,
	QuotesIcon,
	UserCheckIcon,
	WarningCircleIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { NEEDS_PLAN, useBlocked, useCanWork } from "../lib/access";
import { attempt } from "../lib/act";
import { type Claim, isWorking, type PlacedClaim } from "../lib/claims";
import { useOffline } from "../lib/connection";
import { useAddFile } from "../lib/files";
import { useKeepQuote, useSetOwn } from "../lib/optimistic";
import { ClipMaker } from "./clip-maker";
import { FileButton } from "./file-button";
import { QuoteItem } from "./quote";
import { glide, ownPane } from "./screen";

const PROBLEMS: Record<Problem, { label: string; icon: ReactNode }> = {
	contradicted: {
		label: "Contradicted",
		icon: <XCircleIcon weight="fill" className="text-kumo-danger" />,
	},
	misquoted: {
		label: "The quote’s words differ",
		icon: <QuotesIcon weight="fill" className="text-kumo-danger" />,
	},
	link: {
		label: "Your link doesn’t say this",
		icon: <LinkBreakIcon weight="bold" className="text-kumo-danger" />,
	},
	unquoted: {
		label: "Quote not found",
		icon: <QuotesIcon weight="fill" className="text-kumo-subtle" />,
	},
	needs_context: {
		label: "Needs context",
		icon: <WarningCircleIcon weight="fill" className="text-kumo-warning" />,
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

type Replace = (from: string, to: string) => void;

export function ClaimRow({
	placed,
	open,
	onOpen,
	replace,
}: {
	placed: PlacedClaim;
	open: boolean;
	onOpen: () => void;
	/** Swaps one wording for another in the draft. */
	replace: Replace;
}) {
	const { claim } = placed;
	const row = useRef<HTMLLIElement>(null);
	useEffect(() => {
		// Only the panel moves. Scrolling anything else would take the draft away.
		if (!open || !row.current) return;
		ownPane(row.current)?.scrollTo({
			top: row.current.offsetTop,
			behavior: glide(),
		});
	}, [open]);

	return (
		<li ref={row} className="border-b border-kumo-hairline">
			<button
				type="button"
				className={`flex w-full flex-col gap-0.5 px-4 py-2.5 text-left hover:bg-kumo-tint ${open ? "bg-kumo-tint" : ""}`}
				aria-expanded={open}
				onClick={onOpen}
			>
				<Heading placed={placed} />
				<span
					className={`text-sm text-kumo-subtle ${open ? "" : "line-clamp-2"}`}
				>
					{claim.plain ?? claim.text}
				</span>
			</button>
			{open && !isWorking(claim) && (
				<div className="flex flex-col gap-4 px-4 pt-3 pb-5">
					{claim.status === "failed" ? (
						<Retry claim={claim} />
					) : (
						<Finding placed={placed} replace={replace} />
					)}
				</div>
			)}
		</li>
	);
}

function Heading({
	placed: { claim, span, fixed, problem },
}: {
	placed: PlacedClaim;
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
	if (span === null) {
		return (
			<span className={`${row} text-kumo-subtle`}>
				You changed this line since the check
			</span>
		);
	}
	if (claim.own) {
		return (
			<span className={row}>
				<UserCheckIcon weight="fill" className="text-kumo-subtle" /> Yours, not
				sourced
			</span>
		);
	}
	if (problem) {
		return (
			<span className={row}>
				{PROBLEMS[problem].icon} {PROBLEMS[problem].label}
			</span>
		);
	}
	return (
		<span className={row}>
			{fixed ? (
				<>
					<CheckIcon weight="bold" className="text-kumo-success" /> Fixed
				</>
			) : (
				<>
					<CheckCircleIcon weight="fill" className="text-kumo-success" />{" "}
					Supported
				</>
			)}
		</span>
	);
}

const pageCount = (pages = 0) => `${pages} ${pages === 1 ? "page" : "pages"}`;

const STEPS: Record<Claim["status"], (pages?: number) => string> = {
	waiting: () => "Waiting its turn",
	searching: () => "Reading your sources and searching",
	reading: (pages) => `Reading ${pageCount(pages)}`,
	comparing: (pages) => `Comparing with ${pageCount(pages)}`,
	done: () => "",
	failed: () => "",
};

function Retry({ claim }: { claim: Claim }) {
	const [busy, setBusy] = useState(false);
	const offline = useOffline();
	const retry = useMutation(api.checks.retry);
	return (
		<>
			<p className="text-sm">
				The pages or the check didn’t answer. The rest of your draft isn’t
				affected.
			</p>
			<Button
				className="self-start"
				size="sm"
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

function Finding({
	placed,
	replace,
}: {
	placed: PlacedClaim;
	replace: Replace;
}) {
	const { claim, facts, line, span, fixed, problem } = placed;
	const [clip, setClip] = useState(false);
	const { suggestion } = claim;
	const edited = span === null;
	const open = !edited && !claim.own;
	const reworded = fixed && line === suggestion;
	const unread = claim.links.filter(({ says }) => says === "unread");
	const sourced = claim.quotations.flatMap(({ found }) => found?.quote ?? []);
	return (
		<>
			{claim.quotations.map((quotation) => (
				<Quotation key={quotation.said} quotation={quotation} />
			))}
			{open && !reworded && <Fixes placed={placed} replace={replace} />}
			{claim.reason && <p>{claim.reason}</p>}
			{unread.map(({ url }) => (
				<Unread key={url} url={url} />
			))}
			{suggestion && open && (
				<div className="flex flex-col gap-2 rounded-md p-3 ring ring-kumo-line">
					<p className="text-sm text-kumo-subtle">
						{reworded ? "Your draft now says" : "Say it like this"}
					</p>
					<p className="[overflow-wrap:anywhere]">{suggestion}</p>
					{!reworded && (
						<Button
							size="sm"
							variant="primary"
							className="self-start"
							onClick={() => replace(line, suggestion)}
						>
							Use this wording
						</Button>
					)}
				</div>
			)}
			{fixed && open && (
				<Button
					size="sm"
					className="self-start"
					onClick={() => replace(line, facts.text)}
				>
					Put my line back
				</Button>
			)}
			{!edited && ((problem && problem !== "misquoted") || claim.own) && (
				<Settle claim={claim} problem={problem} />
			)}
			{claim.evidence.map((quote) => (
				<QuoteItem
					key={quote._id}
					quote={quote}
					label={
						quote.cite.url && isTheirs(claim, quote.cite.url)
							? `${ROLES[quote.role]}, from your link`
							: ROLES[quote.role]
					}
					showSource
					action={<Keep quote={quote} />}
				/>
			))}
			{sourced
				.filter((quote) => claim.evidence.every(({ _id }) => _id !== quote._id))
				.map((quote) => (
					<QuoteItem
						key={quote._id}
						quote={quote}
						label="Where the quote is"
						showSource
						action={<Keep quote={quote} />}
					/>
				))}
			{claim.evidence.length > 1 && (
				<Button
					size="sm"
					icon={FilmStripIcon}
					className="self-start"
					onClick={() => setClip(true)}
				>
					Make a clip of all {claim.evidence.length}
				</Button>
			)}
			{clip && (
				<ClipMaker
					title={claim.plain ?? claim.text}
					quotes={byDate(claim.evidence)}
					close={() => setClip(false)}
				/>
			)}
		</>
	);
}

const host = (url: string) =>
	url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/s, "");
const bare = (url: string) =>
	url.replace(/^https?:\/\/(www\.)?/, "").replace(/[/?#]*$/, "");
const isTheirs = (claim: Claim, url: string) =>
	claim.links.some((link) => bare(link.url) === bare(url));

/** The draft's quotation against the page's, word by word. */
function Quotation({
	quotation: { said, found },
}: {
	quotation: Claim["quotations"][number];
}) {
	if (!found) {
		return (
			<p className="text-sm">
				None of the pages we read has these words: “{said}”
			</p>
		);
	}
	const { publisher, text } = found.quote.cite;
	if (found.match === "exact") {
		return (
			<p className="flex items-start gap-1.5 text-sm">
				<CheckIcon className="mt-1 shrink-0 text-kumo-success" weight="bold" />
				The quote is word for word on {publisher}.
			</p>
		);
	}
	return (
		<div className="flex flex-col gap-1.5">
			<p className="text-sm text-kumo-subtle">
				Your draft, corrected to {publisher}
			</p>
			<p>
				“
				{wordDiff(said, text).map(({ kind, text }, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: the pieces only change together
					<span key={index}>
						{index > 0 && " "}
						{kind === "said" ? (
							<del className="text-kumo-danger">
								<span className="sr-only">You wrote: </span>
								{text}
							</del>
						) : kind === "page" ? (
							<ins className="marker no-underline">
								<span className="sr-only">The page says: </span>
								{text}
							</ins>
						) : (
							text
						)}
					</span>
				))}
				”
			</p>
		</div>
	);
}

/** What one press can put right, given how the line reads now. */
function Fixes({
	placed: { facts, line },
	replace,
}: {
	placed: PlacedClaim;
	replace: Replace;
}) {
	const words = requoted(facts, line);
	const link = relinked(facts, line);
	const empty = emptyLinks(facts).filter(
		({ url }) => !facts.text.includes(url) || line.includes(url),
	);
	const better = facts.evidence.find((e) => e.role === "supports" && e.url);
	return (
		<>
			{words && (
				<Button
					size="sm"
					variant="primary"
					className="self-start"
					onClick={() => replace(line, words)}
				>
					Use the exact words
				</Button>
			)}
			{empty.map(({ url, says }) => (
				<p key={url} className="text-sm">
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
			{link && better?.url && (
				<Button
					size="sm"
					variant="primary"
					className="self-start"
					onClick={() => replace(line, link)}
				>
					Link to {host(better.url)} instead
				</Button>
			)}
		</>
	);
}

/** A link we couldn't open says nothing, for or against. */
function Unread({ url }: { url: string }) {
	const save = useMutation(api.sources.save);
	const navigate = useNavigate();
	const blocked = useBlocked();
	const [busy, setBusy] = useState(false);
	return (
		<p className="text-sm text-kumo-subtle">
			We couldn’t open your link to {host(url)}, so we don’t know what it says.{" "}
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

/** The writer's own ways out: a source they know, or their word for it. */
function Settle({ claim, problem }: { claim: Claim; problem: Problem | null }) {
	const setOwn = useSetOwn();
	const [adding, setAdding] = useState(false);
	const own = (value: boolean) =>
		attempt("That wasn’t saved", setOwn({ claimId: claim._id, own: value }));
	if (claim.own) {
		return (
			<div className="flex flex-col items-start gap-2 text-sm">
				<p className="text-kumo-subtle">
					You stand behind this line yourself, so it goes out without a source.
				</p>
				<Button size="sm" onClick={() => own(false)}>
					Take that back
				</Button>
			</div>
		);
	}
	return (
		<div className="flex flex-col items-start gap-2 text-sm">
			{adding ? (
				<AddSource claim={claim} close={() => setAdding(false)} />
			) : (
				<div className="flex flex-wrap gap-2">
					<Button
						size="sm"
						icon={PlusIcon}
						autoFocus={false}
						onClick={() => setAdding(true)}
					>
						Add a source
					</Button>
					<Button size="sm" onClick={() => own(true)}>
						It’s our own data or view
					</Button>
				</div>
			)}
			{problem === "no_source" && (
				<a
					href={`https://www.google.com/search?q=${encodeURIComponent(claim.plain ?? claim.text)}`}
					target="_blank"
					rel="noreferrer"
					className="flex items-center gap-1 text-kumo-link hover:underline"
				>
					Search Google for this line <ArrowSquareOutIcon />
				</a>
			)}
		</div>
	);
}

/** A page or a file that should settle the line. It is judged again with it. */
function AddSource({ claim, close }: { claim: Claim; close: () => void }) {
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
					give({ claimId: claim._id, source: { url } }),
				);
				setBusy(false);
				if (done !== undefined) close();
			}}
		>
			<Input
				autoFocus
				size="sm"
				aria-label="Link to a source"
				placeholder="Paste a link"
				className="w-full"
				value={url}
				onChange={(event) => setUrl(event.target.value)}
			/>
			<div className="flex flex-wrap gap-2">
				<Button
					type="submit"
					size="sm"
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
					size="sm"
					loading={file.reading}
					blocked={blocked}
					onFile={async (chosen) => {
						const sourceId = await file.add(chosen);
						if (!sourceId) return;
						const done = await attempt(
							"The file is in your Library, but the line wasn’t checked",
							give({ claimId: claim._id, source: { sourceId } }),
						);
						if (done !== undefined) close();
					}}
				>
					Use a file
				</FileButton>
				<Button size="sm" variant="ghost" onClick={close}>
					Cancel
				</Button>
			</div>
			{blocked && <p className="text-kumo-subtle">{blocked}.</p>}
		</form>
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
			<span className="text-sm text-kumo-subtle" role="status">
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
