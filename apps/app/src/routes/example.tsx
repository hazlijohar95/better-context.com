import { Badge } from "@cloudflare/kumo/components/badge";
import { Button } from "@cloudflare/kumo/components/button";
import {
	ArrowCounterClockwiseIcon,
	PaperPlaneTiltIcon,
} from "@phosphor-icons/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { claimButton } from "../components/claim-row";
import { Finish } from "../components/finish";
import { PageTitle } from "../components/page-title";
import { Review } from "../components/review";
import { ScreenTitle, TopBar } from "../components/screen";
import {
	Lines,
	Tour,
	type TourStep,
	takeItWithYou,
	useToured,
} from "../components/tour";
import { ExampleProvider } from "../lib/access";
import { needsYou, placeClaims } from "../lib/claims";
import { downloadSources, useDecisions } from "../lib/decisions";
import {
	EXAMPLE_CLAIMS,
	EXAMPLE_TEXT,
	EXAMPLE_TITLE,
	MISQUOTE,
	MISSING_CONTEXT,
	SUPPORTED,
} from "../lib/example";

/**
 * A finished check to try things on, with a tour over it. It is the same screen
 * as a real draft, so what someone learns here is where they will find it.
 */
export const Route = createFileRoute("/example")({ component: Example });

const CHECK = { run: 1, revision: 0, state: "spotted" } as const;

function Example() {
	const navigate = useNavigate();
	const { end } = useToured();
	const [text, setText] = useState(EXAMPLE_TEXT);
	const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
	const [current, setCurrent] = useState<string | null>(MISQUOTE._id);
	const [side, setSide] = useState<"work" | "panel">("work");
	const [finishing, setFinishing] = useState(false);
	const [touring, setTouring] = useState(true);
	/** Goes up to start the tour from its first note. */
	const [round, setRound] = useState(0);
	const field = useRef<HTMLTextAreaElement>(null);
	const placed = useMemo(
		() =>
			placeClaims(
				text,
				EXAMPLE_CLAIMS.map((claim) => ({
					...claim,
					kept: kept.has(claim._id),
				})),
			),
		[text, kept],
	);
	const { decide } = useDecisions({
		field,
		text,
		setText,
		placed,
		setCurrent,
		keep: (claimId, keep) =>
			setKept((now) => {
				const next = new Set(now);
				if (keep) next.add(claimId);
				else next.delete(claimId);
				return next;
			}),
	});

	const settled = (claimId: string) =>
		!placed.some((one) => one.claim._id === claimId && needsYou(one));
	const steps: TourStep[] = [
		{
			// Under the last one, so all of them stay in view.
			at: `[data-claim="${SUPPORTED._id}"]`,
			side: "bottom",
			shows: "work",
			title: "Every claim gets a line under it",
			body: <Lines />,
		},
		{
			at: `#${claimButton(MISQUOTE._id)}`,
			side: "left",
			shows: "panel",
			title: "This quote isn’t what the page says",
			body: "The words that differ are marked, with the page’s own words under them. Press “Use the exact words”.",
			done: settled(MISQUOTE._id),
		},
		{
			at: `#${claimButton(MISSING_CONTEXT._id)}`,
			side: "left",
			shows: "panel",
			title: "Right numbers, wrong comparison",
			body: "YouTube changed how it counts views in between. Take the new wording, write your own, or keep your line. It’s your call.",
			done: settled(MISSING_CONTEXT._id),
		},
		takeItWithYou(placed),
	];

	const changed = text !== EXAMPLE_TEXT || kept.size > 0;
	const startOver = () => {
		setText(EXAMPLE_TEXT);
		setKept(new Set());
		setCurrent(MISQUOTE._id);
		setSide("work");
		setTouring(true);
		setRound(round + 1);
	};
	const endTour = () => {
		setTouring(false);
		end();
	};
	/** Where the tour was heading, so it has nothing left to say. */
	const finish = () => {
		if (touring) endTour();
		setFinishing(true);
	};
	const checkOwn = () => void navigate({ to: "/scripts" });

	return (
		<ExampleProvider value={true}>
			<PageTitle>Example</PageTitle>
			<TopBar
				actions={
					<>
						{(changed || !touring) && (
							<Button
								size="sm"
								variant="ghost"
								icon={ArrowCounterClockwiseIcon}
								aria-label="Start over"
								onClick={startOver}
							>
								<span className="@max-3xl:sr-only">Start over</span>
							</Button>
						)}
						<Button
							size="sm"
							data-tour="finish"
							className="@max-3xl:hidden"
							icon={PaperPlaneTiltIcon}
							onClick={finish}
						>
							Finish
						</Button>
						<Button
							size="sm"
							variant={touring ? "secondary" : "primary"}
							onClick={checkOwn}
						>
							Check your own
						</Button>
					</>
				}
			>
				<ScreenTitle>{EXAMPLE_TITLE}</ScreenTitle>
				<Badge variant="outline">Example</Badge>
			</TopBar>
			<Review
				check={CHECK}
				text={text}
				setText={setText}
				placed={placed}
				current={current}
				setCurrent={setCurrent}
				decide={decide}
				field={field}
				side={side}
				setSide={setSide}
				finish={finish}
				download={() => downloadSources(EXAMPLE_TITLE, placed)}
				tour={
					touring && (
						<Tour
							key={round}
							asked
							steps={steps}
							show={setSide}
							finish={{ label: "Check your own draft", go: checkOwn }}
							end={endTour}
						/>
					)
				}
			/>
			{finishing && (
				<Finish
					title={EXAMPLE_TITLE}
					text={text}
					placed={placed}
					close={() => setFinishing(false)}
				/>
			)}
		</ExampleProvider>
	);
}
