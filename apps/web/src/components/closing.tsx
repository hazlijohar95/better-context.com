import { Wordmark } from "./logo";
import { Reveal } from "./reveal";

export function Closing() {
	return (
		<section className="overflow-hidden bg-canvas pt-24 text-center md:pt-32">
			<Reveal className="px-6">
				<h2 className="mx-auto text-[clamp(2.5rem,6.2vw,5.75rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-balance">
					Know what holds up.
				</h2>
				<p className="mt-5 text-intro text-ink-2 md:text-lede md:font-normal">
					Before you hit publish.
				</p>
				<div className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
					<a href="#demo" className="pill pill-primary">
						See it work
					</a>
					<a href="#clips" className="text-link text-intro">
						Watch a clip
					</a>
				</div>
			</Reveal>
			<Reveal delay={150}>
				<img
					src="/images/receipt-hero.webp"
					alt=""
					width={1600}
					height={1200}
					loading="lazy"
					decoding="async"
					className="mx-auto mt-4 w-full max-w-[620px] select-none"
				/>
			</Reveal>
		</section>
	);
}

export function SiteFooter() {
	return (
		<footer className="bg-canvas-2 text-fine text-ink-2">
			<div className="mx-auto flex max-w-[980px] flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
				<Wordmark className="text-caption text-ink" />
				<a
					href="https://context.dev"
					target="_blank"
					rel="noreferrer"
					className="group inline-flex items-center gap-2.5 self-start rounded-full bg-canvas py-2 pr-4 pl-3.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] transition-shadow hover:shadow-[0_0_0_1px_rgba(37,99,235,0.35),0_6px_16px_-6px_rgba(37,99,235,0.35)] sm:self-auto"
				>
					<span className="text-fine text-ink-3 transition-colors group-hover:text-ink-2">
						Powered by
					</span>
					<img
						src="/images/context-dev.svg"
						alt="Context.dev"
						width={822}
						height={144}
						className="h-[15px] w-auto"
					/>
				</a>
				<p>© 2026 better-context.com</p>
			</div>
		</footer>
	);
}
