import { api } from "@better-context/backend/api";
import {
	FIRST_MONTH,
	formatPrice,
} from "@better-context/backend/lib/commission";
import {
	CLAIM_DAYS,
	CLAIMS,
	FREE_CLAIMS,
	LAB_CREDITS,
	PRICE,
} from "@better-context/backend/lib/plan";
import { Button } from "@cloudflare/kumo/components/button";
import { useAuthActions } from "@convex-dev/auth/react";
import { CheckIcon } from "@phosphor-icons/react";
import {
	Link,
	useLocation,
	useNavigate,
	useSearch,
} from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { type ReactNode, useEffect, useState } from "react";
import choosePlan from "wobli/icons/choose-plan";
import loadingCube from "wobli/icons/loading-cube";
import { Waiting } from "../auth-gate";
import { AccessProvider, useStripe } from "../lib/access";
import { toasts } from "../lib/act";
import { forgetInvite, useClaimInvite } from "../lib/invite";
import { FrontDoor } from "./front-door";
import { Picture } from "./picture";

/**
 * Everything is paid but the first check. Someone new can look around and check
 * one draft; someone whose plan ended can still read and export.
 */
export function PlanGate({ children }: { children: ReactNode }) {
	const access = useQuery(api.billing.access);
	const { paid } = useSearch({ strict: false });
	const { pathname } = useLocation();
	const navigate = useNavigate();
	const active = access?.state === "active";
	const drafts = useQuery(api.scripts.list, paid ? {} : "skip");

	// Back from Stripe, and the payment has arrived. They go on where they were.
	useEffect(() => {
		if (!paid || !active || !drafts) return;
		toasts.add({
			title: "You’re subscribed",
			description: `Check up to ${CLAIMS} claims every ${CLAIM_DAYS} days, and save pages to your Library.`,
		});
		const [latest] = drafts;
		if (latest) {
			void navigate({
				to: "/scripts/$scriptId",
				params: { scriptId: latest._id },
				search: {},
				replace: true,
			});
		} else void navigate({ to: "/", search: {}, replace: true });
	}, [paid, active, drafts, navigate]);

	// An invite is for a first subscription, so it has done its work.
	const subscribed = access !== undefined && access.state !== "none";
	useEffect(() => {
		if (subscribed) forgetInvite();
	}, [subscribed]);

	if (access === undefined) return <Waiting />;
	if (paid && !active) return <Confirming />;
	// An invite is an offer, so its address opens on the price.
	const asked = pathname === "/subscribe" || pathname.startsWith("/r/");
	if (access.state === "none" && asked) {
		return <Paywall freeLeft={access.free?.scriptId === null} />;
	}
	return <AccessProvider value={access}>{children}</AccessProvider>;
}

/** Stripe tells our server about the payment, usually within seconds. */
function Confirming() {
	const [slow, setSlow] = useState(false);
	useEffect(() => {
		const timer = setTimeout(() => setSlow(true), 20_000);
		return () => clearTimeout(timer);
	}, []);
	return (
		<Waiting picture={<Picture icon={loadingCube} busy />}>
			<p role="status">Confirming your payment…</p>
			{slow && (
				<p className="max-w-xs text-sm text-kumo-subtle">
					This is taking longer than usual. If you paid, you won’t be charged
					again: this page opens by itself. If it doesn’t, write to
					hello@better-context.com.
				</p>
			)}
		</Waiting>
	);
}

const INCLUDED = [
	`Drafts checked line by line, up to ${CLAIMS} claims every ${CLAIM_DAYS} days`,
	"Your links opened, to see if they say what you wrote",
	"Quotes compared word for word, and fixed in one press",
	"Your own pages and PDFs searched first",
	"Posts and articles with their sources, and source cards",
	"Your quoted pages re-read every week",
	`Labs: scrape, search and look things up, ${LAB_CREDITS} credits every ${CLAIM_DAYS} days`,
];

function Paywall({ freeLeft }: { freeLeft: boolean }) {
	const { open, opening } = useStripe("checkout");
	const user = useQuery(api.users.current);
	const { signOut } = useAuthActions();
	const claim = useClaimInvite();
	const invited = useQuery(api.referrals.invited);
	if (claim === undefined || invited === undefined) return <Waiting />;
	return (
		<FrontDoor
			title="Subscribe to Better Context"
			picture={<Picture icon={choosePlan} />}
		>
			<p>
				{invited && `${formatPrice(FIRST_MONTH)} for the first month, then `}
				{PRICE} until you cancel, which you can do any time in Settings. What
				you saved stays yours to read and export.
			</p>
			<ul className="flex flex-col gap-2">
				{INCLUDED.map((item) => (
					<li key={item} className="flex gap-2">
						<CheckIcon className="mt-1 size-3.5 shrink-0" weight="bold" />
						{item}
					</li>
				))}
			</ul>
			<Button
				variant="primary"
				className="w-full justify-center"
				loading={opening}
				onClick={open}
			>
				{invited ? `Subscribe for ${formatPrice(FIRST_MONTH)}` : "Subscribe"}
			</Button>
			{freeLeft && (
				<Link to="/" className="text-center text-kumo-link underline">
					Check one draft free first, up to {FREE_CLAIMS} claims
				</Link>
			)}
			<p className="text-sm text-kumo-subtle">
				{invited
					? "Your invite is applied. There’s nothing to type in."
					: "Have a code? Add it on the next page, before you pay."}
			</p>
			{(claim === "used" || claim === "unknown") && (
				<p className="text-sm text-kumo-subtle">
					{claim === "used"
						? "This Google account has used an invite before, so the half-price month doesn’t apply again."
						: "The invite you opened doesn’t work any more."}
				</p>
			)}
			<p className="text-sm text-kumo-subtle">
				Signed in as {user?.email ?? user?.name ?? "…"}.{" "}
				<button type="button" className="underline" onClick={signOut}>
					Use another account
				</button>
			</p>
		</FrontDoor>
	);
}
