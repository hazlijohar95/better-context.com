import type { QuoteScene, Scene } from "@better-context/backend/lib/scenes";
import type { Brand } from "./film";
import type { Solid } from "./solid";
import type { Context } from "./text";

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

/**
 * How a clip looks and moves. A look decides everything about the picture and
 * nothing about what is said: it is handed the words, and draws all of them.
 */
export type Look = {
	/** Each with `{}` for its size. They are loaded before anything is drawn. */
	fonts: readonly string[];
	/** For the first letter of a publisher whose logo we don't have. */
	letter: string;
	/** Seconds a publisher has the screen before their first quote. */
	opening: number;
	/** One for every kind of scene, each filling the whole frame. */
	scenes: {
		[Kind in Scene["kind"]]: (
			ctx: Context,
			scene: Extract<Scene, { kind: Kind }>,
			moment: Moment,
		) => void;
	};
	/**
	 * How a scene gives way to the next. With `quotesFlow`, one quote runs into
	 * another without a cut, and the look draws how.
	 */
	cut: {
		quotesFlow: boolean;
		seconds: number;
		/**
		 * The scene before is on the canvas. Leaves `ctx` clipped to where the next
		 * one shows, `done` of the way through.
		 */
		reveal: (ctx: Context, done: number, index: number) => void;
	};
};

export type Moment = {
	/** The scene's place in the clip. */
	index: number;
	/** Seconds into the scene, and into the clip. */
	local: number;
	time: number;
	/** How long the scene is on screen, with any opening. */
	seconds: number;
	/** The publisher's logo. */
	solidOf: (publisher: string) => Solid;
	/** The scenes on either side, when they are quotes too. */
	before: QuoteScene | undefined;
	next: QuoteScene | undefined;
	/** Whose clip it is. Every scene has to show it. */
	brand: Brand | undefined;
};
