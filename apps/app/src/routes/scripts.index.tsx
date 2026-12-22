import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { Button } from "@cloudflare/kumo/components/button";
import { Empty } from "@cloudflare/kumo/components/empty";
import { Loader } from "@cloudflare/kumo/components/loader";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { PageTitle } from "../components/page-title";
import { NEEDS_PLAN, useCanWork } from "../lib/access";
import { attempt, offerUndo } from "../lib/act";

export const Route = createFileRoute("/scripts/")({ component: ScriptList });

function ScriptList() {
	const scripts = useQuery(api.scripts.list);
	const remove = useMutation(api.scripts.remove).withOptimisticUpdate(
		(store, { scriptId }) => {
			const now = store.getQuery(api.scripts.list);
			store.setQuery(
				api.scripts.list,
				{},
				now?.filter((script) => script._id !== scriptId),
			);
		},
	);
	const restore = useMutation(api.scripts.restore);

	if (scripts === undefined) {
		return (
			<div className="grid place-items-center py-24">
				<Loader aria-label="Loading your scripts" />
			</div>
		);
	}
	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-6">
			<PageTitle>Scripts</PageTitle>
			<div className="flex items-center justify-between">
				<h1 className="text-lg font-semibold">Scripts</h1>
				{scripts.length > 0 && <NewScript />}
			</div>
			{scripts.length === 0 ? (
				<Empty
					title="No scripts yet"
					description="Paste one and every factual claim in it gets a source, or a warning."
					contents={<NewScript />}
				/>
			) : (
				<ul className="flex flex-col gap-2">
					{scripts.map((script) => (
						<li
							key={script._id}
							className="group relative flex items-center gap-3 rounded-lg bg-kumo-base p-4 ring ring-kumo-hairline hover:bg-kumo-tint"
						>
							<div className="flex min-w-0 flex-1 flex-col gap-1">
								<Link
									to="/scripts/$scriptId"
									params={{ scriptId: script._id }}
									className="truncate font-medium after:absolute after:inset-0"
								>
									{script.title}
								</Link>
								<p className="truncate text-sm text-kumo-subtle">
									{formatDay(script.updatedAt)}
									{script.opening && ` · ${script.opening}`}
								</p>
							</div>
							<Button
								variant="ghost"
								size="sm"
								shape="square"
								className="relative"
								icon={TrashIcon}
								aria-label={`Remove ${script.title}`}
								onClick={async () => {
									const scriptId = script._id;
									const done = await attempt(
										"The script wasn’t removed",
										remove({ scriptId }),
									);
									if (done === undefined) return;
									offerUndo("Script removed", () => {
										void attempt(
											"The script wasn’t restored",
											restore({ scriptId }),
										);
									});
								}}
							/>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

function NewScript() {
	const create = useMutation(api.scripts.create);
	const canWork = useCanWork();
	const navigate = useNavigate();
	const [busy, setBusy] = useState(false);
	return (
		<Button
			variant="primary"
			icon={PlusIcon}
			loading={busy}
			disabled={!canWork}
			title={canWork ? undefined : NEEDS_PLAN}
			onClick={async () => {
				setBusy(true);
				const scriptId = await attempt(
					"The script wasn’t created",
					create({ body: "" }),
				);
				setBusy(false);
				if (scriptId) {
					await navigate({ to: "/scripts/$scriptId", params: { scriptId } });
				}
			}}
		>
			New script
		</Button>
	);
}
