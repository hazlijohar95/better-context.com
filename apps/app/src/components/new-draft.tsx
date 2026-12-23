import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { FREE_CLAIMS } from "@better-context/backend/lib/plan";
import { CaretRightIcon } from "@phosphor-icons/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { Component, lazy, type ReactNode, Suspense, useState } from "react";
import { useAccess } from "../lib/access";
import { attempt, explain, failedWith, toasts } from "../lib/act";
import { MISQUOTE } from "../lib/example";
import { useUnsentDraft } from "../lib/unsent-draft";
import { AddBox } from "./add-box";
import { LOOKS } from "./claim-row";
import { PageTitle } from "./page-title";
import { Page, ScreenTitle, TopBar } from "./screen";

/** Most visits to this screen and the drafts list never open it. */
const openReading = () => import("./live-reading");
const LiveReading = lazy(async () => ({
	default: (await openReading()).LiveReading,
}));

/** Where every draft starts: one question and one box. */
export function NewDraft({
	first = false,
	reading,
}: {
	/** For someone without any drafts, who may not know what a check gives them. */
	first?: boolean;
	/** The draft that is being checked over this screen. */
	reading?: { scriptId: Id<"scripts">; starts: boolean } | undefined;
}) {
	const { free } = useAccess();
	const [draft, setDraft, sent, closed] = useUnsentDraft();
	const [form, setForm] = useState<HTMLFormElement | null>(null);
	// Leaving a reading for an empty new draft stays on this screen, so the box
	// would still hold the draft that was just checked.
	const [readingId, setReadingId] = useState(reading?.scriptId);
	if (readingId !== reading?.scriptId) {
		setReadingId(reading?.scriptId);
		if (!reading) closed();
	}
	const create = useMutation(api.scripts.create);
	const navigate = useNavigate();

	const check = async () => {
		// Fetched while the draft is being saved, so the sheet opens at once.
		void openReading();
		const scriptId = await attempt(
			"The draft wasn’t saved",
			create({ body: draft.trim() }),
		);
		if (!scriptId) return;
		sent();
		// In the address, so loading the page again or coming back finds it.
		await navigate({
			to: "/scripts/new",
			search: { draft: scriptId, check: 1 },
			replace: true,
		});
	};

	return (
		<DraftStage>
			<AddBox
				ref={setForm}
				check={check}
				raw={draft}
				setRaw={setDraft}
				note={
					free?.scriptId === null
						? `First draft free, up to ${FREE_CLAIMS} claims`
						: undefined
				}
			/>
			{reading && form && (
				<Missing
					key={reading.scriptId}
					leave={() =>
						void navigate({ to: "/scripts/new", search: {}, replace: true })
					}
				>
					<Suspense fallback={null}>
						<LiveReading {...reading} form={form} />
					</Suspense>
				</Missing>
			)}
			{/* Once there is a draft in the box, checking it is all there is to do. */}
			{first && draft.trim() === "" && <SeeExample />}
		</DraftStage>
	);
}

/** A draft in the address that is gone, or was never theirs, leaves the box. */
class Missing extends Component<
	{ children: ReactNode; leave: () => void },
	{ error: unknown }
> {
	state: { error: unknown } = { error: null };

	static getDerivedStateFromError(error: unknown) {
		return { error };
	}

	componentDidCatch(error: unknown) {
		if (!failedWith(error, "not_found")) return;
		toasts.add({ title: "That draft isn’t here", description: explain(error) });
		this.props.leave();
	}

	render() {
		const { error } = this.state;
		if (error === null) return this.props.children;
		if (failedWith(error, "not_found")) return null;
		throw error;
	}
}

/** The question, and light behind whatever answers it. */
export function DraftStage({ children }: { children: ReactNode }) {
	return (
		<>
			<PageTitle>New draft</PageTitle>
			<TopBar>
				<ScreenTitle>New draft</ScreenTitle>
			</TopBar>
			<Page>
				{/* From the top, not centred, so a growing draft only grows down. */}
				<div className="draft-glow flex min-h-full flex-col items-center gap-10 px-4 pt-12 pb-10 @3xl:pt-[14vh]">
					<div className="flex flex-col gap-3 text-center">
						<h2 className="text-4xl font-semibold tracking-tight text-balance @3xl:text-5xl @3xl:tracking-[-0.035em]">
							What are you about to post?
						</h2>
						<p className="text-lg text-kumo-subtle @3xl:text-xl">
							We check its facts, quotes and links.
						</p>
					</div>
					<div className="draft-settles flex w-full max-w-2xl flex-col gap-4">
						{children}
					</div>
				</div>
			</Page>
		</>
	);
}

const said = MISQUOTE.quotations[0]?.said ?? "";
const [before = "", after = ""] = MISQUOTE.text.split(said);

/** A line from the example, marked the way a check marks it. */
function SeeExample() {
	const { label, icon, ink } = LOOKS.misquoted;
	return (
		<Link
			to="/example"
			className="group flex flex-col gap-3 rounded-[28px] bg-kumo-base/60 px-6 py-5 transition-colors hover:bg-kumo-base motion-reduce:transition-none"
		>
			<span className="flex items-center justify-between gap-3 text-sm text-kumo-subtle">
				See a finished check
				<CaretRightIcon className="shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
			</span>
			<span className="leading-8 text-pretty">
				{before}
				<span className="claim-misquoted underline decoration-2 underline-offset-4">
					{said}
				</span>
				{after}
			</span>
			<span className={`flex items-center gap-1.5 text-sm font-medium ${ink}`}>
				{icon}
				{label}
			</span>
		</Link>
	);
}
