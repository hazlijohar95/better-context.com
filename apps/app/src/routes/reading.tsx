import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { AddBox } from "../components/add-box";
import { DraftStage } from "../components/new-draft";
import { QUIET, Reading } from "../components/reading";
import { ExampleProvider } from "../lib/access";
import { type Claim, placeClaims } from "../lib/claims";
import { EXAMPLE_CLAIMS, EXAMPLE_TEXT } from "../lib/example";
import { useRehearsal } from "../lib/rehearsal";
import { cutRange } from "../lib/words";

/**
 * A trial of checking and fixing a draft without leaving it, on the example.
 * Nothing links here, and nothing is sent or saved: the answers are the
 * example's own.
 */
export const Route = createFileRoute("/reading")({ component: Trial });

type Work = { text: string; kept: ReadonlySet<string> };
const FRESH: Work = { text: EXAMPLE_TEXT, kept: new Set() };

function Trial() {
	const [work, setWork] = useState(FRESH);
	/** How it was before each decision, the last one at the end. */
	const [before, setBefore] = useState<readonly Work[]>([]);
	/** The box, while the sheet that grew out of it is open. */
	const [form, setForm] = useState<HTMLFormElement | null>(null);
	/** What this check looks at, settled when it starts. */
	const [claims, setClaims] = useState<readonly Claim[]>([]);
	const [current, setCurrent] = useState<string | null>(null);
	const box = useRef<HTMLFormElement>(null);
	const { text, kept } = work;
	const rehearsal = useRehearsal(claims, form !== null);
	const placed = useMemo(
		() =>
			placeClaims(
				text,
				rehearsal.claims.map((claim) => ({
					...claim,
					kept: kept.has(claim._id),
				})),
			),
		[text, kept, rehearsal.claims],
	);

	const start = (from: Work) => {
		setWork(from);
		setBefore([]);
		setCurrent(null);
		setClaims(
			placeClaims(from.text, EXAMPLE_CLAIMS)
				.filter(({ span }) => span !== null)
				.map(({ claim }) => claim),
		);
		rehearsal.restart();
	};
	const decide = (to: Work) => {
		setBefore([...before, work]);
		setWork(to);
	};
	const last = before.at(-1);

	return (
		<DraftStage>
			<AddBox
				ref={box}
				rehearsal
				raw={text}
				setRaw={(raw) => setWork({ text: raw, kept })}
				check={() => {
					start(work);
					setForm(box.current);
				}}
			/>
			{form && (
				<ExampleProvider value={true}>
					<Reading
						form={form}
						intoBox
						text={text}
						placed={placed}
						total={claims.length}
						done={rehearsal.done}
						current={current}
						setCurrent={setCurrent}
						decide={{
							reword: ({ span }, words) => {
								if (!span) return;
								decide({
									text:
										text.slice(0, span.start) + words + text.slice(span.end),
									kept,
								});
							},
							cut: ({ span }) => {
								if (!span) return;
								const { start, end } = cutRange(text, span);
								decide({ text: text.slice(0, start) + text.slice(end), kept });
							},
							keep: ({ claim }, keep) => {
								const next = new Set(kept);
								if (keep) next.add(claim._id);
								else next.delete(claim._id);
								decide({ text, kept: next });
							},
						}}
						undo={
							last
								? () => {
										setWork(last);
										setBefore(before.slice(0, -1));
										setCurrent(null);
									}
								: null
						}
						close={() => setForm(null)}
					>
						<button
							type="button"
							className={QUIET}
							onClick={() => start(FRESH)}
						>
							Play again
						</button>
					</Reading>
				</ExampleProvider>
			)}
		</DraftStage>
	);
}
