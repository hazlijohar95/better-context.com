import { api } from "@better-context/backend/api";
import {
	FIRST_MONTH,
	formatPrice,
	PRICE,
} from "@better-context/backend/lib/commission";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import loginSuccess from "wobli/icons/login-success";
import { PageTitle } from "../components/page-title";
import { Picture } from "../components/picture";
import { ScreenTitle, TopBar } from "../components/screen";

const TITLE = "Your first month of Better Context is half price";
const DESCRIPTION = `${formatPrice(FIRST_MONTH)} for the first month, then ${formatPrice(PRICE)} a month. Check the facts, quotes and links in a draft before you post it.`;

/**
 * A referral link. Someone new never gets this far: the sign-in screen and the
 * paywall show the offer at this address. This is for people already inside.
 */
export const Route = createFileRoute("/r/$code")({
	head: () => ({
		meta: [
			{ property: "og:title", content: TITLE },
			{ property: "og:description", content: DESCRIPTION },
			{ property: "og:site_name", content: "Better Context" },
			{
				property: "og:image",
				content: "https://better-context.com/images/share.jpg",
			},
			{ name: "twitter:card", content: "summary_large_image" },
		],
	}),
	component: AlreadyIn,
});

function AlreadyIn() {
	const { code } = Route.useParams();
	const mine = useQuery(api.referrals.overview)?.referrer?.code === code;
	return (
		<>
			<PageTitle>Invite</PageTitle>
			<TopBar>
				<ScreenTitle>
					{mine ? "This is your own link" : "You’re already in"}
				</ScreenTitle>
			</TopBar>
			<div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
				<Picture icon={loginSuccess} />
				<p className="max-w-sm text-kumo-subtle">
					{mine
						? "It works. Send it to someone who doesn’t use Better Context yet."
						: "Invites are for people who haven’t subscribed before. You can invite friends with a link of your own."}
				</p>
				<Link to="/invite" className="text-kumo-link underline">
					{mine ? "See how it’s doing" : "Get your link"}
				</Link>
			</div>
		</>
	);
}
