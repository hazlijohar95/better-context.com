import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { formatMoney } from "@better-context/backend/lib/commission";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import { DownloadSimpleIcon, WarningIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { NotHere } from "../components/not-here";
import { PageTitle } from "../components/page-title";
import { Figures, Section } from "../components/section";
import { attempt, download, offerUndo, toasts } from "../lib/act";

export const Route = createFileRoute("/owner")({ component: Owner });

/** For whoever runs Better Context. The server checks again on every call. */
function Owner() {
	const user = useQuery(api.users.current);
	if (user === undefined) return <Waiting />;
	return user?.owner ? <Referrals /> : <NotHere />;
}

function Waiting() {
	return (
		<div className="grid place-items-center py-24">
			<Loader aria-label="Loading" />
		</div>
	);
}

type Program = FunctionReturnType<typeof api.owner.program>;
type Payout = FunctionReturnType<typeof api.payouts.due>[number];
type Review = FunctionReturnType<typeof api.owner.reviews>[number];

function Referrals() {
	const program = useQuery(api.owner.program);
	const payouts = useQuery(api.payouts.due);
	const reviews = useQuery(api.owner.reviews);
	if (!program || !payouts || !reviews) return <Waiting />;
	return (
		<div className="mx-auto flex max-w-4xl flex-col gap-10">
			<PageTitle>Referrals</PageTitle>
			<div className="flex flex-col gap-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h1 className="text-xl font-semibold">Referrals</h1>
					<OpenSwitch open={program.open} />
				</div>
				<Health program={program} />
				<Figures
					items={[
						{
							label: "Owed",
							value: formatMoney(program.pending + program.ready + program.due),
							note: `${formatMoney(program.pending)} on hold, ${formatMoney(program.ready)} ready`,
						},
						{
							label: "To send now",
							value: formatMoney(program.due),
							note: count(payouts.length, "payout"),
						},
						{ label: "Paid so far", value: formatMoney(program.paid) },
						{
							label: "Friends subscribed",
							value: program.subscribed.toLocaleString("en"),
							note: `Of ${program.joined.toLocaleString("en")} who signed in, from ${count(program.referrers, "referrer")}`,
						},
					]}
				/>
			</div>
			{reviews.length > 0 && <Reviews reviews={reviews} />}
			<Due payouts={payouts} />
			<Referrers />
		</div>
	);
}

const count = (n: number, thing: string) =>
	`${n.toLocaleString("en")} ${thing}${n === 1 ? "" : "s"}`;

function Health({ program }: { program: Program }) {
	if (program.mismatches) {
		return (
			<Banner
				variant="error"
				icon={<WarningIcon weight="fill" />}
				title={`${count(program.mismatches, "balance")} didn’t match the ledger`}
				description="Don’t send payouts until this is explained. The Convex logs name each referrer and show both numbers."
			/>
		);
	}
	return (
		<p className="text-sm text-kumo-subtle">
			{program.auditedAt
				? `Every balance matched its ledger on ${formatDay(program.auditedAt)}.`
				: "Balances are checked against the ledger every night. The first check hasn’t run yet."}
		</p>
	);
}

function OpenSwitch({ open }: { open: boolean }) {
	const setOpen = useMutation(api.owner.setOpen);
	return (
		<Button
			size="sm"
			onClick={async () => {
				const done = await attempt("Nothing changed", setOpen({ open: !open }));
				if (done === undefined) return;
				toasts.add({
					title: open ? "New invites are paused" : "Invites are open",
				});
			}}
		>
			{open ? "Pause new invites" : "Open invites again"}
		</Button>
	);
}

const FLAGS = {
	own_card: "Paid with the referrer’s own card",
	shared_card: "Paid with the same card as another friend",
} as const;

function Reviews({ reviews }: { reviews: Review[] }) {
	const decide = useMutation(api.owner.review);
	const [busy, setBusy] = useState<string>();
	const answer = async (review: Review, accept: boolean) => {
		setBusy(review._id);
		const done = await attempt(
			"Your answer wasn’t saved",
			decide({ referralId: review._id, accept }),
		);
		setBusy(undefined);
		if (done !== undefined) {
			toasts.add({ title: accept ? "Counted" : "Not counted" });
		}
	};
	return (
		<Section title="Needs your eye">
			<p className="text-sm text-kumo-subtle">
				Their commissions are held until you answer. A shared card can be a
				couple or a company. It can also be one person with two accounts.
			</p>
			<ul className="w-full divide-y divide-kumo-hairline rounded-lg bg-kumo-base ring ring-kumo-hairline">
				{reviews.map((review) => (
					<li
						key={review._id}
						className="flex flex-wrap items-center justify-between gap-4 p-4"
					>
						<div className="flex min-w-0 flex-col gap-1">
							<span className="font-medium">
								{review.flag ? FLAGS[review.flag] : "Flagged"}
							</span>
							<span className="text-sm break-words text-kumo-subtle">
								{who(review.referrer)} invited {who(review.friend)}.{" "}
								{count(review.paidMonths, "month")} paid,{" "}
								{formatMoney(review.held)} commission.
							</span>
						</div>
						<div className="flex gap-2">
							<Button
								size="sm"
								disabled={busy === review._id}
								onClick={() => answer(review, true)}
							>
								Count it
							</Button>
							<Button
								size="sm"
								variant="secondary-destructive"
								disabled={busy === review._id}
								onClick={() => answer(review, false)}
							>
								Don’t count it
							</Button>
						</div>
					</li>
				))}
			</ul>
		</Section>
	);
}

function who({ name, email }: { name: string | null; email: string | null }) {
	if (name && email) return `${name} (${email})`;
	return name ?? email ?? "a deleted account";
}

function Due({ payouts }: { payouts: Payout[] }) {
	const prepare = useMutation(api.payouts.prepareNow);
	return (
		<Section
			title="Payouts to send"
			action={
				payouts.length > 0 ? (
					<Button
						size="sm"
						icon={DownloadSimpleIcon}
						onClick={() => download("referral-payouts.csv", csv(payouts))}
					>
						Download CSV
					</Button>
				) : (
					<Button
						size="sm"
						onClick={async () => {
							const done = await attempt("Nothing was prepared", prepare({}));
							if (done === undefined) return;
							toasts.add({
								title: "Preparing payouts",
								description: "Anyone who is owed enough shows up here.",
							});
						}}
					>
						Prepare now
					</Button>
				)
			}
		>
			{payouts.length === 0 ? (
				<p className="text-kumo-subtle">
					Nothing to send. Payouts are prepared on the 1st of each month.
				</p>
			) : (
				<>
					<p className="text-sm text-kumo-subtle">
						Send each one from PayPal, then mark it here.
					</p>
					<ul className="w-full divide-y divide-kumo-hairline rounded-lg bg-kumo-base ring ring-kumo-hairline">
						{payouts.map((payout) => (
							<PayoutRow key={payout._id} payout={payout} />
						))}
					</ul>
				</>
			)}
		</Section>
	);
}

function PayoutRow({ payout }: { payout: Payout }) {
	const paid = useMutation(api.payouts.settlePaid);
	const undo = useMutation(api.payouts.undoPaid);
	const giveBack = useMutation(api.payouts.giveBack);
	const [busy, setBusy] = useState(false);
	const payoutId = payout._id;
	const amount = formatMoney(payout.amount);
	return (
		<li className="flex flex-wrap items-center justify-between gap-4 p-4">
			<div className="flex min-w-0 flex-col gap-1">
				<span className="flex items-center gap-2 font-medium">
					{amount} to {payout.name}
					{payout.state === "blocked" && (
						<Badge variant="warning">Blocked</Badge>
					)}
				</span>
				<span className="text-sm break-all text-kumo-subtle">
					{payout.paypal}, prepared {formatDay(payout.preparedAt)}
				</span>
			</div>
			<div className="flex gap-2">
				<Button
					size="sm"
					variant="primary"
					disabled={busy}
					onClick={async () => {
						setBusy(true);
						const done = await attempt(
							"The payout wasn’t marked",
							paid({ payoutId }),
						);
						setBusy(false);
						if (done === undefined) return;
						offerUndo(`${amount} to ${payout.name} marked paid`, () => {
							void attempt(
								"The payout is still marked paid",
								undo({ payoutId }),
							);
						});
					}}
				>
					Mark paid
				</Button>
				<Button
					size="sm"
					disabled={busy}
					title="Puts the money back in their balance and asks them for another address"
					onClick={async () => {
						setBusy(true);
						const done = await attempt(
							"Nothing changed",
							giveBack({ payoutId }),
						);
						setBusy(false);
						if (done === undefined) return;
						toasts.add({
							title: "Back in their balance",
							description: "We’ve asked them for another PayPal address.",
						});
					}}
				>
					Couldn’t send
				</Button>
			</div>
		</li>
	);
}

/** Addresses are checked on the way in, so none can start a formula. */
function csv(payouts: Payout[]): Blob {
	const rows = payouts.map(({ _id, amount, paypal }) =>
		[paypal, (amount / 100).toFixed(2), "USD", _id].join(","),
	);
	return new Blob([["email,amount,currency,reference", ...rows].join("\n")], {
		type: "text/csv",
	});
}

function Referrers() {
	const referrers = usePaginatedQuery(
		api.owner.referrers,
		{},
		{ initialNumItems: 25 },
	);
	const setBlocked = useMutation(api.owner.setBlocked);
	return (
		<Section title="Referrers">
			{referrers.status === "LoadingFirstPage" ? (
				<Loader aria-label="Loading referrers" />
			) : referrers.results.length === 0 ? (
				<p className="text-kumo-subtle">Nobody has made a link yet.</p>
			) : (
				<div className="w-full overflow-x-auto rounded-lg bg-kumo-base ring ring-kumo-hairline">
					<table className="w-full text-left text-sm">
						<thead className="text-kumo-subtle">
							<tr className="border-b border-kumo-hairline *:px-4 *:py-3 *:font-normal">
								<th>Referrer</th>
								<th className="text-right">Signed in</th>
								<th className="text-right">Subscribed</th>
								<th className="text-right">Owed</th>
								<th className="text-right">Paid</th>
								<th>
									<span className="sr-only">Actions</span>
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-kumo-hairline">
							{referrers.results.map((referrer) => {
								const { pending, ready, due } = referrer;
								const blocked = referrer.state === "blocked";
								return (
									<tr
										key={referrer._id}
										className="*:px-4 *:py-3 *:tabular-nums"
									>
										<td>
											<span className="block font-medium">
												{referrer.name ?? referrer.email ?? "Deleted account"}
											</span>
											<span className="text-kumo-subtle">{referrer.code}</span>
										</td>
										<td className="text-right">{referrer.joined}</td>
										<td className="text-right">{referrer.subscribed}</td>
										<td className="text-right">
											{formatMoney(pending + ready + due)}
										</td>
										<td className="text-right">{formatMoney(referrer.paid)}</td>
										<td className="text-right">
											{referrer.state === "left" ? (
												<span className="text-kumo-subtle">Left</span>
											) : (
												<Button
													size="sm"
													variant="ghost"
													className="ml-auto"
													onClick={() =>
														attempt(
															"Nothing changed",
															setBlocked({
																referrerId: referrer._id,
																blocked: !blocked,
															}),
														)
													}
												>
													{blocked ? "Unblock" : "Block"}
												</Button>
											)}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			)}
			{(referrers.status === "CanLoadMore" ||
				referrers.status === "LoadingMore") && (
				<Button
					className="self-center"
					loading={referrers.status === "LoadingMore"}
					onClick={() => referrers.loadMore(25)}
				>
					Show more
				</Button>
			)}
		</Section>
	);
}
