import { type RefObject, useEffect, useMemo, useRef } from "react";
import type { PlacedClaim } from "../lib/claims";
import type { Part } from "../lib/paragraphs";
import { pasteLinks } from "../lib/paste";
import { countWords, speakingTime, WORDS_A_MINUTE } from "../lib/words";
import { glide, ownPane } from "./screen";

const TYPE =
	"px-6 pt-8 pb-16 text-lg leading-8 whitespace-pre-wrap [overflow-wrap:break-word]";

/** Keys that move through the text without changing it. */
const MOVES = /^(Arrow|Home|End|Page)/;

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
	/** The user went to a line with a claim. Typing in one doesn't count. */
	onPick: (claimId: string) => void;
	field: RefObject<HTMLTextAreaElement | null>;
	readOnly: boolean;
}) {
	const under = useRef<HTMLDivElement>(null);
	const words = useMemo(() => countWords(text), [text]);

	// Bring the line into view when its claim is chosen in the panel beside it.
	// When the panel is below instead, this would take the claim away.
	useEffect(() => {
		if (!current || !ownPane(under.current)) return;
		const mark = under.current?.querySelector(`[data-claim="${current}"]`);
		mark?.scrollIntoView({ block: "nearest", behavior: glide() });
	}, [current]);

	const pick = () => {
		const at = field.current?.selectionStart;
		if (at === undefined || at !== field.current?.selectionEnd) return;
		const hit = claims.find(
			({ span }) => span && span.start <= at && at <= span.end,
		);
		if (hit) onPick(hit.claim._id);
	};

	return (
		<div className="flex min-h-[60dvh] flex-col @4xl:min-h-full">
			<div className="relative mx-auto w-full max-w-2xl flex-1">
				<div
					ref={under}
					aria-hidden="true"
					className={`pointer-events-none text-transparent ${TYPE}`}
				>
					{pieces(text, claims).map(({ start, end, placed }) =>
						placed ? (
							<mark
								key={start}
								data-claim={placed.claim._id}
								className={`claim scroll-my-24 bg-transparent claim-${placed.standing} ${placed.claim._id === current ? "claim-current" : ""}`}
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
					aria-label="Draft"
					aria-describedby="script-hint"
					placeholder="Write or paste your draft, links and all"
					className={`absolute inset-0 size-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-kumo-subtle ${TYPE}`}
					value={text}
					readOnly={readOnly}
					onChange={(event) => onChange(event.target.value)}
					onPaste={pasteLinks}
					onClick={pick}
					onKeyUp={(event) => {
						if (MOVES.test(event.key)) pick();
					}}
				/>
				<p id="script-hint" className="sr-only">
					Lines with a claim are underlined. Their verdicts are listed under
					Claims, in the same order.
				</p>
			</div>
			{words > 0 && (
				<p
					className="sticky bottom-0 bg-kumo-base px-6 py-2 text-center text-sm text-kumo-subtle tabular-nums"
					title={`At ${WORDS_A_MINUTE} words a minute`}
				>
					{words.toLocaleString("en")} {words === 1 ? "word" : "words"}, about{" "}
					{speakingTime(words)} aloud
				</p>
			)}
		</div>
	);
}

/** The text cut into claims and what lies between. Overlaps keep the first. */
export function pieces(text: string, claims: readonly PlacedClaim[]) {
	const out: Part<PlacedClaim>[] = [];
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
