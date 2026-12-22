import type { Doc } from "@better-context/backend/dataModel";

type Failure = NonNullable<Doc<"sources">["failure"]>;

/** Why a page couldn't be read (`short` is for a table cell), and whether trying again could help. */
export const FAILURES: Record<
	Failure,
	{ short: string; title: string; description: string; retry: boolean }
> = {
	blocked: {
		short: "Blocked",
		title: "This page won’t let us in",
		description:
			"It may need a login or a subscription. If you can see it, paste its text here.",
		retry: true,
	},
	not_found: {
		short: "Not found",
		title: "There’s no page at this link",
		description: "Check the link, or paste the text if you have it.",
		retry: true,
	},
	empty: {
		short: "No text",
		title: "We found no text on this page",
		description:
			"It may be a video or an image. If there are words you need, paste them here.",
		retry: true,
	},
	too_long: {
		short: "Too long",
		title: "This page is too long to keep",
		description: "Paste the part you need instead.",
		retry: false,
	},
	unavailable: {
		short: "No answer",
		title: "The page didn’t answer",
		description: "This often passes. Try again, or paste its text here.",
		retry: true,
	},
};
