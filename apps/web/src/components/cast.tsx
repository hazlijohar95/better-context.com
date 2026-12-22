import { useCallback, useEffect, useRef, useState } from "react";
import { Reveal } from "./reveal";

// Testimonials as streaming key art, after the apple.com Apple TV strip.
// The joke: every "show" stars the founder, the only user so far. Posters
// are public/images/team/poster-<id>.webp (2.08:1) and poster-<id>-tall.webp
// (4:5, phones), generated with Codex image generation from the founder's
// own photos (prompts and masters in assets-src/codex/cast/). The title is
// lettered into the art, so it is repeated here for screen readers. The tint
// shows while a poster loads. Swap in real users, with permission, as they come.
const CAST = [
	{
		id: "founder",
		title: "Five Stars",
		genre: "Comedy",
		tagline: "Would build again. Totally unbiased.",
		role: "Founder",
		tint: "linear-gradient(135deg,#0b1f3a 0%,#1f4e8c 100%)",
	},
	{
		id: "only-user",
		title: "Only User",
		genre: "Documentary",
		tagline: "Uses it every single day. Also the founder.",
		role: "Our only user",
		tint: "linear-gradient(135deg,#1d1d1f 0%,#6e6e73 100%)",
	},
	{
		id: "fact-checker",
		title: "Not One Claim",
		genre: "Thriller",
		tagline: "Nothing gets past Fact‑Checking. Also the founder.",
		role: "Head of Fact‑Checking",
		tint: "linear-gradient(135deg,#1a0d00 0%,#b25000 100%)",
		// The title fills the left of this poster, so the caption goes right.
		align: "end",
	},
	{
		id: "support",
		title: "On Call",
		genre: "Drama",
		tagline: "Support replies in seconds. Also the founder.",
		role: "Customer Support",
		tint: "linear-gradient(135deg,#041b26 0%,#0e6b80 100%)",
	},
	{
		id: "marketing",
		title: "The Pitch",
		genre: "Musical",
		tagline: "The best product ever pitched. Also the founder.",
		role: "Chief Marketing Officer",
		tint: "linear-gradient(135deg,#2b0408 0%,#a3263a 100%)",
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
						aria-label={`${index + 1} of ${CAST.length}: ${member.title}`}
						style={{ backgroundImage: member.tint }}
						className="cast-card relative shrink-0 snap-center overflow-hidden"
					>
						<Poster id={member.id} />
						<div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.2)_22%,transparent_40%)]" />
						<h3 className="sr-only">
							{member.title}, starring the founder as {member.role}
						</h3>
						<VerifiedBadge />
						<div
							className={`absolute inset-x-5 bottom-5 flex flex-wrap items-center gap-x-5 gap-y-3 md:inset-x-10 md:bottom-9 ${
								"align" in member ? "md:flex-row-reverse md:text-right" : ""
							}`}
						>
							<a
								href="#demo"
								tabIndex={index === active ? 0 : -1}
								className="rounded-full bg-white px-5 py-2.5 text-[0.9375rem] text-ink transition-colors hover:bg-white/85 md:px-7 md:py-3.5 md:text-[1.1875rem]"
							>
								See it work
							</a>
							<p
								className={`text-[0.9375rem] tracking-[-0.01em] text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)] md:text-[1.1875rem] ${
									"align" in member ? "md:max-w-[22rem]" : ""
								}`}
							>
								<span className="font-semibold">{member.genre}</span>
								{/* Phones: the button and genre only, so they clear the title art. */}
								<span className="text-white/90 max-sm:sr-only">
									{" "}
									· {member.tagline}
								</span>
							</p>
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
								aria-label={`Show ${member.title}`}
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

			<p className="mx-auto mt-6 max-w-[1024px] px-6 text-center text-fine text-ink-3">
				* User. Every review here is from the founder, who is, for now,
				better-context.com’s only user. Real users coming soon.
			</p>
		</section>
	);
}

/** A show's key art: wide on desktop, portrait on phones. */
function Poster({ id }: { id: string }) {
	const [missing, setMissing] = useState(false);
	if (missing) return null;
	return (
		<picture>
			<source
				media="(max-width: 639px)"
				srcSet={`/images/team/poster-${id}-tall.webp`}
			/>
			<img
				src={`/images/team/poster-${id}.webp`}
				alt=""
				width={1536}
				height={738}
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
