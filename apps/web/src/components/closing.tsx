import { CONTACT_EMAIL } from "#/content/site";
import { Wordmark } from "./logo";
import { Reveal } from "./reveal";
import { WaitlistForm } from "./waitlist-form";

export function Closing() {
	return (
		<section
			id="join"
			className="scroll-mt-11 overflow-hidden bg-canvas pt-24 text-center md:pt-32"
		>
			<Reveal className="px-6">
				<h2 className="mx-auto text-[clamp(2.5rem,6.2vw,5.75rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-balance">
					Be first to try it.
				</h2>
				<p className="mt-5 text-intro text-ink-2 md:text-lede md:font-normal">
					Coming soon. Your first draft is free.
				</p>
				<div className="mt-9 flex justify-center">
					<WaitlistForm id="join-email" />
				</div>
				<p className="mt-4 text-caption text-ink-2">
					We’ll email you when it opens.{" "}
					<a
						href="/privacy"
						className="text-(--color-link) underline underline-offset-2"
					>
						Privacy policy
					</a>
				</p>
			</Reveal>
			<Reveal delay={150}>
				<img
					src="/images/quote-marks.webp"
					alt=""
					width={1536}
					height={1024}
					loading="lazy"
					decoding="async"
					className="mx-auto mt-6 w-full max-w-[720px] select-none"
				/>
			</Reveal>
		</section>
	);
}

export function SiteFooter() {
	return (
		<footer className="bg-canvas-2 text-fine text-ink-2">
			<p className="mx-auto max-w-[980px] px-6 pt-6">
				Product shown in development. Features may change before release.
			</p>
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
				<ul className="flex gap-5">
					<li>
						<a href="/privacy" className="hover:text-ink hover:underline">
							Privacy
						</a>
					</li>
					<li>
						<a
							href={`mailto:${CONTACT_EMAIL}`}
							className="hover:text-ink hover:underline"
						>
							Contact
						</a>
					</li>
				</ul>
				<p>© 2026 better-context.com</p>
			</div>
		</footer>
	);
}
