import type { LabPage } from "./pages";
import type { Field, JsonObject, Shape } from "./spec";

// Pages of Labs that ask for a link and one thing about it. They all send a
// scrape: https://docs.context.dev/scrape/prebuilt-parsers

const link = (title: string, example: string): Field => ({
	name: "url",
	title,
	shape: { kind: "text", example },
	required: true,
});

const always = (name: string, value: JsonObject): Field => ({
	name,
	shape: { kind: "fixed", value },
	required: true,
});

type Kind = { title: string; shape: Shape };

/** One of Context.dev's parsers, for a kind of link it knows. */
const parsed = (
	title: string,
	parser: string,
	[ask, example]: [ask: string, example: string],
	/** The most it can bring back, when that can be chosen. */
	most?: { of: string; max: number },
): Kind => ({
	title,
	shape: {
		kind: "group",
		fields: [
			link(ask, example),
			always("formats", { parse: true }),
			most
				? {
						name: "parseParams",
						title: "How many",
						required: true,
						shape: {
							kind: "group",
							fields: [
								{ name: "type", shape: { kind: "fixed", value: "prebuilt" } },
								{ name: "parser", shape: { kind: "fixed", value: parser } },
								{
									name: "limit",
									title: `The most ${most.of}`,
									shape: {
										kind: "number",
										min: 1,
										max: most.max,
										default: 100,
									},
								},
							],
						},
					}
				: always("parseParams", { type: "prebuilt", parser }),
		],
	},
});

const kinds = (...variants: Kind[]): Shape => ({ kind: "variants", variants });
const parse = (parser: string, url: string): JsonObject => ({
	url,
	formats: { parse: true },
	parseParams: { type: "prebuilt", parser },
});

const made = {
	endpoint: "POST /web/scrape",
	cost: "1 credit",
} satisfies Partial<LabPage>;

const TIKTOK_VIDEO =
	"https://www.tiktok.com/@scout2015/video/6718335390845095173";
const TIKTOK_PROFILE = "https://www.tiktok.com/@nasa";
const AMAZON = "https://www.amazon.com/dp/B0DS69HMN6";
const SPOTIFY_IOS =
	"https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580";
const SPOTIFY_ANDROID =
	"https://play.google.com/store/apps/details?id=com.spotify.music";

export const MADE: LabPage[] = [
	{
		...made,
		slug: "youtube",
		title: "YouTube video",
		about: "What is said in a video, with the times, and its description.",
		cost: "1 or 2 credits",
		saves: "page",
		tries: [
			{
				label: "The first video on YouTube",
				input: {
					url: "https://www.youtube.com/watch?v=jNQXAC9IVRw",
					formats: { markdown: true },
				},
			},
		],
		form: kinds(
			{
				title: "Everything that is said",
				shape: {
					kind: "group",
					fields: [
						link("Link to the video", "https://www.youtube.com/watch?v=…"),
						always("formats", { markdown: true }),
					],
				},
			},
			{
				title: "Only the parts about something",
				shape: {
					kind: "group",
					fields: [
						link("Link to the video", "https://www.youtube.com/watch?v=…"),
						always("formats", { highlights: true }),
						{
							name: "highlightsParams",
							title: "What to look for",
							required: true,
							shape: {
								kind: "group",
								fields: [
									{
										name: "query",
										title: "A question or a topic",
										shape: { kind: "text", long: true },
										required: true,
									},
								],
							},
						},
					],
				},
			},
		),
	},
	{
		...made,
		slug: "tiktok",
		title: "TikTok",
		about: "A video’s numbers and comments, or what an account has posted.",
		tries: [
			{ label: "A video", input: parse("tiktok-video", TIKTOK_VIDEO) },
			{ label: "An account", input: parse("tiktok-profile", TIKTOK_PROFILE) },
		],
		form: kinds(
			parsed("A video", "tiktok-video", ["Link to the video", TIKTOK_VIDEO]),
			parsed("Comments on a video", "tiktok-comments", [
				"Link to the video",
				TIKTOK_VIDEO,
			]),
			parsed("An account", "tiktok-profile", [
				"Link to the account",
				TIKTOK_PROFILE,
			]),
			parsed("Videos of an account or hashtag", "tiktok-feed", [
				"Link to the account or hashtag",
				"https://www.tiktok.com/tag/food",
			]),
		),
	},
	{
		...made,
		slug: "instagram",
		title: "Instagram",
		about: "A post or reel with its comments, an account, or a hashtag.",
		tries: [
			{
				label: "An account",
				input: parse("instagram-profile", "https://www.instagram.com/natgeo/"),
			},
		],
		form: kinds(
			parsed("A post or reel", "instagram-post", [
				"Link to the post",
				"https://www.instagram.com/reel/…",
			]),
			parsed("An account", "instagram-profile", [
				"Link to the account",
				"https://www.instagram.com/natgeo/",
			]),
			parsed("A hashtag or place", "instagram-feed", [
				"Link to the hashtag or place",
				"https://www.instagram.com/explore/tags/…",
			]),
		),
	},
	{
		...made,
		slug: "reddit",
		title: "Reddit",
		about: "A thread with its comments, a community, or a search.",
		tries: [
			{
				label: "The week’s top posts somewhere",
				input: {
					url: "https://www.reddit.com/r/programming/top/?t=week",
					formats: { parse: true },
					parseParams: {
						type: "prebuilt",
						parser: "reddit-subreddit",
						limit: 25,
					},
				},
			},
		],
		form: kinds(
			parsed(
				"A thread",
				"reddit-post",
				["Link to the thread", "https://www.reddit.com/r/…/comments/…"],
				{ of: "comments", max: 1000 },
			),
			parsed(
				"A community",
				"reddit-subreddit",
				[
					"Link to the community",
					"https://www.reddit.com/r/programming/top/?t=week",
				],
				{ of: "posts", max: 1000 },
			),
			parsed(
				"A search",
				"reddit-search",
				[
					"Link to the search",
					"https://www.reddit.com/search/?q=newsletter+tools",
				],
				{ of: "results", max: 1000 },
			),
		),
	},
	{
		...made,
		slug: "reviews",
		title: "Reviews",
		about:
			"What customers say on Google Maps, app stores, G2, Tripadvisor, Yelp or Amazon.",
		tries: [
			{
				label: "Of an app",
				input: parse("app-store-reviews", SPOTIFY_IOS),
			},
			{
				label: "Of software",
				input: parse("g2-reviews", "https://www.g2.com/products/slack/reviews"),
			},
		],
		form: kinds(
			parsed(
				"Google Maps",
				"google-maps-reviews",
				["Link to the place", "https://www.google.com/maps/place/…"],
				{ of: "reviews", max: 1000 },
			),
			parsed("App Store", "app-store-reviews", [
				"Link to the app",
				SPOTIFY_IOS,
			]),
			parsed("Google Play", "google-play-reviews", [
				"Link to the app",
				SPOTIFY_ANDROID,
			]),
			parsed("G2", "g2-reviews", [
				"Link to the product",
				"https://www.g2.com/products/slack/reviews",
			]),
			parsed("Tripadvisor", "tripadvisor-reviews", [
				"Link to the hotel, restaurant or sight",
				"https://www.tripadvisor.com/Hotel_Review-…",
			]),
			parsed("Yelp", "yelp-reviews", [
				"Link to the business",
				"https://www.yelp.com/biz/…",
			]),
			parsed("Amazon, summed up", "amazon-reviews", [
				"Link to the product",
				AMAZON,
			]),
		),
	},
	{
		...made,
		slug: "products",
		title: "Products and apps",
		about: "Prices, ratings and details from any shop, Amazon or an app store.",
		cost: "1 or 2 credits",
		tries: [
			{ label: "On Amazon", input: parse("amazon-product", AMAZON) },
			{ label: "An app", input: parse("app-store", SPOTIFY_IOS) },
		],
		form: kinds(
			{
				title: "A product in any shop",
				shape: {
					kind: "group",
					fields: [
						link("Link to the product", "https://"),
						always("formats", { product: true }),
					],
				},
			},
			parsed("A product on Amazon", "amazon-product", [
				"Link to the product",
				AMAZON,
			]),
			parsed("Everyone selling it on Amazon", "amazon-pricing", [
				"Link to the product",
				AMAZON,
			]),
			parsed("A search on Amazon", "amazon-search", [
				"Link to the search",
				"https://www.amazon.com/s?k=desk",
			]),
			parsed("Amazon best sellers", "amazon-bestsellers", [
				"Link to the category",
				"https://www.amazon.com/gp/bestsellers/…",
			]),
			parsed("An iPhone app", "app-store", ["Link to the app", SPOTIFY_IOS]),
			parsed("An Android app", "google-play", [
				"Link to the app",
				SPOTIFY_ANDROID,
			]),
		),
	},
	{
		...made,
		slug: "places",
		title: "Places",
		about: "Businesses from a search on Google Maps or Yelp, or just one.",
		tries: [
			{
				label: "Pizza in New York",
				input: parse(
					"google-maps",
					"https://www.google.com/maps/search/pizza+in+New+York/",
				),
			},
		],
		form: kinds(
			parsed("Google Maps", "google-maps", [
				"Link to the search or place",
				"https://www.google.com/maps/search/pizza+in+New+York/",
			]),
			parsed("Yelp", "yelp-search", [
				"Link to the search",
				"https://www.yelp.com/search?find_desc=pizza&find_loc=New+York",
			]),
		),
	},
	{
		...made,
		slug: "contacts",
		title: "Contacts and links on a page",
		about: "The email addresses, phone numbers or links a page has.",
		tries: [
			{
				label: "Links",
				input: parse("links", "https://news.ycombinator.com"),
			},
		],
		form: kinds(
			parsed("Email addresses", "emails", ["Page", "https://"]),
			parsed("Phone numbers", "phone-numbers", ["Page", "https://"]),
			parsed("Links", "links", ["Page", "https://"]),
		),
	},
];
