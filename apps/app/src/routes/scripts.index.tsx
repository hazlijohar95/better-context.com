import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { LoadingSheets, NewSheet, SHEETS, Sheet } from "../components/sheets";
import { Welcome } from "../components/welcome";
import { attempt, offerUndo } from "../lib/act";
import { useRemoveScript } from "../lib/optimistic";

export const Route = createFileRoute("/scripts/")({ component: ScriptList });

function ScriptList() {
	const scripts = useQuery(api.scripts.list);
	const remove = useRemoveScript();
	const restore = useMutation(api.scripts.restore);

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
			<TopBar>
				<ScreenTitle>Drafts</ScreenTitle>
			</TopBar>
			<Page>
				<div className="draft-glow flex min-h-full flex-col items-center gap-10 px-4 pt-12 pb-16 @3xl:pt-20">
					<h2 className="text-center text-4xl font-semibold tracking-tight text-balance @3xl:text-5xl @3xl:tracking-[-0.035em]">
						Pick up where you left off
					</h2>
					{scripts === undefined ? (
						<LoadingSheets label="Loading your drafts" />
					) : (
						<ul className={`draft-settles ${SHEETS}`}>
							<li>
								<NewSheet />
							</li>
							{scripts.map((script) => (
								<li key={script._id}>
									<Sheet script={script} remove={() => removeOne(script._id)} />
								</li>
							))}
						</ul>
					)}
				</div>
			</Page>
		</>
	);
}
