import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import {
	earnedOver,
	FIRST_MONTH,
	formatMoney,
	formatPrice,
	HOLD_DAYS,
	MIN_PAYOUT,
	PRICE,
	rateFor,
	TIERS,
} from "@better-context/backend/lib/commission";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { ClipboardText } from "@cloudflare/kumo/components/clipboard-text";
import { Input } from "@cloudflare/kumo/components/input";
import { SkeletonLine } from "@cloudflare/kumo/components/loader";
import { Table } from "@cloudflare/kumo/components/table";
import { ShareNetworkIcon, WarningIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import teamInvite from "wobli/icons/team-invite";
import { DataTable, LoadingRows, ROW } from "../components/data-table";
import { PageTitle } from "../components/page-title";
import { Picture } from "../components/picture";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { Figures, Section } from "../components/section";
import { attempt, toasts } from "../lib/act";

export const Route = createFileRoute("/invite")({ component: Invite });

type Referrer = NonNullable<
	FunctionReturnType<typeof api.referrals.overview>["referrer"]
>;
type Friend = FunctionReturnType<typeof api.referrals.friends>["page"][number];

function Invite() {
	const overview = useQuery(api.referrals.overview);
	return (
		<>
			<PageTitle>Invite friends</PageTitle>
			<TopBar>
				<ScreenTitle>Invite friends</ScreenTitle>
			</TopBar>
			<Page>
				{overview === undefined ? (
					<LoadingRows label="Loading your invites" />
				) : (
					<Program {...overview} />
				)}
			</Page>
		</>
	);
}

function Program({
	open,
	referrer,
}: FunctionReturnType<typeof api.referrals.overview>) {
	return (
		<div className="max-w-3xl px-6">
			<Section title="Your link">
				<p>
					A friend’s first month is half price, {formatPrice(FIRST_MONTH)}. You
					get a share of every payment they make, for as long as they subscribe.
				</p>
				{referrer ? (
					<YourLink referrer={referrer} open={open} />
				) : (
					<Start open={open} />
				)}
			</Section>
			<Section title="Your share">
				<Figures
					items={TIERS.map(({ rate, through }, index) => ({
						label:
							through === null
								? "After that, no end"
								: `Months ${index === 0 ? 1 : (TIERS[index - 1]?.through ?? 0) + 1}–${through}`,
						value: `${rate}%`,
					}))}
				/>
				<p className="text-sm text-kumo-subtle">
					A friend who stays a year earns you {formatMoney(earnedOver(12))},
					then {formatMoney((PRICE * rateFor(13)) / 100)} a month.
				</p>
			</Section>
			{referrer && <Earnings referrer={referrer} />}
			{referrer && <Friends referrer={referrer} />}
			{referrer && referrer.payouts.length > 0 && (
				<Payouts payouts={referrer.payouts} />
			)}
			<Rules />
		</div>
	);
}

function Start({ open }: { open: boolean }) {
	const join = useMutation(api.referrals.join);
	const [busy, setBusy] = useState(false);
	if (!open) {
		return (
			<Banner
				variant="secondary"
				description="We aren’t taking new referrers at the moment."
			/>
		);
	}
	return (
		<div className="flex flex-col items-start gap-3">
			<Button
				variant="primary"
				loading={busy}
				onClick={async () => {
					setBusy(true);
					await attempt("Your link wasn’t created", join({}));
					setBusy(false);
				}}
			>
				Get my link
			</Button>
			<p className="text-sm text-kumo-subtle">
				Your link has your first name in it, and people who open it see that you
				invited them.
			</p>
		</div>
	);
}

function YourLink({ referrer, open }: { referrer: Referrer; open: boolean }) {
	if (referrer.state === "blocked") {
		return (
			<Banner
				variant="alert"
				icon={<WarningIcon weight="fill" />}
				title="Your link is turned off"
				description="It doesn’t earn anything at the moment. Write to hello@better-context.com and we’ll look at it together."
			/>
		);
	}
	if (!open) {
		return (
			<Banner
				variant="secondary"
				title="New invites are paused"
				description="Your link doesn’t work at the moment. Friends you already invited keep earning for you."
			/>
		);
	}
	const url = `${window.location.origin}/r/${referrer.code}`;
	const share = {
		url,
		text: "I use Better Context to keep what I read with its source. Your first month is half price:",
	};
	return (
		<div className="flex w-full flex-wrap items-center gap-2">
			<ClipboardText
				text={url.replace(/^https?:\/\//, "")}
				textToCopy={url}
				className="min-w-0 flex-1 basis-64"
				tooltip={{ text: "Copy link", copiedText: "Copied" }}
			/>
			{typeof navigator.share === "function" && (
				<Button
					icon={ShareNetworkIcon}
					onClick={() => {
						navigator.share(share).catch((error: unknown) => {
							// Closing the share sheet isn't a failure.
							if (error instanceof DOMException && error.name === "AbortError")
								return;
							toasts.add({ title: "Sharing didn’t open. Copy the link." });
						});
					}}
				>
					Share
				</Button>
			)}
		</div>
	);
}

function Earnings({ referrer }: { referrer: Referrer }) {
	const { pending, ready, due, paid } = referrer;
	return (
		<Section title="Your earnings">
			<Figures
				items={[
					{
						label: "On hold",
						value: formatMoney(pending),
						note: `For ${HOLD_DAYS} days after each payment`,
					},
					{
						label: "Ready",
						value: formatMoney(ready),
						note: "For the next payout",
					},
					...(due > 0
						? [
								{
									label: "Being sent",
									value: formatMoney(due),
									note: "To your PayPal",
								},
							]
						: []),
					{ label: "Paid", value: formatMoney(paid) },
				]}
			/>
			<p className="text-sm text-kumo-subtle">{nextPayout(referrer)}</p>
			<PayPal referrer={referrer} />
		</Section>
	);
}

function nextPayout({ ready, paypal }: Referrer): string {
	if (ready < 0) {
		return `A payment was refunded after we had paid you for it, so ${formatMoney(-ready)} comes off your next earnings.`;
	}
	if (ready < MIN_PAYOUT) {
		return `Payouts are prepared on the 1st of each month, from ${formatPrice(MIN_PAYOUT)}. You need ${formatMoney(MIN_PAYOUT - ready)} more in Ready.`;
	}
	return paypal
		? "This goes into the payout we prepare on the 1st of next month."
		: "You have enough for a payout. Add your PayPal address to get it.";
}

function PayPal({ referrer }: { referrer: Referrer }) {
	const save = useMutation(api.referrals.setPaypal);
	const [typed, setTyped] = useState<string>();
	const [busy, setBusy] = useState(false);
	const value = typed ?? referrer.paypal ?? "";
	const changed = value.trim() !== (referrer.paypal ?? "");
	return (
		<form
			className="flex w-full flex-col gap-3"
			onSubmit={async (event) => {
				event.preventDefault();
				if (!changed || busy) return;
				setBusy(true);
				const done = await attempt(
					"Your PayPal address wasn’t saved",
					save({ email: value }),
				);
				setBusy(false);
				if (done === undefined) return;
				setTyped(undefined);
				toasts.add({ title: "PayPal address saved" });
			}}
		>
			{referrer.payoutProblem && (
				<Banner
					variant="alert"
					icon={<WarningIcon weight="fill" />}
					title={referrer.payoutProblem}
					description="Your money is back in Ready. Add an address that can receive it."
				/>
			)}
			<div className="flex w-full flex-wrap items-end gap-2">
				<div className="min-w-0 flex-1 basis-64">
					<Input
						label="PayPal email"
						type="email"
						autoComplete="email"
						placeholder="you@example.com"
						className="w-full"
						value={value}
						onChange={(event) => setTyped(event.target.value)}
					/>
				</div>
				<Button
					type="submit"
					loading={busy}
					disabled={!changed || !value}
					title={changed ? undefined : "Nothing has changed"}
				>
					Save
				</Button>
			</div>
		</form>
	);
}

function Friends({ referrer }: { referrer: Referrer }) {
	const friends = usePaginatedQuery(
		api.referrals.friends,
		{},
		{ initialNumItems: 20 },
	);
	return (
		<Section title="Friends">
			{friends.status === "LoadingFirstPage" ? (
				<SkeletonLine className="w-48" />
			) : friends.results.length === 0 ? (
				<div className="flex items-center gap-4">
					<Picture icon={teamInvite} size={96} />
					<p className="text-kumo-subtle">
						Nobody yet. A friend shows up here once they sign in with your link.
					</p>
				</div>
			) : (
				<>
					<p className="text-sm text-kumo-subtle">
						{referrer.joined} signed in, {referrer.subscribed} subscribed. We
						don’t show who they are.
					</p>
					<DataTable
						head={
							<>
								<Table.Head className="w-32">Joined</Table.Head>
								<Table.Head>So far</Table.Head>
								<Table.Head className="w-28 text-right">You earned</Table.Head>
							</>
						}
					>
						{friends.results.map((friend) => (
							<Table.Row key={friend._id} className={ROW}>
								<Table.Cell>{formatDay(friend.joinedAt)}</Table.Cell>
								<Table.Cell className="text-kumo-subtle">
									<span className="flex flex-wrap items-center gap-x-2 gap-y-1">
										{progress(friend)}
										{friend.state === "review" && (
											<Badge variant="warning">Being checked</Badge>
										)}
									</span>
								</Table.Cell>
								<Table.Cell className="text-right tabular-nums">
									{formatMoney(friend.earned)}
								</Table.Cell>
							</Table.Row>
						))}
					</DataTable>
					{friends.status !== "Exhausted" && (
						<Button
							size="sm"
							loading={friends.status === "LoadingMore"}
							onClick={() => friends.loadMore(20)}
						>
							Show more
						</Button>
					)}
				</>
			)}
		</Section>
	);
}

function progress({ state, access, paidMonths }: Friend): string {
	if (state === "rejected") return "Doesn’t count, see the rules";
	if (paidMonths === 0) return "Hasn’t subscribed yet";
	const months = `${paidMonths} ${paidMonths === 1 ? "month" : "months"} paid`;
	return access === "active"
		? `${months}, ${rateFor(paidMonths + 1)}% of the next`
		: `${months}, then stopped`;
}

const PAYOUT = {
	due: "Being sent",
	paid: "Paid",
	returned: "Couldn’t be sent",
} as const;

function Payouts({ payouts }: { payouts: Referrer["payouts"] }) {
	return (
		<Section title="Payouts">
			<DataTable
				head={
					<>
						<Table.Head className="w-32">Date</Table.Head>
						<Table.Head>Payout</Table.Head>
						<Table.Head className="w-28 text-right">Amount</Table.Head>
					</>
				}
			>
				{payouts.map((payout) => (
					<Table.Row key={payout._id} className={ROW}>
						<Table.Cell>{formatDay(payout.at)}</Table.Cell>
						<Table.Cell className="text-kumo-subtle">
							{PAYOUT[payout.state]}
						</Table.Cell>
						<Table.Cell className="text-right tabular-nums">
							{formatMoney(payout.amount)}
						</Table.Cell>
					</Table.Row>
				))}
			</DataTable>
		</Section>
	);
}

const RULES = [
	"A friend counts if they have never subscribed and sign in with your link within 60 days of opening it.",
	"The first link someone signs in with is the one that counts.",
	"You earn on what they pay before tax. The months are the ones they paid for, so a break doesn’t use any up.",
	`We hold each amount for ${HOLD_DAYS} days. If a payment is refunded or disputed, its share goes back, even after a payout.`,
	"Inviting yourself doesn’t count. We compare the cards people pay with, and a person decides when they match.",
	`Payouts are in US dollars, to PayPal, prepared on the 1st of each month from ${formatPrice(MIN_PAYOUT)}. Any tax on them is yours to pay.`,
	"If you delete your account, you give up what isn’t in a payout yet.",
];

function Rules() {
	return (
		<Section title="The rules">
			<ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-kumo-subtle">
				{RULES.map((rule) => (
					<li key={rule}>{rule}</li>
				))}
			</ul>
		</Section>
	);
}
