import amazon from "../assets/logos/amazon.svg";
import anthropic from "../assets/logos/anthropic.svg";
import appStore from "../assets/logos/app-store.svg";
import apple from "../assets/logos/apple.svg";
import excel from "../assets/logos/excel.svg";
import facebook from "../assets/logos/facebook.svg";
import g2 from "../assets/logos/g2.svg";
import github from "../assets/logos/github.svg";
import google from "../assets/logos/google.svg";
import googleMaps from "../assets/logos/google-maps.svg";
import googlePlay from "../assets/logos/google-play.svg";
import instagram from "../assets/logos/instagram.svg";
import linkedin from "../assets/logos/linkedin.svg";
import medium from "../assets/logos/medium.svg";
import microsoft from "../assets/logos/microsoft.svg";
import openai from "../assets/logos/openai.svg";
import powerpoint from "../assets/logos/powerpoint.svg";
import reddit from "../assets/logos/reddit.svg";
import stripe from "../assets/logos/stripe.svg";
import substack from "../assets/logos/substack.svg";
import tiktok from "../assets/logos/tiktok.svg";
import tripadvisor from "../assets/logos/tripadvisor.svg";
import wikipedia from "../assets/logos/wikipedia.svg";
import word from "../assets/logos/word.svg";
import x from "../assets/logos/x.svg";
import yelp from "../assets/logos/yelp.svg";
import youtube from "../assets/logos/youtube.svg";

// Other companies' own logos, in their own colours, beside their names.

/**
 * `about` finds one in an address, a parser's name or a card statement. Only
 * those with a `name` are looked for in our own words.
 */
const LOGOS: { name?: string; src: string; about?: RegExp }[] = [
	{
		name: "Amazon",
		src: amazon,
		about: /\bamazon(\.[a-z.]+\b|-)|\bAMZN\b/,
	},
	{ name: "Reddit", src: reddit, about: /\breddit(\.com\b|-)/ },
	{ name: "TikTok", src: tiktok, about: /\btiktok(\.com\b|-)/ },
	{
		name: "Google Maps",
		src: googleMaps,
		about: /\bgoogle-maps\b|\bmaps\.google\.|\bgoogle\.[a-z.]+\/maps\b/,
	},
	{
		name: "Google Play",
		src: googlePlay,
		about: /\bgoogle-play\b|\bplay\.google\.com\b/,
	},
	{ name: "App Store", src: appStore, about: /\bapp-store\b|\bapps\.apple\./ },
	{ name: "Instagram", src: instagram, about: /\binstagram(\.com\b|-)/ },
	{ name: "Yelp", src: yelp, about: /\byelp(\.[a-z.]+\b|-)/ },
	{
		name: "Tripadvisor",
		src: tripadvisor,
		about: /\btripadvisor(\.[a-z.]+\b|-)/,
	},
	{ name: "G2", src: g2, about: /\bg2(\.com\b|-)/ },
	{
		name: "YouTube",
		src: youtube,
		about: /\byoutu(be\.com|\.be)\b|\bblog\.youtube\b/,
	},
	{ name: "Stripe", src: stripe, about: /\bstripe\.com\b/ },
	{ name: "Word", src: word },
	{ name: "Excel", src: excel },
	{ name: "PowerPoint", src: powerpoint },
	// After Google Maps, Google Play and the App Store, which are on these too.
	{ src: google, about: /(^|[/.])google\.[a-z.]+(\/|$)|\bblog\.google\b/ },
	{ src: apple, about: /(^|[/.])apple\.com\b/ },
	{ src: microsoft, about: /(^|[/.])microsoft\.com\b/ },
	{ src: openai, about: /(^|[/.])openai\.com\b/ },
	{ src: anthropic, about: /(^|[/.])(anthropic|claude)\.com\b/ },
	{ src: github, about: /(^|[/.])github\.(com|blog)\b/ },
	{ src: wikipedia, about: /(^|[/.])wikipedia\.org\b/ },
	{ src: linkedin, about: /(^|[/.])linkedin\.com\b/ },
	{ src: facebook, about: /(^|[/.])facebook\.com\b/ },
	{ src: medium, about: /(^|[/.])medium\.com\b/ },
	{ src: substack, about: /(^|[/.])substack\.com\b/ },
	{ src: x, about: /(^|[/.])(x|twitter)\.com\b/ },
];

/** The logo of whatever an address or a parser's name is about, if we have it. */
export const logoFor = (text: string): string | undefined =>
	LOGOS.find(({ about }) => about?.test(text))?.src;

/** The same for a page's link: its site and path, not what it was opened with. */
export function logoForLink(link: string | undefined): string | undefined {
	if (!link || !URL.canParse(link)) return undefined;
	const { hostname, pathname } = new URL(link);
	return logoFor(hostname + pathname);
}

export function Logo({ src }: { src: string }) {
	return (
		<img
			src={src}
			alt=""
			className="inline-block size-[1.15em] shrink-0 object-contain align-[-0.2em]"
		/>
	);
}

// Amazon S3 is something else, with a logo of its own.
const NAMES = new RegExp(
	`\\b(${LOGOS.flatMap(({ name }) => name ?? []).join("|")})\\b(?! S3)`,
);

/** Words of ours, with the logo of each company they mention. */
export function WithLogos({ children }: { children: string }) {
	return children.split(NAMES).map((part, index) => {
		const logo = LOGOS.find(({ name }) => index % 2 === 1 && name === part);
		return logo ? (
			// The logo never ends a line that its name isn't on.
			// biome-ignore lint/suspicious/noArrayIndexKey: the text never changes
			<span key={index} className="whitespace-nowrap">
				<Logo src={logo.src} /> {part}
			</span>
		) : (
			part
		);
	});
}
