import { CLAIM_DAYS, CLAIMS, PRICE } from "@better-context/backend/lib/plan";

// Answers may only say what the page already shows or what has been decided.

export const faq: readonly { question: string; answer: string }[] = [
	{
		question: "What is Better Context?",
		answer:
			"A place to save what you read with its source, its date and its exact words, so you can write, post and film from it.",
	},
	{
		question: "Who is it for?",
		answer:
			"Creators who write, post and film, and want every fact to lead back to its source.",
	},
	{
		question: "How is it different from a notes app?",
		answer:
			"A notes app keeps whatever you typed. Better Context matches each quote to its page word for word, and keeps the date and any caveat with it.",
	},
	{
		question: "What can I take out of it?",
		answer:
			"A citation you can copy, a sources file (.md), and a vertical 9:16 MP4 clip that puts the source on screen.",
	},
	{
		question: "How much does it cost?",
		answer: `${PRICE}, with up to ${CLAIMS} claims checked every ${CLAIM_DAYS} days.`,
	},
];
