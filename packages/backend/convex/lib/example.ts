// The Shorts example from the PRD (section 04), on the marketing site and in the
// app. Every quote below was matched word for word against the live page on
// 22 December 2026. Re-verify before changing any wording: this product sells
// accuracy, so its own example must be accurate.

/** When the pages were last read, YYYY-MM-DD. */
export const RETRIEVED_ON = "2026-12-22";

export const originalLine =
	"YouTube Shorts grew from 70 billion daily views to over 200 billion in less than two years.";

export const suggestedLine =
	"YouTube reported over 70 billion daily Shorts views in February 2024 and over 200 billion in June 2025. In between, it changed what counts as a view.";

export const verdict = {
	label: "Needs context",
	reason:
		"Both numbers are real, but YouTube changed how it counts a Shorts view between the two announcements. The sentence compares two different measures.",
} as const;

export type Source = {
	id: "a" | "b" | "c";
	figure: string;
	publisher: string;
	/** The page's own title. */
	title: string;
	/** YYYY-MM-DD */
	date: string;
	dateLabel: string;
	dateKind: "Published" | "Effective";
	quote: string;
	url: string;
};

export const sources: readonly Source[] = [
	{
		id: "a",
		figure: "70B+",
		publisher: "YouTube Official Blog",
		title: "Letter from the YouTube CEO: 4 Big bets for 2024",
		date: "2024-02-06",
		dateLabel: "6 Feb 2024",
		dateKind: "Published",
		quote: "Shorts is averaging over 70 billion daily views",
		url: "https://blog.youtube/inside-youtube/2024-letter-from-neal/",
	},
	{
		id: "c",
		figure: "New count",
		publisher: "YouTube Help",
		title: "Get started creating YouTube Shorts",
		date: "2025-03-31",
		dateLabel: "31 Mar 2025",
		dateKind: "Effective",
		quote:
			"Views will count the number of times a Short starts to play or replay, with no minimum watch time requirement.",
		url: "https://support.google.com/youtube/answer/10059070?hl=en",
	},
	{
		id: "b",
		figure: "200B+",
		publisher: "YouTube Official Blog",
		title:
			"Neal Mohan at Cannes Lions 2025: What 20 years of YouTube reveals about creativity’s future",
		date: "2025-06-18",
		dateLabel: "18 Jun 2025",
		dateKind: "Published",
		quote: "YouTube Shorts are now averaging over 200 billion daily views!",
		url: "https://blog.youtube/news-and-events/neal-mohan-cannes-2025/",
	},
];
