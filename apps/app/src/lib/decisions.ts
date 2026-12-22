import { sourcesFile } from "@better-context/backend/lib/cite";
import { type Doubt, isDoubt } from "@better-context/backend/lib/fixes";
import type { Span } from "@better-context/backend/lib/locate";
import type { RefObject } from "react";
import { claimButton, type Decide } from "../components/claim-row";
import { HEADLINE } from "../components/claims-panel";
import { download, fileName, offerUndo, toasts } from "./act";
import { type Claim, citesOf, needsYou, type PlacedClaim } from "./claims";
import { cutRange } from "./words";

/** Carries out what the writer decides about a line, in the text itself. */
export function useDecisions({
	field,
	text,
	setText,
	placed,
	setCurrent,
	locked = false,
	beforeChange,
	earlier,
	keep,
}: {
	field: RefObject<HTMLTextAreaElement | null>;
	text: string;
	setText: (text: string) => void;
	placed: readonly PlacedClaim[];
	setCurrent: (claimId: string | null) => void;
	/** Another text has to be chosen first. */
	locked?: boolean;
	beforeChange?: () => void;
	/** Where to find the old text once it can't be put back in one press. */
	earlier?: string;
	keep: (claimId: Claim["_id"], kept: boolean, doubt?: Doubt) => void;
}): { decide: Decide; replaceSpan: (span: Span, words: string) => void } {
	/** Edits like typing would, so ⌘Z takes it back. */
	const replaceSpan = ({ start, end }: Span, words: string) => {
		const input = field.current;
		if (!input) return;
		input.focus({ preventScroll: true });
		input.setSelectionRange(start, end);
		// On a narrow screen the draft may be out of view, and can't be typed in.
		const typed =
			document.activeElement === input &&
			document.execCommand(
				words === "" ? "delete" : "insertText",
				false,
				words,
			);
		if (!typed) {
			input.setRangeText(words, start, end, "end");
			setText(input.value);
		}
	};

	/** On to the next line that needs a decision, or back to the top. */
	const goOn = (from: PlacedClaim) => {
		const after = placed.slice(placed.indexOf(from) + 1).find(needsYou);
		const next = after ?? placed.find((one) => one !== from && needsYou(one));
		setCurrent(next?.claim._id ?? null);
		// The button that was pressed goes away with its line.
		requestAnimationFrame(() => {
			const target = next ? claimButton(next.claim._id) : HEADLINE;
			document.getElementById(target)?.focus({ preventScroll: true });
		});
	};

	/** Changes a line from the panel, and offers to take it back. */
	const change = (
		one: PlacedClaim,
		range: Span,
		words: string,
		said: string,
	) => {
		if (locked) {
			toasts.add({ title: "Choose which text to keep first" });
			return;
		}
		const was = text.slice(range.start, range.end);
		beforeChange?.();
		replaceSpan(range, words);
		const changed = field.current?.value;
		if (needsYou(one)) goOn(one);
		offerUndo(said, () => {
			if (changed === undefined || field.current?.value !== changed) {
				toasts.add({
					title: field.current
						? "The draft has changed since"
						: "That draft isn’t open any more",
					...(earlier ? { description: earlier } : {}),
				});
				return;
			}
			replaceSpan({ start: range.start, end: range.start + words.length }, was);
			setCurrent(one.claim._id);
		});
	};

	return {
		replaceSpan,
		decide: {
			reword: (one, words) => {
				if (!one.span) return;
				change(
					one,
					one.span,
					words,
					words === one.claim.text ? "Your line is back" : "Line changed",
				);
			},
			cut: (one) => {
				if (one.span) change(one, cutRange(text, one.span), "", "Line cut");
			},
			keep: (one, kept) => {
				const { claim, standing } = one;
				keep(claim._id, kept, isDoubt(standing) ? standing : undefined);
				if (kept) goOn(one);
			},
		},
	};
}

export function downloadSources(title: string, placed: readonly PlacedClaim[]) {
	download(
		fileName(`${title} sources`, "md"),
		new Blob([sourcesFile(title, usedSources(placed))], {
			type: "text/markdown",
		}),
	);
}

/** What the lines still in the draft rest on, each quote once. */
export const usedSources = (placed: readonly PlacedClaim[]) => [
	...new Map(
		placed
			.filter(({ span }) => span !== null)
			.flatMap(citesOf)
			.map((cite) => [`${cite.publisher} ${cite.text}`, cite]),
	).values(),
];
