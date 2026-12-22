import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import {
	GROUPS,
	type LabPage,
	PAGES,
} from "@better-context/backend/lib/labs/pages";
import { Input } from "@cloudflare/kumo/components/input";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAction, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { LabCredits } from "../components/labs/credits";
import { useLatestRuns } from "../components/labs/runs";
import { Waiting } from "../components/owner-only";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { iconOf } from "../lib/labs/icons";
import { endpointFor, priceOf } from "../lib/labs/price";
import { at } from "../lib/labs/read";

export const Route = createFileRoute("/labs/")({
	validateSearch: z.object({
		view: z.literal("account").optional().catch(undefined),
	}),
	component: Labs,
});

const VIEWS = [
	{ value: "tools", label: "Tools" },
	{ value: "account", label: "Our account" },
];

function Labs() {
	const user = useQuery(api.users.current);
	const owner = user?.owner === true;
	const { view = "tools" } = Route.useSearch();
	const navigate = Route.useNavigate();
	const [find, setFind] = useState("");
	if (!user) return <Waiting />;
	const words = find.toLowerCase().split(/\s+/).filter(Boolean);
	const groups = GROUPS.filter(
		// Looking for something looks everywhere.
		({ ours = false }) => words.length > 0 || ours === (view === "account"),
	)
		.map(({ title, pages }) => ({
			title,
			// Pages about one thing open from the list that thing is in.
			pages: pages.filter((page) => {
				const text = `${page.title} ${page.about}`.toLowerCase();
				return (
					!page.from &&
					endpointFor(page, owner) &&
					words.every((word) => text.includes(word))
				);
			}),
		}))
		.filter(({ pages }) => pages.length > 0);
	return (
		<>
			<PageTitle>Labs</PageTitle>
			<TopBar actions={owner ? <Balance /> : <LabCredits />}>
				<ScreenTitle>Labs</ScreenTitle>
			</TopBar>
			<Page>
				<div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Input
							type="search"
							aria-label="Find something in Labs"
							placeholder="Find: screenshot, people, news…"
							className="w-full max-w-sm"
							value={find}
							onValueChange={setFind}
						/>
						{owner && (
							<Tabs
								className="w-fit"
								size="sm"
								tabs={VIEWS}
								value={view}
								onValueChange={(next) =>
									navigate({
										search: next === "account" ? { view: next } : {},
										replace: true,
									})
								}
							/>
						)}
					</div>
					{words.length === 0 && view === "tools" && <Recent />}
					{groups.length === 0 && (
						<p className="text-kumo-subtle" role="status">
							Nothing in Labs fits “{find}”.
						</p>
					)}
					{groups.map(({ title, pages }) => (
						<section key={title} className="flex flex-col gap-3">
							<h2 className="font-medium">{title}</h2>
							<ul className="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-3">
								{pages.map((page) => (
									<li key={page.slug}>
										<Tool page={page} owner={owner} />
									</li>
								))}
							</ul>
						</section>
					))}
				</div>
			</Page>
		</>
	);
}

function Tool({ page, owner }: { page: LabPage; owner: boolean }) {
	const Icon = iconOf(page.slug);
	return (
		<Link
			to="/labs/$page"
			params={{ page: page.slug }}
			className="flex h-full gap-3 rounded-lg p-3 ring ring-kumo-hairline hover:bg-kumo-tint"
		>
			{Icon && (
				<Icon
					aria-hidden
					size={20}
					className="mt-0.5 shrink-0 text-kumo-subtle"
				/>
			)}
			<span className="flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="font-medium">{page.title}</span>
				<span className="text-sm text-pretty text-kumo-subtle">
					{page.about}
				</span>
				<span className="mt-auto pt-1 text-sm text-kumo-subtle">
					{priceOf(endpointFor(page, owner))}
				</span>
			</span>
		</Link>
	);
}

/** The last few answers, one click away. Opening one costs nothing. */
function Recent() {
	const runs = useLatestRuns(4);
	if (runs.length === 0) return null;
	return (
		<section className="flex flex-col gap-3">
			<div className="flex items-baseline justify-between gap-3">
				<h2 className="font-medium">Recent</h2>
				<Link to="/labs/history" className="text-sm text-kumo-link underline">
					All of your history
				</Link>
			</div>
			<ul className="divide-y divide-kumo-hairline overflow-hidden rounded-lg ring ring-kumo-hairline">
				{runs.map(({ _id, _creationTime, page, about }) => {
					const Icon = iconOf(page);
					const title = PAGES.find(({ slug }) => slug === page)?.title ?? page;
					return (
						<li key={_id}>
							<Link
								to="/labs/$page"
								params={{ page }}
								search={{ run: _id }}
								className="flex items-center gap-3 px-3 py-2 hover:bg-kumo-tint"
							>
								{Icon && (
									<Icon aria-hidden className="shrink-0 text-kumo-subtle" />
								)}
								<span className="min-w-0 flex-1 truncate">
									{about || title}
								</span>
								<span className="shrink-0 text-sm text-kumo-subtle max-sm:hidden">
									{title}
								</span>
								<span className="w-24 shrink-0 text-right text-sm text-kumo-subtle">
									{formatDay(_creationTime)}
								</span>
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

/** What is left to spend. Asking is free, and without an answer it isn't shown. */
function Balance() {
	const call = useAction(api.labs.call);
	const [left, setLeft] = useState<number | null>(null);
	useEffect(() => {
		let here = true;
		call({ endpoint: "GET /org/usage", input: "{}" })
			.then((answer) => {
				if (!here || !answer.ok || !answer.json) return;
				const credits = at(JSON.parse(answer.json), "credits_remaining");
				if (typeof credits === "number") setLeft(credits);
			})
			.catch(console.error);
		return () => {
			here = false;
		};
	}, [call]);
	return (
		left !== null && (
			<Link
				to="/labs/$page"
				params={{ page: "usage" }}
				className="text-sm text-kumo-subtle tabular-nums hover:underline"
			>
				{left.toLocaleString("en")} credits left
			</Link>
		)
	);
}
