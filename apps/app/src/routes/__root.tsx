import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { ConvexProvider } from "convex/react";
import type { ReactNode } from "react";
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
	component: Outlet,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en" data-mode="light">
			<head>
				<HeadContent />
			</head>
			<body>
				<ConvexProvider client={convex}>{children}</ConvexProvider>
				<Scripts />
			</body>
		</html>
	);
}
