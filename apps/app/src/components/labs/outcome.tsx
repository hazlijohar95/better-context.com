import type { LabPage } from "@better-context/backend/lib/labs/pages";
import type { Endpoint, Json } from "@better-context/backend/lib/labs/spec";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import {
	CopyIcon,
	DownloadSimpleIcon,
	WarningIcon,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { copy, download } from "../../lib/act";
import { isObject } from "../../lib/labs/draft";
import { isFree, priceOf } from "../../lib/labs/price";
import {
	ALL,
	barsOf,
	isEmpty,
	listIn,
	outputsOf,
	REST,
	readable,
	viewsOf,
} from "../../lib/labs/read";
import type { Answer } from "../../lib/labs/visits";
import { LoadingText } from "../screen";
import { NextLinks, Output, Value } from "./value";

/** What came back: a tab for each output, and all of it as JSON. */
export function Outcome({
	page,
	endpoint,
	answer,
	owner,
	more,
	loadingMore,
}: {
	page: LabPage;
	endpoint: Endpoint;
	answer: Answer;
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
					<Button
						size="sm"
						icon={DownloadSimpleIcon}
						onClick={() =>
							download(
								`${page.slug}.json`,
								new Blob([json], { type: "application/json" }),
							)
						}
					>
						Download
					</Button>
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
							<Value
								value={list[1]}
								trail={list[0]}
								each={page.each}
								columns={page.columns}
							/>
						))}
					{!isEmpty(about) && <Value value={about} />}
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
