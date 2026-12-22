import { type RefObject, useEffect, useRef } from "react";
import { isWorking, type PlacedClaim } from "../lib/claims";

const TYPE =
	"px-1 text-lg leading-[1.9] whitespace-pre-wrap [overflow-wrap:break-word] font-sans tracking-normal";

/**
 * A plain textarea, so typing, undo, spellcheck and phones behave as people
 * expect, over a copy of the same text that draws a line under each claim.
 */
export function ScriptEditor({
	text,
	onChange,
	claims,
	current,
	onPick,
	field,
	readOnly,
}: {
	text: string;
	onChange: (text: string) => void;
	claims: readonly PlacedClaim[];
	current: string | null;
	onPick: (claimId: string | null) => void;
	field: RefObject<HTMLTextAreaElement | null>;
	readOnly: boolean;
}) {
	const under = useRef<HTMLDivElement>(null);

	// Bring the line into view when its card is chosen in the panel beside it.
	// On a narrow screen the panel is below, and this would take the card away.
	useEffect(() => {
		if (!current || !window.matchMedia("(min-width: 64rem)").matches) return;
		const mark = under.current?.querySelector(`[data-claim="${current}"]`);
		mark?.scrollIntoView({ block: "nearest", behavior: "smooth" });
	}, [current]);

	const pick = () => {
		const at = field.current?.selectionStart;
		if (at === undefined || at !== field.current?.selectionEnd) return;
		const hit = claims.find(
			({ span }) => span && span.start <= at && at <= span.end,
		);
		onPick(hit ? hit.claim._id : null);
	};

	return (
		<div className="relative min-h-[50dvh]">
			<div
				ref={under}
				aria-hidden="true"
				className={`pointer-events-none min-h-[50dvh] text-transparent ${TYPE}`}
			>
				{pieces(text, claims).map(({ start, end, placed }) =>
					placed ? (
						<mark
							key={start}
							data-claim={placed.claim._id}
							className={`scroll-my-24 bg-transparent ${look(placed, current)}`}
						>
							{text.slice(start, end)}
						</mark>
					) : (
						<span key={start}>{text.slice(start, end)}</span>
					),
				)}
				{/* A last empty line only has height with something in it. */}
				{"\u200b"}
			</div>
			<textarea
				ref={field}
				aria-label="Script"
				aria-describedby="script-hint"
				placeholder="Write or paste your script"
				className={`absolute inset-0 size-full resize-none overflow-hidden bg-transparent outline-none ${TYPE}`}
				value={text}
				readOnly={readOnly}
				onChange={(event) => onChange(event.target.value)}
				onSelect={pick}
			/>
			<p id="script-hint" className="sr-only">
				Lines with a claim are underlined. Their verdicts are listed under
				Claims, in the same order.
			</p>
		</div>
	);
}

function look({ claim, fixed }: PlacedClaim, current: string | null): string {
	const state = isWorking(claim)
		? "claim-working"
		: fixed
			? "claim-supported"
			: claim.verdict
				? `claim-${claim.verdict}`
				: "claim-no_source";
	return `claim ${state} ${claim._id === current ? "claim-current" : ""}`;
}

/** The text cut into claims and what lies between. Overlaps keep the first. */
function pieces(text: string, claims: readonly PlacedClaim[]) {
	const out: { start: number; end: number; placed?: PlacedClaim }[] = [];
	let at = 0;
	for (const placed of claims) {
		if (!placed.span || placed.span.start < at) continue;
		const { start, end } = placed.span;
		if (start > at) out.push({ start: at, end: start });
		out.push({ start, end, placed });
		at = end;
	}
	if (at < text.length) out.push({ start: at, end: text.length });
	return out;
}
