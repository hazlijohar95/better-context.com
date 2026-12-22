import { plainText } from "@better-context/backend/lib/draft";
import { Button } from "@cloudflare/kumo/components/button";
import { CaretDownIcon } from "@phosphor-icons/react";
import { useIsPresent } from "motion/react";
import { useState } from "react";
import {
	byWeight,
	type Fix,
	fixFor,
	needsYou,
	type PlacedClaim,
} from "../lib/claims";
import { compare } from "../lib/words";
import {
	type Decide,
	type Doing,
	EmptyLinks,
	LineForm,
	LinkNotes,
	LOOKS,
	NEXT,
	PRESS,
	Retry,
	ROLES,
} from "./claim-row";
import { Proof } from "./quote";
import { Marked } from "./rewrite";

/** Why a line is marked, right under it: what the page says, and the way out. */
export function LineCard({
	placed,
	decide,
}: {
	placed: PlacedClaim;
	decide: Decide;
}) {
	const { claim, facts, line, standing } = placed;
	/** A second press while it folds away would change the line twice. */
	const here = useIsPresent();
	const [all, setAll] = useState(false);
	const { icon, ink, label } = LOOKS[standing];
	const open = needsYou(placed);
	const fix = open ? fixFor(placed) : undefined;
	const [lead, ...rest] = byWeight(placed);
	const unsettled = claim.verdict === "no_source";
	// Only what differs is marked.
	const wording =
		fix?.kind === "wording"
			? { to: fix.to, marks: compare(plainText(line), plainText(fix.to))?.to }
			: undefined;
	return (
		<div
			inert={!here}
			className="flex flex-col gap-5 rounded-[28px] bg-kumo-tint px-5 py-5 text-base leading-normal whitespace-normal sm:px-6"
		>
			<div className="flex flex-col gap-1.5">
				<p className={`flex items-center gap-2 font-semibold ${ink}`}>
					<span className="text-lg leading-none">{icon}</span>
					{label}
				</p>
				{claim.reason && standing !== "reworded" && (
					<p className="text-pretty text-kumo-subtle">{claim.reason}</p>
				)}
				{standing === "reworded" && (
					<p className="text-pretty text-kumo-subtle">
						You wrote: {plainText(facts.text)}
					</p>
				)}
			</div>
			{standing === "failed" && <Retry claim={claim} />}
			{open && <EmptyLinks placed={placed} />}
			{lead && (
				<Proof
					quote={lead}
					lead
					label={
						unsettled && lead.said === undefined
							? "The closest we found"
							: "The page says"
					}
					corrects={open ? lead.said : undefined}
				/>
			)}
			{rest.length > 0 && (
				<div className="flex flex-col gap-4">
					<button
						type="button"
						aria-expanded={all}
						className="flex min-h-8 items-center gap-1.5 self-start text-sm text-kumo-subtle hover:text-kumo-default"
						onClick={() => setAll(!all)}
					>
						{all
							? "Show less"
							: `${rest.length} more ${rest.length === 1 ? "quote" : "quotes"}`}
						<CaretDownIcon
							className={`transition-transform motion-reduce:transition-none ${all ? "rotate-180" : ""}`}
						/>
					</button>
					{all &&
						rest.map((one) => (
							<Proof
								key={one._id}
								quote={one}
								label={unsettled ? undefined : ROLES[one.role]}
							/>
						))}
				</div>
			)}
			{wording && (
				<div className="flex flex-col gap-1">
					<p className="text-sm text-kumo-subtle">Say it this way</p>
					<p className="text-lg leading-snug font-medium text-pretty">
						{wording.marks ? (
							<Marked pieces={wording.marks} as="ins" />
						) : (
							plainText(wording.to)
						)}
					</p>
				</div>
			)}
			<LinkNotes placed={placed} />
			{open && !fix && NEXT[standing] && (
				<p className="font-medium">{NEXT[standing]}</p>
			)}
			{open && <Ways placed={placed} fix={fix} decide={decide} />}
			{standing === "reworded" && (
				<Button
					className="self-start rounded-full px-5"
					onClick={() => decide.reword(placed, claim.text)}
				>
					Put my line back
				</Button>
			)}
			{standing === "kept" && (
				<Button
					className="self-start rounded-full px-5"
					onClick={() => decide.keep(placed, false)}
				>
					Look at it again
				</Button>
			)}
		</div>
	);
}

/** The one press that puts it right, and the others for when it doesn't suit. */
function Ways({
	placed,
	fix,
	decide,
}: {
	placed: PlacedClaim;
	fix: Fix | undefined;
	decide: Decide;
}) {
	const { standing } = placed;
	const [doing, setDoing] = useState<Doing | null>(null);
	const [more, setMore] = useState(!fix);
	if (doing) {
		return (
			<LineForm
				doing={doing}
				placed={placed}
				decide={decide}
				close={() => setDoing(null)}
			/>
		);
	}
	const ghost = { variant: "ghost", className: "rounded-full" } as const;
	return (
		<div className="flex flex-wrap items-center gap-1">
			{fix && (
				<Button
					variant="primary"
					className="rounded-full px-5"
					onClick={() => decide.reword(placed, fix.to)}
				>
					{PRESS[fix.kind]}
				</Button>
			)}
			{more && standing !== "misquoted" && standing !== "failed" && (
				<Button {...ghost} onClick={() => setDoing("adding")}>
					Add a source
				</Button>
			)}
			{more && (
				<>
					<Button {...ghost} onClick={() => setDoing("editing")}>
						Edit the line
					</Button>
					<Button {...ghost} onClick={() => decide.cut(placed)}>
						Cut it
					</Button>
				</>
			)}
			{/* Without an answer there is nothing to stand behind yet. */}
			{standing !== "failed" && (
				<Button {...ghost} onClick={() => decide.keep(placed, true)}>
					Keep it as is
				</Button>
			)}
			{!more && (
				<Button {...ghost} onClick={() => setMore(true)}>
					Something else
				</Button>
			)}
		</div>
	);
}
