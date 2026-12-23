import {
	type Clip,
	chosenIn,
	clipOf,
	countedIn,
	MOST_QUOTES,
	moved,
	type Quote,
	type Shown,
	type Span,
	shownIn,
	withScenes,
} from "@better-context/backend/lib/clip";
import { problemsIn } from "@better-context/backend/lib/scenes";

// What the editor does to a clip. Caveats aren't edited: they follow from the
// scenes, every time.

/** With more quotes than MANY, only the first FEW start out in the clip. */
const MANY = 6;
const FEW = 3;

/**
 * The clip we make. A whole draft has more quotes than anyone watches, and some
 * hold another one whole: then the shorter says it.
 */
export function plainOf(quotes: readonly Quote[]): Clip {
	const all = clipOf(quotes);
	const said = chosenIn(all).filter((_, at) => {
		const one = quotes[at];
		return !quotes.some(
			({ text, publisher, caveat }) =>
				one !== undefined &&
				text !== one.text &&
				one.text.includes(text) &&
				publisher === one.publisher &&
				caveat === one.caveat,
		);
	});
	const scenes = said.length > MANY ? said.slice(0, FEW) : said;
	return withScenes(all, scenes, quotes);
}

/** A quote the way the plain clip shows it. */
export function sceneOf(quotes: readonly Quote[], quote: number): Shown {
	const scene = chosenIn(clipOf(quotes))[quote];
	if (!scene) throw new Error("Unreachable: the plain clip shows every quote");
	return scene;
}

/** Without a figure, what is marked stays. */
export function withFigure(
	{ figure: _, ...scene }: Extract<Shown, { kind: "quote" }>,
	text: string,
	figure: Span | null,
): Shown {
	if (!figure) return scene;
	const mark = { start: figure.start, end: countedIn(text, figure).end };
	return { ...scene, figure, mark };
}

/** The one at `from` goes to `to`, and those between move up. */
export function reordered<T>(all: readonly T[], from: number, to: number): T[] {
	const next = [...all];
	const [one] = next.splice(from, 1);
	if (one !== undefined) next.splice(to, 0, one);
	return next;
}

export const replaced = <T>(all: readonly T[], at: number, one: T): T[] =>
	all.map((now, index) => (index === at ? one : now));

export const wordsIn = (text: string): Span[] =>
	[...text.matchAll(/\S+/g)].map(({ index, 0: word }) => ({
		start: index,
		end: index + word.length,
	}));

/** From the first of the two words to the last, whichever was chosen first. */
export const across = (one: Span, two: Span): Span => ({
	start: Math.min(one.start, two.start),
	end: Math.max(one.end, two.end),
});

/**
 * A clip as it was left, on the quotes there are now. A scene goes when its quote
 * has, or when it breaks a rule it didn't break then.
 */
export function restored<Id>(
	{ clip, quoteIds }: { clip: Clip; quoteIds: readonly Id[] },
	ids: readonly Id[],
	quotes: readonly Quote[],
): Clip | null {
	const place = new Map(ids.map((id, index) => [id, index]));
	const scenes = chosenIn(clip)
		.flatMap((scene) => {
			const at = moved(scene, (quote) => {
				const id = quoteIds[quote];
				return id === undefined ? undefined : place.get(id);
			});
			return at ?? [];
		})
		.filter((scene) => isAllowed(scene, quotes));
	return scenes.length > 0 ? withScenes(clip, scenes, quotes) : null;
}

const isAllowed = (scene: Shown, quotes: readonly Quote[]): boolean =>
	problemsIn(
		withScenes({ look: "editorial", beats: [] }, [scene], quotes),
		quotes,
	).length === 0;

/**
 * The places of the quotes to send when someone asks for a change: those in the
 * clip, then others it could use. Null when the clip has too many to send.
 */
export function placesToSend(clip: Clip, count: number): number[] | null {
	const used = [...new Set(chosenIn(clip).flatMap(shownIn))];
	if (used.length > MOST_QUOTES) return null;
	const rest = Array.from({ length: count }, (_, at) => at).filter(
		(at) => !used.includes(at),
	);
	return [...used, ...rest].slice(0, MOST_QUOTES);
}

/** The same clip, for quotes that are at other places. */
export function movedClip(
	clip: Clip,
	quotes: readonly Quote[],
	to: (quote: number) => number | undefined,
): Clip {
	const scenes = chosenIn(clip).flatMap((scene) => moved(scene, to) ?? []);
	return withScenes(clip, scenes, quotes);
}
