import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "#/components/closing";
import { SiteNav } from "#/components/site-nav";
import { CONTACT_EMAIL, OPERATOR, SITE_URL } from "#/content/site";

const TITLE = "Privacy policy · Better Context";
const DESCRIPTION =
	"What better-context.com and its app collect, why, who processes it, and how to have it deleted.";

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
					This policy covers the better-context.com website, its waitlist and
					the app at app.better-context.com. {OPERATOR} runs them and is
					responsible for the data described here.
				</p>

				<Section title="What we collect">
					<p>
						<strong>Your email address</strong>, if you join the waitlist, and
						the time you joined.
					</p>
					<p>
						<strong>Your Google profile</strong>, if you sign in to the app:
						your name, email address, profile picture and Google account ID. We
						ask Google for nothing else, and we never see your password.
					</p>
					<p>
						<strong>Technical data</strong> that comes with any web request,
						such as your IP address, browser type and the page you asked for. It
						is used to deliver the site and the app, keep them secure and fix
						errors.
					</p>
					<p>
						<strong>Visit statistics</strong>, such as page views, referring
						sites and loading speed, measured with Cloudflare Web Analytics.
					</p>
					<p>
						We don’t use advertising or tracking cookies. The app keeps you
						signed in with a token stored in your browser, which signing out
						removes.
					</p>
				</Section>

				<Section title="How we use it">
					<p>
						We use your waitlist email to tell you when Better Context opens,
						and your Google profile to sign you in and show whose account it is.
						We don’t sell either, or share them for anyone else’s marketing.
					</p>
				</Section>

				<Section title="Who processes it for us">
					<p>
						Cloudflare hosts the site and the app, and measures visits. Convex
						stores the waitlist and app accounts. Google handles sign-in. They
						may process data outside your country.
					</p>
				</Section>

				<Section title="How long we keep it">
					<p>
						We keep your waitlist email until you ask us to delete it, or until
						we no longer need the waitlist. We keep your Google profile until
						you ask us to delete your account.
					</p>
				</Section>

				<Section title="Your choices">
					<p>
						You can ask for a copy of your data, correct it, delete it, delete
						your account, or leave the waitlist at any time. Email{" "}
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
