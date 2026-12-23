import { draw, duration } from "./draw";
import type { Film } from "./film";
import { FPS, HEIGHT, WIDTH } from "./look";

/** Makes the MP4 in the browser. Nothing is uploaded. */
export async function exportClip(
	film: Film,
	onProgress: (done: number) => void,
	signal: AbortSignal,
): Promise<Blob> {
	const {
		BufferTarget,
		CanvasSource,
		canEncodeVideo,
		Mp4OutputFormat,
		Output,
	} = await import("mediabunny");
	const bitrate = 8_000_000;
	if (
		!(await canEncodeVideo("avc", { width: WIDTH, height: HEIGHT, bitrate }))
	) {
		throw new CannotExport();
	}
	const canvas = document.createElement("canvas");
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext("2d", { alpha: false });
	if (!ctx) throw new CannotExport();

	const target = new BufferTarget();
	const output = new Output({ format: new Mp4OutputFormat(), target });
	const source = new CanvasSource(canvas, { codec: "avc", bitrate });
	output.addVideoTrack(source, { frameRate: FPS });
	await output.start();
	const frames = Math.ceil(duration(film.scenes, film.look) * FPS);
	for (let frame = 0; frame < frames; frame++) {
		if (signal.aborted) {
			await output.cancel();
			signal.throwIfAborted();
		}
		draw(ctx, film, frame / FPS);
		// Waits when the encoder is behind, which also lets the page breathe.
		await source.add(frame / FPS, 1 / FPS);
		if (frame % 10 === 0) onProgress(frame / frames);
	}
	await output.finalize();
	if (!target.buffer) throw new Error("The clip came out empty");
	return new Blob([target.buffer], { type: "video/mp4" });
}

export class CannotExport extends Error {}
