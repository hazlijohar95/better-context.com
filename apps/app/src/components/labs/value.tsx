import { isObject } from "@better-context/backend/lib/labs/answer";
import type { Next } from "@better-context/backend/lib/labs/pages";
import type { Json, JsonObject } from "@better-context/backend/lib/labs/spec";
import { Button } from "@cloudflare/kumo/components/button";
import { Table } from "@cloudflare/kumo/components/table";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { attempt, download } from "../../lib/act";
import { label } from "../../lib/labs/draft";
import {
	at,
	type Bar,
	barsOf,
	type Card,
	cardOf,
	columnsOf,
	dateIn,
	isEmpty,
	isPicture,
	kindOf,
	outputsOf,
	pictureOf,
	picturesOf,
	switchedOn,
} from "../../lib/labs/read";
import { ROW } from "../data-table";
import { LongText } from "./long-text";
import { SavePage, SavesProvider, useSaves } from "./save";

// Any answer from Context.dev, laid out so it can be read; lib/labs/read.ts
// decides what is a table, a card, a picture or a chart.

const AT_ONCE = 25;

type Shown = {
	/** The names that led here, such as `brand.logos.url`. */
	trail?: string;
	/** Where the things in a list of results lead. */
	each?: readonly Next[] | undefined;
	/** The columns of a list of results. */
	columns?: readonly string[] | undefined;
};

export function Value({
	value,
	trail = "",
	each,
	columns,
}: Shown & { value: Json | undefined }) {
	if (value === undefined || isEmpty(value)) {
		return <span className="text-kumo-subtle">Nothing</span>;
	}
	if (typeof value === "boolean") return value ? "Yes" : "No";
	// Years and codes are numbers too, and a comma would spoil them.
	if (typeof value === "number") {
		return value >= 10_000 ? value.toLocaleString("en") : String(value);
	}
	if (typeof value === "string") return <Text text={value} trail={trail} />;
	if (Array.isArray(value)) {
		return <Items items={value} trail={trail} each={each} columns={columns} />;
	}
	if (!isObject(value)) return null;
	const { contentType, base64 } = value;
	if (typeof contentType === "string" && typeof base64 === "string") {
		return <File type={contentType} base64={base64} />;
	}
	const picture = pictureOf(value, trail);
	if (picture) {
		return (
			<div className="flex flex-col gap-1">
				<Picture url={picture.url} className="h-24 w-48 max-w-full" />
				{picture.size && (
					<span className="text-sm text-kumo-subtle">{picture.size}</span>
				)}
			</div>
		);
	}
	const on = switchedOn(value);
	if (on) return on.map(label).join(", ") || "None";
	const { outputs, rest } = outputsOf(value);
	const parts: [string, Json][] = [
		...outputs.map(({ name, output }): [string, Json] => [name, output]),
		...Object.entries(rest),
	];
	return (
		<dl className="flex min-w-0 flex-col gap-3">
			{parts.map(([name, part]) => {
				const wide = typeof part === "object" || String(part).length > 80;
				return (
					<div
						key={name}
						className={`flex min-w-0 gap-x-4 gap-y-1 ${wide ? "flex-col" : "flex-col @md:flex-row"}`}
					>
						<dt className="w-40 shrink-0 text-sm text-kumo-subtle">
							{label(name)}
						</dt>
						<dd
							className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${isObject(part) ? "border-l border-kumo-hairline pl-3" : ""}`}
						>
							<Value value={part} trail={trail ? `${trail}.${name}` : name} />
						</dd>
					</div>
				);
			})}
		</dl>
	);
}

function Items({
	items,
	trail = "",
	each,
	columns: wanted,
}: Shown & { items: Json[] }) {
	const [shown, setShown] = useState(AT_ONCE);
	const some = items.slice(0, shown);
	const more = items.length > shown && (
		<Button size="sm" onClick={() => setShown(shown + 100)}>
			Show more ({(items.length - shown).toLocaleString("en")} left)
		</Button>
	);
	const stack = (list: ReactNode) => (
		<div className="flex min-w-0 flex-col items-start gap-3">
			{list}
			{more}
		</div>
	);

	const bars = barsOf(items, "credits_used");
	if (bars) return <Bars bars={bars} of="credits" />;

	const pictures = picturesOf(items, trail);
	if (pictures) {
		return stack(
			<ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
				{pictures.slice(0, shown).map(({ url, size }, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: a page can use a picture twice
					<li key={index} className="flex flex-col gap-1">
						<Picture url={url} className="h-28 w-full" />
						{size && <span className="text-sm text-kumo-subtle">{size}</span>}
					</li>
				))}
			</ul>,
		);
	}
	if (items.every((item) => typeof item !== "object" || item === null)) {
		return stack(
			<ul className="flex flex-col gap-1">
				{some.map((item, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: an answer only grows
					<li key={index}>
						<Value value={item} trail={trail} />
						<Leads item={item} links={each} />
					</li>
				))}
			</ul>,
		);
	}
	const cards = wanted ? [] : items.map(cardOf);
	const columns = columnsOf(items, wanted);
	if (columns?.length && (wanted || !cards.every((card) => card?.text))) {
		return stack(
			<Rows items={some} trail={trail} columns={columns} each={each} />,
		);
	}
	return stack(
		<ul className="flex w-full flex-col divide-y divide-kumo-hairline rounded-lg ring ring-kumo-hairline">
			{some.map((item, index) => {
				const card = cards[index];
				return (
					// biome-ignore lint/suspicious/noArrayIndexKey: an answer only grows
					<li key={index} className="flex min-w-0 flex-col gap-2 p-3">
						{card ? (
							<OneCard card={card} trail={trail} />
						) : (
							<Value value={item} trail={trail} />
						)}
						<Leads item={item} links={each} />
					</li>
				);
			})}
		</ul>,
	);
}

function OneCard({ card, trail }: { card: Card; trail: string }) {
	const { title, href, text, picture, when, status, rest } = card;
	const names = Object.keys(rest).map((name) => label(name).toLowerCase());
	const isAddress = title === href;
	return (
		<>
			<div className="flex min-w-0 gap-3">
				{picture && <Picture url={picture} className="size-12 shrink-0" />}
				<div className="min-w-0 flex-1">
					<a
						href={href}
						target="_blank"
						rel="noreferrer"
						className="font-medium [overflow-wrap:anywhere] hover:underline"
					>
						{title}
					</a>
					<p className="truncate text-sm text-kumo-subtle">
						{[
							status,
							when && dateIn(when),
							!isAddress && href?.replace(/^https?:\/\/(www\.)?/, ""),
						]
							.filter(Boolean)
							.join(" · ")}
					</p>
					{text && (
						<p className="mt-1 line-clamp-3 text-sm [overflow-wrap:anywhere]">
							{text}
						</p>
					)}
				</div>
			</div>
			{(names.length > 0 || (text && text.length > 200)) && (
				<details className="min-w-0 text-sm">
					<summary className="cursor-pointer text-kumo-subtle">
						{names.length === 0
							? "All of the text"
							: `More: ${names.slice(0, 4).join(", ")}${names.length > 4 ? ` and ${names.length - 4} more` : ""}`}
					</summary>
					<div className="flex flex-col gap-3 pt-3">
						{text && text.length > 200 && (
							<p className="whitespace-pre-line [overflow-wrap:anywhere]">
								{text}
							</p>
						)}
						{names.length > 0 && (
							// Links inside a result aren't results.
							<SavesProvider value={false}>
								<Value value={rest} trail={trail} />
							</SavesProvider>
						)}
					</div>
				</details>
			)}
		</>
	);
}

function Rows({
	items,
	trail,
	columns,
	each,
}: {
	items: Json[];
	trail: string;
	columns: readonly string[];
	each: readonly Next[] | undefined;
}) {
	return (
		<section
			// biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys scroll it only from inside
			tabIndex={0}
			aria-label={label(trail)}
			className="w-full overflow-x-auto rounded-lg ring ring-kumo-hairline"
		>
			<Table className="min-w-[36rem] table-auto [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:px-3">
				<Table.Header variant="compact">
					<Table.Row>
						{columns.map((name) => (
							<Table.Head key={name}>{columnName(name)}</Table.Head>
						))}
						{each && (
							<Table.Head>
								<span className="sr-only">Go to</span>
							</Table.Head>
						)}
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{items.map((item, index) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: an answer only grows
						<Table.Row key={index} className={ROW}>
							{columns.map((name) => {
								const value = at(item, name);
								return (
									<Table.Cell
										key={name}
										className={`text-sm tabular-nums ${String(value).length > 24 ? "min-w-32 [overflow-wrap:anywhere] has-[time]:whitespace-nowrap" : "whitespace-nowrap"}`}
									>
										{!isEmpty(value) && <Value value={value} trail={name} />}
									</Table.Cell>
								);
							})}
							{each && (
								<Table.Cell>
									<Leads item={item} links={each} />
								</Table.Cell>
							)}
						</Table.Row>
					))}
				</Table.Body>
			</Table>
		</section>
	);
}

/** `target.url` is just the URL, but `credits.net` needs both words. */
const columnName = (path: string) => {
	const [group = "", name] = path.split(".");
	if (name === undefined) return label(group);
	return group === "credits" ? label(group) : label(name);
};

function Bars({ bars, of }: { bars: Bar[]; of: string }) {
	const most = Math.max(...bars.map(({ amount }) => amount), 1);
	const say = ({ start, amount }: Bar) =>
		`${dateIn(start) ?? start}: ${amount.toLocaleString("en")} ${of}`;
	const first = bars[0];
	const last = bars.at(-1);
	return (
		<figure className="flex w-full flex-col gap-1">
			<p className="text-sm text-kumo-subtle tabular-nums">
				Up to {most.toLocaleString("en")} {of}
			</p>
			<ol className="flex h-40 items-end gap-px border-y border-kumo-hairline">
				{bars.map((bar) => (
					<li
						key={bar.start}
						title={say(bar)}
						className="flex h-full min-w-0 flex-1 items-end hover:bg-kumo-tint"
					>
						<span className="sr-only">{say(bar)}</span>
						<span
							aria-hidden
							className="w-full rounded-t-sm bg-kumo-brand"
							style={{
								height: `${(bar.amount / most) * 100}%`,
								minHeight: bar.amount > 0 ? 2 : 0,
							}}
						/>
					</li>
				))}
			</ol>
			<figcaption className="flex justify-between text-sm text-kumo-subtle">
				<span>{first && dateIn(first.start)}</span>
				<span>{last && dateIn(last.start)}</span>
			</figcaption>
		</figure>
	);
}

/** What to do with one result: go on with it, or keep the page it is about. */
function Leads({
	item,
	links = [],
}: {
	item: Json;
	links: readonly Next[] | undefined;
}) {
	const saves = useSaves();
	const href = typeof item === "string" ? item : cardOf(item)?.href;
	return (
		<NextLinks links={links} from={item}>
			{saves && href && /^https?:/.test(href) && <SavePage url={href} quiet />}
		</NextLinks>
	);
}

/** Where a result can lead, for the ones it has everything for. */
export function NextLinks({
	links,
	from,
	children,
}: {
	links: readonly Next[];
	from: Json;
	/** Something else to do, after the links. */
	children?: ReactNode;
}) {
	const ready = links.flatMap((link) => {
		const given: Record<string, string> = { ...link.also };
		for (const [input, name] of Object.entries(link.take)) {
			const value = at(from, name);
			if (typeof value !== "string" || value === "") return [];
			given[input] = value;
		}
		return [{ ...link, given }];
	});
	if (ready.length === 0 && !children) return null;
	return (
		<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
			{ready.map(({ to, label: text, given }) => (
				<Link
					key={to}
					to="/labs/$page"
					params={{ page: to }}
					search={{ given }}
					className="whitespace-nowrap text-kumo-link underline"
				>
					{text}
				</Link>
			))}
			{children}
		</div>
	);
}

/** A picture from another site, which is told nothing about where it is shown. */
function Picture({ url, className }: { url: string; className: string }) {
	const [broken, setBroken] = useState(false);
	const frame = `flex items-center justify-center overflow-hidden rounded-md bg-kumo-canvas p-1 text-sm text-kumo-subtle ring ring-kumo-hairline ${className}`;
	const picture = (alt: string) =>
		broken ? (
			"Not a picture we can show"
		) : (
			<img
				src={url}
				alt={alt}
				loading="lazy"
				referrerPolicy="no-referrer"
				onError={() => setBroken(true)}
				className="max-h-full max-w-full object-contain"
			/>
		);
	// Browsers don't open the ones that are written into the page itself.
	if (url.startsWith("data:")) {
		return <span className={frame}>{picture("From the page")}</span>;
	}
	return (
		<a
			href={url}
			target="_blank"
			rel="noreferrer"
			title={url}
			className={frame}
		>
			{picture("Open the picture")}
		</a>
	);
}

function Text({ text, trail }: { text: string; trail: string }) {
	if (text.startsWith("data:image/")) {
		return (
			<img
				src={text}
				alt="Screenshot"
				className="max-w-full rounded-md ring ring-kumo-hairline"
			/>
		);
	}
	if (/^https?:\/\/\S+$/.test(text)) {
		return (
			<span className="inline-flex max-w-full flex-col gap-2">
				{isPicture(text, trail) && (
					<Picture url={text} className="h-24 w-48 max-w-full" />
				)}
				<a
					href={text}
					target="_blank"
					rel="noreferrer"
					className="line-clamp-2 text-kumo-link underline [overflow-wrap:anywhere]"
				>
					{text}
				</a>
			</span>
		);
	}
	if (/^#[0-9a-f]{6}$/i.test(text)) {
		return (
			<span className="inline-flex items-center gap-2">
				<span
					className="size-4 rounded-sm ring ring-kumo-hairline"
					style={{ background: text }}
				/>
				{text}
			</span>
		);
	}
	const date = dateIn(text);
	if (date) return <time dateTime={text}>{date}</time>;
	const kind = kindOf(trail);
	if (kind !== "html" && text.length < 400 && !text.includes("\n")) {
		return text;
	}
	return (
		<LongText
			text={text}
			kind={kind}
			name={label(trail.split(".").at(-1) ?? "Text")}
		/>
	);
}

/** The bytes of a page or file, as they were served. */
function File({ type, base64 }: { type: string; base64: string }) {
	const ending = type.match(/^[\w.-]+\/([a-z0-9]+)/i)?.[1] ?? "bin";
	const save = async () => {
		const response = await fetch(
			`data:application/octet-stream;base64,${base64}`,
		);
		download(`file.${ending}`, await response.blob());
	};
	return (
		<div className="flex flex-wrap items-center gap-3">
			<span>{type}</span>
			<Button
				size="sm"
				icon={DownloadSimpleIcon}
				onClick={() => attempt("The file couldn’t be saved", save())}
			>
				Download file
			</Button>
		</div>
	);
}

/** One output of a scrape: the output itself, then what is said about it. */
export function Output({ name, output }: { name: string; output: JsonObject }) {
	const { data, success, ...about } = output;
	return (
		<div className="flex min-w-0 flex-col gap-3">
			{success === false && (
				<p className="text-kumo-danger">
					This one didn’t work. The rest of the answer is fine.
				</p>
			)}
			{!isEmpty(data) ? (
				<Value value={data} trail={name} />
			) : (
				success !== false && (
					<p className="text-kumo-subtle">The page has none.</p>
				)
			)}
			{!isEmpty(about) && <Value value={about} trail={`${name}.about`} />}
		</div>
	);
}
