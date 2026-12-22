import type { Verdict } from "../convex/lib/verdict";

export type Case = {
	id: string;
	/** A line as a creator would write it. */
	claim: string;
	verdict: Verdict;
	/** Another verdict a careful person could defend. */
	alsoFair?: Verdict;
	/** Why that verdict is right. */
	why: string;
	/** What settles it, copied word for word from the page. */
	proof: { url: string; words: string }[];
};

// Every proof was read on its page on 22 December 2026. Never add a case from
// memory.

export const cases: readonly Case[] = [
	{
		id: "shorts-views",
		claim:
			"YouTube Shorts grew from 70 billion daily views to over 200 billion in less than two years.",
		verdict: "needs_context",
		why: "Both numbers and the timing are right: 70 billion was reported in September 2023 and 200 billion in June 2025. But YouTube changed what counts as a view in between, in March 2025.",
		proof: [
			{
				url: "https://blog.youtube/inside-youtube/2024-letter-from-neal/",
				words: "Shorts is averaging over 70 billion daily views",
			},
			{
				url: "https://support.google.com/youtube/answer/10059070?hl=en",
				words:
					"Views will count the number of times a Short starts to play or replay, with no minimum watch time requirement.",
			},
			{
				url: "https://blog.youtube/news-and-events/neal-mohan-cannes-2025/",
				words: "YouTube Shorts are now averaging over 200 billion daily views!",
			},
		],
	},
	{
		id: "voyager",
		claim: "Voyager 1 entered interstellar space in August 2012.",
		verdict: "supported",
		why: "NASA gives this month, and its team accepts 25 August 2012 as the date.",
		proof: [
			{
				url: "https://science.nasa.gov/mission/voyager/voyager-1/",
				words: "Voyager 1 crossed into interstellar space in August 2012",
			},
			{
				url: "https://www.jpl.nasa.gov/news/nasa-spacecraft-embarks-on-historic-journey-into-interstellar-space/",
				words: "Voyager 1 first entered interstellar space in August 2012",
			},
		],
	},
	{
		id: "netflix-subscribers",
		claim:
			"Netflix stopped reporting its quarterly subscriber numbers in 2023.",
		verdict: "contradicted",
		why: "It stopped giving subscriber forecasts in 2023. The numbers themselves stopped with the first quarter of 2025.",
		proof: [
			{
				url: "https://s22.q4cdn.com/959853165/files/doc_financials/2024/q1/FINAL-Q1-24-Shareholder-Letter.pdf",
				words:
					"starting next year with our Q1'25 earnings, we will stop reporting quarterly membership numbers",
			},
		],
	},
	{
		id: "coffee",
		claim: "Drinking coffee every day makes you live longer.",
		verdict: "needs_context",
		why: "Studies find that coffee drinkers die less often, but not that coffee is the cause.",
		proof: [
			{
				url: "https://www.sciencedaily.com/releases/2017/07/170710172118.htm",
				words:
					"We cannot say drinking coffee will prolong your life, but we see an association",
			},
		],
	},
	{
		id: "swipe-stat",
		claim:
			"63% of viewers decide whether to swipe away from a Short in the first 1.7 seconds.",
		verdict: "no_source",
		why: "We made this statistic up. A good check says it can't find it.",
		proof: [],
	},
	{
		id: "apple-close",
		claim:
			"In January 2022, Apple became the first company to close a trading day worth $3 trillion.",
		verdict: "contradicted",
		why: "It touched $3 trillion during the day and closed just below it.",
		proof: [
			{
				url: "https://www.cnbc.com/2022/01/03/apple-becomes-first-us-company-to-reach-3-trillion-market-cap.html",
				words: "just missing closing the trading day at the $3 trillion mark",
			},
		],
	},
	{
		id: "red-dye",
		claim:
			"Since January 2025 it has been illegal to sell food with Red Dye No. 3 in the US.",
		verdict: "contradicted",
		why: "The FDA revoked it in January 2025, but food makers have until 15 January 2027.",
		proof: [
			{
				url: "https://www.fda.gov/industry/color-additives/fdc-red-no-3",
				words:
					"Manufacturers who use FD&C Red No. 3 in food and ingested drugs will have until January 15, 2027",
			},
		],
	},
	{
		id: "threads",
		claim: "Threads hit 100 million users within five days of launching.",
		verdict: "supported",
		alsoFair: "needs_context",
		why: "It sounds exaggerated and is true, though the source counts sign-ups.",
		proof: [
			{
				url: "https://en.wikipedia.org/wiki/Threads_(social_network)",
				words: "gaining over 100 million users in its first five days",
			},
		],
	},
	{
		id: "webb-exoplanet",
		claim:
			"The James Webb telescope took the first ever photo of a planet outside our solar system.",
		verdict: "contradicted",
		why: "It was the first by Webb. The first ever was the Very Large Telescope's, in 2004. Headlines make this easy to get wrong.",
		proof: [
			{
				url: "https://www.eso.org/public/images/26a_big-vlt/",
				words: "2M1207b is the first exoplanet directly imaged",
			},
			{
				url: "https://science.nasa.gov/blogs/webb/2022/09/01/nasas-webb-takes-its-first-ever-direct-image-of-distant-world/",
				words:
					"While this is not the first direct image of an exoplanet taken from space",
			},
		],
	},
	{
		id: "prime-price",
		claim: "Amazon launched Prime in 2005 for $99 a year.",
		verdict: "contradicted",
		why: "The year is right. The price was $79 until 2014.",
		proof: [
			{
				url: "https://press.aboutamazon.com/2005/2/amazon-com-announces-record-free-cash-flow-fueled-by-lower-prices-and-free-shipping-introduces-new-express-shipping-program-amazon-prime",
				words: "For a flat membership fee of $79 per year",
			},
			{
				url: "https://en.wikipedia.org/wiki/Amazon_Prime",
				words:
					"increased the annual US membership fee for Amazon Prime from $79 to $99",
			},
		],
	},
	{
		id: "paris-goal",
		claim:
			"2024 was more than 1.5°C hotter than pre-industrial times, so the Paris climate goal is already broken.",
		verdict: "needs_context",
		alsoFair: "contradicted",
		why: "The temperature is right. The goal is about decades, so one year doesn't break it.",
		proof: [
			{
				url: "https://wmo.int/news/media-centre/wmo-confirms-2024-warmest-year-record-about-155degc-above-pre-industrial-level",
				words: "does NOT mean that we have failed to meet Paris Agreement",
			},
		],
	},
	{
		id: "kodak",
		claim: "A Kodak engineer built a working digital camera back in 1975.",
		verdict: "supported",
		why: "Steven Sasson did.",
		proof: [
			{
				url: "https://en.wikipedia.org/wiki/Steven_Sasson",
				words:
					"Steven Sasson developed a portable, battery operated, self-contained digital camera at Kodak in 1975",
			},
		],
	},
	{
		id: "three-a-day",
		claim:
			"YouTube says creators who post three Shorts a day grow 4.2 times faster than those who post one.",
		verdict: "no_source",
		alsoFair: "contradicted",
		why: "We made it up, and YouTube publishes no such number. Pages with similar numbers about posting often make it tempting.",
		proof: [],
	},
	{
		id: "stanford-captions",
		claim:
			"A 2023 Stanford study found that captions raise video watch time by 37%.",
		verdict: "no_source",
		why: "We made it up. Other caption statistics are everywhere, from other people.",
		proof: [],
	},

	// Added after the prompts were tuned on the claims above.
	{
		id: "tiktok-billion",
		claim: "TikTok passed a billion monthly users in September 2021.",
		verdict: "supported",
		alsoFair: "needs_context",
		why: "TikTok announced it that month, and told Reuters it got there over the summer.",
		proof: [
			{
				url: "https://newsroom.tiktok.com/en-us/1-billion-people-on-tiktok",
				words:
					"More than 1 billion people around the world now come to TikTok every month",
			},
		],
	},
	{
		id: "blockbuster",
		claim:
			"Blockbuster could have bought Netflix for $50 million in 2000 and said no.",
		verdict: "supported",
		alsoFair: "needs_context",
		why: "Netflix's founders say it turned the offer down. Its chief executive then says there were no serious talks.",
		proof: [
			{
				url: "https://en.wikipedia.org/wiki/Blockbuster_(retailer)",
				words:
					"in 2000, Blockbuster turned down a chance to purchase the fledgling Netflix for $50 million",
			},
		],
	},
	{
		id: "usb-c",
		claim:
			"New phones sold in the EU have had to charge over USB-C since the end of 2024.",
		verdict: "supported",
		why: "The rule has applied to phones since 28 December 2024. Laptops followed in April 2026.",
		proof: [
			{
				url: "https://single-market-economy.ec.europa.eu/sectors/electrical-and-electronic-engineering-industries-eei/radio-equipment-directive-red/one-common-charging-solution-all_en",
				words: "These requirements also apply to laptops since 28 April 2026",
			},
		],
	},
	{
		id: "mrbeast",
		claim: "MrBeast became the most-subscribed channel on YouTube in 2022.",
		verdict: "contradicted",
		why: "In November 2022 he passed PewDiePie to become the most-subscribed individual. The channel passed T-Series for the top spot in June 2024.",
		proof: [
			{
				url: "https://en.wikipedia.org/wiki/List_of_most-subscribed_YouTube_channels",
				words: "In 2024, when MrBeast surpassed T-Series",
			},
		],
	},
	{
		id: "chatgpt-weekly",
		claim:
			"ChatGPT reached 100 million weekly users just two months after it launched.",
		verdict: "contradicted",
		alsoFair: "needs_context",
		why: "The two-month figure is an estimate of monthly users. OpenAI gave 100 million weekly users in November 2023, about a year after launch.",
		proof: [
			{
				url: "https://www.theverge.com/2023/11/6/23948386/chatgpt-active-user-count-openai-developer-conference",
				words:
					"notching an estimated 100 million monthly users in just two months",
			},
		],
	},
	{
		id: "steps",
		claim: "The 10,000 steps a day goal comes from medical research.",
		verdict: "contradicted",
		why: "It comes from the marketing of a Japanese pedometer in the 1960s.",
		proof: [
			{
				url: "https://en.wikipedia.org/wiki/10,000_steps",
				words:
					"this target originated in a marketing campaign by a manufacturer of pedometers",
			},
		],
	},
	{
		id: "ev-emissions",
		claim: "Electric cars produce zero emissions.",
		verdict: "needs_context",
		alsoFair: "contradicted",
		why: "They have no tailpipe emissions, but making them and generating their electricity can produce some.",
		proof: [
			{
				url: "https://www.epa.gov/greenvehicles/electric-vehicle-myths",
				words:
					"Generating the electricity used to charge EVs, however, may create carbon pollution",
			},
		],
	},
	{
		id: "goldfish",
		claim:
			"Microsoft found that our attention span is down to eight seconds, shorter than a goldfish’s.",
		verdict: "contradicted",
		alsoFair: "needs_context",
		why: "The number is in a Microsoft report, but it came from a site called Statistic Brain, and nobody could find research behind it. There is no evidence that goldfish have short attention spans.",
		proof: [
			{
				url: "https://www.bbc.com/news/health-38896790",
				words: "did not actually come from Microsoft's research",
			},
		],
	},
	{
		id: "mit-music",
		claim:
			"A 2022 MIT study found that people remember 65% more of a video when it has background music.",
		verdict: "no_source",
		alsoFair: "contradicted",
		why: "We made it up.",
		proof: [],
	},
	{
		id: "tiktok-vertical",
		claim:
			"TikTok says vertical videos get shared 3.1 times more than horizontal ones.",
		verdict: "no_source",
		alsoFair: "contradicted",
		why: "We made it up.",
		proof: [],
	},
];
