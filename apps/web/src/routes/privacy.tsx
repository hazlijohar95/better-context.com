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
					This policy covers the better-context.com website and the app at
					app.better-context.com. {OPERATOR} runs them and is responsible for
					the data described here.
				</p>

				<Section title="What we collect">
					<p>
						<strong>Your Google profile</strong>, if you sign in to the app:
						your name, email address, profile picture and Google account ID. We
						ask Google for nothing else, and we never see your password.
					</p>
					<p>
						<strong>What you put in the app</strong>: the links and drafts you
						paste, the text of files you add, the pages we read for you, and the
						quotes and caveats you keep. A file itself never leaves your
						computer, only its text. If you make clips, we keep how you left
						them, and the name, colour and logo you sign them with.
					</p>
					<p>
						<strong>What you do in the app</strong>, as a short list of events:
						that you checked, fixed or finished a draft, or made a card or clip,
						and when. It never holds what you wrote. If a screen breaks, we also
						keep the error message, without your name.
					</p>
					<p>
						<strong>Your subscription</strong>: its status and your payment
						history. Stripe collects your card details. We never see them.
					</p>
					<p>
						<strong>Referrals</strong>, if you use them: which link you came
						through or whom you invited, what was earned, and the PayPal address
						you want to be paid at. The link you came through stays in your
						browser for up to 60 days. When a referred friend first pays, we
						compare Stripe’s reference number for the card with those of the
						referrer and their other friends, to catch people inviting
						themselves.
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
						We use your Google profile to sign you in, bill you and show whose
						account it is. We use what you put in the app to save your quotes,
						check your drafts, re-read the pages you quoted and tell you when
						one no longer says it. You can turn those emails off in Settings.
						The events show us whether the app works for people. We don’t sell
						any of it, or share it for anyone else’s marketing.
					</p>
					<p>
						People who open your referral link see your first name. If you came
						through someone’s link, they see when you joined, how many months
						you have paid for and what they earned, but not who you are.
					</p>
					<p>
						When you check a draft, all of it goes to Anthropic’s AI to find its
						factual claims. Then each claim goes to it with parts of the pages
						and files that could settle it, including your own. We open the
						links in your draft. Only searches about its claims go to a search
						engine, with the sites you chose to search first or never use. Your
						draft and your files never do. If you ask for cuts of a clip, or for
						a change to one, its quotes, their sources, their caveats and what
						you ask go to Anthropic’s AI too. Your logo doesn’t.
					</p>
					<p>
						Labs is separate. What you type or upload there goes to Context.dev,
						which answers it. We keep what you asked and the answer with your
						account for 30 days, so you can open it again. In Settings you can
						turn that off, or clear it at any time. Uploaded files, and any
						cookies, passwords or steps on a page you add to a request, aren’t
						kept with it. We can also see the requests in our log at
						Context.dev.
					</p>
				</Section>

				<Section title="Who processes it for us">
					<p>
						Cloudflare hosts the site and the app, measures visits and sends our
						emails. Convex stores app accounts and what you save. Google handles
						sign-in. Stripe handles payments. PayPal sends referral payouts.
						Anthropic’s AI checks drafts and suggests clips, and may keep what
						it is sent for up to 30 days. Context.dev searches the web and opens
						the pages you save or link to, and answers what you ask in Labs.
						They may process data outside your country.
					</p>
				</Section>

				<Section title="How long we keep it">
					<p>
						We keep your account and what you saved until you delete it, and the
						events for as long as the account. Something you remove in the app
						is deleted for good after 30 days, except a quote or page that one
						of your drafts still uses as a source. Answers from Labs go after 30
						days, and a day after you remove one. Deleting your account, in
						Settings, deletes all of it straight away, except for referral and
						payment records. We keep those for as long as the law requires. For
						a referral they include a scrambled form of your email address, so
						the same account can’t use an invite twice. We keep the same
						scrambled form if you used the free check, so it stays one per
						person. Error messages go after 30 days.
					</p>
				</Section>

				<Section title="Your choices">
					<p>
						In Settings you can download your drafts and your Library, or delete
						your account. You can also ask us for a copy of your data, or to
						correct or delete it, at any time. Email{" "}
						<a
							href={`mailto:${CONTACT_EMAIL}`}
							className="text-brand underline underline-offset-2"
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
