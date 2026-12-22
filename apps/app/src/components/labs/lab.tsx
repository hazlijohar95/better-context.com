import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { isObject, joined } from "@better-context/backend/lib/labs/answer";
import { aboutOf } from "@better-context/backend/lib/labs/history";
import { mostOf } from "@better-context/backend/lib/labs/most";
import type { LabPage } from "@better-context/backend/lib/labs/pages";
import {
	type Endpoint,
	type Json,
	type JsonObject,
	MAX_FILE,
	type Shape,
} from "@better-context/backend/lib/labs/spec";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { InputArea } from "@cloudflare/kumo/components/input";
import { TerminalIcon } from "@phosphor-icons/react";
import { useAction, useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { useLabCredits } from "../../lib/access";
import { attempt, copy, toasts } from "../../lib/act";
import { useOffline } from "../../lib/connection";
import { curlOf } from "../../lib/labs/curl";
import {
	build,
	draftOf,
	label,
	type Problem,
	same,
} from "../../lib/labs/draft";
import { isFree, priceOf } from "../../lib/labs/price";
import {
	type Answer,
	change,
	type Opening,
	useVisit,
	visitOf,
} from "../../lib/labs/visits";
import { glide, ownPane } from "../screen";
import { Any, Fields } from "./fields";
import { Outcome, Waiting } from "./outcome";
import { Start } from "./start";

/** One endpoint: what to ask on the left, what came back on the right. */
export function Lab({
	visit: key,
	page,
	endpoint,
	opening,
	owner,
}: {
	/** Names this page and what it was opened with. */
	visit: string;
	page: LabPage;
	endpoint: Endpoint;
	/** What the form says at first, and an answer from before if it opens one. */
	opening: () => Opening;
	/** Uses our own account: no limit, and its logs are theirs to see. */
	owner: boolean;
}) {
	const { input } = endpoint;
	const call = useAction(api.labs.call);
	const uploadUrl = useMutation(api.labs.uploadUrl);
	const offline = useOffline();
	const credits = useLabCredits();
	const { draft, raw, since, answer, asked, about, runId } = useVisit(
		key,
		opening,
	);
	const running = since !== null;
	const [problems, setProblems] = useState<Problem[]>([]);
	const [file, setFile] = useState<File | null>(null);
	const [asking, setAsking] = useState(false);
	const [addingTo, setAddingTo] = useState<Json | null>(null);
	const outcome = useRef<HTMLElement>(null);
	/** Lists and lookups that cost nothing open with their answer. */
	const opens = endpoint.method === "get" && isFree(endpoint);

	const read = (): { value: Json | undefined; problems: Problem[] } => {
		if (raw === null) return build(input, draft, true);
		try {
			const value: Json = JSON.parse(raw);
			if (isObject(value)) return { value, problems: [] };
		} catch {
			// Said below.
		}
		return {
			value: undefined,
			problems: [
				{ path: "", message: "This has to be a JSON object, in { }." },
			],
		};
	};

	const { price, blocked } = ((): { price: string; blocked?: string } => {
		const usual = priceOf(endpoint);
		if (offline) return { price: usual, blocked: "You’re offline" };
		if (owner) return { price: usual };
		if (!credits) return { price: usual, blocked: "Subscribe to use Labs" };
		const { value } = read();
		const most = isObject(value) ? mostOf(page.endpoint, value) : null;
		if (most === null) return { price: usual };
		if (typeof most !== "number") return { price: usual, blocked: most.needs };
		if (most === 0) return { price: "Free" };
		return {
			price: `${usual === `${most} credit${most === 1 ? "" : "s"}` ? "" : "Up to "}${most} credit${most === 1 ? "" : "s"}`,
			...(most > credits.left
				? { blocked: `You have ${credits.left} credits left` }
				: {}),
		};
	})();

	/** Everything it learns goes to the visit, which outlives this screen. */
	const send = async (request: JsonObject, before?: Json) => {
		if (visitOf(key)?.since) return;
		setAsking(false);
		setAddingTo(before ?? null);
		change(key, { since: Date.now() });
		const result = await attempt(
			"Nothing came back",
			(async (): Promise<{ answer: Answer; runId?: Id<"labRuns"> }> => {
				const upload = file && (await put(await uploadUrl(), file));
				const answered = await call({
					endpoint: page.endpoint,
					page: page.slug,
					input: JSON.stringify(request),
					...(upload ? { file: upload } : {}),
					...(file ? { name: file.name } : {}),
					...(before !== undefined && runId ? { adds: runId } : {}),
				});
				if (!answered.ok) return { answer: answered };
				const json =
					answered.json ?? (await (await fetch(answered.url ?? "")).text());
				return {
					answer: { ok: true, value: valueIn(json), ms: answered.ms },
					...(answered.runId ? { runId: answered.runId } : {}),
				};
			})(),
		);
		if (!result) return change(key, { since: null });
		const { answer: next } = result;
		if (before !== undefined && !next.ok) {
			// What is already there stays.
			toasts.add({
				title: "There’s no more for now",
				description: next.message,
				variant: "error",
			});
			return change(key, { since: null });
		}
		change(key, {
			since: null,
			// More of the same is still about the same.
			...(before === undefined
				? { asked: request, about: aboutOf(request, file?.name) }
				: {}),
			runId: result.runId ?? null,
			answer:
				before !== undefined && next.ok
					? { ...next, value: joined(before, next.value) }
					: next,
		});
	};

	const start = () => {
		if (running || blocked) return;
		const { value, problems: found } = read();
		const all =
			endpoint.file && !file
				? [...found, { path: "file", message: "Choose a file first." }]
				: found;
		setProblems(all);
		if (all.length > 0 || !isObject(value)) return;
		if (page.confirm) setAsking(true);
		else void send(value);
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: once, when the page opens
	useEffect(() => {
		if (!opens) return;
		const { value, problems: found } = read();
		if (found.length === 0 && isObject(value)) void send(value);
	}, []);

	// Under the form, on a phone, it would come back unseen.
	useEffect(() => {
		if (!running || opens || ownPane(outcome.current)) return;
		outcome.current?.scrollIntoView({ behavior: glide() });
	}, [running, opens]);

	const editAsForm = () => {
		const { value, problems: found } = read();
		setProblems(found);
		if (found.length > 0) return;
		const next = draftOf(input, value);
		if (!same(build(input, next, true).value, value)) {
			toasts.add({
				title: "The form can’t show all of this",
				description: "It stays as JSON, so nothing gets lost.",
			});
			return;
		}
		change(key, { draft: next, raw: null });
	};
	const copyCurl = () => {
		const { value } = read();
		const curl = isObject(value) ? curlOf(endpoint, value, file?.name) : null;
		if (curl) void copy(curl, "Copied as cURL");
		else toasts.add({ title: "Fill in what it needs first" });
	};

	const rest = answer?.ok ? theRest(endpoint, asked, answer.value) : undefined;

	return (
		<div className="flex min-h-0 flex-1 flex-col overflow-y-auto @4xl:flex-row @4xl:overflow-hidden">
			<form
				data-pane
				noValidate
				className="relative flex flex-col gap-5 border-kumo-hairline px-4 pt-4 @max-4xl:border-b @4xl:w-[25rem] @4xl:shrink-0 @4xl:overflow-y-auto @4xl:border-r @6xl:w-[28rem]"
				onSubmit={(event) => {
					event.preventDefault();
					start();
				}}
				onKeyDown={(event) => {
					// In a box of several lines, Enter alone starts the next one.
					if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey))
						return;
					event.preventDefault();
					start();
				}}
			>
				<p className="text-pretty text-kumo-subtle">{page.about}</p>
				{endpoint.file && (
					<FilePicker
						file={file}
						onFile={setFile}
						error={problems.find(({ path }) => path === "file")?.message}
					/>
				)}
				{raw !== null ? (
					<InputArea
						label="Request, as JSON"
						rows={16}
						spellCheck={false}
						className="font-mono text-sm"
						value={raw}
						onValueChange={(next) => change(key, { raw: next })}
						{...(problems[0] ? { error: problems[0].message } : {})}
					/>
				) : input.kind === "group" ? (
					<Fields
						fields={input.fields}
						lead={page.lead ?? []}
						draft={draft}
						onChange={(next) => change(key, { draft: next })}
						problems={problems}
						path=""
					/>
				) : (
					<Any
						shape={input}
						title={page.form ? "What to get" : "Kind"}
						help={undefined}
						required
						draft={draft}
						onChange={(next) => change(key, { draft: next })}
						problems={problems}
						path=""
					/>
				)}
				{problems.length > 0 && raw === null && (
					<div role="alert">
						<Banner
							variant="error"
							title="Not sent yet"
							description={problems
								.map(({ path, message }) => `${where(path)}: ${message}`)
								.join(" ")}
						/>
					</div>
				)}
				<div className="sticky bottom-0 z-10 -mx-4 mt-auto flex flex-wrap items-center gap-3 border-t border-kumo-hairline bg-kumo-base px-4 py-3">
					<Button
						type="submit"
						variant="primary"
						loading={running}
						disabled={blocked !== undefined}
						title={blocked ?? "⌘ or Ctrl + Enter"}
					>
						{endpoint.method === "delete" ? "Delete" : "Run"}
					</Button>
					<Button
						variant="ghost"
						onClick={() => {
							if (raw !== null) return editAsForm();
							setProblems([]);
							change(key, {
								raw: JSON.stringify(
									build(input, draft, true).value ?? {},
									null,
									2,
								),
							});
						}}
					>
						{raw === null ? "Edit as JSON" : "Edit as a form"}
					</Button>
					{owner && (
						<Button
							variant="ghost"
							shape="square"
							icon={TerminalIcon}
							aria-label="Copy as cURL"
							title="Copy as cURL"
							onClick={copyCurl}
						/>
					)}
					<span className="text-sm text-kumo-subtle">
						{blocked ? `${price}. ${blocked}` : price}
					</span>
				</div>
			</form>
			<section
				ref={outcome}
				aria-label="Result"
				aria-busy={running}
				data-pane
				className={`@container relative min-w-0 @max-4xl:shrink-0 @4xl:flex-1 @4xl:overflow-y-auto ${opens ? "@max-4xl:order-first" : "@max-4xl:min-h-full"}`}
			>
				{since !== null && addingTo === null ? (
					<Waiting since={since} />
				) : answer ? (
					<Outcome
						page={page}
						endpoint={endpoint}
						answer={answer}
						asked={asked}
						about={about}
						owner={owner}
						more={
							rest && answer.ok
								? () => void send(rest, answer.value)
								: undefined
						}
						loadingMore={running}
					/>
				) : (
					<Start
						page={page}
						onTry={(request) => {
							setProblems([]);
							change(key, { draft: draftOf(input, request), raw: null });
						}}
					/>
				)}
			</section>
			{page.confirm && (
				<Dialog.Root open={asking} onOpenChange={setAsking}>
					<Dialog className="p-6">
						<Dialog.Title className="text-lg font-semibold">
							{page.title}?
						</Dialog.Title>
						<Dialog.Description className="mt-2 text-kumo-subtle">
							{page.confirm}
						</Dialog.Description>
						<div className="mt-5 flex gap-2">
							<Button
								variant={
									endpoint.method === "delete" ? "destructive" : "primary"
								}
								onClick={() => {
									const { value } = read();
									if (isObject(value)) void send(value);
								}}
							>
								Go on
							</Button>
							<Button onClick={() => setAsking(false)}>Not now</Button>
						</div>
					</Dialog>
				</Dialog.Root>
			)}
		</div>
	);
}

const where = (path: string) =>
	path
		.split(".")
		.map((part) =>
			/^\d+$/.test(part) ? String(Number(part) + 1) : label(part),
		)
		.join(", ");

async function put(url: string, file: File): Promise<Id<"_storage">> {
	const response = await fetch(url, { method: "POST", body: file });
	if (!response.ok) throw new Error(`The upload answered ${response.status}`);
	const { storageId }: { storageId: Id<"_storage"> } = await response.json();
	return storageId;
}

/** What isn't JSON is still an answer, and it was paid for. */
function valueIn(text: string): Json {
	if (text === "") return {};
	try {
		return JSON.parse(text);
	} catch {
		return text;
	}
}

function takes(shape: Shape, name: string): boolean {
	return shape.kind === "variants"
		? shape.variants.some((one) => takes(one.shape, name))
		: shape.kind === "group" && shape.fields.some((one) => one.name === name);
}

/** The same request for what comes after, when there is more. */
function theRest(
	{ input }: Endpoint,
	asked: JsonObject,
	value: Json,
): JsonObject | undefined {
	if (!isObject(value)) return undefined;
	const { next_cursor: cursor, page, has_more: more } = value;
	if (typeof cursor === "string" && cursor !== "" && takes(input, "cursor")) {
		return { ...asked, cursor };
	}
	return takes(input, "page") && more === true && typeof page === "number"
		? { ...asked, page: page + 1 }
		: undefined;
}

function FilePicker({
	file,
	onFile,
	error,
}: {
	file: File | null;
	onFile: (file: File | null) => void;
	error: string | undefined;
}) {
	return (
		<label className="flex flex-col gap-2">
			<span className="font-medium">File, up to 20 MB</span>
			<input
				type="file"
				className="text-sm"
				onChange={(event) => {
					const chosen = event.target.files?.[0] ?? null;
					if (chosen && chosen.size > MAX_FILE) {
						event.target.value = "";
						onFile(null);
						toasts.add({ title: "That file is over 20 MB", variant: "error" });
					} else onFile(chosen);
				}}
			/>
			{file && <span className="sr-only">{file.name} chosen</span>}
			{error && <span className="text-sm text-kumo-danger">{error}</span>}
		</label>
	);
}
