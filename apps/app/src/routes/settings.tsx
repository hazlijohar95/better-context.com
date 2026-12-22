import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { formatMoney } from "@better-context/backend/lib/commission";
import {
	CLAIM_DAYS,
	LAB_CREDITS,
	LAB_DAYS,
	PRICE,
} from "@better-context/backend/lib/plan";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { Input } from "@cloudflare/kumo/components/input";
import { SkeletonLine } from "@cloudflare/kumo/components/loader";
import { Meter } from "@cloudflare/kumo/components/meter";
import { Radio } from "@cloudflare/kumo/components/radio";
import { Switch } from "@cloudflare/kumo/components/switch";
import { useAuthActions } from "@convex-dev/auth/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAction, useConvex, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ClaimsLeft } from "../components/claims-left";
import { PrivacyLink } from "../components/front-door";
import { ClearRuns, useLatestRuns } from "../components/labs/runs";
import { PageTitle } from "../components/page-title";
import { Page, ScreenTitle, TopBar } from "../components/screen";
import { Section } from "../components/section";
import { Sites } from "../components/sites";
import { type Access, useLabCredits, useStripe } from "../lib/access";
import { attempt, download, fileName } from "../lib/act";
import { everything } from "../lib/take-out";
import { setTheme, type Theme, useTheme } from "../lib/theme";

export const Route = createFileRoute("/settings")({ component: Settings });

function Settings() {
	const user = useQuery(api.users.current);
	const access = useQuery(api.billing.access);
	return (
		<>
			<PageTitle>Settings</PageTitle>
			<TopBar>
				<ScreenTitle>Settings</ScreenTitle>
			</TopBar>
			<Page>
				<div className="max-w-3xl px-6">
					<Section title="Subscription">
						{access ? (
							<Plan access={access} />
						) : (
							<SkeletonLine className="w-48" />
						)}
					</Section>
					<Section title="Account">
						<p>
							{user?.name}
							{user?.email && (
								<span className="block text-kumo-subtle">{user.email}</span>
							)}
						</p>
					</Section>
					<Section title="Appearance">
						<Appearance />
					</Section>
					<Section id="labs" title="Labs">
						<Credits />
						{user && <History on={user.labHistory} />}
					</Section>
					{user && user.emails !== null && (
						<Section title="Email">
							<Emails on={user.emails} />
						</Section>
					)}
					{user && (
						<Section title="Sites">
							<Sites trusted={user.trusted} blocked={user.blocked} />
						</Section>
					)}
					<Section title="Privacy">
						<p className="text-kumo-subtle">
							Checking sends the whole draft to Anthropic’s AI, with parts of
							the pages and files it is checked against. Only searches about its
							claims go to a search engine. What you ask in Labs goes to
							Context.dev. <PrivacyLink />
						</p>
					</Section>
					<Section title="Your data">
						<p className="text-kumo-subtle">
							Your drafts, the pages in your Library and the quotes you kept, in
							one Markdown file. You can always take it, subscribed or not.
						</p>
						<TakeOut />
					</Section>
					<Section title="Delete account">
						<p className="text-kumo-subtle">
							Cancels your subscription now and deletes every page, file, quote,
							draft and answer from Labs. This can’t be undone.
						</p>
						<DeleteAccount />
					</Section>
				</div>
			</Page>
		</>
	);
}

function Emails({ on }: { on: boolean }) {
	const setEmail = useMutation(api.notices.setEmail).withOptimisticUpdate(
		(store, { on }) => {
			const user = store.getQuery(api.users.current, {});
			if (user) store.setQuery(api.users.current, {}, { ...user, emails: on });
		},
	);
	return (
		<div className="flex flex-col gap-1">
			<Switch
				label="Tell me when a page no longer says what I quoted"
				checked={on}
				onCheckedChange={(next) =>
					attempt("That wasn’t saved", setEmail({ on: next }))
				}
			/>
			<p className="text-sm text-kumo-subtle">At most one email a day.</p>
		</div>
	);
}

const THEMES: { value: Theme; label: string }[] = [
	{ value: "light", label: "Light" },
	{ value: "dark", label: "Dark" },
	{ value: "system", label: "Same as this device" },
];

function Appearance() {
	const theme = useTheme();
	return (
		<Radio.Group<Theme>
			appearance="segmented"
			value={theme}
			onValueChange={setTheme}
			description="For this browser only."
		>
			<Radio.Legend className="sr-only">Appearance</Radio.Legend>
			{THEMES.map(({ value, label }) => (
				<Radio.Item key={value} value={value} label={label} />
			))}
		</Radio.Group>
	);
}

function Credits() {
	const credits = useLabCredits();
	if (!credits) {
		return (
			<p className="text-kumo-subtle">
				A subscription comes with {LAB_CREDITS} credits every {CLAIM_DAYS} days.
			</p>
		);
	}
	const { left, fullAt } = credits;
	return (
		<div className="w-full max-w-sm">
			<Meter
				label="Credits used"
				value={LAB_CREDITS - left}
				max={LAB_CREDITS}
				customValue={`${LAB_CREDITS - left} of ${LAB_CREDITS}`}
			/>
			<p className="mt-1.5 text-sm text-kumo-subtle">
				{fullAt === null
					? `${LAB_CREDITS} every ${CLAIM_DAYS} days`
					: `${left} left. Starts again ${formatDay(fullAt)}`}
			</p>
		</div>
	);
}

function History({ on }: { on: boolean }) {
	const setKept = useMutation(api.labRuns.setKept).withOptimisticUpdate(
		(store, { on }) => {
			const user = store.getQuery(api.users.current, {});
			if (user) {
				store.setQuery(api.users.current, {}, { ...user, labHistory: on });
			}
		},
	);
	const some = useLatestRuns(1).length > 0;
	return (
		<>
			<div className="flex flex-col gap-1">
				<Switch
					label="Keep what Labs finds"
					checked={on}
					onCheckedChange={(next) =>
						attempt("That wasn’t saved", setKept({ on: next }))
					}
				/>
				<p className="text-sm text-kumo-subtle">
					For {LAB_DAYS} days, so you can open an answer again without paying
					twice.
				</p>
			</div>
			{some && (
				<div className="flex items-center gap-4">
					<ClearRuns />
					<Link to="/labs/history" className="text-kumo-link underline">
						See your history
					</Link>
				</div>
			)}
		</>
	);
}

function TakeOut() {
	const convex = useConvex();
	const [busy, setBusy] = useState(false);
	return (
		<Button
			loading={busy}
			onClick={async () => {
				setBusy(true);
				const text = await attempt(
					"It wasn’t put together",
					everything(convex),
				);
				setBusy(false);
				if (text === undefined) return;
				const day = new Date().toISOString().slice(0, 10);
				download(
					fileName(`better context ${day}`, "md"),
					new Blob([text], { type: "text/markdown" }),
				);
			}}
		>
			Download everything
		</Button>
	);
}

function Plan({ access }: { access: Access }) {
	if (access.state === "none") {
		return (
			<p>
				You haven’t subscribed. It’s {PRICE}.{" "}
				<Link to="/subscribe" className="text-kumo-link underline">
					See what you get
				</Link>
			</p>
		);
	}
	return <Subscription access={access} />;
}

function Subscription({ access }: { access: Access }) {
	const active = access.state === "active";
	const { open, opening } = useStripe(active ? "portal" : "checkout");
	return (
		<>
			<p>
				{active
					? access.endsAt
						? `${PRICE}. Ends on ${formatDay(access.endsAt)}.`
						: access.paymentFailed
							? `${PRICE}. Your last payment didn’t go through.`
							: `${PRICE}. Active.`
					: "Ended. You can still read and export what you saved."}
			</p>
			{access.claims && (
				<div className="w-full max-w-sm">
					<ClaimsLeft />
				</div>
			)}
			{active && (
				<p className="text-sm text-kumo-subtle">
					A claim is one fact, number or quote in a draft. Checking a draft
					again doesn’t count the lines already checked. If you cancel, you can
					still read and export what you saved.
				</p>
			)}
			<Button loading={opening} onClick={open}>
				{active ? "Card, invoices and cancelling" : `Subscribe, ${PRICE}`}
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
					Every page, file, quote and draft goes, and your subscription stops
					today. We can’t bring any of it back.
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
							title={typed === "delete" ? undefined : "Type “delete” first"}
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
