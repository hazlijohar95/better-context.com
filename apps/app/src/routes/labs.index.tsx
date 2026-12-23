import { api } from "@better-context/backend/api";
import { isOpen } from "@better-context/backend/lib/labs/most";
import { GROUPS } from "@better-context/backend/lib/labs/pages";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAction, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { AskBox } from "../components/labs/ask-box";
import { LabCredits } from "../components/labs/credits";
import { Shelf } from "../components/labs/shelf";
import { Waiting } from "../components/owner-only";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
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
				<div className="draft-glow flex min-h-full flex-col items-center gap-8 px-4 pt-12 pb-16 @3xl:pt-20">
					<h2 className="text-center text-4xl font-semibold tracking-tight text-balance @3xl:text-5xl @3xl:tracking-[-0.035em]">
						What are you curious about?
					</h2>
					<AskBox raw={find} setRaw={setFind} />
					<div className="draft-settles flex w-full max-w-5xl flex-col gap-10 pt-6">
						{groups.map((group) => (
							<Shelf key={group.title} {...group} />
						))}
					</div>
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
