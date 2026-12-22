import { api } from "@better-context/backend/api";
import { FREE_CLAIMS, PRICE } from "@better-context/backend/lib/plan";
import { CaretRightIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useState } from "react";
import featureTour from "wobli/icons/feature-tour";
import noteTaking from "wobli/icons/note-taking";
import { useAccess } from "../lib/access";
import { AddBox } from "./add-box";
import { PageTitle } from "./page-title";
import { Picture } from "./picture";
import { Page, ScreenTitle, TopBar } from "./screen";

/** What someone new gets instead of empty lists: the one thing to do first. */
export function Welcome() {
	const { state, free } = useAccess();
	const user = useQuery(api.users.current);
	const [draft, setDraft] = useState("");
	const freeCheck = free?.scriptId === null;
	/** Otherwise the notice above says why, and offers to subscribe. */
	const canStart = state === "active" || freeCheck;
	const name = user?.name?.split(" ")[0];
	return (
		<>
			<PageTitle>{canStart ? "New draft" : "Drafts"}</PageTitle>
			<TopBar>
				<ScreenTitle>{canStart ? "New draft" : "Drafts"}</ScreenTitle>
			</TopBar>
			<Page>
				<div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12 @3xl:py-20">
					<div className="flex flex-col gap-2">
						<Picture icon={noteTaking} />
						<h2 className="text-2xl font-semibold tracking-tight text-balance">
							{canStart
								? `${name ? `${name}, what` : "What"} are you about to post?`
								: "No drafts here"}
						</h2>
						<p className="text-pretty text-kumo-subtle">
							{canStart
								? "Paste it with its links. We open them, compare your quotes word for word and look for a source behind each fact."
								: "Subscribe to check a new one, or try things out on the example."}
						</p>
					</div>
					{canStart && <AddBox first raw={draft} setRaw={setDraft} />}
					{freeCheck && (
						<p className="text-sm text-kumo-subtle">
							Your first draft is free, up to {FREE_CLAIMS} claims, with no
							card. You can fix it and check it again. After that it’s {PRICE}.
						</p>
					)}
					{/* Once there is a draft in the box, checking it is all there is to do. */}
					{draft.trim() === "" && <SeeExample free={freeCheck} />}
				</div>
			</Page>
		</>
	);
}

function SeeExample({ free }: { free: boolean }) {
	return (
		<Link
			to="/example"
			className="group flex min-h-11 items-center gap-4 rounded-lg p-4 ring ring-kumo-hairline hover:bg-kumo-tint"
		>
			<Picture icon={featureTour} size={72} />
			<span className="flex min-w-0 flex-1 flex-col gap-1">
				<span className="font-medium">Look at a finished check</span>
				<span className="text-sm text-pretty text-kumo-subtle">
					A short post with a{" "}
					<span className="claim-misquoted underline decoration-2 underline-offset-4">
						wrong quote
					</span>{" "}
					and a{" "}
					<span className="claim-needs_context underline decoration-2 underline-offset-4">
						misleading number
					</span>
					, for you to put right.{free && " It doesn’t use your free check."}
				</span>
			</span>
			<CaretRightIcon className="shrink-0 text-kumo-subtle transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
		</Link>
	);
}
