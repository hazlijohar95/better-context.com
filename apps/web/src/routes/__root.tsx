import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SITE_URL } from "#/content/site";
import appCss from "../styles.css?url";

const TITLE = "Better Context: check your draft before you post it";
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
					"Paste your draft. See which facts, quotes and links don’t hold, and fix them before you post. For marketers and founders who write with AI.",
			},
			{ name: "theme-color", content: "#ffffff" },
			{ property: "og:title", content: TITLE },
			{
				property: "og:description",
				content:
					"See which facts, quotes and links in your draft don’t hold, and fix them before you post.",
			},
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: "Better Context" },
			{ property: "og:image", content: SHARE_IMAGE },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{
				property: "og:image:alt",
				content:
					"Better context. Save what you read, source included. A page with one line highlighted and its source cards clipped to it.",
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
