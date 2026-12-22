import { api } from "@better-context/backend/api";
import {
	FIRST_MONTH,
	formatPrice,
} from "@better-context/backend/lib/commission";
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
import { type ReactNode, useState } from "react";
import { FrontDoor, PrivacyLink } from "./components/front-door";
import { GoogleLogo } from "./google-logo";
import { useNeverConnected } from "./lib/connection";
import { currentInvite } from "./lib/invite";

/**
 * Shows the app only to signed-in people. Sign-in happens in place and returns
 * to the current URL, so a link into the app survives it. This only decides what
 * to render: every Convex function must still check the user itself.
 */
export function AuthGate({ children }: { children: ReactNode }) {
	const { isLoading, isAuthenticated } = useConvexAuth();
	if (isLoading) return <Waiting />;
	return isAuthenticated ? children : <SignIn />;
}

export function Waiting({ children }: { children?: ReactNode }) {
	const stuck = useNeverConnected();
	return (
		<main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
			<Loader aria-label="Loading" />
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
		<FrontDoor
			title={
				invite
					? `${invite.name ?? "A friend"} invited you to Better Context`
					: "Sign in to Better Context"
			}
		>
			{invite && (
				<p>
					Check a draft before you post it: its facts, its quotes and whether
					its links say what you wrote.
				</p>
			)}
			{error && <Banner role="alert" variant="error" description={error} />}
			<Button
				className="w-full justify-center"
				icon={<GoogleLogo />}
				loading={starting}
				onClick={start}
			>
				Continue with Google
			</Button>
			<p className="text-sm text-kumo-subtle">
				We get your name, email and picture from Google, and nothing else.{" "}
				<PrivacyLink />
			</p>
			<p className="text-sm text-kumo-subtle">
				{invite
					? `Your first draft is free, up to ${FREE_CLAIMS} claims. After that it’s ${formatPrice(FIRST_MONTH)} for the first month if you haven’t subscribed before, then ${PRICE}.`
					: `Your first draft is free, up to ${FREE_CLAIMS} claims, with no card. After that it’s ${PRICE}.`}
			</p>
			{invite === null && (
				<p className="text-sm text-kumo-subtle">
					The invite you opened doesn’t work any more.
				</p>
			)}
		</FrontDoor>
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
