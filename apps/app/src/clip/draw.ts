import type { QuoteScene, Scene } from "@better-context/backend/lib/scenes";
import type { Film } from "./film";
import type { Look, Moment } from "./look";
import type { Context } from "./text";

// Draws any moment of a clip. The preview and the exported file both use this,
// so what you see is what you download. What it looks like is up to its look.

export function draw(ctx: Context, film: Film, time: number) {
	const { scenes, look } = film;
	let index = 0;
	let start = 0;
	for (; index < scenes.length - 1; index++) {
		const seconds = secondsOf(scenes[index], look);
		if (time < start + seconds) break;
		start += seconds;
	}
	const local = time - start;
	const scene = scenes[index];
	const before = scenes[index - 1];
	const flows =
		look.cut.quotesFlow && before?.kind === "quote" && scene?.kind === "quote";

	ctx.save();
	if (before && local < look.cut.seconds && !flows) {
		drawScene(ctx, film, index - 1, secondsOf(before, look) + local, time);
		look.cut.reveal(ctx, local / look.cut.seconds, index);
	}
	drawScene(ctx, film, index, local, time);
	ctx.restore();
}

function drawScene(
	ctx: Context,
	{ scenes, solids, look, brand }: Film,
	index: number,
	local: number,
	time: number,
) {
	const scene = scenes[index];
	if (!scene) return;
	const moment: Moment = {
		index,
		local,
		time,
		seconds: secondsOf(scene, look),
		solidOf(publisher) {
			const solid = solids.get(publisher);
			if (!solid) throw new Error("Unreachable: filmOf made one for everyone");
			return solid;
		},
		before: quoteAt(scenes, index - 1),
		next: quoteAt(scenes, index + 1),
		brand,
	};
	switch (scene.kind) {
		case "quote":
			return look.scenes.quote(ctx, scene, moment);
		case "article":
			return look.scenes.article(ctx, scene, moment);
		case "compare":
			return look.scenes.compare(ctx, scene, moment);
		case "caveat":
			return look.scenes.caveat(ctx, scene, moment);
	}
}

function quoteAt(
	scenes: readonly Scene[],
	index: number,
): QuoteScene | undefined {
	const scene = scenes[index];
	return scene?.kind === "quote" ? scene : undefined;
}

function secondsOf(scene: Scene | undefined, look: Look): number {
	if (!scene) return 0;
	const opens = scene.kind === "quote" && scene.opens;
	return scene.seconds + (opens ? look.opening : 0);
}

/** In seconds. */
export const duration = (scenes: readonly Scene[], look: Look): number =>
	scenes.reduce((sum, scene) => sum + secondsOf(scene, look), 0);

/** When each scene starts. */
export function startsOf(scenes: readonly Scene[], look: Look): number[] {
	let start = 0;
	return scenes.map((scene) => {
		const at = start;
		start += secondsOf(scene, look);
		return at;
	});
}
