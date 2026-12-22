import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "#/components/closing";
import { SiteNav } from "#/components/site-nav";
import { CONTACT_EMAIL, OPERATOR, SITE_URL } from "#/content/site";

const TITLE = "Privacy policy · Better Context";
const DESCRIPTION =
	"What better-context.com collects, why, who processes it, and how to have it deleted.";

export const Route = createFileRoute("/privacy")({
	head: () => ({
		meta: [
			{ title: TITLE },
			{ name: "description", content: DESCRIPTION },
			{ property: "og:title", content: TITLE },
			{ property: "og:description", content: DESCRIPTION },
			{ property: "og:url", content: `${SITE_URL}/privacy` },
		],
		links: [{ rel: "canonical", href: `${SITE_URL}/privacy` }],
	}),
	component: Privacy,
});

function Privacy() {
	return (
		<>
			<SiteNav />
			<main
				id="top"
				className="mx-auto max-w-[720px] px-6 pt-28 pb-24 md:pt-36"
			>
				<h1 className="text-tile font-semibold md:text-section">
					Privacy policy
				</h1>
				<p className="mt-3 text-body text-ink-2">
					Last updated 22 December 2026
				</p>
				<p className="mt-8 text-intro">
					This policy covers the better-context.com website and its waitlist.{" "}
					{OPERATOR} runs the site and is responsible for the data described
					here.
				</p>

				<Section title="What we collect">
					<p>
						<strong>Your email address</strong>, if you join the waitlist, and
						the time you joined.
					</p>
					<p>
						<strong>Technical data</strong> that comes with any web request,
						such as your IP address, browser type and the page you asked for. It
						is used to deliver the site, keep it secure and fix errors.
					</p>
					<p>
						<strong>Visit statistics</strong>, such as page views, referring
						sites and loading speed, measured with Cloudflare Web Analytics.
					</p>
					<p>We don’t use advertising or tracking cookies.</p>
				</Section>

				<Section title="How we use your email">
					<p>
						To tell you when Better Context opens. We don’t sell it or share it
						for anyone else’s marketing.
					</p>
				</Section>

				<Section title="Who processes it for us">
					<p>
						Cloudflare hosts the site and measures visits. Convex stores the
						waitlist. Both may process data outside your country.
					</p>
				</Section>

				<Section title="How long we keep it">
					<p>
						We keep your email until you ask us to delete it, or until we no
						longer need the waitlist.
					</p>
				</Section>

				<Section title="Your choices">
					<p>
						You can ask for a copy of your data, correct it, delete it, or leave
						the waitlist at any time. Email{" "}
						<a
							href={`mailto:${CONTACT_EMAIL}`}
							className="text-(--color-link) underline underline-offset-2"
						>
							{CONTACT_EMAIL}
						</a>
						.
					</p>
				</Section>

				<Section title="Changes">
					<p>
						If this policy changes, we’ll update this page and the date at the
						top.
					</p>
				</Section>
			</main>
			<SiteFooter />
		</>
	);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="mt-12">
			<h2 className="text-intro font-semibold">{title}</h2>
			<div className="mt-3 space-y-3 text-body">{children}</div>
		</section>
	);
}
