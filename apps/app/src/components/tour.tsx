import { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Popover } from "@cloudflare/kumo/components/popover";
import { XIcon } from "@phosphor-icons/react";
import { useMutation, useQuery } from "convex/react";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { isSettled, type PlacedClaim } from "../lib/claims";
import { glide, ownPane } from "./screen";

export type TourStep = {
	/** What it points at, as a CSS selector. */
	at: string;
	side: "left" | "bottom";
	/** The side of the draft a narrow screen has to show for it. */
	shows: "work" | "panel";
	title: string;
	body: ReactNode;
	/** What it asked for has happened, so it goes on by itself. */
	done?: boolean;
};

/**
 * A few notes on a screen that keeps working under them: nothing is dimmed or
 * blocked, and doing what a note says is what moves it on. With both sides of
 * the draft in view a note sits by the thing it is about. On a narrow screen it
 * takes a strip above the draft, so it never covers what it talks about.
 */
export function Tour({
	steps,
	show,
	finish,
	end,
	asked = false,
}: {
	steps: readonly TourStep[];
	/** Brings the right side of the draft into view. */
	show: (side: TourStep["shows"]) => void;
	/** The last button. */
	finish: { label: string; go?: () => void };
	/** Finished or closed. */
	end: () => void;
	/** They opened it themselves, so it may take the focus. */
	asked?: boolean;
}) {
	const [at, setAt] = useState(0);
	const [target, setTarget] = useState<Element | null>(null);
	const next = useRef<HTMLButtonElement>(null);
	/** Pressing a button in a note keeps the focus there; working elsewhere does too. */
	const holdsFocus = useRef(asked);
	const step = steps[at];
	const last = at === steps.length - 1;

	// What it points at can come later than the note, or be drawn again.
	useLayoutEffect(() => {
		const found = step ? document.querySelector(step.at) : null;
		if (found !== target) setTarget(found);
	});

	const side = step?.shows;
	// biome-ignore lint/correctness/useExhaustiveDependencies: only when the step changes; people can switch sides themselves
	useEffect(() => {
		if (side) show(side);
	}, [side]);

	const done = step?.done === true && !last;
	useEffect(() => {
		if (!done) return;
		holdsFocus.current = false;
		setAt((now) => now + 1);
	}, [done]);

	const roomy =
		target !== null && ownPane(document.querySelector("[data-pane]")) !== null;
	useEffect(() => {
		if (!target || roomy) return;
		// A claim opens below its own button, so that goes to the top.
		const opens = target.hasAttribute("aria-expanded");
		target.scrollIntoView({
			block: opens ? "start" : "nearest",
			behavior: glide(),
		});
	}, [target, roomy]);

	const go = (to: number) => {
		holdsFocus.current = true;
		setAt(to);
	};

	if (!step) return null;
	const note = (
		<>
			<div className="flex items-start gap-3">
				<div className="flex-1" aria-live="polite">
					<p className="font-semibold">{step.title}</p>
					<div className="mt-1 text-pretty text-kumo-subtle">{step.body}</div>
				</div>
				<Button
					size="sm"
					variant="ghost"
					shape="square"
					className="-mt-1 -mr-2"
					icon={XIcon}
					aria-label="Close the tour"
					onClick={end}
				/>
			</div>
			<div className="mt-3 flex items-center gap-2">
				<span className="mr-auto text-sm text-kumo-subtle tabular-nums">
					{at + 1} of {steps.length}
				</span>
				{at > 0 && !steps[at - 1]?.done && (
					<Button size="sm" variant="ghost" onClick={() => go(at - 1)}>
						Back
					</Button>
				)}
				<Button
					ref={next}
					size="sm"
					variant={last ? "primary" : "secondary"}
					onClick={() => {
						if (!last) return go(at + 1);
						end();
						finish.go?.();
					}}
				>
					{last ? finish.label : "Next"}
				</Button>
			</div>
		</>
	);

	if (!roomy) {
		return (
			<section
				aria-label="Tour"
				className="border-b border-kumo-hairline bg-kumo-canvas px-4 py-3 text-base"
			>
				{note}
			</section>
		);
	}
	return (
		<Popover
			key={at}
			open
			onOpenChange={(_, { reason }) => {
				// Working on the draft isn't closing the tour.
				if (reason === "escape-key") end();
			}}
		>
			<Popover.Portal>
				<Popover.Positioner
					anchor={target}
					side={step.side}
					align="start"
					sideOffset={12}
					collisionPadding={12}
					className="z-30 data-anchor-hidden:invisible"
				>
					<Popover.Popup
						aria-label="Tour"
						className="w-80 text-base"
						initialFocus={holdsFocus.current ? next : false}
						finalFocus={false}
					>
						<Popover.Arrow />
						{note}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover>
	);
}

/** Whether they have had the tour, and how to say that they have. */
export function useToured() {
	const user = useQuery(api.users.current);
	const endTour = useMutation(api.users.endTour).withOptimisticUpdate(
		(store) => {
			const user = store.getQuery(api.users.current, {});
			if (user) {
				store.setQuery(api.users.current, {}, { ...user, toured: true });
			}
		},
	);
	const toured = user?.toured === true;
	const end = useCallback(() => {
		// Only a note about the tour. At worst it opens once more.
		if (!toured) endTour().catch(console.error);
	}, [toured, endTour]);
	return { known: user !== undefined && user !== null, toured, end };
}

/** The last note, by the button that is there for the state the draft is in. */
export const takeItWithYou = (placed: readonly PlacedClaim[]): TourStep => ({
	...(isSettled(placed)
		? { at: "[data-tour=copy]", side: "left" }
		: { at: "[data-tour=finish]", side: "bottom" }),
	shows: "panel",
	title: "Then take it with you",
	body: "Copy it as a post, an article or a video description, with its sources listed.",
});

/** The lines under claims, and what each kind means. */
export function Lines() {
	return (
		<ul className="mt-2 flex flex-col gap-1.5">
			{[
				["claim-supported", "Green", "holds up"],
				["claim-needs_context", "Wavy", "needs a change"],
				["claim-no_source", "Dashed", "no source found"],
				["claim-unsure", "Double", "worth a second look"],
			].map(([look, name, meaning]) => (
				<li key={name}>
					<span
						className={`inline-block w-16 text-kumo-default underline decoration-2 underline-offset-4 ${look}`}
					>
						{name}
					</span>
					{meaning}
				</li>
			))}
		</ul>
	);
}
