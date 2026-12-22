import type { ReactNode } from "react";

/** The page before the app: signing in and subscribing. */
export function FrontDoor({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) {
	return (
		<main className="grid min-h-dvh place-items-center bg-kumo-canvas p-4">
			<div className="flex w-full max-w-sm flex-col gap-4 rounded-lg bg-kumo-base p-6 ring ring-kumo-hairline">
				<h1 className="text-lg font-semibold">{title}</h1>
				{children}
			</div>
		</main>
	);
}

export function PrivacyLink() {
	return (
		<a
			href="https://better-context.com/privacy"
			target="_blank"
			rel="noreferrer"
			className="text-kumo-link underline"
		>
			Privacy policy
		</a>
	);
}
