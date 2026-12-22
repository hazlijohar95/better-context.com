import { api } from "@better-context/backend/api";
import { type Citable, sourcesFile } from "@better-context/backend/lib/cite";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import {
	DownloadSimpleIcon,
	PauseIcon,
	PlayIcon,
	XIcon,
} from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { draw, HEIGHT, WIDTH } from "../clip/draw";
import { CannotExport, exportClip } from "../clip/export";
import { duration, type Scene, scenesFor } from "../clip/scenes";
import { download, fileName, toasts } from "../lib/act";

/** Previews a clip of these quotes and makes the file. */
export function ClipMaker({
	title,
	quotes,
	close,
}: {
	title: string;
	quotes: readonly Citable[];
	close: () => void;
}) {
	const [left, setLeft] = useState<ReadonlySet<number>>(new Set());
	const [progress, setProgress] = useState<number | null>(null);
	const took = useMutation(api.events.took);
	const abort = useRef<AbortController | null>(null);
	const chosen = useMemo(
		() => quotes.filter((_, index) => !left.has(index)),
		[quotes, left],
	);
	const scenes = useMemo(() => scenesFor(chosen), [chosen]);
	const hasCaveat = scenes.some((scene) => scene.kind === "caveat");

	useEffect(() => () => abort.current?.abort(), []);

	async function make() {
		const controller = new AbortController();
		abort.current = controller;
		setProgress(0);
		try {
			const clip = await exportClip(scenes, setProgress, controller.signal);
			download(fileName(title, "mp4"), clip);
			took({ name: "clip" }).catch(console.error);
			toasts.add({
				title: "Clip downloaded",
				description: "Put its sources in your description.",
			});
		} catch (error) {
			if (controller.signal.aborted) return;
			console.error(error);
			toasts.add({
				variant: "error",
				title: "The clip wasn’t made",
				description:
					error instanceof CannotExport
						? "This browser can’t make MP4 files. Use a current version of Chrome, Edge or Safari."
						: "Something went wrong while making the file. Please try again.",
			});
		} finally {
			setProgress(null);
		}
	}

	return (
		<Dialog.Root open onOpenChange={(open) => !open && close()}>
			<Dialog
				size="lg"
				className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6"
			>
				<div className="flex items-start justify-between gap-4">
					<div className="flex flex-col gap-1">
						<Dialog.Title className="text-lg font-semibold">Clip</Dialog.Title>
						<Dialog.Description className="text-sm text-kumo-subtle">
							Vertical, {Math.round(duration(scenes))} seconds, no sound. Drop
							it into your edit.
						</Dialog.Description>
					</div>
					<Dialog.Close
						render={
							<Button
								variant="ghost"
								shape="square"
								icon={XIcon}
								aria-label="Close"
							/>
						}
					/>
				</div>
				<div className="mt-5 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
					<Preview scenes={scenes} />
					<div className="flex flex-col gap-5">
						{quotes.length > 1 && (
							<fieldset className="flex flex-col gap-2.5 text-sm">
								<legend className="mb-2 font-medium">
									Quotes in this clip
								</legend>
								{quotes.map((quote, index) => {
									const on = !left.has(index);
									return (
										<label
											// biome-ignore lint/suspicious/noArrayIndexKey: quotes don't move while this is open
											key={index}
											className="flex items-start gap-2"
										>
											<input
												type="checkbox"
												className="mt-1"
												checked={on}
												disabled={
													progress !== null || (on && chosen.length === 1)
												}
												onChange={() =>
													setLeft((now) => {
														const next = new Set(now);
														if (on) next.add(index);
														else next.delete(index);
														return next;
													})
												}
											/>
											<span className="line-clamp-2">{quote.text}</span>
										</label>
									);
								})}
							</fieldset>
						)}
						{hasCaveat && (
							<p className="text-sm text-kumo-subtle">
								The caveat stays in the clip, so the quote can’t travel without
								it.
							</p>
						)}
						<div className="mt-auto flex flex-col gap-2">
							{progress === null ? (
								<Button
									variant="primary"
									icon={DownloadSimpleIcon}
									className="justify-center"
									onClick={make}
								>
									Download MP4
								</Button>
							) : (
								<div className="flex items-center gap-3">
									<progress
										className="h-2 min-w-0 flex-1 accent-kumo-brand"
										value={progress}
										aria-label="Making the clip"
									/>
									<span className="text-sm tabular-nums">
										{Math.round(progress * 100)}%
									</span>
									<Button size="sm" onClick={() => abort.current?.abort()}>
										Cancel
									</Button>
								</div>
							)}
							<Button
								className="justify-center"
								onClick={() =>
									download(
										fileName(title, "md"),
										new Blob([sourcesFile(title, chosen)], {
											type: "text/markdown",
										}),
									)
								}
							>
								Download its sources (.md)
							</Button>
						</div>
					</div>
				</div>
			</Dialog>
		</Dialog.Root>
	);
}

function Preview({ scenes }: { scenes: readonly Scene[] }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const time = useRef(0);
	const [playing, setPlaying] = useState(
		() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
	);

	useEffect(() => {
		const ctx = canvas.current?.getContext("2d");
		if (!ctx) return;
		const total = duration(scenes);
		// Paused shows a moment when everything is on screen.
		if (!playing) {
			draw(ctx, scenes, Math.min(Math.max(time.current, 2.5), total));
			return;
		}
		let before = performance.now();
		let frame = requestAnimationFrame(function next(now) {
			time.current = (time.current + (now - before) / 1000) % total;
			before = now;
			draw(ctx, scenes, time.current);
			frame = requestAnimationFrame(next);
		});
		return () => cancelAnimationFrame(frame);
	}, [scenes, playing]);

	return (
		<button
			type="button"
			className="group relative w-56 justify-self-center overflow-hidden rounded-xl"
			aria-label={playing ? "Pause preview" : "Play preview"}
			onClick={() => setPlaying((now) => !now)}
		>
			<canvas
				ref={canvas}
				width={WIDTH}
				height={HEIGHT}
				className="block w-full"
			/>
			<span
				className={`absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/60 text-white ${playing ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : ""}`}
			>
				{playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
			</span>
		</button>
	);
}
