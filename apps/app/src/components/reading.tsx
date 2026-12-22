import {
	asPost,
	publicSources,
	sourceName,
} from "@better-context/backend/lib/finish";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import { Toasty } from "@cloudflare/kumo/components/toast";
import { KumoPortalProvider } from "@cloudflare/kumo/utils";
import { CheckIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
	Fragment,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { toasts } from "../lib/act";
import { backedLines, needsYou, type PlacedClaim } from "../lib/claims";
import { paragraphs } from "../lib/paragraphs";
import { type Decide, LOOKS } from "./claim-row";
import { LineCard } from "./line-card";
import { glide, wantsStill } from "./screen";
import { pieces } from "./script-editor";

/** Something other than a line that needs the writer, and the press for it. */
export type Rest = { says: string; press: string; go: () => void };

/** Where the box and its words were on the screen when they were sent. */
type Origin = {
	box: { top: number; right: number; bottom: number; left: number };
	words: { top: number; left: number; width: number };
};

function originOf(form: HTMLElement): Origin {
	const field = form.querySelector("textarea") ?? form;
	const box = form.getBoundingClientRect();
	const at = field.getBoundingClientRect();
	const top = Number.parseFloat(getComputedStyle(field).paddingTop);
	return {
		box: {
			top: box.top,
			right: window.innerWidth - box.right,
			bottom: window.innerHeight - box.bottom,
			left: box.left,
		},
		words: {
			top: at.top + top - field.scrollTop,
			left: at.left,
			width: at.width,
		},
	};
}

const GROW = { type: "spring", visualDuration: 0.6, bounce: 0.12 } as const;
/** The sheet and its words move as one, without overshooting the window. */
const SETTLE = { type: "spring", visualDuration: 0.75, bounce: 0 } as const;
const CARD = { type: "spring", visualDuration: 0.4, bounce: 0 } as const;
const FOLLOW = { type: "spring", visualDuration: 0.9, bounce: 0 } as const;
/** How long the last green line is there before the marks go, in seconds. */
const LINGER = 1.6;
const OPEN = "inset(0px 0px 0px 0px round 0px)";

/**
 * The box the draft was pasted in, grown to the whole window, with the draft
 * being read on it. The words start exactly where they were in the box.
 */
export function Reading({
	form,
	text,
	placed,
	total,
	done,
	current,
	setCurrent,
	decide,
	undo,
	rest,
	copied: onCopy,
	intoBox = false,
	close,
	children,
}: {
	/** The box it grows out of, and goes back into. */
	form: HTMLElement;
	text: string;
	/** The claims found so far. */
	placed: readonly PlacedClaim[];
	/** How many there will be, once that is known. */
	total: number;
	done: boolean;
	/** The line whose card is open. */
	current: string | null;
	setCurrent: (claimId: string | null) => void;
	decide: Decide;
	/** Takes back the last decision, if there is one. */
	undo: (() => void) | null;
	/** What still stands in the way once every line is settled. */
	rest?: Rest | undefined;
	/** Called when the text was taken out. */
	copied?: () => void;
	/** Whether closing puts the words back in the box, or just closes. */
	intoBox?: boolean;
	/** Called when the sheet is closed. */
	close: () => void;
	/** What else there is to do once the text is copied. */
	children?: ReactNode;
}) {
	const [still] = useState(wantsStill);
	const [leaving, setLeaving] = useState(false);
	const [origin, setOrigin] = useState(() => originOf(form));
	const [scrolled, setScrolled] = useState(0);
	const dialog = useRef<HTMLDialogElement>(null);
	const sheet = useRef<HTMLDivElement>(null);
	const opened = useRef<HTMLDivElement>(null);
	const column = useRef<HTMLDivElement>(null);
	const { box, words } = origin;
	const boxed = `inset(${box.top}px ${box.right}px ${box.bottom}px ${box.left}px round 28px)`;

	// The browser's own dialog: it covers everything, keeps the focus, and Escape
	// closes it.
	useLayoutEffect(() => {
		const element = dialog.current;
		element?.showModal();
		return () => element?.close();
	}, []);

	// The words are as wide as the box, which changes with the window.
	useEffect(() => {
		const field = form.querySelector("textarea") ?? form;
		const watch = new ResizeObserver(() =>
			setOrigin((was) => {
				const now = originOf(form);
				return now.words.width === was.words.width ? was : now;
			}),
		);
		watch.observe(field);
		return () => watch.disconnect();
	}, [form]);

	/** How far the words are from where they are read. */
	const away = {
		x: words.left - (window.innerWidth - words.width) / 2,
		y: words.top - window.innerHeight * READ_FROM + scrolled,
	};
	const leave = () => {
		if (!intoBox) return close();
		// The window may have another size by now.
		setOrigin(originOf(form));
		setCurrent(null);
		setLeaving(true);
	};
	// Only once an open card is gone, which can move the scroll.
	useLayoutEffect(() => {
		if (leaving) setScrolled(sheet.current?.scrollTop ?? 0);
	}, [leaving]);

	const found = useMemo(
		() => placed.filter(({ span }) => span !== null),
		[placed],
	);
	const latest = found.at(-1);
	const working = found.filter(({ standing }) => standing === "working");
	/** Several can be looked up at once. The light is on the first. */
	const reading = done ? undefined : (working[0] ?? latest);
	/** Everything before this has been read. */
	const reached = done ? text.length : (reading?.span?.end ?? 0);
	const todo = found.filter(needsYou);
	const open = todo.length;
	const picked = found.findIndex(({ claim }) => claim._id === current);
	/** The next line to look at, going round to the top. */
	const next =
		found.slice(picked + 1).find(needsYou) ??
		todo.find(({ claim }) => claim._id !== current);
	const settled = found.some(({ standing }) => standing !== "supported");

	/** Nothing is left to do but take the text, with what it rests on. */
	const finished = done && open === 0;
	const backed = useMemo(() => backedLines(found), [found]);
	const sources = publicSources(backed);
	const ready = useMemo(() => asPost(text, backed), [text, backed]);
	/** The last copy. A later change to the text makes it out of date. */
	const [copy, setCopy] = useState<{ of: string; worked: boolean }>();
	const copied = copy?.of === ready ? copy : undefined;
	const copyIt = () =>
		navigator.clipboard.writeText(ready).then(
			() => {
				setCopy({ of: ready, worked: true });
				onCopy?.();
			},
			() => setCopy({ of: ready, worked: false }),
		);
	/** The marks have done their work, until a line is opened again. */
	const plain = finished && !current && !rest;

	const lines = useLines(column, found, text);
	const beam = reading ? lines.get(reading.claim._id) : undefined;

	const readingId = reading?.claim._id;
	useEffect(() => {
		// An open card is what they are looking at now.
		if (!readingId || current) return;
		column.current
			?.querySelector(`[data-reading="${readingId}"]`)
			?.scrollIntoView({ block: "nearest", behavior: glide() });
	}, [readingId, current]);

	const blocks = useMemo(
		() => paragraphs(text, pieces(text, found)),
		[text, found],
	);
	const toggle = (id: string) => setCurrent(id === current ? null : id);
	/** A card's button goes away with its card, so the line takes the focus. */
	const backToLine = (id: string) =>
		requestAnimationFrame(() =>
			column.current
				?.querySelector<HTMLElement>(`[data-reading="${id}"]`)
				?.focus({ preventScroll: true }),
		);
	const status = (() => {
		if (!done) {
			if (!latest) return "Reading your draft";
			return working.length === 0 && found.length === total
				? "Looking for more"
				: `Checked ${found.length - working.length} of ${total}`;
		}
		if (finished && copied) {
			return copied.worked ? "Copied" : "Your browser blocked it";
		}
		if (finished && rest) return rest.says;
		if (found.length === 0) return "No claims found";
		if (open > 0)
			return `${open} ${open === 1 ? "line needs" : "lines need"} you`;
		return settled ? "Nothing left to fix" : "Everything holds up";
	})();

	return (
		<MotionConfig reducedMotion={still ? "always" : "never"} transition={GROW}>
			<dialog
				ref={dialog}
				aria-label="Checking your draft"
				className="m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-kumo-default outline-none backdrop:bg-transparent"
				onCancel={(event) => {
					event.preventDefault();
					// One step at a time: the card first, then the sheet.
					if (current) {
						setCurrent(null);
						backToLine(current);
					} else leave();
				}}
				// A second Escape in a row closes it without asking, in Chrome.
				onClose={() => {
					if (!dialog.current?.open) close();
				}}
			>
				{/* The browser puts a dialog over everything outside it, popups and toasts too. */}
				<KumoPortalProvider container={dialog}>
					<Toasty toastManager={toasts}>
						<motion.div
							ref={sheet}
							className="absolute inset-0 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable_both-edges] bg-kumo-base"
							// Solid from the start, or the words show twice while they move.
							initial={still ? { opacity: 0 } : { clipPath: boxed }}
							animate={
								still
									? { opacity: leaving ? 0 : 1 }
									: { clipPath: leaving ? boxed : OPEN }
							}
							transition={still ? { duration: 0.2 } : SETTLE}
							onAnimationComplete={() => {
								if (leaving) close();
							}}
						>
							<motion.div
								ref={column}
								className="relative mx-auto mb-48 max-w-full px-6 text-lg leading-relaxed whitespace-pre-wrap [overflow-wrap:break-word]"
								style={{
									width: words.width,
									marginTop: `${READ_FROM * 100}dvh`,
								}}
								initial={away}
								animate={leaving ? away : { x: 0, y: 0 }}
								transition={SETTLE}
							>
								<motion.div
									aria-hidden="true"
									className="absolute -inset-x-6 top-0 rounded-[28px] bg-marker/60 blur-2xl"
									initial={{ opacity: 0, y: 0, height: 60 }}
									animate={{
										opacity: done || leaving ? 0 : 1,
										y: (beam?.top ?? 0) - 10,
										height: (beam?.height ?? 40) + 20,
									}}
									transition={{ ...FOLLOW, opacity: { duration: 0.6 } }}
								/>
								{blocks.map(({ at, start: from, parts, closes }) => (
									<Fragment key={at}>
										<div className="relative">
											{parts.map(({ start, end, placed: one }) => {
												const words = text.slice(start, end);
												const waits = !one || one.standing === "working";
												const seen =
													leaving || !waits || start < reached
														? ""
														: "text-ink/35";
												if (waits || leaving) {
													return (
														<span
															key={one?.claim._id ?? start - from}
															data-reading={one?.claim._id}
															className={`${LINE} ${seen}`}
														>
															{words}
														</span>
													);
												}
												const id = one.claim._id;
												return (
													// A real button can't run over several rows of text.
													// biome-ignore lint/a11y/useSemanticElements: see above
													<span
														key={`${id} ${one.line}`}
														role="button"
														tabIndex={0}
														aria-expanded={id === current}
														data-reading={id}
														className={`${LINE} cursor-pointer rounded-sm outline-offset-4 outline-kumo-brand focus-visible:outline-2 ${id === current ? "bg-marker/70" : "hover:bg-marker/40"} ${one.standing === "reworded" ? "line-changed" : ""}`}
														onClick={() => toggle(id)}
														onKeyDown={(event) => {
															if (event.key !== "Enter" && event.key !== " ")
																return;
															event.preventDefault();
															toggle(id);
														}}
													>
														{words}
													</span>
												);
											})}
											{/* An empty line only has height with something in it. */}
											{parts.length === 0 && "\u200b"}
											{!leaving && (
												<div
													aria-hidden="true"
													className={`pointer-events-none absolute inset-0 transition-opacity motion-reduce:transition-none ${plain ? "opacity-0 delay-[1600ms] duration-1000" : "duration-300"}`}
												>
													{parts.map(({ start, end, placed: one }) => (
														<span
															// A new answer draws its line again.
															key={
																one
																	? `${one.claim._id} ${one.standing}`
																	: start - from
															}
															className={
																one
																	? `claim claim-drawn claim-${one.standing}`
																	: "text-transparent"
															}
														>
															{text.slice(start, end)}
														</span>
													))}
												</div>
											)}
											<AnimatePresence>
												{!leaving &&
													closes.map(({ claim, standing }) => {
														const line = lines.get(claim._id);
														if (!line || standing === "working") return null;
														const { icon, ink, label } = LOOKS[standing];
														return (
															<motion.p
																key={claim._id}
																aria-hidden="true"
																className={`pointer-events-none absolute left-full flex w-60 items-center gap-2 pl-10 text-sm font-medium max-[1120px]:hidden ${ink}`}
																style={{ top: line.label + 4 }}
																initial={{ opacity: 0, x: -10 }}
																animate={{
																	opacity:
																		plain || claim._id === current ? 0 : 1,
																	x: 0,
																}}
																transition={
																	plain ? { duration: 1, delay: LINGER } : GROW
																}
																exit={{ opacity: 0 }}
															>
																<span className="text-lg leading-8">
																	{icon}
																</span>
																{label}
															</motion.p>
														);
													})}
											</AnimatePresence>
										</div>
										{!leaving && (
											<AnimatePresence initial={false}>
												{closes
													.filter(
														({ claim, standing }) =>
															claim._id === current && standing !== "working",
													)
													.map((one) => (
														<motion.div
															key={one.claim._id}
															className="-mx-5 scroll-my-32 overflow-hidden sm:-mx-6"
															initial={{ height: 0, opacity: 0 }}
															animate={{ height: "auto", opacity: 1 }}
															exit={{
																height: 0,
																opacity: 0,
																// Closed while still opening, it would first grow on.
																transition: still
																	? { duration: 0 }
																	: { ...CARD, velocity: 0 },
															}}
															transition={still ? { duration: 0 } : CARD}
															ref={(card) => {
																if (card) opened.current = card;
															}}
															// Only then is it known how much room it takes.
															onAnimationComplete={() => {
																if (one.claim._id !== current) return;
																opened.current?.scrollIntoView({
																	block: "nearest",
																	behavior: glide(),
																});
															}}
														>
															<div className="pt-3">
																<LineCard
																	placed={one}
																	decide={{
																		reword: (line, to) => {
																			decide.reword(line, to);
																			setCurrent(null);
																			backToLine(line.claim._id);
																		},
																		cut: (line) => {
																			decide.cut(line);
																			setCurrent(null);
																		},
																		keep: (line, kept) => {
																			decide.keep(line, kept);
																			if (kept) setCurrent(null);
																			backToLine(line.claim._id);
																		},
																	}}
																/>
															</div>
														</motion.div>
													))}
											</AnimatePresence>
										)}
									</Fragment>
								))}
								<AnimatePresence>
									{finished && !leaving && sources.length > 0 && (
										<motion.section
											aria-label="Sources"
											className="pt-8 text-base whitespace-normal"
											initial={{ opacity: 0, y: 12 }}
											animate={{ opacity: 1, y: 0 }}
											exit={{ opacity: 0, transition: { duration: 0.2 } }}
											transition={{ ...SETTLE, delay: LINGER }}
										>
											<h2>Sources:</h2>
											<ul>
												{sources.map((cite) => (
													<li
														key={cite.url}
														className="[overflow-wrap:anywhere]"
													>
														{sourceName(cite)}:{" "}
														<a
															href={cite.url}
															target="_blank"
															rel="noreferrer"
															className="text-kumo-subtle hover:underline"
														>
															{cite.url}
														</a>
													</li>
												))}
											</ul>
										</motion.section>
									)}
								</AnimatePresence>
							</motion.div>
						</motion.div>

						<motion.div
							className="absolute top-4 left-4"
							initial={{ opacity: 0 }}
							animate={{ opacity: leaving ? 0 : 1 }}
						>
							<Button
								variant="ghost"
								shape="square"
								className="rounded-full"
								icon={XIcon}
								aria-label={intoBox ? "Back to the box" : "Close"}
								onClick={leave}
							/>
						</motion.div>

						{/* One place that always says what is going on. It grows when there is more to say. */}
						<div className="pointer-events-none absolute inset-x-4 bottom-8 flex justify-center">
							<motion.div
								layout
								className="pointer-events-auto flex min-h-12 items-center gap-3 overflow-hidden bg-ink py-1.5 pr-1.5 pl-5 text-white shadow-2xl shadow-navy/25"
								style={{ borderRadius: 28 }}
								initial={{ opacity: 0, y: 40 }}
								animate={leaving ? { opacity: 0, y: 40 } : { opacity: 1, y: 0 }}
								transition={{ ...GROW, bounce: 0.25 }}
							>
								<motion.p
									layout="position"
									role="status"
									className="flex items-center gap-2.5 text-sm font-medium whitespace-nowrap tabular-nums"
								>
									{!done && <Loader size={16} />}
									{finished && copied?.worked && <CheckIcon weight="bold" />}
									{status}
								</motion.p>
								{done ? (
									<motion.div
										layout="position"
										className="flex items-center gap-1"
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										transition={{ delay: 0.15 }}
									>
										{undo && !(finished && copied) && (
											<button type="button" className={QUIET} onClick={undo}>
												Undo
											</button>
										)}
										{next && (
											<button
												type="button"
												className={LOUD}
												onClick={() => setCurrent(next.claim._id)}
											>
												{current ? "Next" : "Show me"}
											</button>
										)}
										{finished && copied?.worked && children}
										{finished && (!rest || found.length > 0) && (
											<button
												type="button"
												className={rest ? QUIET : LOUD}
												onClick={copyIt}
											>
												{copied
													? copied.worked
														? "Copy again"
														: "Try again"
													: sources.length > 0 && !rest
														? "Copy with sources"
														: "Copy"}
											</button>
										)}
										{finished && rest && (
											<button type="button" className={LOUD} onClick={rest.go}>
												{rest.press}
											</button>
										)}
									</motion.div>
								) : (
									<span className="w-2" />
								)}
							</motion.div>
						</div>
					</Toasty>
				</KumoPortalProvider>
			</dialog>
		</MotionConfig>
	);
}

/** Padded so a press between two rows still lands on the line. */
const LINE =
	"py-1 scroll-my-40 transition-colors duration-700 motion-reduce:transition-none";

/** The buttons in the black pill. */
export const QUIET =
	"h-9 rounded-full px-3 text-sm font-medium text-white/80 outline-white hover:text-white pointer-coarse:h-11";
const LOUD =
	"flex h-9 items-center rounded-full bg-white px-4 text-sm font-medium text-ink outline-white pointer-coarse:h-11";

/** How far down the window the first line is read, as a part of its height. */
const READ_FROM = 0.18;

/** Room for one label. Lines that share a row have theirs under each other. */
const LABEL = 30;

/** `top` counts from the column, `label` from the paragraph. */
type Line = { top: number; label: number; height: number };

/** Where each claim sits in the column. Measured again when the column changes. */
function useLines(
	column: { current: HTMLDivElement | null },
	found: readonly PlacedClaim[],
	text: string,
) {
	const [lines, setLines] = useState<ReadonlyMap<string, Line>>(new Map());
	const ids = found.map(({ claim }) => claim._id).join(" ");
	// biome-ignore lint/correctness/useExhaustiveDependencies: what is measured depends on these
	useLayoutEffect(() => {
		const element = column.current;
		if (!element) return;
		const measure = () => {
			const next = new Map<string, Line>();
			let below = 0;
			for (const mark of element.querySelectorAll<HTMLElement>(
				"[data-reading]",
			)) {
				const inner = mark.offsetTop;
				const above = mark.parentElement?.offsetTop ?? 0;
				const label = Math.max(above + inner, below);
				below = label + LABEL;
				next.set(mark.dataset.reading ?? "", {
					top: above + inner,
					label: label - above,
					height: mark.offsetHeight,
				});
			}
			setLines(next);
		};
		measure();
		// An opening card makes the column taller, which moves no words sideways.
		let width = element.offsetWidth;
		const watcher = new ResizeObserver(() => {
			if (element.offsetWidth === width) return;
			width = element.offsetWidth;
			measure();
		});
		watcher.observe(element);
		return () => watcher.disconnect();
	}, [ids, text]);
	return lines;
}
