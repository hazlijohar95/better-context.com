import { Reveal } from "./reveal";

export function Clips() {
	return (
		<section
			id="clips"
			className="on-night mb-3 flex min-h-[calc(100svh-2.75rem)] scroll-mt-11 items-end overflow-hidden bg-night pt-16 text-night-ink md:pt-20"
		>
			<div className="mx-auto grid w-full max-w-[1024px] items-center gap-12 px-6 md:min-h-[calc(100svh-7.75rem)] md:grid-cols-[1fr_auto] md:gap-16">
				<Reveal>
					<p className="index text-night-ink-2">08 · Clips</p>
					<h2 className="mt-4 text-[clamp(2.75rem,6vw,5rem)] leading-[1.04] font-semibold tracking-[-0.025em] text-balance">
						Your sources, on screen.
					</h2>
					<p className="mt-5 max-w-[420px] text-intro text-night-ink-2">
						Every figure, tied to its page.
					</p>
					<dl className="mt-10 grid max-w-[420px] grid-cols-2 gap-6 border-t border-white/15 pt-8">
						<Spec value="9:16" label="Drops into any edit" />
						<Spec value="MP4 + .md" label="Clip and sources" />
					</dl>
				</Reveal>
				{/* Cropped, Stageshow-style: the phone runs off the bottom edge. */}
				<Reveal
					delay={120}
					className="translate-y-[14%] justify-self-center md:self-end"
				>
					<Phone />
				</Reveal>
			</div>
		</section>
	);
}

function Spec({ value, label }: { value: string; label: string }) {
	return (
		<div>
			<dt className="sr-only">{label}</dt>
			<dd className="text-[1.375rem] font-semibold tracking-[-0.02em] whitespace-nowrap min-[400px]:text-lede">
				{value}
			</dd>
			<dd className="mt-1 text-caption text-night-ink-2">{label}</dd>
		</div>
	);
}

/** A 12-second CSS loop of the kind of insert the product renders. */
function Phone() {
	return (
		<figure
			aria-label="Preview of a vertical evidence clip"
			className="clip-phone relative h-[600px] w-[290px] rounded-[52px] bg-ink p-[11px] shadow-[0_0_120px_-20px_rgba(207,228,253,0.22),0_0_0_1px_rgba(255,255,255,0.14),inset_0_0_0_1.5px_rgba(255,255,255,0.16)]"
		>
			<div className="clip-screen relative h-full w-full overflow-hidden rounded-[42px] bg-graphite">
				<div
					aria-hidden="true"
					className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:30px_30px]"
				/>

				<Scene className="clip-s1">
					<Meta>YouTube Official Blog · 6 Feb 2024</Meta>
					<Figure>70B+</Figure>
					<p className="mt-1 text-caption text-night-ink-2">
						daily Shorts views
					</p>
					<Excerpt markerClass="clip-m1">
						Shorts is averaging over 70 billion daily views
					</Excerpt>
				</Scene>

				<Scene className="clip-s2">
					<Meta>YouTube Official Blog · 18 Jun 2025</Meta>
					<Figure>200B+</Figure>
					<p className="mt-1 text-caption text-night-ink-2">
						daily Shorts views
					</p>
					<Excerpt markerClass="clip-m2">
						YouTube Shorts are now averaging over 200 billion daily views!
					</Excerpt>
				</Scene>

				<div className="clip-scene clip-s3 absolute inset-0 grid place-items-center px-6">
					<p className="w-full -rotate-2 rounded-2xl bg-marker px-6 py-10 text-center font-serif text-[2.25rem] leading-[1.05] text-graphite italic shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]">
						Did viewing triple?
					</p>
				</div>

				<Scene className="clip-s4">
					<Meta>YouTube Help · Effective 31 Mar 2025</Meta>
					<p className="mt-5 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.02em]">
						What counts as a view changed.
					</p>
					<Excerpt markerClass="clip-m4">
						Views will count the number of times a Short starts to play or
						replay, with no minimum watch time requirement.
					</Excerpt>
				</Scene>

				<div aria-hidden="true" className="absolute inset-x-5 top-5 flex gap-1">
					{[1, 2, 3, 4].map((n) => (
						<span
							key={n}
							className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20"
						>
							<span
								className={`clip-seg clip-seg${n} block h-full rounded-full bg-night-ink`}
							/>
						</span>
					))}
				</div>
				<p className="absolute inset-x-6 top-9 text-[0.625rem] font-medium tracking-wide text-night-ink-2 uppercase">
					Sources in description
				</p>
			</div>
		</figure>
	);
}

function Scene({
	className,
	children,
}: {
	className: string;
	children: React.ReactNode;
}) {
	return (
		<div
			className={`clip-scene ${className} absolute inset-0 flex flex-col justify-center px-6 pb-10`}
		>
			{children}
		</div>
	);
}

function Meta({ children }: { children: string }) {
	return (
		<p className="text-[0.625rem] font-medium tracking-wide text-night-ink-2 uppercase">
			{children}
		</p>
	);
}

function Figure({ children }: { children: string }) {
	return (
		<p className="mt-4 text-[4.5rem] leading-[0.95] font-bold tracking-[-0.045em] text-night-ink">
			{children}
		</p>
	);
}

function Excerpt({
	markerClass,
	children,
}: {
	markerClass: string;
	children: string;
}) {
	return (
		<blockquote className="mt-8 -rotate-1 rounded-md bg-canvas-2 p-4 font-serif text-[0.9375rem] leading-snug text-graphite shadow-[0_20px_40px_-12px_rgba(0,0,0,0.6)]">
			“<span className={`clip-marker ${markerClass}`}>{children}</span>”
		</blockquote>
	);
}
