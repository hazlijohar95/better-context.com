import { api } from "@better-context/backend/api";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AuthGate } from "../auth-gate";
import { convex } from "../convex";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "Better Context" },
		],
		links: [{ rel: "stylesheet", href: appCss }],
	}),
	shellComponent: RootDocument,
	component: App,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en" data-mode="light">
			<head>
				<HeadContent />
			</head>
			<body>
				<ConvexAuthProvider client={convex} api={api.auth}>
					{children}
				</ConvexAuthProvider>
				<Scripts />
			</body>
		</html>
	);
}

function App() {
	return (
		<AuthGate>
			<Outlet />
		</AuthGate>
	);
}
