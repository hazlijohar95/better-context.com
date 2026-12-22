import { useCallback, useEffect, useRef, useState } from "react";
import { Reveal } from "./reveal";

// Testimonials, Apple TV+ style. The joke: every one is from the founder,
// the only user so far. Each card has public/images/team/<id>.webp (about
// 2.08:1, subject right) and <id>-tall.webp (4:5, for phones); the tint shows
// while a photo loads. Swap in real users, with their permission, as they come.
const CAST = [
	{
		id: "founder",
		quote: "“Five stars. Would build again.”",
		role: "Founder",
		note: "Totally unbiased.",
		tint: "linear-gradient(135deg,#0b1f3a 0%,#1f4e8c 100%)",
		align: "start",
	},
	{
		id: "only-user",
		quote: "“I use it every single day.”",
		role: "Our only user",
		note: "Also the founder.",
		tint: "linear-gradient(135deg,#1b1240 0%,#4b3bb5 100%)",
		// Subject sits on the left of this photo, so the words go right.
		align: "end",
	},
	{
		id: "fact-checker",
		quote: "“Not one claim got past it.”",
		role: "Head of Fact‑Checking",
		note: "Also the founder.",
		tint: "linear-gradient(135deg,#3a1d00 0%,#b25000 100%)",
		align: "start",
	},
	{
		id: "support",
		quote: "“Support replied in seconds.”",
		role: "Customer Support",
		note: "Also the founder.",
		tint: "linear-gradient(135deg,#0d2b22 0%,#2f7a5b 100%)",
		align: "start",
	},
	{
		id: "marketing",
		quote: "“The best product I’ve ever pitched.”",
		role: "Chief Marketing Officer",
		note: "Also the founder.",
		tint: "linear-gradient(135deg,#3b0a12 0%,#a3263a 100%)",
		align: "start",
	},
] as const;

const INTERVAL_MS = 5000;

export function Cast() {
	const trackRef = useRef<HTMLUListElement>(null);
	const sectionRef = useRef<HTMLElement>(null);
	const [active, setActive] = useState(0);
	const [playing, setPlaying] = useState(false);
	const [hovered, setHovered] = useState(false);
	const [visible, setVisible] = useState(false);

	const goTo = useCallback((index: number) => {
		const track = trackRef.current;
		const card = track?.children[index];
		if (!track || !(card instanceof HTMLElement)) return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
		track.scrollTo({
			left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2,
			behavior: reduce.matches ? "auto" : "smooth",
		});
	}, []);

	// Autoplay unless the visitor prefers reduced motion.
	useEffect(() => {
		setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	}, []);

	// Only advance while the carousel is on screen.
	useEffect(() => {
		const section = sectionRef.current;
		if (!section) return;
		const observer = new IntersectionObserver(
			([entry]) => setVisible(entry?.isIntersecting ?? false),
			{ threshold: 0.4 },
		);
		observer.observe(section);
		return () => observer.disconnect();
	}, []);

	// The active card is whichever is nearest the centre of the track.
	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		const update = () => {
			const centre = track.scrollLeft + track.clientWidth / 2;
			let nearest = 0;
			let best = Number.POSITIVE_INFINITY;
			Array.from(track.children).forEach((child, index) => {
				if (!(child instanceof HTMLElement)) return;
				const distance = Math.abs(
					child.offsetLeft + child.offsetWidth / 2 - centre,
				);
				if (distance < best) {
					best = distance;
					nearest = index;
				}
			});
			setActive(nearest);
		};
		update();
		track.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		return () => {
			track.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
		};
	}, []);

	useEffect(() => {
		if (!playing || hovered || !visible) return;
		const timer = window.setTimeout(
			() => goTo((active + 1) % CAST.length),
			INTERVAL_MS,
		);
		return () => window.clearTimeout(timer);
	}, [playing, hovered, visible, active, goTo]);

	return (
		<section
			ref={sectionRef}
			aria-roledescription="carousel"
			aria-label="What our users say"
			className="ribbon overflow-hidden pt-14 pb-14 md:pt-20"
		>
			<Reveal className="mx-auto max-w-[1024px] px-6 text-center">
				<h2 className="text-tile font-semibold tracking-[-0.03em] md:text-headline">
					Loved by our users.*
				</h2>
			</Reveal>

			<ul
				ref={trackRef}
				onPointerEnter={() => setHovered(true)}
				onPointerLeave={() => setHovered(false)}
				onFocus={() => setHovered(true)}
				onBlur={() => setHovered(false)}
				className="cast-track relative mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto"
			>
				{CAST.map((member, index) => (
					<li
						key={member.id}
						aria-roledescription="slide"
						aria-label={`${index + 1} of ${CAST.length}: ${member.role}`}
						style={{ backgroundImage: member.tint }}
						className="cast-card relative shrink-0 snap-center overflow-hidden"
					>
						<TeamPhoto id={member.id} />
						<div
							className={`absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.62)_0%,rgba(0,0,0,0.28)_35%,transparent_62%),linear-gradient(var(--side),rgba(0,0,0,0.3)_0%,transparent_55%)] ${
								member.align === "end"
									? "[--side:90deg] md:[--side:270deg]"
									: "[--side:90deg]"
							}`}
						/>
						<VerifiedBadge />
						<div
							className={`absolute inset-x-6 bottom-6 md:inset-x-10 md:bottom-9 ${
								member.align === "end"
									? "md:flex md:flex-col md:items-end md:text-right"
									: ""
							}`}
						>
							<p className="max-w-[15ch] text-[clamp(1.875rem,4.2vw,3.5rem)] md:max-w-[52%] leading-[1] font-bold tracking-[-0.035em] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.3)]">
								{member.quote}
							</p>
							<div
								className={`mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 md:mt-6 ${
									member.align === "end" ? "md:flex-row-reverse" : ""
								}`}
							>
								<a
									href="#demo"
									tabIndex={index === active ? 0 : -1}
									className="rounded-full bg-white px-5 py-2.5 text-[0.9375rem] text-ink transition-colors hover:bg-white/85 md:px-6 md:py-3 md:text-[1.0625rem]"
								>
									See it work
								</a>
								<p className="text-[0.9375rem] tracking-[-0.01em] text-white md:text-[1.1875rem]">
									<span className="font-semibold">{member.role}</span>
									<span className="text-white/85"> · {member.note}</span>
								</p>
							</div>
						</div>
						{/* Neighbours sit behind a white wash, like Apple's. */}
						<div
							aria-hidden="true"
							className={`pointer-events-none absolute inset-0 bg-canvas-2 transition-opacity duration-500 ease-apple ${
								index === active ? "opacity-0" : "opacity-50"
							}`}
						/>
					</li>
				))}
			</ul>

			<div className="mt-5 flex items-center justify-center gap-3">
				<ol className="flex items-center rounded-full bg-black/[0.06] px-2 py-2.5">
					{CAST.map((member, index) => (
						<li key={member.id}>
							<button
								type="button"
								onClick={() => goTo(index)}
								aria-label={`Show ${member.role}`}
								aria-current={index === active ? "true" : undefined}
								className="group grid h-2 place-items-center px-1"
							>
								<span
									className={`block h-2 rounded-full transition-all duration-500 ease-apple ${
										index === active
											? "w-6 bg-ink/80"
											: "w-2 bg-ink/25 group-hover:bg-ink/45"
									}`}
								/>
							</button>
						</li>
					))}
				</ol>
				<button
					type="button"
					onClick={() => setPlaying((value) => !value)}
					aria-label={playing ? "Pause" : "Play"}
					className="grid size-9 place-items-center rounded-full bg-black/[0.06] text-ink/80 transition-colors hover:bg-black/[0.1]"
				>
					<svg
						aria-hidden="true"
						viewBox="0 0 16 16"
						className="size-3.5"
						fill="currentColor"
					>
						{playing ? (
							<path d="M4 2.5h2.5v11H4zM9.5 2.5H12v11H9.5z" />
						) : (
							<path d="M4.5 2.4v11.2L13.5 8z" />
						)}
					</svg>
				</button>
			</div>

			<p className="mx-auto mt-6 max-w-[1024px] px-6 text-center text-fine text-ink-2">
				* User. Every review here is from the founder, who is, for now,
				better-context.com’s only user. Real users coming soon.
			</p>
		</section>
	);
}

/** The founder's photo for a role: wide on desktop, portrait on phones. */
function TeamPhoto({ id }: { id: string }) {
	const [missing, setMissing] = useState(false);
	if (missing) return null;
	return (
		<picture>
			<source
				media="(max-width: 639px)"
				srcSet={`/images/team/${id}-tall.webp`}
			/>
			<img
				src={`/images/team/${id}.webp`}
				alt=""
				width={2400}
				height={1154}
				loading="lazy"
				decoding="async"
				onError={() => setMissing(true)}
				className="absolute inset-0 size-full object-cover"
			/>
		</picture>
	);
}

const SEAL =
	"M8 1.9Q10.11.14 11.05 2.72Q13.75 2.25 13.28 4.95Q15.86 5.89 14.1 8Q15.86 10.11 13.28 11.05Q13.75 13.75 11.05 13.28Q10.11 15.86 8 14.1Q5.89 15.86 4.95 13.28Q2.25 13.75 2.72 11.05Q.14 10.11 1.9 8Q.14 5.89 2.72 4.95Q2.25 2.25 4.95 2.72Q5.89.14 8 1.9Z";

/** A frosted-glass pill with a blue seal, the way Apple badges sit on photos. */
function VerifiedBadge() {
	return (
		<p className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-black/[0.28] py-1.5 pr-3.5 pl-2 text-[0.8125rem] leading-none font-semibold tracking-[-0.01em] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.35),inset_0_0_0_0.5px_rgba(255,255,255,0.16),0_4px_16px_rgba(0,0,0,0.18)] backdrop-blur-xl backdrop-saturate-[1.8] md:top-6 md:right-6">
			<svg aria-hidden="true" viewBox="0 0 16 16" className="size-[17px]">
				<path d={SEAL} fill="#0a84ff" />
				<path
					d="m5.3 8.15 1.85 1.85 3.6-3.85"
					fill="none"
					stroke="#fff"
					strokeWidth="1.5"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
			Verified user
		</p>
	);
}
