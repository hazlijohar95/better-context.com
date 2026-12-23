import {
	type Beat,
	type Clip,
	chosenIn,
	type Quote,
	type Shown,
	type Span,
} from "@better-context/backend/lib/clip";
import { amountsIn, comparableIn } from "@better-context/backend/lib/scenes";
import { Button } from "@cloudflare/kumo/components/button";
import {
	ArrowDownIcon,
	ArrowUpIcon,
	LockSimpleIcon,
	PlusIcon,
	TrashIcon,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import {
	across,
	reordered,
	replaced,
	sceneOf,
	withFigure,
	wordsIn,
} from "../clip/edit";

const KINDS = {
	quote: "Quote",
	article: "On its page",
	compare: "Comparison",
	caveat: "Caveat",
};

const cut = (text: string, { start, end }: Span) => text.slice(start, end);

/** The scenes in order. One is open at a time, and that is where the preview is. */
export function Scenes({
	clip,
	quotes,
	open,
	setOpen,
	change,
	showPage,
	disabled,
}: {
	clip: Clip;
	quotes: readonly Quote[];
	/** Its place among everything in the clip, caveats too. */
	open: number | null;
	setOpen: (index: number | null) => void;
	/** Puts these scenes in the clip and opens the one at `next` of them. */
	change: (scenes: readonly Shown[], next: number | null) => void;
	/** Shows this one on its page, if the page can be had. */
	showPage: (chosen: number) => void;
	disabled: boolean;
}) {
	const chosen = chosenIn(clip);
	let place = -1;
	return (
		<fieldset
			className="flex min-w-0 flex-col gap-2 text-sm"
			disabled={disabled}
		>
			<legend className="mb-2 font-medium">Scenes</legend>
			<ol className="flex flex-col divide-y divide-kumo-line rounded-lg border border-kumo-line">
				{clip.beats.map((beat, index) => {
					if (beat.kind !== "caveat") place++;
					const at = place;
					const isOpen = open === index;
					return (
						// biome-ignore lint/suspicious/noArrayIndexKey: a scene is its place
						<li key={index}>
							<button
								type="button"
								className="flex w-full items-baseline gap-2 px-3 py-2 text-left hover:bg-kumo-tint"
								aria-expanded={beat.kind === "caveat" ? undefined : isOpen}
								onClick={() => setOpen(isOpen ? null : index)}
							>
								<span className="w-4 shrink-0 text-kumo-subtle tabular-nums">
									{index + 1}
								</span>
								<span className="min-w-0 flex-1 truncate">
									<Said beat={beat} quotes={quotes} />
								</span>
								<span className="flex shrink-0 items-center gap-1 text-xs text-kumo-subtle">
									{beat.kind === "caveat" && <LockSimpleIcon />}
									{KINDS[beat.kind]}
								</span>
							</button>
							{isOpen && beat.kind === "caveat" && (
								<p className="px-3 pb-3 pl-9 text-kumo-subtle">
									It stays with its quote, so the quote can’t travel without it.
								</p>
							)}
							{isOpen && beat.kind !== "caveat" && (
								<SceneEditor
									scene={beat}
									quotes={quotes}
									set={(scene) => change(replaced(chosen, at, scene), at)}
									showPage={() => showPage(at)}
								>
									<div className="flex gap-1">
										<Button
											size="sm"
											shape="square"
											icon={ArrowUpIcon}
											aria-label="Move up"
											disabled={at === 0}
											onClick={() =>
												change(reordered(chosen, at, at - 1), at - 1)
											}
										/>
										<Button
											size="sm"
											shape="square"
											icon={ArrowDownIcon}
											aria-label="Move down"
											disabled={at === chosen.length - 1}
											onClick={() =>
												change(reordered(chosen, at, at + 1), at + 1)
											}
										/>
										<Button
											size="sm"
											icon={TrashIcon}
											disabled={chosen.length === 1}
											onClick={() =>
												change(
													chosen.filter((_, one) => one !== at),
													null,
												)
											}
										>
											Remove
										</Button>
									</div>
								</SceneEditor>
							)}
						</li>
					);
				})}
			</ol>
			<AddScene
				quotes={quotes}
				add={(scene) => change([...chosen, scene], chosen.length)}
			/>
		</fieldset>
	);
}

function Said({ beat, quotes }: { beat: Beat; quotes: readonly Quote[] }) {
	if (beat.kind === "compare") {
		const [one, two] = beat.sides.map(({ quote, figure }) =>
			cut(quotes[quote]?.text ?? "", figure),
		);
		return `${one} and ${two}`;
	}
	const quote = quotes[beat.quote];
	return beat.kind === "caveat" ? quote?.caveat : `“${quote?.text}”`;
}

function SceneEditor({
	scene,
	quotes,
	set,
	showPage,
	children,
}: {
	scene: Shown;
	quotes: readonly Quote[];
	set: (scene: Shown) => void;
	showPage: () => void;
	children: React.ReactNode;
}) {
	if (scene.kind === "compare") {
		const [one, two] = scene.sides;
		return (
			<div className="flex flex-wrap gap-2 px-3 pb-3 pl-9">
				<Button
					size="sm"
					onClick={() => set({ kind: "compare", sides: [two, one] })}
				>
					Swap the two
				</Button>
				{children}
			</div>
		);
	}
	const quote = quotes[scene.quote];
	if (!quote) return null;
	const amounts = amountsIn(quote.text);
	return (
		<div className="flex flex-col gap-3 px-3 pb-3 pl-9">
			{quote.url && (
				<Choice
					label="Show"
					options={[
						{
							name: "Just the quote",
							on: scene.kind === "quote",
							choose: () =>
								set({ kind: "quote", quote: scene.quote, mark: scene.mark }),
						},
						{
							name: "On its page",
							on: scene.kind === "article",
							choose: showPage,
						},
					]}
				/>
			)}
			{scene.kind === "quote" && amounts.length > 0 && (
				<Choice
					label="Large number"
					options={[
						...amounts.map((figure) => ({
							name: cut(quote.text, figure),
							on: scene.figure?.start === figure.start,
							choose: () => set(withFigure(scene, quote.text, figure)),
						})),
						{
							name: "None",
							on: !scene.figure,
							choose: () => set(withFigure(scene, quote.text, null)),
						},
					]}
				/>
			)}
			<Highlight
				text={quote.text}
				mark={scene.mark}
				set={(mark) => set({ ...scene, mark })}
			/>
			{children}
		</div>
	);
}

type Option = { name: string; on: boolean; choose: () => void };

export function Choice({
	label,
	options,
}: {
	label: string;
	options: readonly Option[];
}) {
	return (
		<fieldset className="flex flex-wrap items-center gap-1.5">
			<legend className="mb-1.5 text-xs text-kumo-subtle">{label}</legend>
			{options.map(({ name, on, choose }, index) => (
				<button
					// biome-ignore lint/suspicious/noArrayIndexKey: amounts can repeat
					key={index}
					type="button"
					aria-pressed={on}
					className={`rounded-full border px-3 py-1 ${on ? "border-kumo-brand font-medium text-kumo-link" : "border-kumo-line hover:bg-kumo-tint"}`}
					onClick={() => !on && choose()}
				>
					{name}
				</button>
			))}
		</fieldset>
	);
}

/** Click the first word, then the last. */
function Highlight({
	text,
	mark,
	set,
}: {
	text: string;
	mark: Span;
	set: (mark: Span) => void;
}) {
	const [first, setFirst] = useState<Span | null>(null);
	const whole = mark.start === 0 && mark.end === text.length;
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-baseline justify-between gap-2 text-xs text-kumo-subtle">
				<span aria-live="polite">
					{first
						? "Now click the last word"
						: "Highlight: click the first word"}
				</span>
				{!whole && (
					<button
						type="button"
						className="text-kumo-link"
						onClick={() => {
							setFirst(null);
							set({ start: 0, end: text.length });
						}}
					>
						All of it
					</button>
				)}
			</div>
			<p className="max-h-40 overflow-y-auto leading-relaxed">
				{wordsIn(text).map((word) => {
					const on = word.start < mark.end && word.end > mark.start;
					return (
						<button
							key={word.start}
							type="button"
							aria-pressed={on}
							className={`rounded-sm px-0.5 hover:outline hover:outline-kumo-brand ${on ? "bg-marker" : ""}`}
							onClick={() => {
								set(first ? across(first, word) : word);
								setFirst(first ? null : word);
							}}
						>
							{cut(text, word)}
						</button>
					);
				})}
			</p>
		</div>
	);
}

function AddScene({
	quotes,
	add,
}: {
	quotes: readonly Quote[];
	add: (scene: Shown) => void;
}) {
	const [open, setOpen] = useState(false);
	const pairs = useMemo(
		() => (open ? comparableIn(quotes).slice(0, 12) : []),
		[open, quotes],
	);
	if (!open) {
		return (
			<Button
				size="sm"
				className="self-start"
				icon={PlusIcon}
				onClick={() => setOpen(true)}
			>
				Add a scene
			</Button>
		);
	}
	const choose = (scene: Shown) => {
		add(scene);
		setOpen(false);
	};
	const row = "w-full truncate px-3 py-1.5 text-left hover:bg-kumo-tint";
	return (
		<div className="rounded-lg border border-kumo-line">
			<ul className="max-h-48 overflow-y-auto py-1">
				{pairs.map((sides, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: pairs don't move
					<li key={index}>
						<button
							type="button"
							className={row}
							onClick={() => choose({ kind: "compare", sides })}
						>
							Compare <Said beat={{ kind: "compare", sides }} quotes={quotes} />
						</button>
					</li>
				))}
				{quotes.map((quote, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: quotes don't move while this is open
					<li key={index}>
						<button
							type="button"
							className={row}
							onClick={() => choose(sceneOf(quotes, index))}
						>
							{quote.publisher}: “{quote.text}”
						</button>
					</li>
				))}
			</ul>
			<div className="border-t border-kumo-line p-2">
				<Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
					Cancel
				</Button>
			</div>
		</div>
	);
}
