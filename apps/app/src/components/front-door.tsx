import { Wordmark } from "@better-context/brand/logo";
import type { ReactNode } from "react";

/** The page before the app: subscribing. */
export function FrontDoor({
	title,
	picture,
	children,
}: {
	title: string;
	picture: ReactNode;
	children: ReactNode;
}) {
	return (
		<main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-kumo-canvas p-4">
			<Wordmark className="h-7" />
			<div className="flex w-full max-w-sm flex-col gap-4 rounded-lg bg-kumo-base p-6 ring ring-kumo-hairline">
				{picture}
				<h1 className="text-lg font-semibold">{title}</h1>
				{children}
			</div>
		</main>
	);
}

/** The same for signing in, beside something from inside. */
export function OpenDoor({
	title,
	picture,
	children,
	inside,
}: {
	title: string;
	picture: ReactNode;
	children: ReactNode;
	/** What they get, for someone who hasn't been in yet. */
	inside: ReactNode;
}) {
	return (
		<main className="grid min-h-dvh bg-kumo-base lg:grid-cols-2">
			<div className="flex flex-col px-6 py-6 lg:px-10">
				<Wordmark className="h-7 self-start" />
				<div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 py-12">
					{picture}
					<h1 className="text-2xl font-semibold tracking-tight text-balance">
						{title}
					</h1>
					{children}
				</div>
			</div>
			<section
				aria-label="An example of what a check finds"
				className="flex flex-col items-center justify-center gap-4 border-kumo-hairline bg-kumo-canvas px-4 py-12 max-lg:border-t lg:border-l lg:px-10"
			>
				<div className="w-full max-w-md rounded-xl bg-kumo-base p-6 shadow-sm ring ring-kumo-hairline sm:p-8">
					{inside}
				</div>
				<p className="text-center text-sm text-kumo-subtle">
					An example draft. The letter it quotes is real.
				</p>
			</section>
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
