import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { useAuthActions } from "@convex-dev/auth/react";
import {
	GearIcon,
	HandCoinsIcon,
	SignOutIcon,
	UserIcon,
	WarningIcon,
	WifiSlashIcon,
} from "@phosphor-icons/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useConvexConnectionState, useQuery } from "convex/react";
import { type ReactNode, useEffect, useState } from "react";
import { type Access, useStripe } from "../lib/access";

export function Shell({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-dvh flex-col bg-kumo-canvas">
			<a
				href="#main"
				className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-kumo-base focus:p-3"
			>
				Skip to content
			</a>
			<header className="sticky top-0 z-20 border-b border-kumo-hairline bg-kumo-base">
				<div className="mx-auto flex h-13 max-w-6xl items-center gap-1 px-4 sm:px-6">
					<Link to="/" className="mr-3 text-sm font-semibold max-sm:hidden">
						<span className="marker px-0.5">Better Context</span>
					</Link>
					<nav className="flex gap-1" aria-label="Main">
						<Place to="/">Library</Place>
						<Place to="/scripts">Scripts</Place>
						<Place to="/invite">Invite</Place>
					</nav>
					<Account />
				</div>
			</header>
			<Notices />
			<main
				id="main"
				className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-24 sm:px-6"
			>
				{children}
			</main>
		</div>
	);
}

function Place({
	to,
	children,
}: {
	to: "/" | "/scripts" | "/invite";
	children: string;
}) {
	return (
		<Link
			to={to}
			activeOptions={{ exact: to === "/" }}
			className="rounded-md px-3 py-1.5 text-sm text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default aria-[current=page]:bg-kumo-tint aria-[current=page]:font-medium aria-[current=page]:text-kumo-default"
		>
			{children}
		</Link>
	);
}

function Account() {
	const user = useQuery(api.users.current);
	const { signOut } = useAuthActions();
	const navigate = useNavigate();
	return (
		<div className="ml-auto">
			<DropdownMenu>
				<DropdownMenu.Trigger
					render={
						<Button variant="ghost" size="sm" icon={UserIcon}>
							<span className="max-w-44 truncate max-sm:max-w-20">
								{user?.name ?? user?.email ?? "Account"}
							</span>
						</Button>
					}
				/>
				<DropdownMenu.Content>
					<DropdownMenu.Item
						icon={GearIcon}
						onClick={() => navigate({ to: "/settings" })}
					>
						Settings and billing
					</DropdownMenu.Item>
					{user?.owner && (
						<DropdownMenu.Item
							icon={HandCoinsIcon}
							onClick={() => navigate({ to: "/owner" })}
						>
							Referral payouts
						</DropdownMenu.Item>
					)}
					<DropdownMenu.Item icon={SignOutIcon} onClick={() => signOut()}>
						Sign out
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu>
		</div>
	);
}

/** At most one notice: the one that explains most. */
function Notices() {
	const offline = useOffline();
	const access = useQuery(api.billing.access);
	return (
		<div role="status">
			{offline ? (
				<Notice>
					<Banner
						variant="alert"
						icon={<WifiSlashIcon weight="fill" />}
						title="You’re offline"
						description="Keep this tab open. What you do now is sent when you’re back."
					/>
				</Notice>
			) : (
				access && <PlanNotice access={access} />
			)}
		</div>
	);
}

function Notice({ children }: { children: ReactNode }) {
	return (
		<div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">{children}</div>
	);
}

function PlanNotice({ access }: { access: Access }) {
	const page = access.state === "ended" ? "checkout" : "portal";
	const { open, opening } = useStripe(page);
	const action = (label: string) => (
		<Button size="sm" loading={opening} onClick={open}>
			{label}
		</Button>
	);
	if (access.state === "ended") {
		return (
			<Notice>
				<Banner
					title="Your subscription has ended"
					description="You can still read, copy and export everything. Subscribe to save and check again."
					action={action("Subscribe, $18 a month")}
				/>
			</Notice>
		);
	}
	if (access.paymentFailed) {
		return (
			<Notice>
				<Banner
					variant="alert"
					icon={<WarningIcon weight="fill" />}
					title="Your last payment didn’t go through"
					description="Update your card to keep your subscription."
					action={action("Update card")}
				/>
			</Notice>
		);
	}
	if (access.endsAt !== null) {
		return (
			<Notice>
				<Banner
					variant="secondary"
					description={`Your subscription ends on ${formatDay(access.endsAt)}.`}
					action={action("Keep it")}
				/>
			</Notice>
		);
	}
	return null;
}

/** True once the connection has been gone long enough to matter. */
function useOffline(): boolean {
	const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
	const lost = hasEverConnected && !isWebSocketConnected;
	const [offline, setOffline] = useState(false);
	useEffect(() => {
		if (!lost) {
			setOffline(false);
			return;
		}
		const timer = setTimeout(() => setOffline(true), 2_500);
		return () => clearTimeout(timer);
	}, [lost]);
	return offline;
}
