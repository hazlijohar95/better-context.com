import { api } from "@better-context/backend/api";
import { type LabPage, PAGES } from "@better-context/backend/lib/labs/pages";
import type {
	Endpoint,
	Json,
	JsonObject,
} from "@better-context/backend/lib/labs/spec";
import { buttonVariants } from "@cloudflare/kumo/components/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { LabCredits } from "../components/labs/credits";
import { Lab } from "../components/labs/lab";
import { NotHere } from "../components/not-here";
import { Waiting } from "../components/owner-only";
import { PageTitle } from "../components/page-title";
import { LoadingText, ScreenTitle, TopBar } from "../components/screen";
import { attempt } from "../lib/act";
import { draftOf } from "../lib/labs/draft";
import { endpointFor } from "../lib/labs/price";
import { visitOf } from "../lib/labs/visits";

export const Route = createFileRoute("/labs/$page")({
	validateSearch: z.object({
		/** Inputs that another result already answered. */
		given: z.record(z.string(), z.string()).optional().catch(undefined),
		/** An answer in their history to open it with. */
		run: z.string().optional().catch(undefined),
	}),
	component: OnePage,
});

function OnePage() {
	const { page: slug } = Route.useParams();
	const { given, run } = Route.useSearch();
	const user = useQuery(api.users.current);
	const owner = user?.owner === true;
	const page = PAGES.find((one) => one.slug === slug);
	const endpoint = useMemo(
		() => (page ? endpointFor(page, owner) : null),
		[page, owner],
	);
	if (!user) return <Waiting />;
	if (!page || !endpoint) return <NotHere />;
	const parent = PAGES.find((one) => one.slug === page.from);
	// Whoever signs in next in this tab doesn’t get these answers.
	const visit = `${user._id} ${slug} ${JSON.stringify([given, run])}`;
	const shared = { visit, page, endpoint, owner };
	return (
		<>
			<PageTitle>{page.title}</PageTitle>
			<TopBar
				actions={
					page.make ? (
						<Link
							to="/labs/$page"
							params={{ page: page.make.to }}
							className={buttonVariants({ size: "sm" })}
						>
							{page.make.label}
						</Link>
					) : (
						!owner && <LabCredits />
					)
				}
			>
				<Link to="/labs" className="text-kumo-subtle hover:underline">
					Labs
				</Link>
				<span aria-hidden className="text-kumo-subtle">
					/
				</span>
				{parent && (
					<>
						<Link
							to="/labs/$page"
							params={{ page: parent.slug }}
							className="truncate text-kumo-subtle hover:underline"
						>
							{parent.title}
						</Link>
						<span aria-hidden className="text-kumo-subtle">
							/
						</span>
					</>
				)}
				<ScreenTitle>{page.title}</ScreenTitle>
			</TopBar>
			{run ? (
				<Earlier key={visit} run={run} {...shared} />
			) : (
				<Lab
					key={visit}
					{...shared}
					opening={() => ({
						draft: draftOf(endpoint.input, { ...page.start, ...given }),
					})}
				/>
			)}
		</>
	);
}

/** Opens a page with an answer from their history, as it was left. */
function Earlier({
	run: runId,
	...shared
}: {
	run: string;
	visit: string;
	page: LabPage;
	endpoint: Endpoint;
	owner: boolean;
}) {
	const { visit, endpoint } = shared;
	const run = useQuery(api.labRuns.get, { runId });
	const [value, setValue] = useState<{ is: Json }>();
	const [lost, setLost] = useState(false);
	// Adding to it changes its file, and by then the page has the answer.
	const url = visitOf(visit) || value ? null : run?.url;
	useEffect(() => {
		if (!url) return;
		let here = true;
		const read = async (): Promise<Json> => (await fetch(url)).json();
		void attempt("It didn’t open", read()).then((found) => {
			if (!here) return;
			if (found === undefined) setLost(true);
			else setValue({ is: found });
		});
		return () => {
			here = false;
		};
	}, [url]);
	if (lost || run?.url === null) return <NotHere reload />;
	if (!run || !(value || visitOf(visit))) {
		return <LoadingText label="Opening it" />;
	}
	return (
		<Lab
			{...shared}
			opening={() => {
				const asked: JsonObject = JSON.parse(run.input);
				return {
					draft: draftOf(endpoint.input, asked),
					asked,
					about: run.about,
					runId: run._id,
					answer: value ? { ok: true, value: value.is, ms: run.ms } : null,
				};
			}}
		/>
	);
}
