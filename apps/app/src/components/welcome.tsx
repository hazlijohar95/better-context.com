import { Link } from "@tanstack/react-router";
import noteTaking from "wobli/icons/note-taking";
import { useCanStart } from "../lib/access";
import { NewDraft } from "./new-draft";
import { PageTitle } from "./page-title";
import { Picture } from "./picture";
import { Page, ScreenTitle, TopBar } from "./screen";

/** What someone gets instead of an empty list: the one thing to do first. */
export function Welcome() {
	if (useCanStart()) return <NewDraft first />;
	// The notice above says why, and offers to subscribe.
	return (
		<>
			<PageTitle>Drafts</PageTitle>
			<TopBar>
				<ScreenTitle>Drafts</ScreenTitle>
			</TopBar>
			<Page>
				<div className="mx-auto flex max-w-2xl flex-col gap-2 px-4 py-12 @3xl:py-20">
					<Picture icon={noteTaking} />
					<h2 className="text-2xl font-semibold tracking-tight">
						No drafts here
					</h2>
					<p className="text-pretty text-kumo-subtle">
						Subscribe to check a new one, or{" "}
						<Link to="/example" className="text-kumo-link underline">
							try things out on the example
						</Link>
						.
					</p>
				</div>
			</Page>
		</>
	);
}
