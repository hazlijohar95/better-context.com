import { api } from "@better-context/backend/api";
import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { isOpen } from "@better-context/backend/lib/labs/most";
import { GROUPS } from "@better-context/backend/lib/labs/pages";
import { Input } from "@cloudflare/kumo/components/input";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAction, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { LabCredits } from "../components/labs/credits";
import { Waiting } from "../components/owner-only";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { Section } from "../components/section";
import { priceOf } from "../lib/labs/price";
import { at } from "../lib/labs/read";

export const Route = createFileRoute("/labs/")({
	component: Labs,
});

function Labs() {
	const user = useQuery(api.users.current);
	const owner = user?.owner === true;
	const [find, setFind] = useState("");
	if (!user) return <Waiting />;
	const words = find.toLowerCase().split(/\s+/).filter(Boolean);
	const groups = GROUPS.map(({ title, pages }) => ({
		title,
		// Pages about one thing open from the list that thing is in.
		pages: pages.filter(({ from, title: name, about, endpoint }) => {
			const text = `${name} ${about}`.toLowerCase();
			return (
				!from &&
				(owner || isOpen(endpoint)) &&
				words.every((word) => text.includes(word))
			);
		}),
	})).filter(({ pages }) => pages.length > 0);
	return (
		<>
			<PageTitle>Labs</PageTitle>
			<TopBar actions={owner ? <Balance /> : <LabCredits />}>
				<ScreenTitle>Labs</ScreenTitle>
			</TopBar>
			<Page>
				<div className="max-w-5xl px-6">
					<div className="flex flex-col gap-4 pt-6">
						<p className="max-w-2xl text-pretty text-kumo-subtle">
							{owner
								? "Everything Context.dev can do, on Better Context’s own key and credits. Customers see the tools that read and look things up, with a limit each."
								: "Read any page or file, search the web, and look up companies and people. Each one says what it costs before you run it."}
						</p>
						<Input
							type="search"
							aria-label="Find something in Labs"
							placeholder="Find: screenshot, people, news…"
							className="w-full max-w-sm"
							value={find}
							onValueChange={setFind}
						/>
					</div>
					{groups.length === 0 && (
						<p className="py-6 text-kumo-subtle" role="status">
							Nothing in Labs fits “{find}”.
						</p>
					)}
					{groups.map(({ title, pages }) => (
						<Section key={title} title={title}>
							<ul className="w-full divide-y divide-kumo-hairline">
								{pages.map((page) => (
									<li key={page.slug} className="first:-mt-2">
										<Link
											to="/labs/$page"
											params={{ page: page.slug }}
											className="flex items-baseline justify-between gap-6 px-2 py-2 hover:bg-kumo-tint"
										>
											<span className="min-w-0">
												<span className="block font-medium">{page.title}</span>
												<span className="block text-sm text-pretty text-kumo-subtle">
													{page.about}
												</span>
											</span>
											<span className="shrink-0 text-right text-sm text-kumo-subtle max-sm:hidden">
												{priceOf(ENDPOINTS[page.endpoint])}
											</span>
										</Link>
									</li>
								))}
							</ul>
						</Section>
					))}
				</div>
			</Page>
		</>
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
