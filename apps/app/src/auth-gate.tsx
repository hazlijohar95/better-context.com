import { api } from "@better-context/backend/api";
import {
	FIRST_MONTH,
	formatPrice,
} from "@better-context/backend/lib/commission";
import type { FailureCode } from "@better-context/backend/lib/functions";
import { FREE_CLAIMS, PRICE } from "@better-context/backend/lib/plan";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	type OauthFlowError,
	useOauth,
	useSignInWithGoogle,
} from "@convex-dev/auth/methods/google/react";
import { useConvexAuth, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Component, type ReactNode, useState } from "react";
import welcomeWave from "wobli/icons/welcome-wave";
import { OpenDoor, PrivacyLink } from "./components/front-door";
import { Picture } from "./components/picture";
import { Specimen } from "./components/specimen";
import { GoogleLogo } from "./google-logo";
import { copy } from "./lib/act";
import { useCameBack, useNeverConnected, useOffline } from "./lib/connection";
import { isInAppBrowser } from "./lib/in-app-browser";
import { currentInvite } from "./lib/invite";

/**
 * Shows the app only to signed-in people. Sign-in happens in place and returns
 * to the current URL, so a link into the app survives it. This only decides what
 * to render: every Convex function must still check the user itself.
 */
export function AuthGate({ children }: { children: ReactNode }) {
	const { isLoading, isAuthenticated } = useConvexAuth();
	if (isLoading) return <Waiting />;
	return isAuthenticated ? <Leaving>{children}</Leaving> : <SignIn />;
}

/**
 * When a session ends, the server refuses the open queries just before the
 * client knows it is signed out. This waits out that moment; `AuthGate` then
 * shows the sign-in page in its place.
 */
class Leaving extends Component<{ children: ReactNode }, { error: unknown }> {
	state: { error: unknown } = { error: null };

	static getDerivedStateFromError(error: unknown) {
		return { error };
	}

	render() {
		const { error } = this.state;
		if (error === null) return this.props.children;
		if (isSignedOut(error)) return <Waiting />;
		throw error;
	}
}

function isSignedOut(error: unknown): boolean {
	if (!(error instanceof ConvexError)) return false;
	const data: unknown = error.data;
	return (
		typeof data === "object" &&
		data !== null &&
		"code" in data &&
		data.code === ("signed_out" satisfies FailureCode)
	);
}

export function Waiting({
	children,
	picture = <Loader aria-label="Loading" />,
}: {
	children?: ReactNode;
	/** Shown instead of the spinner, for a wait that takes a while. */
	picture?: ReactNode;
}) {
	const stuck = useNeverConnected();
	return (
		<main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
			{picture}
			{children}
			{stuck && (
				<div role="status" className="flex flex-col items-center gap-3">
					<p className="max-w-xs text-kumo-subtle">
						We can’t reach Better Context. Check your connection. We’re still
						trying.
					</p>
					<Button size="sm" onClick={() => window.location.reload()}>
						Reload
					</Button>
				</div>
			)}
		</main>
	);
}

function SignIn() {
	const { signIn } = useSignInWithGoogle(api.auth);
	const { flowError } = useOauth();
	const [starting, setStarting] = useState(false);
	const [startFailed, setStartFailed] = useState(false);
	const [code] = useState(currentInvite);
	const invite = useQuery(api.referrals.lookup, code ? { code } : "skip");
	const offline = useOffline();
	const [inApp] = useState(() => isInAppBrowser(navigator.userAgent));
	useCameBack(() => setStarting(false));

	async function start() {
		setStarting(true);
		setStartFailed(false);
		const result = await signIn();
		// On success the browser is already leaving for Google.
		if (result.status === "redirect") return;
		console.error("Google sign-in failed to start", result.userError.cause);
		setStartFailed(true);
		setStarting(false);
	}

	const error = startFailed
		? "Couldn’t reach Google sign-in. Please try again."
		: flowError && flowErrorMessage(flowError);

	// Wait for the offer rather than change the page under someone reading it.
	if (code && invite === undefined) return <Waiting />;
	return (
		<OpenDoor
			title={
				invite
					? `${invite.name ?? "A friend"} invited you to Better Context`
					: "Sign in to check a draft"
			}
			picture={<Picture icon={welcomeWave} />}
			inside={<Specimen />}
		>
			<p className="text-kumo-subtle">We check its facts, quotes and links.</p>
			{inApp && (
				<Banner
					variant="alert"
					title="Open this page in your own browser"
					description="Google doesn’t allow signing in inside another app. Copy the link and paste it in Safari or Chrome."
					action={
						<Button
							size="sm"
							onClick={() =>
								copy(
									code
										? `${window.location.origin}/r/${code}`
										: window.location.href,
									"Link copied",
								)
							}
						>
							Copy link
						</Button>
					}
				/>
			)}
			{error && <Banner role="alert" variant="error" description={error} />}
			<Button
				className="w-full justify-center"
				icon={<GoogleLogo />}
				loading={starting}
				disabled={offline}
				title={offline ? "You’re offline" : undefined}
				onClick={start}
			>
				Continue with Google
			</Button>
			{offline && (
				<p className="text-sm" role="status">
					You’re offline. You can sign in once you’re connected again.
				</p>
			)}
			{/* The invite is an offer, so its terms are here. Others see the price inside. */}
			{invite && (
				<p className="text-sm text-kumo-subtle">
					{`Your first draft is free, up to ${FREE_CLAIMS} claims. After that it’s ${formatPrice(FIRST_MONTH)} for the first month if you haven’t subscribed before, then ${PRICE}.`}
				</p>
			)}
			<p className="text-sm text-kumo-subtle">
				We only get your name, email and picture. <PrivacyLink />
			</p>
			{invite === null && (
				<p className="text-sm text-kumo-subtle">
					The invite you opened doesn’t work any more.
				</p>
			)}
		</OpenDoor>
	);
}

function flowErrorMessage(flowError: OauthFlowError): string {
	switch (flowError.error) {
		case "ACCESS_DENIED":
			return "Sign-in was cancelled.";
		case "EXPIRED":
			return "That sign-in took too long. Please try again.";
		case "INVALID_FLOW":
			return "That sign-in was started somewhere else. Please try again here.";
		case "OTHER_ERROR":
			return "Something went wrong during sign-in. Please try again.";
	}
}
