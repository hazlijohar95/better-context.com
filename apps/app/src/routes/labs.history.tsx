import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import { LAB_DAYS } from "@better-context/backend/lib/plan";
import { Button } from "@cloudflare/kumo/components/button";
import { Table } from "@cloudflare/kumo/components/table";
import { TrashIcon } from "@phosphor-icons/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { usePaginatedQuery, useQuery } from "convex/react";
import { DataTable, LoadingRows, OpenRow } from "../components/data-table";
import { ClearRuns, useRemoveRun } from "../components/labs/runs";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";

export const Route = createFileRoute("/labs/history")({ component: History });

function History() {
	const runs = usePaginatedQuery(api.labRuns.list, {}, { initialNumItems: 50 });
	const kept = useQuery(api.users.current)?.labHistory;
	const remove = useRemoveRun();
	const navigate = useNavigate();
	const { results, status } = runs;
	return (
		<>
			<PageTitle>Labs history</PageTitle>
			<TopBar actions={results.length > 0 && <ClearRuns />}>
				<Link to="/labs" className="text-kumo-subtle hover:underline">
					Labs
				</Link>
				<span aria-hidden className="text-kumo-subtle">
					/
				</span>
				<ScreenTitle>History</ScreenTitle>
			</TopBar>
			<Page>
				<p className="border-b border-kumo-hairline px-4 py-3 text-sm text-kumo-subtle">
					{kept === false
						? "New answers aren’t kept. "
						: `Answers stay here for ${LAB_DAYS} days, and opening one costs nothing. `}
					<Link to="/settings" hash="labs" className="text-kumo-link underline">
						{kept === false
							? "Turn it on in Settings"
							: "Change it in Settings"}
					</Link>
				</p>
				{status === "LoadingFirstPage" ? (
					<LoadingRows label="Loading your history" />
				) : results.length === 0 ? (
					<p className="p-4 text-kumo-subtle">
						Nothing here yet.{" "}
						<Link to="/labs" className="text-kumo-link underline">
							Pick a tool
						</Link>
					</p>
				) : (
					<DataTable
						head={
							<>
								<Table.Head>What you asked</Table.Head>
								<Table.Head className="hidden w-56 @xl:table-cell">
									Tool
								</Table.Head>
								<Table.Head className="hidden w-24 @3xl:table-cell">
									Credits
								</Table.Head>
								<Table.Head className="w-32">When</Table.Head>
								<Table.Head className="w-14">
									<span className="sr-only">Actions</span>
								</Table.Head>
							</>
						}
					>
						{results.map(({ _id, _creationTime, page, about, credits }) => {
							const title =
								PAGES.find(({ slug }) => slug === page)?.title ?? page;
							const to = {
								to: "/labs/$page",
								params: { page },
								search: { run: _id },
							} as const;
							return (
								<OpenRow key={_id} open={() => navigate(to)}>
									<Table.Cell>
										<Link {...to} className="block truncate hover:underline">
											{about || title}
										</Link>
									</Table.Cell>
									<Table.Cell className="hidden truncate text-kumo-subtle @xl:table-cell">
										{title}
									</Table.Cell>
									<Table.Cell className="hidden text-kumo-subtle tabular-nums @3xl:table-cell">
										{credits?.toLocaleString("en")}
									</Table.Cell>
									<Table.Cell className="truncate text-kumo-subtle">
										{formatDay(_creationTime)}
									</Table.Cell>
									<Table.Cell>
										<Button
											variant="ghost"
											size="sm"
											shape="square"
											icon={TrashIcon}
											aria-label={`Remove ${about || title}`}
											onClick={() => remove(_id)}
										/>
									</Table.Cell>
								</OpenRow>
							);
						})}
					</DataTable>
				)}
				{(status === "CanLoadMore" || status === "LoadingMore") && (
					<div className="p-4">
						<Button
							loading={status === "LoadingMore"}
							onClick={() => runs.loadMore(50)}
						>
							Show more
						</Button>
					</div>
				)}
			</Page>
		</>
	);
}
