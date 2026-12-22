import {
	originalLine,
	sources,
	suggestedLine,
} from "@better-context/backend/lib/example";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";

const STEPS = [
	{ title: "Paste.", tail: "A post, an article, a newsletter." },
	{ title: "Spot.", tail: "Claims, not opinions." },
	{ title: "Source.", tail: "The original page. The exact words." },
	{ title: "Flag.", tail: "Two true numbers. One misleading sentence." },
	{ title: "Fix.", tail: "Better wording, fully cited." },
] as const;

const LAST = STEPS.length - 1;

/** Presence-only attribute: `data-on="false"` would still match `[data-on]`. */
const on = (value: boolean) => (value ? "" : undefined);

type Aim = "end" | "check" | "claim" | "source" | "verdict" | "apply" | "copy";

/** What the cursor presses to move into each step: every change has a cause. */
const CAUSE: Partial<Record<number, Aim>> = {
	1: "check",
	2: "claim",
	3: "source",
	4: "apply",
};
/** Where the cursor waits once a step is showing. */
const REST: Record<number, Aim> = {
	0: "end",
	1: "check",
	2: "claim",
	3: "verdict",
	4: "copy",
};

type CursorState = { x: number; y: number; ms: number; pressed: boolean };

/**
 * A scroll-driven walkthrough, staged the Stageshow way: the window is cropped
 * by its stage instead of shrunk into a card, a cursor presses the control
 * behind every change, and the camera leans in on the one moment that
 * matters. Scroll picks the target step; the cursor walks there one beat at a
 * time. Server-rendered at the final step, so without JavaScript the finished
 * result is what shows.
 */
export function Demo() {
	const sectionRef = useRef<HTMLElement>(null);
	const stageRef = useRef<HTMLDivElement>(null);
	const [target, setTarget] = useState<number>(LAST);
	const [step, setStep] = useState<number>(LAST);
	const [cursor, setCursor] = useState<CursorState | null>(null);
	const aimRef = useRef<Aim>("copy");

	useEffect(() => {
		const section = sectionRef.current;
		if (!section) return;
		const update = () => {
			const rect = section.getBoundingClientRect();
			const span = rect.height - window.innerHeight;
			const progress =
				span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 1;
			setTarget(Math.min(LAST, Math.floor(progress * STEPS.length)));
		};
		update();
		window.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		return () => {
			window.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
		};
	}, []);

	/** The aim's hot spot in stage coordinates, or null if it isn't on screen. */
	const locate = useCallback((aim: Aim) => {
		const stage = stageRef.current;
		const node = stage?.querySelector<HTMLElement>(`[data-aim="${aim}"]`);
		if (!stage || !node) return null;
		const box = node.getBoundingClientRect();
		if (box.width === 0 || box.height === 0) return null;
		// Measured on screen, so it lands right even while the camera is in.
		const frame = stage.getBoundingClientRect();
		return {
			x: box.left + Math.min(box.width * 0.5, 64) - frame.left,
			y: box.top + box.height * 0.55 - frame.top,
		};
	}, []);

	const glide = useCallback(
		(aim: Aim, animate: boolean) => {
			aimRef.current = aim;
			const point = locate(aim);
			if (!point) return 0;
			let ms = 0;
			setCursor((previous) => {
				if (previous && animate) {
					const distance = Math.hypot(
						point.x - previous.x,
						point.y - previous.y,
					);
					// Timed by distance, like a hand: short hops are quick.
					ms = Math.round(Math.min(900, Math.max(360, 260 + distance * 0.7)));
				}
				return { x: point.x, y: point.y, ms, pressed: false };
			});
			return ms;
		},
		[locate],
	);

	// Walk from the shown step toward the scroll target, one cause at a time.
	useEffect(() => {
		if (target === step) return;
		const reduce = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const next = step + 1;
		const cause = CAUSE[next];
		if (reduce || target < step || target > next || !cause || !locate(cause)) {
			setStep(target);
			return;
		}
		const timers: number[] = [];
		const travel = glide(cause, true) || 420;
		timers.push(
			window.setTimeout(() => {
				setCursor((c) => (c ? { ...c, pressed: true } : c));
			}, travel + 60),
			window.setTimeout(() => {
				setCursor((c) => (c ? { ...c, pressed: false } : c));
				setStep(next);
			}, travel + 200),
		);
		return () => {
			for (const id of timers) window.clearTimeout(id);
		};
	}, [target, step, glide, locate]);

	// Once a step shows, wait for the camera and panels to settle, then rest.
	useEffect(() => {
		const reduce = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const timer = window.setTimeout(
			() => glide(REST[step] ?? "end", !reduce),
			reduce ? 0 : 650,
		);
		return () => window.clearTimeout(timer);
	}, [step, glide]);

	useEffect(() => {
		// Re-aim without moving when the layout shifts: a resize, or the web
		// font swapping in under the cursor.
		const replace = () => glide(aimRef.current, false);
		window.addEventListener("resize", replace);
		document.fonts?.ready.then(replace);
		return () => window.removeEventListener("resize", replace);
	}, [glide]);

	const goTo = (index: number) => {
		const section = sectionRef.current;
		if (!section) return;
		const span = section.offsetHeight - window.innerHeight;
		const top = section.getBoundingClientRect().top + window.scrollY;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
		window.scrollTo({
			top: top + span * ((index + 0.5) / STEPS.length),
			behavior: reduce.matches ? "auto" : "smooth",
		});
	};

	return (
		<section
			id="demo"
			ref={sectionRef}
			aria-label="Product walkthrough"
			className="relative h-[440svh] scroll-mt-11"
		>
			<div className="sticky top-11 flex h-[calc(100svh-2.75rem)] flex-col items-center justify-center gap-5 px-3 [@media(max-height:640px)]:gap-2 md:gap-7 md:px-6">
				{/* The stage crops the window: pinned top-left, running off the
				    right and bottom edges, never shown whole. */}
				<div
					ref={stageRef}
					className="relative h-[min(600px,calc(100svh-12rem))] min-h-[412px] w-full max-w-[1160px] overflow-hidden bg-canvas-2"
				>
					<div
						className={`absolute inset-0 top-6 left-4 [@media(max-height:640px)]:top-3 origin-[78%_42%] transition-transform duration-700 ease-apple sm:top-10 sm:left-10 md:top-12 md:left-14 ${
							step === 3 ? "md:scale-[1.12]" : ""
						}`}
					>
						<DemoWindow step={step} />
					</div>
					{cursor ? <Cursor {...cursor} /> : null}
				</div>

				<div className="grid w-full max-w-[880px] text-center">
					{STEPS.map((item, index) => (
						<p
							key={item.title}
							aria-hidden={index !== step}
							className={`[grid-area:1/1] text-body font-semibold transition-[opacity,transform] duration-500 ease-apple sm:text-intro md:text-lede ${
								index === step ? "opacity-100" : "translate-y-2 opacity-0"
							}`}
						>
							{item.title} <span className="text-ink-2">{item.tail}</span>
						</p>
					))}
				</div>

				<ol className="flex items-center rounded-full bg-canvas-2 p-1">
					{STEPS.map((item, index) => (
						<li key={item.title}>
							<button
								type="button"
								onClick={() => goTo(index)}
								aria-label={`Step ${index + 1}: ${item.title}`}
								aria-current={index === step ? "step" : undefined}
								className="group grid h-7 place-items-center px-1.5"
							>
								<span
									className={`block h-2 rounded-full transition-all duration-500 ease-apple ${
										index === step
											? "w-6 bg-ink"
											: "w-2 bg-ink-3/40 group-hover:bg-ink-3"
									}`}
								/>
							</button>
						</li>
					))}
				</ol>
			</div>
		</section>
	);
}

/**
 * One arrow for the whole site. X and Y ease differently, so the path bends
 * like a hand's instead of sliding on a ruler; a press is a visible dip.
 */
function Cursor({ x, y, ms, pressed }: CursorState) {
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute top-0 left-0 z-20"
			style={{
				transform: `translateX(${x}px)`,
				transition: `transform ${ms}ms cubic-bezier(0.45, 0, 0.25, 1)`,
			}}
		>
			<div
				style={{
					transform: `translateY(${y}px)`,
					transition: `transform ${ms}ms cubic-bezier(0.25, 0.6, 0.35, 1)`,
				}}
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					className={`-mt-[3px] -ml-[5px] size-6 origin-[5px_3px] drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)] transition-transform duration-150 ${
						pressed ? "scale-[0.82]" : ""
					}`}
				>
					<path
						d="M5 3v16.5l4.4-4.2 2.8 6.3 2.7-1.2-2.7-6.1H18z"
						fill="#1d1d1f"
						stroke="#fff"
						strokeWidth="1.4"
						strokeLinejoin="round"
					/>
				</svg>
			</div>
		</div>
	);
}

function DemoWindow({ step }: { step: number }) {
	const showsEvidence = step === 2 || step === 3;
	const checked = step >= 1;
	return (
		<figure className="flex h-full flex-col overflow-hidden rounded-tl-[12px] bg-canvas text-left shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_30px_70px_-30px_rgba(0,0,0,0.28)]">
			{/* A web app, so a browser: lights, then the address. */}
			<div className="flex h-8 shrink-0 items-center gap-4 border-b sm:h-10 border-black/[0.06] bg-[#fafafa] px-4">
				<div aria-hidden="true" className="flex gap-2">
					<span className="size-3 rounded-full bg-[#ff5f57]" />
					<span className="size-3 rounded-full bg-[#febc2e]" />
					<span className="size-3 rounded-full bg-[#28c840]" />
				</div>
				<p className="mx-auto flex w-[min(340px,55%)] items-center justify-center gap-1.5 rounded-md bg-black/[0.045] py-1 text-fine text-ink-2 max-sm:hidden">
					<svg
						aria-hidden="true"
						viewBox="0 0 12 12"
						className="size-2.5"
						fill="currentColor"
					>
						<path d="M3.5 5V3.75a2.5 2.5 0 0 1 5 0V5h.25c.41 0 .75.34.75.75v4c0 .41-.34.75-.75.75h-5.5a.75.75 0 0 1-.75-.75v-4c0-.41.34-.75.75-.75zm1.25 0h2.5V3.75a1.25 1.25 0 0 0-2.5 0z" />
					</svg>
					better-context.com
				</p>
			</div>
			<div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-black/[0.06] px-4 sm:h-12 sm:px-6">
				<p className="truncate text-caption font-semibold">
					Shorts post <span className="font-normal text-ink-2">· draft 3</span>
				</p>
				<span
					data-aim="check"
					className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-fine font-semibold transition-colors duration-300 ${
						checked ? "bg-canvas-2 text-ink-2" : "bg-brand text-white"
					}`}
				>
					{checked ? "✓ Checked" : "Check draft"}
				</span>
			</div>
			<div className="grid min-h-0 flex-1 md:grid-cols-[1.1fr_1fr]">
				<div className={`min-h-0 ${showsEvidence ? "max-md:hidden" : ""}`}>
					<DraftPane step={step} />
				</div>
				<div
					className={`min-h-0 border-black/[0.06] bg-canvas-2 md:border-l ${
						showsEvidence ? "" : "max-md:hidden"
					}`}
				>
					<EvidencePane step={step} />
				</div>
			</div>
		</figure>
	);
}

function Label({ children }: { children: ReactNode }) {
	return (
		<p className="text-fine font-medium tracking-wide text-ink-2 uppercase">
			{children}
		</p>
	);
}

function Tag({ show, children }: { show: boolean; children: string }) {
	return (
		<span
			className={`ml-1.5 inline-block translate-y-[-2px] rounded-md bg-canvas-2 px-1.5 py-0.5 align-middle text-[0.625rem] font-medium tracking-wide text-ink-2 uppercase transition-opacity duration-500 ${
				show ? "opacity-100" : "opacity-0"
			}`}
		>
			{children}
		</span>
	);
}

function DraftPane({ step }: { step: number }) {
	const spotted = step >= 1;
	const fixed = step === LAST;
	const aside = `transition-colors duration-500 ${spotted ? "text-ink-3" : "text-ink"}`;
	return (
		<div className="flex h-full flex-col p-3 min-[375px]:p-4 sm:p-6 lg:p-9">
			<Label>Draft</Label>
			<div className="mt-3 space-y-2 text-[0.9375rem] leading-[1.4] tracking-[-0.01em] min-[375px]:mt-4 min-[375px]:space-y-3 min-[375px]:text-body lg:space-y-4 lg:text-[1.1875rem]">
				<p className={aside}>
					Here’s a stat that sounds unbelievable.
					<Tag show={spotted}>Hook</Tag>
				</p>
				<div className="grid">
					<p
						className={`[grid-area:1/1] transition-opacity duration-500 ${fixed ? "opacity-0" : ""}`}
						aria-hidden={fixed}
					>
						<span
							data-aim="claim"
							className="demo-mark"
							data-on={on(spotted && !fixed)}
						>
							{originalLine}
						</span>
					</p>
					<p
						className={`[grid-area:1/1] transition-opacity duration-500 ${fixed ? "" : "opacity-0"}`}
						aria-hidden={!fixed}
					>
						<span className="demo-mark" data-on={on(fixed)}>
							{suggestedLine}
						</span>
					</p>
				</div>
				<p className={aside}>
					Honestly, I think that’s wild.
					<Tag show={spotted}>Opinion</Tag>
				</p>
				<p className={aside}>
					<span data-aim="end">So what changed?</span>
					<Tag show={spotted}>Transition</Tag>
					{step === 0 ? <span aria-hidden="true" className="caret" /> : null}
				</p>
			</div>
			<p className="mt-auto border-t border-black/[0.06] pt-4 text-fine tabular-nums text-ink-2">
				{fixed
					? "Revised · original kept"
					: spotted
						? "1 claim · 3 other lines"
						: "4 lines"}
			</p>
		</div>
	);
}

function Panel({ active, children }: { active: boolean; children: ReactNode }) {
	return (
		<div
			aria-hidden={!active}
			className={`flex h-full flex-col p-3 transition-[opacity,transform] duration-500 ease-apple [grid-area:1/1] min-[375px]:p-4 sm:p-6 lg:p-8 ${
				active ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"
			}`}
		>
			{children}
		</div>
	);
}

function EvidencePane({ step }: { step: number }) {
	return (
		<div className="grid h-full overflow-hidden">
			<Panel active={step === 0}>
				<div className="m-auto flex flex-col items-center gap-3 text-ink-2">
					<SearchIcon />
					<p className="text-caption">Waiting for a claim</p>
				</div>
			</Panel>

			<Panel active={step === 1}>
				<div className="flex items-center gap-2.5">
					<span className="size-4 rounded-full border-2 border-brand border-t-transparent motion-safe:animate-spin" />
					<p className="text-caption text-ink-2">Finding the originals</p>
				</div>
				<div className="mt-5 space-y-3">
					{[0, 1, 2].map((i) => (
						<div key={i} className="space-y-2.5 rounded-2xl bg-canvas p-4">
							<div className="skeleton h-2.5 w-1/3 rounded-full" />
							<div className="skeleton h-2.5 w-full rounded-full" />
							<div className="skeleton h-2.5 w-2/3 rounded-full" />
						</div>
					))}
				</div>
			</Panel>

			<Panel active={step === 2}>
				<Label>3 originals</Label>
				<ol className="mt-4 space-y-2.5">
					{sources.map((source, index) => (
						<li
							key={source.id}
							data-aim={source.dateKind === "Effective" ? "source" : undefined}
							style={{ transitionDelay: `${step === 2 ? index * 120 : 0}ms` }}
							className={`rounded-2xl bg-canvas p-2 min-[375px]:p-3 shadow-[0_0_0_1px_rgba(0,0,0,0.04)] transition-[opacity,transform] duration-500 ease-apple ${
								step === 2 ? "opacity-100" : "translate-y-3 opacity-0"
							}`}
						>
							<p className="flex justify-between gap-3 text-[0.6875rem] tabular-nums text-ink-2">
								<span>{source.publisher}</span>
								<span className="shrink-0">{source.dateLabel}</span>
							</p>
							<blockquote className="mt-1.5 font-serif text-caption leading-snug min-[375px]:text-[0.9375rem]">
								“
								<span className="demo-mark" data-on={on(step === 2)}>
									{source.quote}
								</span>
								”
							</blockquote>
						</li>
					))}
				</ol>
			</Panel>

			<Panel active={step === 3}>
				<span
					data-aim="verdict"
					className="inline-flex w-fit items-center gap-2 rounded-full bg-caution-bg px-3 py-1 text-caption font-semibold text-caution"
				>
					<span className="size-2 rounded-full bg-caution" />
					Needs context
				</span>
				<Timeline />
				<div className="mt-auto flex flex-wrap items-center justify-between gap-3">
					<p className="text-caption text-ink-2">
						The count changed in between.
					</p>
					<span
						data-aim="apply"
						className="rounded-full bg-brand px-4 py-2 text-caption text-white"
					>
						Use suggested wording
					</span>
				</div>
			</Panel>

			<Panel active={step === 4}>
				<Label>Citation</Label>
				<div className="mt-4 space-y-2.5">
					{sources.map((source) => (
						<p
							key={source.id}
							className="flex items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3 text-caption"
						>
							<span className="truncate">{source.publisher}</span>
							<span className="shrink-0 text-[0.6875rem] tabular-nums text-ink-2">
								{source.dateLabel}
							</span>
						</p>
					))}
				</div>
				<div className="mt-auto flex flex-wrap gap-2">
					<span
						data-aim="copy"
						className="rounded-full bg-brand px-4 py-2 text-caption text-white"
					>
						Copy citation
					</span>
					<span className="rounded-full bg-canvas px-4 py-2 text-caption text-ink shadow-[0_0_0_1px_rgba(0,0,0,0.08)]">
						Sources (.md)
					</span>
				</div>
			</Panel>
		</div>
	);
}

function Timeline() {
	return (
		<ol className="relative my-auto grid grid-cols-3 pt-2 text-center">
			<span
				aria-hidden="true"
				className="absolute top-[34px] right-[16%] left-[16%] h-px bg-hairline"
			/>
			{sources.map((source) => {
				const isChange = source.dateKind === "Effective";
				return (
					<li key={source.id} className="relative flex flex-col items-center">
						<span
							className={`text-[1.375rem] leading-none font-semibold tracking-[-0.02em] md:text-[1.75rem] ${
								isChange ? "text-caution" : ""
							}`}
						>
							{isChange ? "↺" : source.figure}
						</span>
						<span
							className={`relative mt-2.5 size-3 rounded-full ring-4 ring-canvas-2 ${
								isChange ? "bg-marker" : "bg-ink"
							}`}
						/>
						<span className="mt-2.5 text-[0.6875rem] tabular-nums text-ink-2">
							{source.dateLabel}
						</span>
						<span className="text-[0.6875rem] text-ink-2">
							{isChange ? "View redefined" : "daily views"}
						</span>
					</li>
				);
			})}
		</ol>
	);
}

function SearchIcon() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 28 28"
			className="size-8"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
		>
			<circle cx="12.5" cy="12.5" r="7" />
			<path d="m18 18 5.5 5.5" />
		</svg>
	);
}
