import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { sourcesFile } from "@better-context/backend/lib/cite";
import {
	type Clip,
	chosenIn,
	LOOK_NAMES,
	type LookName,
	MOST_QUOTES,
	type Quote,
	type Shown,
	shownIn,
	withScenes,
} from "@better-context/backend/lib/clip";
import type { Cut } from "@better-context/backend/lib/cuts";
import { problemsIn, scenesOf } from "@better-context/backend/lib/scenes";
import type { QuoteView } from "@better-context/backend/lib/views";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { Input } from "@cloudflare/kumo/components/input";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	ArrowCounterClockwiseIcon,
	DownloadSimpleIcon,
	SparkleIcon,
	XIcon,
} from "@phosphor-icons/react";
import { useAction, useConvex, useMutation } from "convex/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { duration } from "../clip/draw";
import {
	movedClip,
	placesToSend,
	plainOf,
	replaced,
	restored,
} from "../clip/edit";
import { CannotExport, exportClip } from "../clip/export";
import type { Film } from "../clip/film";
import { LOOKS } from "../clip/looks";
import { useBlocked, useIsExample } from "../lib/access";
import { attempt, download, fileName, toasts } from "../lib/act";
import { BrandFields, useBrand } from "./clip-brand";
import { Preview, useFilm } from "./clip-preview";
import { Choice, Scenes } from "./clip-scenes";

type Clippable = Pick<QuoteView, "_id" | "cite">;
type QuoteId = Id<"quotes">;
/** The page around the quotes that are shown there. */
type Pages = ReadonlyMap<QuoteId, NonNullable<Quote["around"]>>;
type Start = { clip: Clip; pages: Pages };

const NAMES: Record<LookName, string> = {
	editorial: "Editorial",
	poster: "Poster",
	broadcast: "Broadcast",
	minimal: "Minimal",
	terminal: "Terminal",
};

const withPages = (quotes: readonly Clippable[], pages: Pages): Quote[] =>
	quotes.map(({ _id, cite }) => {
		const around = pages.get(_id);
		return around ? { ...cite, around } : cite;
	});

const isSame = (one: Clip, two: Clip): boolean =>
	JSON.stringify(one) === JSON.stringify(two);

/** Makes a clip of these quotes, to change and download. */
export function ClipMaker({
	title,
	quotes: given,
	about,
	close,
}: {
	title: string;
	quotes: readonly Clippable[];
	/** What it is made from, to find it again as it was left. */
	about?: string;
	close: () => void;
}) {
	// As they were when this opened: a clip knows a quote by its place among them.
	const [quotes] = useState(given);
	const example = useIsExample();
	const start = useStart(quotes, example ? undefined : about);
	return (
		<Dialog.Root open onOpenChange={(open) => !open && close()}>
			<Dialog
				size="xl"
				className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6"
			>
				<div className="flex items-start justify-between gap-4">
					<div className="flex flex-col gap-1">
						<Dialog.Title className="text-lg font-semibold">Clip</Dialog.Title>
						<Dialog.Description className="text-sm text-kumo-subtle">
							Vertical, no sound. Drop it into your edit.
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
				{start ? (
					<Editor
						title={title}
						quotes={quotes}
						start={start}
						{...(about && !example ? { about } : {})}
					/>
				) : (
					<div className="grid h-96 place-items-center">
						<Loader />
					</div>
				)}
			</Dialog>
		</Dialog.Root>
	);
}

/** The clip as it was left, or the plain one. Null until we know. */
function useStart(
	quotes: readonly Clippable[],
	about: string | undefined,
): Start | null {
	const convex = useConvex();
	const [start, setStart] = useState<Start | null>(null);
	useEffect(() => {
		let current = true;
		const plain = (): Start => ({
			clip: plainOf(withPages(quotes, new Map())),
			pages: new Map(),
		});
		async function find(): Promise<Start> {
			const saved = about && (await convex.query(api.clips.saved, { about }));
			if (!saved) return plain();
			const here = new Set(quotes.map(({ _id }) => _id));
			const onPage = chosenIn(saved.clip).flatMap((scene) => {
				const id = scene.kind === "article" && saved.quoteIds[scene.quote];
				return id && here.has(id) ? [id] : [];
			});
			const pages = await pagesOf(convex, onPage);
			const clip = restored(
				saved,
				quotes.map(({ _id }) => _id),
				withPages(quotes, pages),
			);
			return clip ? { clip, pages } : plain();
		}
		find()
			.catch((error) => {
				console.error(error);
				return plain();
			})
			.then((found) => current && setStart(found));
		return () => {
			current = false;
		};
	}, [convex, quotes, about]);
	return start;
}

async function pagesOf(
	convex: ReturnType<typeof useConvex>,
	ids: readonly QuoteId[],
): Promise<Pages> {
	const found = await Promise.all(
		[...new Set(ids)].map(async (quoteId) => {
			const around = await convex.query(api.clips.page, { quoteId });
			return around ? [[quoteId, around] as const] : [];
		}),
	);
	return new Map(found.flat());
}

function Editor({
	title,
	quotes,
	start,
	about,
}: {
	title: string;
	quotes: readonly Clippable[];
	start: Start;
	about?: string;
}) {
	const convex = useConvex();
	const askLogos = useAction(api.logos.of);
	const [pages, setPages] = useState(start.pages);
	/** Every clip there was, the one there is last. */
	const [history, setHistory] = useState<readonly Clip[]>([start.clip]);
	const [open, setOpen] = useState<number | null>(null);
	const [at, setAt] = useState<{ scene: number } | null>(null);
	const [cuts, setCuts] = useState<readonly Cut[]>([]);
	const { saved: savedBrand, brand } = useBrand();
	const clip = history.at(-1) ?? start.clip;
	const all = useMemo(() => withPages(quotes, pages), [quotes, pages]);
	const plain = useMemo(() => plainOf(all), [all]);
	const scenes = useMemo(() => scenesOf(clip, all), [clip, all]);
	const shown = useMemo(() => {
		const used = new Set(chosenIn(clip).flatMap(shownIn));
		return all.filter((_, index) => used.has(index));
	}, [clip, all]);
	const look = LOOKS[clip.look];
	const { film, whole } = useFilm(
		look,
		scenes,
		shown,
		clip.unsigned ? undefined : brand,
		askLogos,
	);
	const maker = useMaker(title, film);
	const busy = maker.progress !== null;
	useSaved(clip, start.clip, plain, quotes, about);

	const change = (next: Clip) =>
		setHistory((past) => (isSame(next, clip) ? past : [...past, next]));
	/** Another clip altogether, seen from its start. */
	const replace = (next: Clip) => {
		const { unsigned: _, ...rest } = next;
		change(clip.unsigned ? { ...rest, unsigned: true } : rest);
		setOpen(null);
		setAt({ scene: 0 });
	};
	const go = (scene: number) => {
		setOpen(scene);
		setAt({ scene });
	};
	function setScenes(
		next: readonly Shown[],
		focus: number | null,
		from: readonly Quote[] = all,
	) {
		const made = withScenes(clip, next, from);
		change(made);
		if (focus === null) return setOpen(null);
		const chosen = made.beats.flatMap((beat, index) =>
			beat.kind === "caveat" ? [] : [index],
		);
		go(chosen[focus] ?? 0);
	}
	/** What else there is to know about the pages that a clip shows. */
	const learn = useCallback((found: Pages) => {
		setPages((known) => new Map([...known, ...found]));
	}, []);

	async function showPage(place: number) {
		const chosen = chosenIn(clip);
		const scene = chosen[place];
		const id = scene?.kind === "quote" && quotes[scene.quote]?._id;
		if (scene?.kind !== "quote" || !id) return;
		const found = pages.has(id)
			? pages
			: await attempt("The page didn’t load", pagesOf(convex, [id]));
		if (!found) return;
		if (!found.has(id)) {
			toasts.add({ title: "We can’t show this page in a clip" });
			return;
		}
		learn(found);
		const { quote, mark } = scene;
		const next = replaced(chosen, place, { kind: "article", quote, mark });
		setScenes(next, place, withPages(quotes, new Map([...pages, ...found])));
	}

	return (
		<div className="mt-5 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-8">
			<div className="flex flex-col gap-4 self-start sm:sticky sm:top-0">
				<Preview film={film} at={at} go={go} />
				<Download
					maker={maker}
					ready={whole}
					seconds={duration(scenes, look)}
					sources={() =>
						download(
							fileName(title, "md"),
							new Blob([sourcesFile(title, shown)], { type: "text/markdown" }),
						)
					}
				/>
			</div>
			<div className="flex min-w-0 flex-col gap-6 text-sm">
				<div className="flex items-start justify-between gap-3">
					<fieldset disabled={busy} className="min-w-0">
						<Choice
							label="Look"
							options={LOOK_NAMES.map((name) => ({
								name: NAMES[name],
								on: clip.look === name,
								choose: () => change({ ...clip, look: name }),
							}))}
						/>
					</fieldset>
					<Button
						size="sm"
						variant="ghost"
						icon={ArrowCounterClockwiseIcon}
						disabled={busy || history.length === 1}
						onClick={() => {
							setHistory((past) => past.slice(0, -1));
							setOpen(null);
						}}
					>
						Undo
					</Button>
				</div>
				<Cuts
					quotes={quotes}
					all={all}
					cuts={cuts}
					clip={clip}
					plain={plain}
					busy={busy}
					use={replace}
					found={(cuts, pages) => {
						learn(pages);
						setCuts(cuts);
					}}
				/>
				<Scenes
					clip={clip}
					quotes={all}
					open={open}
					setOpen={(index) => (index === null ? setOpen(null) : go(index))}
					change={setScenes}
					showPage={showPage}
					disabled={busy}
				/>
				<AskForChange
					quotes={quotes}
					all={all}
					clip={clip}
					busy={busy}
					change={async (next) => {
						const onPage = chosenIn(next).flatMap((scene) => {
							const id = scene.kind === "article" && quotes[scene.quote]?._id;
							return id && !pages.has(id) ? [id] : [];
						});
						const found = await pagesOf(convex, onPage);
						const known = new Map([...pages, ...found]);
						if (problemsIn(next, withPages(quotes, known)).length > 0) {
							return false;
						}
						learn(found);
						change(next);
						setOpen(null);
						setAt({ scene: 0 });
						return true;
					}}
				/>
				{about && savedBrand !== undefined && (
					<BrandFields
						saved={savedBrand}
						signed={!clip.unsigned}
						sign={(on) => {
							const { unsigned: _, ...rest } = clip;
							change(on ? rest : { ...rest, unsigned: true });
						}}
						disabled={busy}
					/>
				)}
			</div>
		</div>
	);
}

/** Keeps the clip as it is left, a moment after a change and on closing. */
function useSaved(
	clip: Clip,
	start: Clip,
	plain: Clip,
	quotes: readonly Clippable[],
	about: string | undefined,
) {
	const save = useMutation(api.clips.save);
	const waiting = useRef<(() => void) | null>(null);
	const kept = useRef(start);
	useEffect(() => {
		if (!about || kept.current === clip) return;
		waiting.current = () => {
			waiting.current = null;
			kept.current = clip;
			void attempt(
				"Your clip wasn’t saved",
				save({
					about,
					clip: isSame(clip, plain)
						? null
						: { ...clip, beats: clip.beats.map(plainBeat) },
					quoteIds: quotes.map(({ _id }) => _id),
				}),
			);
		};
		const timer = setTimeout(() => waiting.current?.(), 800);
		return () => clearTimeout(timer);
	}, [clip, plain, quotes, about, save]);
	useEffect(() => () => waiting.current?.(), []);
}

/** The server's arguments are arrays that could be changed, and ours can't. */
const plainBeat = (beat: Clip["beats"][number]) =>
	beat.kind === "compare" ? { ...beat, sides: [...beat.sides] } : beat;

type Maker = {
	/** From 0 to 1 while the file is made. */
	progress: number | null;
	make: () => Promise<void>;
	cancel: () => void;
};

function useMaker(title: string, film: Film | null): Maker {
	const took = useMutation(api.events.took);
	const abort = useRef<AbortController | null>(null);
	const [progress, setProgress] = useState<number | null>(null);
	useEffect(() => () => abort.current?.abort(), []);

	async function make() {
		if (!film) return;
		const controller = new AbortController();
		abort.current = controller;
		setProgress(0);
		try {
			const file = await exportClip(film, setProgress, controller.signal);
			download(fileName(title, "mp4"), file);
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
	return { progress, make, cancel: () => abort.current?.abort() };
}

function Download({
	maker: { progress, make, cancel },
	ready,
	seconds,
	sources,
}: {
	maker: Maker;
	ready: boolean;
	seconds: number;
	sources: () => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			{progress === null ? (
				<Button
					variant="primary"
					icon={DownloadSimpleIcon}
					className="w-full justify-center"
					disabled={!ready}
					onClick={make}
				>
					{ready
						? `Download MP4 (${Math.round(seconds)} s)`
						: "Getting it ready…"}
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
					<Button size="sm" onClick={cancel}>
						Cancel
					</Button>
				</div>
			)}
			<Button className="w-full justify-center" onClick={sources}>
				Download its sources (.md)
			</Button>
		</div>
	);
}

/** Three ways to tell it, from a model, next to the one we make ourselves. */
function Cuts({
	quotes,
	all,
	cuts,
	clip,
	plain,
	busy,
	use,
	found,
}: {
	quotes: readonly Clippable[];
	all: readonly Quote[];
	cuts: readonly Cut[];
	clip: Clip;
	plain: Clip;
	busy: boolean;
	use: (clip: Clip) => void;
	found: (cuts: readonly Cut[], pages: Pages) => void;
}) {
	const ask = useAction(api.cuts.propose);
	const blocked = useBlocked();
	const [asking, setAsking] = useState(false);

	async function suggest() {
		setAsking(true);
		const given = quotes.slice(0, MOST_QUOTES).map(({ _id }) => _id);
		const answer = await attempt("No cuts this time", ask({ quoteIds: given }));
		setAsking(false);
		if (!answer) return;
		const pages: Pages = new Map(
			given.flatMap((id, index) => {
				const around = answer.around[index];
				return around ? [[id, around] as const] : [];
			}),
		);
		// The server may have seen a caveat that was added since this opened.
		const now = withPages(
			quotes,
			new Map([
				...quotes.flatMap(({ _id }, index) => {
					const around = all[index]?.around;
					return around ? [[_id, around] as const] : [];
				}),
				...pages,
			]),
		);
		const good = answer.cuts.filter(
			({ clip }) => problemsIn(clip, now).length === 0,
		);
		found(good, pages);
		if (good[0]) use(good[0].clip);
	}

	const isUsed = (one: Clip) =>
		one.look === clip.look &&
		JSON.stringify(one.beats) === JSON.stringify(clip.beats);
	const using = cuts.find((cut) => isUsed(cut.clip));
	return (
		<fieldset
			className="flex min-w-0 flex-col items-start gap-2"
			disabled={busy}
		>
			{cuts.length > 0 ? (
				<>
					<Choice
						label="Start from"
						options={[
							...cuts.map((cut) => ({
								name: cut.name,
								on: cut === using,
								choose: () => use(cut.clip),
							})),
							{
								name: "Plain",
								on: !using && isUsed(plain),
								choose: () => use(plain),
							},
						]}
					/>
					{using && <p className="text-pretty text-kumo-subtle">{using.why}</p>}
				</>
			) : (
				<>
					<Button
						icon={SparkleIcon}
						loading={asking}
						disabled={blocked !== null || busy}
						{...(blocked ? { title: blocked } : {})}
						onClick={suggest}
					>
						{asking ? "Looking for three cuts" : "Suggest three cuts"}
					</Button>
					<p className="text-kumo-subtle">
						AI picks the quotes, their order and the look. It can’t add words or
						drop a caveat.
					</p>
				</>
			)}
		</fieldset>
	);
}

/** In someone's own words, such as "calmer" or "lead with the second number". */
function AskForChange({
	quotes,
	all,
	clip,
	busy,
	change,
}: {
	quotes: readonly Clippable[];
	all: readonly Quote[];
	clip: Clip;
	busy: boolean;
	/** False when the clip can't be used. */
	change: (clip: Clip) => Promise<boolean>;
}) {
	const ask = useAction(api.cuts.change);
	const blocked = useBlocked();
	const [request, setRequest] = useState("");
	const [asking, setAsking] = useState(false);
	/** The answer, and the clip it is about. */
	const [said, setSaid] = useState<{ text: string; clip: Clip } | null>(null);
	const places = placesToSend(clip, quotes.length);
	const cannot =
		blocked ?? (places ? null : "This clip has too many quotes for this");
	// What comes back is for the clip that was sent.
	const latest = useRef(clip);
	latest.current = clip;

	async function send() {
		if (!places || !request.trim()) return;
		setAsking(true);
		setSaid(null);
		const sent = movedClip(
			clip,
			places.flatMap((place) => all[place] ?? []),
			(quote) => {
				const index = places.indexOf(quote);
				return index < 0 ? undefined : index;
			},
		);
		const answer = await attempt(
			"The clip wasn’t changed",
			ask({
				quoteIds: places.flatMap((place) => quotes[place]?._id ?? []),
				clip: { ...sent, beats: sent.beats.map(plainBeat) },
				request,
			}).then(async ({ clip: next, said }) => {
				if (latest.current !== clip) {
					return {
						text: "You changed the clip in the meantime, so this was left out.",
						clip: latest.current,
					};
				}
				const back = movedClip(next, all, (quote) => places[quote]);
				return (await change(back))
					? { text: said, clip: back }
					: {
							text: "That didn’t work with these quotes, so nothing was changed.",
							clip,
						};
			}),
		);
		setAsking(false);
		if (answer === undefined) return;
		setSaid(answer);
		setRequest("");
	}

	return (
		<form
			className="flex flex-col gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				void send();
			}}
		>
			<div className="flex items-end gap-2">
				<div className="min-w-0 flex-1">
					<Input
						label="Ask for a change"
						placeholder="Lead with the second number"
						maxLength={300}
						disabled={cannot !== null || busy || asking}
						{...(cannot ? { title: cannot } : {})}
						value={request}
						onChange={(event) => setRequest(event.target.value)}
					/>
				</div>
				<Button
					type="submit"
					loading={asking}
					disabled={cannot !== null || busy || !request.trim()}
				>
					Change it
				</Button>
			</div>
			<p
				aria-live="polite"
				className="text-pretty text-kumo-subtle empty:hidden"
			>
				{said && isSame(said.clip, clip) && said.text}
			</p>
		</form>
	);
}
