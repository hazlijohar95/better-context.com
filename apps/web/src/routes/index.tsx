import { createFileRoute } from "@tanstack/react-router";
import { Built } from "#/components/built";
import { Cast } from "#/components/cast";
import { Clips } from "#/components/clips";
import { Closing, SiteFooter } from "#/components/closing";
import { Demo } from "#/components/demo";
import { Hero } from "#/components/hero";
import { Essentials, Parts } from "#/components/shelf";
import { SiteNav } from "#/components/site-nav";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<>
			<SiteNav />
			<main>
				<Hero />
				<Essentials />
				<Demo />
				<Parts />
				<Built />
				<Clips />
				<Cast />
				<Closing />
			</main>
			<SiteFooter />
		</>
	);
}
