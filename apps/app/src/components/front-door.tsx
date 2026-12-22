import { Wordmark } from "@better-context/brand/logo";
import { lazy, type ReactNode, Suspense } from "react";

// Drawn with WebGL, which nobody who is signed in needs to download.
const Backdrop = lazy(async () => ({
	default: (await import("./backdrop")).Backdrop,
}));
const QuoteMark = lazy(async () => ({
	default: (await import("./backdrop")).QuoteMark,
}));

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
				className="relative isolate flex flex-col items-center justify-center overflow-hidden bg-marker px-4 py-28 sm:py-40 lg:px-10"
			>
				<Suspense fallback={null}>
					<Backdrop />
				</Suspense>
				<div className="relative w-full max-w-md">
					<Suspense fallback={null}>
						<QuoteMark className="-top-20 -left-2 rotate-180 sm:-top-32 sm:-left-20" />
						<QuoteMark className="-right-2 -bottom-20 sm:-right-20 sm:-bottom-32" />
					</Suspense>
					<div className="relative">{inside}</div>
				</div>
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
