import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { formatMoney } from "@better-context/backend/lib/commission";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { Input } from "@cloudflare/kumo/components/input";
import { useAuthActions } from "@convex-dev/auth/react";
import { createFileRoute } from "@tanstack/react-router";
import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { PageTitle } from "../components/page-title";
import { Section } from "../components/section";
import { type Access, useStripe } from "../lib/access";
import { attempt } from "../lib/act";

export const Route = createFileRoute("/settings")({ component: Settings });

function Settings() {
	const user = useQuery(api.users.current);
	const access = useQuery(api.billing.access);
	return (
		<div className="mx-auto flex max-w-2xl flex-col gap-10">
			<PageTitle>Settings</PageTitle>
			<h1 className="text-xl font-semibold">Settings</h1>
			<Section title="Subscription">
				{access && <Plan access={access} />}
			</Section>
			<Section title="Account">
				<p>
					{user?.name}
					{user?.email && (
						<span className="block text-kumo-subtle">{user.email}</span>
					)}
				</p>
			</Section>
			<Section title="Delete account">
				<p className="text-kumo-subtle">
					Cancels your subscription now and deletes every page, quote and
					script. This can’t be undone.
				</p>
				<DeleteAccount />
			</Section>
		</div>
	);
}

function Plan({ access }: { access: Access }) {
	const active = access.state === "active";
	const { open, opening } = useStripe(active ? "portal" : "checkout");
	return (
		<>
			<p>
				{active
					? access.endsAt
						? `$18 a month. Ends on ${formatDay(access.endsAt)}.`
						: access.paymentFailed
							? "$18 a month. Your last payment didn’t go through."
							: "$18 a month. Active."
					: "Ended. You can still read and export what you saved."}
			</p>
			<Button loading={opening} onClick={open}>
				{active ? "Card, invoices and cancelling" : "Subscribe, $18 a month"}
			</Button>
		</>
	);
}

/** The one thing that can't be undone, so the one thing that asks first. */
function DeleteAccount() {
	const [open, setOpen] = useState(false);
	const [typed, setTyped] = useState("");
	const [busy, setBusy] = useState(false);
	const remove = useAction(api.account.remove);
	const { signOut } = useAuthActions();
	const referrer = useQuery(api.referrals.overview)?.referrer;
	const unpaid = referrer ? referrer.pending + referrer.ready : 0;
	return (
		<Dialog.Root open={open} onOpenChange={(next) => !busy && setOpen(next)}>
			<Dialog.Trigger
				render={<Button variant="secondary-destructive">Delete account</Button>}
			/>
			<Dialog className="p-6">
				<Dialog.Title className="text-lg font-semibold">
					Delete your account?
				</Dialog.Title>
				<Dialog.Description className="mt-2 text-kumo-subtle">
					Every page, quote and script goes, and your subscription stops today.
					We can’t bring any of it back.
				</Dialog.Description>
				{unpaid > 0 && (
					<p className="mt-2 font-medium">
						You also give up {formatMoney(unpaid)} of referral earnings that
						isn’t in a payout yet.
					</p>
				)}
				<form
					className="mt-5 flex flex-col gap-5"
					onSubmit={async (event) => {
						event.preventDefault();
						if (typed !== "delete") return;
						setBusy(true);
						const done = await attempt("Your account wasn’t deleted", remove());
						if (done === undefined) setBusy(false);
						else signOut();
					}}
				>
					<Input
						label="Type “delete” to confirm"
						autoComplete="off"
						value={typed}
						onChange={(event) => setTyped(event.target.value)}
					/>
					<div className="flex gap-2">
						<Button
							type="submit"
							variant="destructive"
							disabled={typed !== "delete"}
							loading={busy}
						>
							Delete everything
						</Button>
						<Button disabled={busy} onClick={() => setOpen(false)}>
							Keep my account
						</Button>
					</div>
				</form>
			</Dialog>
		</Dialog.Root>
	);
}
