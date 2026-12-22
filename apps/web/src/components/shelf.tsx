import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { objectById, type ProductObject } from "#/content/objects";
import { Reveal } from "./reveal";

// apple.com/store shelves: "Bold. Grey continuation." title, then coloured
// feature cards (400 x 500) or white product cards (313 x 500) with an eyebrow,
// a name, a detail line and a round chevron. 28px radius, 20px gap, paged with
// the two round buttons under the right edge.
const ITEMS: readonly {
	id: ProductObject["id"];
	eyebrow: string;
	title: string;
	detail: string;
}[] = [
	{
		id: "claim",
		eyebrow: "Quote",
		title: "The exact words.",
		detail: "Nothing paraphrased.",
	},
	{
		id: "sources",
		eyebrow: "Source",
		title: "The original page.",
		detail: "One tap back to it.",
	},
	{
		id: "date",
		eyebrow: "Date",
		title: "Published or effective.",
		detail: "Every quote carries its date.",
	},
	{
		id: "caveat",
		eyebrow: "Caveat",
		title: "What to be careful of.",
		detail: "It stays with the quote.",
	},
	{
		id: "clip",
		eyebrow: "Clip",
		title: "Ready to film.",
		detail: "9:16 MP4 + sources .md",
	},
];

// Feature cards, after the Store's holiday page: one flat colour over a darker
// block, one oversized object, a title and a few words. The render is the
// whole card, so its colour and crop never drift from the background.
const FEATURES: readonly {
	art: "save" | "quote" | "write" | "say" | "current";
	href: string;
	title: string;
	detail: string;
	ink: string;
}[] = [
	{
		art: "save",
		href: "#demo",
		title: "Save it.",
		detail: "The words, and where they came from.",
		ink: "text-[#4d0f25]",
	},
	{
		art: "quote",
		href: "#built",
		title: "Quote it.",
		detail: "Word for word.",
		ink: "text-[#0b2747]",
	},
	{
		art: "write",
		href: "#demo",
		title: "Write it.",
		detail: "With your sources beside you.",
		ink: "text-[#261650]",
	},
	{
		art: "say",
		href: "#clips",
		title: "Say it.",
		detail: "And put the source on screen.",
		ink: "text-[#0f3320]",
	},
	{
		art: "current",
		href: "#built",
		title: "Keep it current.",
		detail: "Know when a page changes.",
		ink: "text-[#4a1a08]",
	},
];

/** The five things you do with a saved source, one colour each. */
export function Essentials() {
	return (
		<Shelf
			id="essentials"
			title="The essentials."
			tail="From reading to posting."
		>
			{FEATURES.map((item) => (
				<li key={item.art} className="shrink-0 snap-start">
					<a
						href={item.href}
						className={`shelf-card relative block h-[500px] w-[min(400px,82vw)] overflow-hidden ${item.ink}`}
					>
						<img
							src={`/images/cards/${item.art}.webp`}
							alt=""
							width={1000}
							height={1250}
							loading="lazy"
							decoding="async"
							className="absolute inset-0 size-full object-cover object-bottom"
						/>
						<div className="relative px-7 pt-8">
							<h3 className="text-lede font-semibold">{item.title}</h3>
							<p className="mt-1 text-body">{item.detail}</p>
						</div>
						<Chevron />
					</a>
				</li>
			))}
		</Shelf>
	);
}

/** What a saved source carries: one studio object per part. */
export function Parts() {
	return (
		<Shelf title="What you keep." tail="Every part of the source.">
			{ITEMS.map((item) => {
				const object = objectById(item.id);
				return (
					<li key={item.id} className="shrink-0 snap-start">
						<a
							href={object.href}
							className="shelf-card relative flex h-[500px] w-[min(313px,72vw)] flex-col"
						>
							<img
								src={object.image}
								alt=""
								width={768}
								height={768}
								loading="lazy"
								className="render mx-auto mt-6 size-[260px] object-contain"
							/>
							<div className="mt-auto px-7 pb-8">
								<p className="text-fine font-semibold text-eyebrow">
									{item.eyebrow}
								</p>
								<h3 className="mt-1 text-body font-semibold">{item.title}</h3>
								<p className="mt-5 max-w-[80%] text-caption text-ink">
									{item.detail}
								</p>
							</div>
							<Chevron />
						</a>
					</li>
				);
			})}
		</Shelf>
	);
}

function Shelf({
	id,
	title,
	tail,
	children,
}: {
	id?: string;
	title: string;
	tail: string;
	children: ReactNode;
}) {
	const trackRef = useRef<HTMLUListElement>(null);
	const [edges, setEdges] = useState({ start: true, end: false });

	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		const update = () => {
			const max = track.scrollWidth - track.clientWidth;
			setEdges({
				start: track.scrollLeft <= 4,
				end: track.scrollLeft >= max - 4,
			});
		};
		update();
		track.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		return () => {
			track.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
		};
	}, []);

	const page = useCallback((direction: 1 | -1) => {
		const track = trackRef.current;
		if (!track) return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
		track.scrollBy({
			left: direction * track.clientWidth * 0.8,
			behavior: reduce.matches ? "auto" : "smooth",
		});
	}, []);

	return (
		<section
			id={id}
			aria-label={title}
			className="ribbon scroll-mt-11 overflow-hidden pt-16 pb-12 md:pt-20"
		>
			<Reveal className="mx-auto max-w-[1160px]">
				<h2 className="px-6 text-[1.5rem] leading-[1.16] font-semibold tracking-[-0.01em] md:text-lede min-[1208px]:px-0">
					{title} <span className="text-ink-2">{tail}</span>
				</h2>
			</Reveal>

			<ul
				ref={trackRef}
				className="shelf-track mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pt-4 pb-10"
			>
				{children}
			</ul>

			<div className="mx-auto flex max-w-[1160px] justify-end gap-3 px-6">
				<PageButton
					label="Previous"
					disabled={edges.start}
					onClick={() => page(-1)}
				/>
				<PageButton label="Next" disabled={edges.end} onClick={() => page(1)} />
			</div>
		</section>
	);
}

function Chevron() {
	return (
		<span
			aria-hidden="true"
			className="absolute right-5 bottom-5 grid size-9 place-items-center rounded-full bg-[#e8e8ed] text-ink/80"
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 16 16"
				className="size-3.5"
				fill="none"
			>
				<path
					d="m6 3.5 4.5 4.5L6 12.5"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
		</span>
	);
}

function PageButton({
	label,
	disabled,
	onClick,
}: {
	label: "Previous" | "Next";
	disabled: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled}
			aria-label={label}
			className="grid size-9 place-items-center rounded-full bg-[#e8e8ed] text-ink/80 transition-colors hover:bg-[#dcdce1] disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-[#e8e8ed]"
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 16 16"
				className="size-3.5"
				fill="none"
			>
				<path
					d={
						label === "Next" ? "m6 3.5 4.5 4.5L6 12.5" : "M10 3.5 5.5 8l4.5 4.5"
					}
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
		</button>
	);
}
