import { api } from "@better-context/backend/api";
import { iconLinks } from "@better-context/brand/icons";
import { Toasty } from "@cloudflare/kumo/components/toast";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import {
	createRootRoute,
	HeadContent,
	Outlet,
	ScriptOnce,
	Scripts,
	useLocation,
} from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { z } from "zod";
import { AuthGate } from "../auth-gate";
import { NotHere, PageError } from "../components/not-here";
import { PlanGate } from "../components/plan-gate";
import { Shell } from "../components/shell";
import { convex } from "../convex";
import { toasts } from "../lib/act";
import { useRememberInvite } from "../lib/invite";
import { followTheme, THEME_SCRIPT } from "../lib/theme";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
	/** Set by Stripe when someone comes back from paying. */
	validateSearch: z.object({ paid: z.literal(1).optional().catch(undefined) }),
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ name: "robots", content: "noindex" },
			{ title: "Better Context" },
		],
		links: [{ rel: "stylesheet", href: appCss }, ...iconLinks],
	}),
	shellComponent: RootDocument,
	component: App,
	notFoundComponent: () => <NotHere />,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		// The script below may have changed the mode by the time React looks.
		<html lang="en" data-mode="light" suppressHydrationWarning>
			<head>
				<ScriptOnce>{THEME_SCRIPT}</ScriptOnce>
				<HeadContent />
			</head>
			<body className="text-base text-kumo-default antialiased">
				<ConvexAuthProvider client={convex} api={api.auth}>
					<Toasty toastManager={toasts}>{children}</Toasty>
				</ConvexAuthProvider>
				<Scripts />
			</body>
		</html>
	);
}

function App() {
	const { pathname } = useLocation();
	useRememberInvite(pathname);
	useEffect(followTheme, []);
	return (
		<AuthGate>
			<PlanGate>
				<Shell>
					<PageError at={pathname}>
						<Outlet />
					</PageError>
				</Shell>
			</PlanGate>
		</AuthGate>
	);
}
