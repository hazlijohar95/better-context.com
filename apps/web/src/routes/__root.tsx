import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SITE_URL } from "#/content/site";
import appCss from "../styles.css?url";

const TITLE = "Better Context: save what you read, source included";
const SHARE_IMAGE = `${SITE_URL}/images/share.jpg`;

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: TITLE },
			{
				name: "description",
				content:
					"Save what you read with its source, its date and its exact words. For creators who write, post and film.",
			},
			{ name: "theme-color", content: "#ffffff" },
			{ property: "og:title", content: TITLE },
			{
				property: "og:description",
				content:
					"Every quote with its page, its date and its exact words. For creators who write, post and film.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: "Better Context" },
			{ property: "og:image", content: SHARE_IMAGE },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{
				property: "og:image:alt",
				content:
					"Better context. Save what you read, source included. A script page with one line highlighted and its source cards clipped to it.",
			},
			{ name: "twitter:card", content: "summary_large_image" },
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
