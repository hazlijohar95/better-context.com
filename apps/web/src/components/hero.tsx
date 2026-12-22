import type { CSSProperties } from "react";
import { objects } from "#/content/objects";
import { APP_URL } from "#/content/site";

const delay = (ms: number) => ({ "--rise-delay": `${ms}ms` }) as CSSProperties;

/**
 * Three apple.com moves, stacked: the Store page's oversized left-aligned
 * title with a right-hand aside, its product rail, then a full-bleed
 * square-cornered ribbon with one studio shot. Copy says what it does in the
 * words the user would use: who it is for, what it does, what they get.
 */
export function Hero() {
	return (
		<section id="top" className="pt-11">
			<div className="mx-auto grid max-w-[1160px] gap-8 px-6 pt-14 pb-10 md:grid-cols-[1fr_min(33%,340px)] md:items-end md:pt-20 md:pb-14">
				<h1 className="rise text-[min(15vw,5.5rem)] leading-[1.02] font-semibold tracking-[-0.015em] md:text-[min(10vw,7.5rem)]">
					Better
					<br />
					context.
				</h1>
				<div
					className="rise max-w-[340px] md:pb-3 md:text-right"
					style={delay(120)}
				>
					<p className="text-intro font-semibold text-balance lg:text-lede">
						Check your draft before you post it.{" "}
						<span className="text-ink-2">
							For marketers and founders who write with AI.
						</span>
					</p>
					<ul className="mt-5 space-y-1.5 text-body">
						<li>
							<a href={APP_URL} className="text-link">
								Check a draft free
							</a>
						</li>
						<li>
							<a href="#demo" className="text-link">
								See it work
							</a>
						</li>
					</ul>
				</div>
			</div>

			<nav
				aria-label="What it keeps"
				className="rise border-y border-hairline/70"
				style={delay(220)}
			>
				<ul className="shelf-track mx-auto flex max-w-[1440px] snap-x gap-2 overflow-x-auto py-5 md:justify-center-safe md:gap-4">
					{objects.map((item) => (
						<li key={item.id} className="shrink-0 snap-start">
							<a
								href={item.href}
								className="group flex w-[112px] flex-col items-center gap-2 text-caption font-semibold md:w-[132px]"
							>
								<img
									src={item.image}
									alt=""
									width={768}
									height={768}
									className="render size-[84px] object-contain transition-transform duration-500 ease-apple group-hover:scale-105 md:size-[96px]"
								/>
								<span>{item.label}</span>
							</a>
						</li>
					))}
				</ul>
			</nav>

			{/* Backdrop matched to hero-desk.webp (#f6f5f8) so the photo has no edge. */}
			<figure className="ribbon relative mt-3 overflow-hidden bg-[#f6f5f8] text-center">
				<figcaption
					className="rise relative z-10 px-6 pt-14 md:pt-20"
					style={delay(320)}
				>
					<h2 className="text-tile font-semibold text-balance md:text-headline">
						Every quote. Its source.
					</h2>
					<p className="mt-2 text-intro text-balance text-ink md:text-lede md:font-normal">
						The page, the date, the exact words.
					</p>
					<div className="mt-6 flex justify-center gap-4">
						<a href={APP_URL} className="pill pill-primary">
							Check a draft free
						</a>
						<a href="#demo" className="pill pill-outline">
							See it work
						</a>
					</div>
				</figcaption>
				<img
					src="/images/hero-desk.webp"
					alt="A page with one line highlighted, its source cards clipped to it, a highlighter and a loupe."
					width={1536}
					height={764}
					fetchPriority="high"
					className="feather mx-auto mt-6 w-full max-w-[1200px] md:mt-2"
				/>
			</figure>
		</section>
	);
}
