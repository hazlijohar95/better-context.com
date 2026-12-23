import type { Citable } from "@better-context/backend/lib/cite";
import { type Scene, siteOf } from "@better-context/backend/lib/scenes";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { draw, duration, startsOf } from "../clip/draw";
import { type Brand, type Film, filmOf, type Logos } from "../clip/film";
import { HEIGHT, type Look, WIDTH } from "../clip/look";
import { logosOf } from "../lib/logos";

/** How long a preview waits for logos before it starts with letters instead. */
const PATIENCE_MS = 1000;

/**
 * A site's logo can take a while the first time, so the film starts without and
 * is made again with them. `whole` says it has them, or that they can't be had.
 */
export function useFilm(
	look: Look,
	scenes: readonly Scene[],
	quotes: readonly Citable[],
	brand: Brand | undefined,
	ask: Parameters<typeof logosOf>[1],
): { film: Film | null; whole: boolean } {
	const [made, setMade] = useState<{ film: Film; whole: boolean } | null>(null);
	useEffect(() => {
		let current = true;
		let arrived = false;
		const make = async (logos: Logos, whole: boolean) => {
			const film = await filmOf(look, scenes, logos, brand);
			if (current && (whole || !arrived)) setMade({ film, whole });
		};
		const soon = setTimeout(
			() => make(new Map(), false).catch(console.error),
			PATIENCE_MS,
		);
		const sites = quotes.flatMap((quote) => siteOf(quote) ?? []);
		logosOf(sites, ask)
			.then((logos) => {
				arrived = true;
				clearTimeout(soon);
				return make(logos, true);
			})
			.catch(console.error);
		return () => {
			current = false;
			clearTimeout(soon);
		};
	}, [look, scenes, quotes, brand, ask]);
	const film = made?.film;
	const isIt =
		film?.scenes === scenes && film.look === look && film.brand === brand;
	return isIt && made ? made : { film: null, whole: false };
}

/** A moment in a scene when all of it has arrived, unless the scene is short. */
const SETTLED = 3.4;

/** Goes to a scene when `at` changes, and says when it is in another. */
export function Preview({
	film,
	at,
	go,
}: {
	film: Film | null;
	/** The scene to go to. A new object goes there again. */
	at: { scene: number } | null;
	go: (scene: number) => void;
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const bar = useRef<HTMLDivElement>(null);
	const time = useRef(0);
	const went = useRef(at);
	const [playing, setPlaying] = useState(
		() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
	);

	useEffect(() => {
		const ctx = canvas.current?.getContext("2d");
		if (!ctx || !film) return;
		const { scenes, look } = film;
		const total = duration(scenes, look);
		const starts = startsOf(scenes, look);
		if (at && went.current !== at) time.current = starts[at.scene] ?? 0;
		went.current = at;
		time.current = Math.min(time.current, total - 0.1);
		const show = (moment: number) => {
			draw(ctx, film, moment);
			if (bar.current) {
				bar.current.style.transform = `scaleX(${time.current / total})`;
			}
		};
		if (!playing) {
			const index = starts.filter((start) => start <= time.current).length - 1;
			const end = (starts[index + 1] ?? total) - 0.1;
			const start = starts[index] ?? 0;
			show(Math.max(time.current, Math.min(start + SETTLED, end)));
			return;
		}
		let before = performance.now();
		let frame = requestAnimationFrame(function next(now) {
			time.current = (time.current + (now - before) / 1000) % total;
			before = now;
			show(time.current);
			frame = requestAnimationFrame(next);
		});
		return () => cancelAnimationFrame(frame);
	}, [film, playing, at]);

	return (
		<div className="flex w-56 flex-col gap-2 self-start justify-self-center lg:w-72">
			<button
				type="button"
				className="group relative overflow-hidden rounded-xl"
				aria-label={playing ? "Pause preview" : "Play preview"}
				onClick={() => setPlaying((now) => !now)}
			>
				<canvas
					ref={canvas}
					width={WIDTH}
					height={HEIGHT}
					className="block w-full bg-graphite"
				/>
				<span
					className={`absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/60 text-white ${playing ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : ""}`}
				>
					{playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
				</span>
			</button>
			<div className="h-0.5 overflow-hidden rounded-full bg-kumo-line">
				<div
					ref={bar}
					className="h-full origin-left bg-kumo-brand"
					style={{ transform: "scaleX(0)" }}
				/>
			</div>
			{film && film.scenes.length > 1 && (
				<div className="flex gap-0.5">
					{film.scenes.map((scene, index) => (
						<button
							// biome-ignore lint/suspicious/noArrayIndexKey: a scene is its place
							key={index}
							type="button"
							className="min-w-0 rounded-sm bg-kumo-tint py-1 text-xs text-kumo-subtle tabular-nums hover:text-kumo-default"
							style={{ flexGrow: scene.seconds, flexBasis: 0 }}
							aria-label={`Go to scene ${index + 1}`}
							onClick={() => go(index)}
						>
							{index + 1}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
