import { api } from "@better-context/backend/api";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import { Surface } from "@cloudflare/kumo/components/surface";
import { Text } from "@cloudflare/kumo/components/text";
import {
	type OauthFlowError,
	useOauth,
	useSignInWithGoogle,
} from "@convex-dev/auth/methods/google/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { type ReactNode, useState } from "react";
import { GoogleLogo } from "./google-logo";

/**
 * Shows the app only to signed-in people. Sign-in happens in place and returns
 * to the current URL, so a link into the app survives it. This only decides what
 * to render: every Convex function must still check the user itself.
 */
export function AuthGate({ children }: { children: ReactNode }) {
	const { isLoading, isAuthenticated } = useConvexAuth();

	if (isLoading) {
		return (
			<main className="grid min-h-dvh place-items-center">
				<Loader aria-label="Loading" />
			</main>
		);
	}
	if (!isAuthenticated) return <SignIn />;
	return (
		<>
			<AccountBar />
			{children}
		</>
	);
}

function SignIn() {
	const { signIn } = useSignInWithGoogle(api.auth);
	const { flowError } = useOauth();
	const [starting, setStarting] = useState(false);
	const [startFailed, setStartFailed] = useState(false);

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

	return (
		<main className="grid min-h-dvh place-items-center p-6">
			<Surface className="flex w-full max-w-sm flex-col gap-6 rounded-lg p-8">
				<div>
					<Text variant="heading" as="h1">
						Better Context
					</Text>
					<Text variant="secondary">Sign in to continue.</Text>
				</div>
				{error && <Banner role="alert" variant="error" description={error} />}
				<Button
					size="lg"
					className="w-full justify-center"
					icon={<GoogleLogo />}
					loading={starting}
					onClick={start}
				>
					Continue with Google
				</Button>
			</Surface>
		</main>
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

function AccountBar() {
	const user = useQuery(api.users.current);
	const { signOut } = useAuthActions();

	return (
		<header className="flex items-center justify-end gap-3 px-8 py-3">
			<Text variant="secondary">{user?.email ?? user?.name}</Text>
			<Button size="sm" onClick={signOut}>
				Sign out
			</Button>
		</header>
	);
}
