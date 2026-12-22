import { createFileRoute } from "@tanstack/react-router";
import { Built } from "#/components/built";
import { Cast } from "#/components/cast";
import { Clips } from "#/components/clips";
import { Closing, SiteFooter } from "#/components/closing";
import { Demo } from "#/components/demo";
import { Faq } from "#/components/faq";
import { Hero } from "#/components/hero";
import { Essentials } from "#/components/shelf";
import { SiteNav } from "#/components/site-nav";
import { SITE_URL } from "#/content/site";

export const Route = createFileRoute("/")({
	head: () => ({
		meta: [{ property: "og:url", content: `${SITE_URL}/` }],
		links: [{ rel: "canonical", href: `${SITE_URL}/` }],
	}),
	component: Home,
});

function Home() {
	return (
		<>
			<SiteNav />
			<main>
				<Hero />
				<Essentials />
				<Demo />
				<Built />
				<Clips />
				<Cast />
				<Faq />
				<Closing />
			</main>
			<SiteFooter />
		</>
	);
}
