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
			{ title: "Better Context: save what you read, source included" },
			{
				name: "description",
				content:
					"Save what you read with its source, its date and its exact words. Then write, post and film from it. Join the waitlist.",
			},
			{ name: "theme-color", content: "#ffffff" },
			{ property: "og:title", content: "better-context.com" },
			{
				property: "og:description",
				content:
					"Save what you read, source included. Then write, post and film from it.",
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
