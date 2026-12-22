import {
	originalLine,
	sources,
	suggestedLine,
} from "@better-context/backend/lib/example";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Reveal } from "./reveal";

export function Built() {
	return (
		<section id="built" className="scroll-mt-11">
			<Reveal className="mx-auto max-w-[1160px] px-6 pt-20 pb-10 md:pt-28 md:pb-12">
				<h2 className="max-w-[26ch] text-tile font-semibold md:text-section lg:text-headline">
					Built to be checked.{" "}
					<span className="text-ink-2">Seven rules, on every quote.</span>
				</h2>
			</Reveal>
			{/* apple.com's lower page: square tiles on a 12px gutter. */}
			<div className="tile-grid">
				<Tile
					index="01"
					className="md:col-span-2"
					title="Word for word."
					tail="Every quote matched to the page."
					bleed
				>
					<PageVisual />
				</Tile>
				<Tile index="02" title="Dated." tail="Published or effective.">
					<DateVisual />
				</Tile>
				<Tile
					index="03"
					title="Caveats stick."
					tail="No context, no clip."
					night
				>
					<CaveatVisual />
				</Tile>
				<Tile index="04" title="One release." tail="Counted once.">
					<ReleaseVisual />
				</Tile>
				<Tile index="05" title="Versioned." tail="See what changed.">
					<DiffVisual />
				</Tile>
				<Tile index="06" title="Cite in a tap." tail="Try it.">
					<CiteVisual />
				</Tile>
				<Tile
					index="07"
					title="Private by default."
					tail="Only the claim is searched."
				>
					<PrivateVisual />
				</Tile>
			</div>
		</section>
	);
}

function Tile({
	index,
	className = "",
	title,
	tail,
	bleed = false,
	night = false,
	children,
}: {
	index: string;
	className?: string;
	title: string;
	tail: string;
	/** Let the visual run off the bottom edge of the tile. */
	bleed?: boolean;
	/** Black tile, like apple.com's Watch panel. */
	night?: boolean;
	children: ReactNode;
}) {
	return (
		<Reveal
			className={`relative flex min-h-[440px] flex-col overflow-hidden text-center md:min-h-[520px] ${
				night ? "on-night bg-night text-night-ink" : "bg-canvas-2"
			} ${className}`}
		>
			<span className="index absolute top-5 left-6">{index}</span>
			<div className="px-8 pt-14 md:pt-16">
				<h3 className="text-tile font-semibold">{title}</h3>
				<p
					className={`mt-2 text-intro ${night ? "text-night-ink-2" : "text-ink-2"}`}
				>
					{tail}
				</p>
			</div>
			<div
				className={`flex min-h-0 flex-1 justify-center px-8 ${
					bleed ? "items-end pt-10" : "items-center py-10"
				}`}
			>
				{children}
			</div>
		</Reveal>
	);
}

function Bar({ className }: { className: string }) {
	return <span className={`block h-2 rounded-full ${className}`} />;
}

function Check({ className = "size-3" }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 12 12"
			className={className}
			fill="none"
		>
			<path
				d="M2.5 6.5l2.2 2.2L9.5 3.8"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

function Arrow() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 24 24"
			className="size-6 shrink-0 text-ink-3"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M4 12h15M13 6l6 6-6 6" />
		</svg>
	);
}

function PageVisual() {
	const source = sources[0];
	if (!source) return null;
	return (
		<div className="relative w-full max-w-[540px]">
			<div className="overflow-hidden rounded-t-2xl bg-canvas shadow-[0_30px_60px_-20px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.06)]">
				<div className="flex h-9 items-center gap-1.5 border-b border-black/[0.06] bg-canvas-2 px-4">
					<span className="size-2.5 rounded-full bg-hairline" />
					<span className="size-2.5 rounded-full bg-hairline" />
					<span className="size-2.5 rounded-full bg-hairline" />
					<span className="mx-auto rounded-md bg-canvas px-3 py-0.5 text-[0.6875rem] tabular-nums text-ink-3">
						blog.youtube
					</span>
				</div>
				<div className="space-y-3 px-6 pt-6 pb-10 md:px-8 md:pt-7">
					<Bar className="w-1/2 bg-ink/80" />
					<Bar className="w-full bg-canvas-2" />
					<Bar className="w-11/12 bg-canvas-2" />
					<p className="py-1 font-serif text-[1.0625rem] leading-snug md:text-[1.1875rem]">
						“<span className="marker">{source.quote}</span>”
					</p>
					<Bar className="w-full bg-canvas-2" />
					<Bar className="w-4/5 bg-canvas-2" />
				</div>
			</div>
			<span className="absolute top-12 right-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-fine font-semibold text-white shadow-lg md:-right-6">
				<Check />
				Exact match
			</span>
		</div>
	);
}

function DateVisual() {
	return (
		<div className="w-[9.5rem] overflow-hidden rounded-[26px] bg-canvas shadow-[0_20px_40px_-16px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.06)]">
			<p className="bg-marker py-2 text-center text-fine font-semibold tracking-widest text-graphite uppercase">
				Mar 2025
			</p>
			<p className="pt-3 text-center text-[4rem] leading-none font-semibold tracking-[-0.04em]">
				31
			</p>
			<p className="pt-2 pb-4 text-center text-[0.625rem] font-medium tracking-wide text-ink-3 uppercase">
				Effective
			</p>
		</div>
	);
}

function CaveatVisual() {
	return (
		<div className="flex flex-col items-center">
			<span className="rounded-full bg-white/12 px-5 py-2.5 text-body">
				70B → 200B daily views
			</span>
			<span className="h-8 w-px bg-white/25" />
			<span className="inline-flex items-center gap-2 rounded-full bg-caution-bg px-4 py-2 text-body font-semibold text-caution">
				<span className="size-2 rounded-full bg-caution" />
				Needs context
			</span>
		</div>
	);
}

function Doc({
	className = "",
	marked = false,
}: {
	className?: string;
	marked?: boolean;
}) {
	return (
		<span
			className={`flex h-24 w-[4.5rem] flex-col gap-1.5 rounded-xl bg-canvas p-3 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] ${className}`}
		>
			<Bar className="w-3/4 bg-ink/70" />
			<Bar className={`w-full ${marked ? "bg-marker" : "bg-canvas-2"}`} />
			<Bar className="w-full bg-canvas-2" />
			<Bar className="w-2/3 bg-canvas-2" />
		</span>
	);
}

function ReleaseVisual() {
	return (
		<div className="flex items-center gap-5">
			<span className="relative block h-24 w-[4.5rem]">
				{[3, 2, 1, 0].map((depth) => (
					<span
						key={depth}
						className="absolute inset-0"
						style={{
							transform: `translate(${depth * 7}px, ${depth * -7}px)`,
						}}
					>
						<Doc marked={depth === 0} />
					</span>
				))}
			</span>
			<Arrow />
			<span className="relative">
				<Doc marked />
				<span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-white">
					<Check />
				</span>
			</span>
		</div>
	);
}

function DiffVisual() {
	return (
		<div className="w-full max-w-[360px] space-y-2 text-left text-caption">
			<p className="flex gap-3 rounded-xl bg-[#fff1f0] px-3.5 py-3 text-[#9f1d1a]">
				<span aria-hidden="true" className="font-medium">
					−
				</span>
				<span className="sr-only">Removed:</span>
				<span className="line-clamp-2 line-through decoration-[#c9302c]/40">
					{originalLine}
				</span>
			</p>
			<p className="flex gap-3 rounded-xl bg-[#eefbf1] px-3.5 py-3 text-[#176b30]">
				<span aria-hidden="true" className="font-medium">
					+
				</span>
				<span className="sr-only">Added:</span>
				<span className="line-clamp-3">{suggestedLine}</span>
			</p>
		</div>
	);
}

function CiteVisual() {
	const source = sources[2];
	const [copied, setCopied] = useState(false);
	const textRef = useRef<HTMLParagraphElement>(null);

	useEffect(() => {
		if (!copied) return;
		const timer = window.setTimeout(() => setCopied(false), 1800);
		return () => window.clearTimeout(timer);
	}, [copied]);

	if (!source) return null;
	const citation = `${source.publisher}. “${source.quote}” ${source.dateLabel}. ${source.url}`;

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(citation);
			setCopied(true);
		} catch {
			// Clipboard blocked: select the text so ⌘C / Ctrl+C works.
			const node = textRef.current;
			const selection = window.getSelection();
			if (!node || !selection) return;
			const range = document.createRange();
			range.selectNodeContents(node);
			selection.removeAllRanges();
			selection.addRange(range);
		}
	};

	return (
		<div className="flex w-full max-w-[300px] flex-col items-center gap-4">
			{/* Shows a short card; the button copies the full citation. */}
			<div className="w-full rounded-2xl bg-canvas px-5 py-4 text-left">
				<p className="font-serif text-[0.9375rem] leading-snug">
					“{source.quote}”
				</p>
				<p className="mt-2 text-[0.6875rem] tabular-nums text-ink-3">
					blog.youtube · {source.dateLabel}
				</p>
				<p ref={textRef} className="sr-only">
					{citation}
				</p>
			</div>
			<button
				type="button"
				onClick={copy}
				className="pill pill-primary min-w-[9.5rem] py-2 text-caption"
				aria-live="polite"
			>
				{copied ? (
					<>
						<Check className="size-3.5" /> Copied
					</>
				) : (
					"Copy citation"
				)}
			</button>
		</div>
	);
}

function PrivateVisual() {
	return (
		<div className="flex items-center gap-6 md:gap-10">
			<div className="w-44 space-y-3 rounded-2xl bg-canvas p-5 md:w-56">
				<Bar className="w-full bg-hairline/70" />
				<Bar className="w-5/6 bg-hairline/70" />
				<Bar className="w-full bg-marker" />
				<Bar className="w-3/4 bg-hairline/70" />
				<Bar className="w-11/12 bg-hairline/70" />
			</div>
			<Arrow />
			<span className="flex items-center gap-2.5 rounded-full bg-canvas px-5 py-3">
				<svg
					aria-hidden="true"
					viewBox="0 0 28 28"
					className="size-4 text-ink-2"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
				>
					<circle cx="12.5" cy="12.5" r="7" />
					<path d="m18 18 5.5 5.5" />
				</svg>
				<Bar className="w-16 bg-marker" />
			</span>
		</div>
	);
}
