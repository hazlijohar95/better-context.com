import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { formatDay } from "@better-context/backend/lib/cite";
import { Button } from "@cloudflare/kumo/components/button";
import { Table } from "@cloudflare/kumo/components/table";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { DataTable, LoadingRows, OpenRow } from "../components/data-table";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { Welcome } from "../components/welcome";
import { useCheckBlocked } from "../lib/access";
import { attempt, offerUndo } from "../lib/act";
import { useRemoveScript } from "../lib/optimistic";

export const Route = createFileRoute("/scripts/")({ component: ScriptList });

type Listed = FunctionReturnType<typeof api.scripts.list>[number];

function progress({ check, finished }: Listed): string {
	if (check === "spotting") return "Checking";
	if (check === "failed") return "Didn’t finish";
	if (finished) return "Finished";
	return check ? "Checked" : "Not checked";
}

function ScriptList() {
	const scripts = useQuery(api.scripts.list);
	const remove = useRemoveScript();
	const restore = useMutation(api.scripts.restore);
	const navigate = useNavigate();

	const removeOne = async (scriptId: Id<"scripts">) => {
		const done = await attempt(
			"The draft wasn’t removed",
			remove({ scriptId }),
		);
		if (done === undefined) return;
		offerUndo("Draft removed", () => {
			void attempt("The draft wasn’t restored", restore({ scriptId }));
		});
	};

	if (scripts?.length === 0) return <Welcome />;
	return (
		<>
			<PageTitle>Drafts</PageTitle>
			<TopBar actions={<NewScript />}>
				<ScreenTitle>Drafts</ScreenTitle>
			</TopBar>
			<Page>
				{scripts === undefined ? (
					<LoadingRows label="Loading your drafts" />
				) : (
					<DataTable
						head={
							<>
								<Table.Head>Draft</Table.Head>
								<Table.Head className="hidden @3xl:table-cell">
									Opening
								</Table.Head>
								<Table.Head className="w-32">Check</Table.Head>
								<Table.Head className="hidden w-32 @xl:table-cell">
									Changed
								</Table.Head>
								<Table.Head className="w-14">
									<span className="sr-only">Actions</span>
								</Table.Head>
							</>
						}
					>
						{scripts.map((script) => (
							<OpenRow
								key={script._id}
								open={() =>
									navigate({
										to: "/scripts/$scriptId",
										params: { scriptId: script._id },
									})
								}
							>
								<Table.Cell>
									<Link
										to="/scripts/$scriptId"
										params={{ scriptId: script._id }}
										className="block truncate hover:underline"
									>
										{script.title}
									</Link>
								</Table.Cell>
								<Table.Cell className="hidden truncate text-kumo-subtle @3xl:table-cell">
									{script.opening}
								</Table.Cell>
								<Table.Cell
									className={`truncate ${script.checked ? "" : "text-kumo-subtle"}`}
								>
									{progress(script)}
								</Table.Cell>
								<Table.Cell className="hidden truncate text-kumo-subtle @xl:table-cell">
									{formatDay(script.updatedAt)}
								</Table.Cell>
								<Table.Cell>
									<Button
										variant="ghost"
										size="sm"
										shape="square"
										icon={TrashIcon}
										aria-label={`Remove ${script.title}`}
										onClick={() => removeOne(script._id)}
									/>
								</Table.Cell>
							</OpenRow>
						))}
					</DataTable>
				)}
			</Page>
		</>
	);
}

function NewScript() {
	const create = useMutation(api.scripts.create);
	const blocked = useCheckBlocked();
	const navigate = useNavigate();
	const [busy, setBusy] = useState(false);
	return (
		<Button
			size="sm"
			variant="primary"
			icon={PlusIcon}
			loading={busy}
			disabled={blocked !== null}
			title={blocked ?? undefined}
			onClick={async () => {
				setBusy(true);
				const scriptId = await attempt(
					"The draft wasn’t created",
					create({ body: "" }),
				);
				setBusy(false);
				if (scriptId) {
					await navigate({ to: "/scripts/$scriptId", params: { scriptId } });
				}
			}}
		>
			New draft
		</Button>
	);
}
