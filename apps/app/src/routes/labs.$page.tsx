import { api } from "@better-context/backend/api";
import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { forCustomers, isOpen } from "@better-context/backend/lib/labs/most";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import { buttonVariants } from "@cloudflare/kumo/components/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useMemo } from "react";
import { z } from "zod";
import { Lab } from "../components/labs/lab";
import { NotHere } from "../components/not-here";
import { Waiting } from "../components/owner-only";
import { PageTitle } from "../components/page-title";
import { ScreenTitle, TopBar } from "../components/screen";

export const Route = createFileRoute("/labs/$page")({
	validateSearch: z.object({
		/** Inputs that another result already answered. */
		given: z.record(z.string(), z.string()).optional().catch(undefined),
	}),
	component: LabPage,
});

function LabPage() {
	const { page: slug } = Route.useParams();
	const { given } = Route.useSearch();
	const user = useQuery(api.users.current);
	const owner = user?.owner === true;
	const page = PAGES.find((one) => one.slug === slug);
	const whole = page && ENDPOINTS[page.endpoint];
	const endpoint = useMemo(
		() =>
			whole && !owner ? { ...whole, input: forCustomers(whole.input) } : whole,
		[whole, owner],
	);
	if (!user) return <Waiting />;
	if (!page || !endpoint || !(owner || isOpen(page.endpoint))) {
		return <NotHere />;
	}
	const parent = PAGES.find((one) => one.slug === page.from);
	// Whoever signs in next in this tab doesn’t get these answers.
	const visit = `${user._id} ${slug} ${JSON.stringify(given)}`;
	return (
		<>
			<PageTitle>{page.title}</PageTitle>
			<TopBar
				actions={
					page.make && (
						<Link
							to="/labs/$page"
							params={{ page: page.make.to }}
							className={buttonVariants({ size: "sm" })}
						>
							{page.make.label}
						</Link>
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
			<Lab
				key={visit}
				visit={visit}
				page={page}
				endpoint={endpoint}
				given={given}
				owner={owner}
			/>
		</>
	);
}
