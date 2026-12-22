import type { ReactNode } from "react";

/** The page before the app: signing in and subscribing. */
export function FrontDoor({
	title,
	lede,
	children,
}: {
	title: string;
	lede: string;
	children: ReactNode;
}) {
	return (
		<main className="grid min-h-dvh place-items-center bg-kumo-canvas p-6">
			<div className="flex w-full max-w-sm flex-col gap-8">
				<div className="flex flex-col gap-3">
					<p className="text-sm font-semibold">
						<span className="marker px-0.5">Better Context</span>
					</p>
					<h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">
						{title}
					</h1>
					<p className="text-base leading-relaxed text-kumo-subtle">{lede}</p>
				</div>
				<div className="flex flex-col gap-4">{children}</div>
			</div>
		</main>
	);
}
