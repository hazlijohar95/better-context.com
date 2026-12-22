import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "better-context.com: fact-check your script" },
			{
				name: "description",
				content:
					"Fact-check your video script before you post. See the original source behind every claim and put the evidence on screen.",
			},
			{ name: "theme-color", content: "#ffffff" },
			{ property: "og:title", content: "better-context.com" },
			{
				property: "og:description",
				content:
					"Paste your script. See what holds up. Put the evidence on screen.",
			},
			{ property: "og:type", content: "website" },
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			{ rel: "icon", href: "/favicon.svg?v=3", type: "image/svg+xml" },
		],
	}),
	shellComponent: RootDocument,
	component: Outlet,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				{children}
				<Scripts />
			</body>
		</html>
	);
}
