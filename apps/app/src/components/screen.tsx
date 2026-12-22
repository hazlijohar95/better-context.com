import { SkeletonLine } from "@cloudflare/kumo/components/loader";
import { Sidebar } from "@cloudflare/kumo/components/sidebar";
import type { ReactNode } from "react";

/** The bar at the top of every screen: where you are, and what you can do. */
export function TopBar({
	children,
	actions,
}: {
	children: ReactNode;
	actions?: ReactNode;
}) {
	return (
		<header className="flex h-12 pointer-coarse:h-14 shrink-0 items-center gap-2 border-b border-kumo-hairline bg-kumo-base pr-3 pl-2">
			<Sidebar.Trigger aria-label="Show or hide the sidebar" />
			<div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
			{actions && (
				<div className="flex shrink-0 items-center gap-2">{actions}</div>
			)}
		</header>
	);
}

export function ScreenTitle({ children }: { children: ReactNode }) {
	return <h1 className="truncate text-base font-semibold">{children}</h1>;
}

/** A screen's content when it is one thing that scrolls. */
export function Page({ children }: { children: ReactNode }) {
	return (
		<div
			className="min-h-0 flex-1 overflow-y-auto"
			data-scroll-restoration-id="page"
		>
			{children}
		</div>
	);
}

/**
 * Work on the left, what we know about it on the right. Each side scrolls on
 * its own. Without room for both, they stack and scroll together, or only the
 * side in `shown` is there.
 */
export function Split({
	children,
	panel,
	shown,
}: {
	children: ReactNode;
	panel: ReactNode;
	shown?: "work" | "panel";
}) {
	return (
		<div className="flex min-h-0 flex-1 flex-col overflow-y-auto @4xl:flex-row @4xl:overflow-hidden">
			<div
				data-pane
				className={`@4xl:min-w-0 @4xl:flex-1 @4xl:overflow-y-auto ${shown === "panel" ? "hidden @4xl:block" : ""}`}
				data-scroll-restoration-id="work"
			>
				{children}
			</div>
			<div className={shown === "work" ? "hidden @4xl:contents" : "contents"}>
				{panel}
			</div>
		</div>
	);
}

export function Panel({
	title,
	status,
	roomy = false,
	children,
}: {
	title: string;
	status?: ReactNode;
	/** Wider, and with a heading of its own instead of the strip. */
	roomy?: boolean;
	children: ReactNode;
}) {
	return (
		<section
			aria-label={title}
			className={`flex flex-col border-kumo-hairline bg-kumo-base @4xl:min-h-0 @4xl:shrink-0 @4xl:border-l ${roomy ? "@4xl:w-[25rem] @6xl:w-[30rem]" : "border-t @4xl:w-96 @4xl:border-t-0 @6xl:w-[26rem]"}`}
		>
			{!roomy && (
				<header className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-kumo-hairline px-4 text-sm">
					<h2 className="font-medium">{title}</h2>
					{status}
				</header>
			)}
			<div
				data-pane
				className="relative @4xl:min-h-0 @4xl:flex-1 @4xl:overflow-y-auto"
			>
				{children}
			</div>
		</section>
	);
}

/** The pane around an element, if it scrolls on its own; see `Split`. */
export function ownPane(element: Element | null | undefined) {
	const pane = element?.closest<HTMLElement>("[data-pane]");
	return pane && getComputedStyle(pane).overflowY === "auto" ? pane : null;
}

/** Holds the shape of a text while it loads. */
export function LoadingText({ label }: { label: string }) {
	return (
		<div
			role="status"
			aria-label={label}
			className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-6"
		>
			{["a", "b", "c", "d", "e", "f"].map((line) => (
				<SkeletonLine key={line} minWidth={55} maxWidth={100} />
			))}
		</div>
	);
}

/** Whether this person asked their device for less motion. */
export const wantsStill = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How to scroll something into view for someone who may not want motion. */
export const glide = (): ScrollBehavior => (wantsStill() ? "auto" : "smooth");
