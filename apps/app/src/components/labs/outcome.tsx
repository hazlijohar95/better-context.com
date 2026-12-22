import { isObject, listIn } from "@better-context/backend/lib/labs/answer";
import type { LabPage } from "@better-context/backend/lib/labs/pages";
import type {
	Endpoint,
	Json,
	JsonObject,
} from "@better-context/backend/lib/labs/spec";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import {
	CopyIcon,
	DownloadSimpleIcon,
	WarningIcon,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { copy, download, fileName } from "../../lib/act";
import { csvOf, rowsIn } from "../../lib/labs/csv";
import { isFree, priceOf } from "../../lib/labs/price";
import {
	ALL,
	barsOf,
	isEmpty,
	outputsOf,
	REST,
	readable,
	textIn,
	viewsOf,
} from "../../lib/labs/read";
import type { Answer } from "../../lib/labs/visits";
import { LoadingText } from "../screen";
import { SaveFile, SavePage, SavesProvider } from "./save";
import { NextLinks, Output, Value } from "./value";

/** What came back: a tab for each output, and all of it as JSON. */
export function Outcome({
	page,
	endpoint,
	answer,
	asked,
	about: subject,
	owner,
	more,
	loadingMore,
}: {
	page: LabPage;
	endpoint: Endpoint;
	answer: Answer;
	asked: JsonObject;
	/** What it was asked about, to call a file after. */
	about: string;
	/** Can look the request up in our logs. */
	owner: boolean;
	/** Asks for the rest, when there is more. */
	more: (() => void) | undefined;
	loadingMore: boolean;
}) {
	const [chosen, setChosen] = useState("");
	if (!answer.ok) return <Refusal answer={answer} />;
	const all = isObject(answer.value) ? answer.value : { result: answer.value };
	const { key_metadata: key, request_id: requestId, ...result } = all;
	const { outputs, rest } = outputsOf(result);
	const about = readable(rest);
	const list = listIn(result);
	if (list) delete about[list[0]];
	const count = list && !barsOf(list[1], "credits_used") ? list[1].length : 0;
	const json = JSON.stringify(answer.value, null, 2);
	const text = textIn(result);
	const tabs = viewsOf(outputs);
	// Asking again with other outputs can take the chosen one away.
	const view = tabs.some(({ value }) => value === chosen)
		? chosen
		: (tabs[0]?.value ?? REST);
	const output = outputs.find(({ name }) => view === `output ${name}`);
	return (
		<div className="flex flex-col gap-4 p-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p role="status" className="text-sm text-kumo-subtle tabular-nums">
					{[
						count > 0 &&
							`${count.toLocaleString("en")} ${count === 1 ? "result" : "results"}${more ? " so far" : ""}`,
						...spent(key),
						`${(answer.ms / 1000).toFixed(1)} s`,
					]
						.filter(Boolean)
						.join(" · ")}
					{owner && typeof requestId === "string" && page.slug !== "log" && (
						<>
							{" · "}
							<Link
								to="/labs/$page"
								params={{ page: "log" }}
								search={{ given: { request_id: requestId } }}
								className="underline"
							>
								See the request
							</Link>
						</>
					)}
				</p>
				<div className="flex items-center gap-2">
					<Button
						size="sm"
						icon={CopyIcon}
						onClick={() => copy(json, "Result copied")}
					>
						Copy
					</Button>
					<Download
						name={`${page.title} ${subject}`}
						value={answer.value}
						json={json}
					/>
					{page.saves === "page" && typeof asked.url === "string" && (
						<SavePage url={asked.url} />
					)}
					{page.saves === "file" && text && (
						<SaveFile name={subject} text={text} />
					)}
				</div>
			</div>
			<div className="-m-1 max-w-full overflow-x-auto p-1">
				<Tabs
					className="w-fit"
					size="sm"
					tabs={tabs}
					value={view}
					onValueChange={setChosen}
				/>
			</div>
			<NextLinks links={page.next ?? []} from={result} />
			{view === ALL ? (
				<Value value={json} trail="JSON" />
			) : output ? (
				<Output key={view} {...output} />
			) : (
				<>
					{list &&
						(isEmpty(list[1]) ? (
							<p className="text-kumo-subtle">Nothing here yet.</p>
						) : (
							<SavesProvider value={page.saves === "found"}>
								<Value
									value={list[1]}
									trail={list[0]}
									each={page.each}
									columns={page.columns}
								/>
							</SavesProvider>
						))}
					{!isEmpty(about) && (
						// The sources of an answer are found pages too.
						<SavesProvider value={page.saves === "found" && !list}>
							<Value value={about} />
						</SavesProvider>
					)}
				</>
			)}
			{more && (
				<div className="flex items-center gap-3">
					<Button loading={loadingMore} onClick={more}>
						Load more
					</Button>
					{!isFree(endpoint) && (
						<span className="text-sm text-kumo-subtle">
							{priceOf(endpoint)}
						</span>
					)}
				</div>
			)}
		</div>
	);
}

/** All of it as JSON, a list for a spreadsheet, or a text to read. */
function Download({
	name,
	value,
	json,
}: {
	name: string;
	value: Json;
	json: string;
}) {
	const rows = rowsIn(value);
	const text = textIn(value);
	const save = (content: string, extension: string, type: string) =>
		download(fileName(name, extension), new Blob([content], { type }));
	const all = () => save(json, "json", "application/json");
	const button = (
		<Button size="sm" icon={DownloadSimpleIcon}>
			Download
		</Button>
	);
	if (!rows && !text) {
		return (
			<Button size="sm" icon={DownloadSimpleIcon} onClick={all}>
				Download
			</Button>
		);
	}
	return (
		<DropdownMenu>
			<DropdownMenu.Trigger render={button} />
			<DropdownMenu.Content>
				{rows && (
					<DropdownMenu.Item
						// Excel reads it as UTF-8 only with this mark in front.
						onClick={() => save(`\uFEFF${csvOf(rows)}`, "csv", "text/csv")}
					>
						Spreadsheet (CSV)
					</DropdownMenu.Item>
				)}
				{text && (
					<DropdownMenu.Item onClick={() => save(text, "md", "text/markdown")}>
						Text (Markdown)
					</DropdownMenu.Item>
				)}
				<DropdownMenu.Item onClick={all}>Everything (JSON)</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu>
	);
}

function Refusal({ answer }: { answer: Extract<Answer, { ok: false }> }) {
	const code = [answer.status, answer.code].filter(Boolean).join(" ");
	return (
		<div role="alert" className="p-4">
			<Banner
				variant="error"
				icon={<WarningIcon weight="fill" />}
				title={
					answer.status === null ? "No answer came back" : "That didn’t work"
				}
				description={
					<span className="whitespace-pre-line">
						{answer.message}
						{code && <span className="mt-1 block text-sm">{code}</span>}
					</span>
				}
			/>
		</div>
	);
}

function spent(key: Json | undefined): string[] {
	if (!isObject(key)) return [];
	const { credits_consumed: used, credits_remaining: left } = key;
	if (typeof used !== "number" || typeof left !== "number") return [];
	return [
		used === 0
			? "Free"
			: `${used.toLocaleString("en")} ${used === 1 ? "credit" : "credits"} used`,
		`${left.toLocaleString("en")} left`,
	];
}

/** Some answers take minutes, so it says how long it has been. */
export function Waiting({ since }: { since: number }) {
	const [now, setNow] = useState(since);
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, []);
	const seconds = Math.max(0, Math.floor((now - since) / 1000));
	return (
		<>
			<LoadingText label="Working on it" />
			{seconds >= 3 && (
				<p className="px-6 text-center text-sm text-kumo-subtle tabular-nums">
					{seconds} seconds. You can leave this page and come back to it.
				</p>
			)}
		</>
	);
}
