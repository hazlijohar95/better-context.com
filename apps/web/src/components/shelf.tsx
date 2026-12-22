import { useCallback, useEffect, useRef, useState } from "react";
import { objectById, type ProductObject } from "#/content/objects";
import { Reveal } from "./reveal";

// An apple.com/store shelf: "Bold. Grey continuation." title, one tall
// coloured feature card, then white product cards with an eyebrow, a name,
// a detail line and a round chevron. Cards 400 / 313 x 500, 28px radius,
// 20px gap, paged with the two round buttons under the right edge.
const ITEMS: readonly {
	id: ProductObject["id"];
	eyebrow: string;
	title: string;
	detail: string;
}[] = [
	{
		id: "claim",
		eyebrow: "Spot",
		title: "Claims, not opinions.",
		detail: "Hooks and asides are left alone.",
	},
	{
		id: "sources",
		eyebrow: "Source",
		title: "The original page.",
		detail: "The exact words, matched.",
	},
	{
		id: "date",
		eyebrow: "Date",
		title: "Published or effective.",
		detail: "Every figure carries its date.",
	},
	{
		id: "caveat",
		eyebrow: "Flag",
		title: "Needs context.",
		detail: "The caveat stays with the claim.",
	},
	{
		id: "clip",
		eyebrow: "Clip",
		title: "B‑roll with receipts.",
		detail: "9:16 MP4 + sources .md",
	},
];

export function Shelf() {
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

	const feature = objectById("script");

	return (
		<section
			aria-label="What you get"
			className="ribbon overflow-hidden pt-16 pb-12 md:pt-20"
		>
			<Reveal className="mx-auto max-w-[1160px] px-6">
				<h2 className="text-[1.5rem] leading-[1.16] font-semibold tracking-[-0.01em] md:text-lede">
					What you get.{" "}
					<span className="text-ink-2">
						Everything an editor would ask for.
					</span>
				</h2>
			</Reveal>

			<ul
				ref={trackRef}
				className="shelf-track mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pt-4 pb-10"
			>
				<li className="shrink-0 snap-start">
					<a
						href="#demo"
						className="shelf-card relative flex h-[500px] w-[min(400px,82vw)] flex-col overflow-hidden bg-marker text-graphite"
					>
						<div className="px-7 pt-8">
							<p className="text-fine font-semibold tracking-[0.02em] uppercase">
								The check
							</p>
							<p className="mt-2 text-lede font-semibold tracking-[-0.01em]">
								A verdict and a receipt for every claim.
							</p>
						</div>
						<img
							src={feature.image}
							alt=""
							width={768}
							height={768}
							loading="lazy"
							className="render mt-auto -mb-10 w-full"
						/>
						<Chevron dark />
					</a>
				</li>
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
									<p className="mt-1 text-body font-semibold">{item.title}</p>
									<p className="mt-5 max-w-[80%] text-caption text-ink">
										{item.detail}
									</p>
								</div>
								<Chevron />
							</a>
						</li>
					);
				})}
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

function Chevron({ dark = false }: { dark?: boolean }) {
	return (
		<span
			aria-hidden="true"
			className={`absolute right-5 bottom-5 grid size-9 place-items-center rounded-full ${
				dark ? "bg-graphite/85 text-white" : "bg-[#e8e8ed] text-ink/80"
			}`}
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
