import {
	CLAIM_DAYS,
	CLAIMS,
	FREE_CLAIMS,
	PRICE,
} from "@better-context/backend/lib/plan";

// Answers may only say what the page already shows or what has been decided.

export const faq: readonly { question: string; answer: string }[] = [
	{
		question: "What is Better Context?",
		answer:
			"A check for your draft. Paste it and each factual claim is compared with real pages. You see the exact words behind it, and what to change.",
	},
	{
		question: "Who is it for?",
		answer:
			"Marketers and founders who write posts, articles and newsletters, often with AI, and put their name on them.",
	},
	{
		question: "What does it catch?",
		answer:
			"Numbers that are wrong or missing context, quotes whose words differ from the page, and links that don’t say what your sentence says. When it can’t find a source, it says so.",
	},
	{
		question: "Can’t I ask a chatbot to check it?",
		answer:
			"A chatbot can invent a source. Here every quote is cut from a saved copy of the page, so its words can’t be made up. The verdict is still an AI’s judgement, which is why the words are always beside it.",
	},
	{
		question: "Can it use my own sources?",
		answer:
			"Yes. Pages, PDFs and text files you save are looked at before the web. Your files stay out of what you publish.",
	},
	{
		question: "What can I take out of it?",
		answer:
			"The finished post or article with its sources, a source card to post beside it, a sources file (.md), and a vertical MP4 clip.",
	},
	{
		question: "How much does it cost?",
		answer: `Your first draft is free, up to ${FREE_CLAIMS} claims, with no card. Then it’s ${PRICE}, with up to ${CLAIMS} claims checked every ${CLAIM_DAYS} days.`,
	},
];
