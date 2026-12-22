import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { FREE_CLAIMS, PRICE } from "@better-context/backend/lib/plan";
import { Wordmark } from "@better-context/brand/logo";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Sidebar, useSidebar } from "@cloudflare/kumo/components/sidebar";
import { type LinkComponentProps, LinkProvider } from "@cloudflare/kumo/utils";
import { useAuthActions } from "@convex-dev/auth/react";
import {
	BooksIcon,
	CheckCircleIcon,
	CircleIcon,
	FileTextIcon,
	FlaskIcon,
	GearIcon,
	HandCoinsIcon,
	QuestionIcon,
	SignOutIcon,
	UserPlusIcon,
	WarningIcon,
	WifiSlashIcon,
} from "@phosphor-icons/react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { forwardRef, type ReactNode, useEffect } from "react";
import { type Access, useClaimsLeft, useStripe } from "../lib/access";
import { useOffline } from "../lib/connection";
import { ClaimsLeft } from "./claims-left";
import { Jump } from "./jump";

/** Lets Kumo's links go through the router instead of reloading the page. */
const RouterLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(
	function RouterLink({ href, to: _, ...rest }, ref) {
		return <Link ref={ref} to={href ?? "/"} {...rest} />;
	},
);

export function Shell({ children }: { children: ReactNode }) {
	return (
		<LinkProvider component={RouterLink}>
			<Sidebar.Provider
				collapsible="offcanvas"
				className="h-dvh min-h-0! overflow-hidden bg-kumo-base"
			>
				<a
					href="#main"
					className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-kumo-base focus:p-3"
				>
					Skip to content
				</a>
				<Places />
				<main
					id="main"
					tabIndex={-1}
					className="outline-none @container flex min-w-0 flex-1 flex-col"
				>
					<Notices />
					{children}
				</main>
			</Sidebar.Provider>
		</LinkProvider>
	);
}

/** How many drafts stay one click away. The rest are under Drafts. */
const RECENT = 8;

function Places() {
	const { pathname } = useLocation();
	const scripts = useQuery(api.scripts.list);
	const { setOpenMobile } = useSidebar();

	// On a phone the sidebar covers the page it just opened.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when the page changes
	useEffect(() => setOpenMobile(false), [pathname]);

	return (
		<Sidebar aria-label="Main">
			<Sidebar.Header className="h-12 border-b-0">
				<Wordmark className="mx-2 h-6" />
			</Sidebar.Header>
			<Sidebar.Content>
				<div className="px-2 pb-1">
					<Jump />
				</div>
				<Sidebar.Group>
					<Sidebar.Menu>
						<Sidebar.MenuButton
							href="/scripts"
							icon={FileTextIcon}
							active={pathname === "/scripts" || pathname === "/scripts/new"}
						>
							Drafts
						</Sidebar.MenuButton>
						<Sidebar.MenuButton
							href="/"
							icon={BooksIcon}
							active={pathname === "/" || pathname.startsWith("/sources/")}
						>
							Library
						</Sidebar.MenuButton>
						<Sidebar.MenuButton
							href="/labs"
							icon={FlaskIcon}
							active={pathname.startsWith("/labs")}
						>
							Labs
						</Sidebar.MenuButton>
					</Sidebar.Menu>
				</Sidebar.Group>
				{scripts && <FirstDraft scripts={scripts} />}
				{scripts && scripts.length > 0 && (
					<Sidebar.Group>
						<Sidebar.GroupLabel>Recent drafts</Sidebar.GroupLabel>
						<Sidebar.Menu>
							{scripts.slice(0, RECENT).map(({ _id, title }) => (
								<Sidebar.MenuButton
									key={_id}
									size="sm"
									className="px-3"
									href={`/scripts/${_id}`}
									active={pathname === `/scripts/${_id}`}
								>
									<span className="truncate">{title}</span>
								</Sidebar.MenuButton>
							))}
						</Sidebar.Menu>
					</Sidebar.Group>
				)}
			</Sidebar.Content>
			<Sidebar.Footer className="h-auto flex-col items-stretch gap-1 border-t-0 px-3.5! py-3">
				<Used />
				<Sidebar.Menu>
					<Sidebar.MenuButton
						href="/invite"
						icon={UserPlusIcon}
						active={pathname === "/invite"}
					>
						Invite friends
					</Sidebar.MenuButton>
				</Sidebar.Menu>
				<Account />
			</Sidebar.Footer>
		</Sidebar>
	);
}

/** What the subscription has left. Someone on the free check gets a notice. */
function Used() {
	if (!useClaimsLeft()) return null;
	return (
		<Link
			to="/settings"
			className="block rounded-md px-3 py-2 hover:bg-kumo-tint"
		>
			<ClaimsLeft />
		</Link>
	);
}

/**
 * How far someone is with their first draft. It shows up once something is done
 * and goes when the draft is, so there is nothing to put away.
 */
function FirstDraft({
	scripts,
}: {
	scripts: FunctionReturnType<typeof api.scripts.list>;
}) {
	const { pathname } = useLocation();
	const toured = useQuery(api.users.current)?.toured === true;
	const checked = scripts.filter((script) => script.checked);
	const [draft] = checked;
	const knows = checked.length > 1 || scripts.some(({ finished }) => finished);
	if (knows || (!toured && !draft)) return null;
	const steps = [
		// A draft of their own says more than the example did.
		...(draft
			? []
			: [{ label: "See a finished check", href: "/example", done: true }]),
		{
			label: "Check a draft of yours",
			href: draft ? `/scripts/${draft._id}` : "/scripts",
			done: draft !== undefined,
		},
		{
			label: "Copy it with its sources",
			href: draft ? `/scripts/${draft._id}` : "/scripts",
			done: false,
		},
	];
	return (
		<Sidebar.Group>
			<Sidebar.GroupLabel>Your first draft</Sidebar.GroupLabel>
			<Sidebar.Menu>
				{steps.map(({ label, href, done }) => (
					<Sidebar.MenuButton
						key={label}
						size="sm"
						href={href}
						active={href === "/example" && pathname === href}
						icon={
							done ? (
								<CheckCircleIcon weight="fill" className="text-kumo-success" />
							) : (
								<CircleIcon />
							)
						}
					>
						<span className={done ? "text-kumo-subtle" : ""}>{label}</span>
						{done && <span className="sr-only">, done</span>}
					</Sidebar.MenuButton>
				))}
			</Sidebar.Menu>
		</Sidebar.Group>
	);
}

function Account() {
	const user = useQuery(api.users.current);
	const { signOut } = useAuthActions();
	const navigate = useNavigate();
	const name = user?.name ?? user?.email ?? "Account";
	return (
		<DropdownMenu>
			<DropdownMenu.Trigger
				render={
					<Button
						variant="ghost"
						className="w-full justify-start gap-2 rounded-[10px] px-2 text-sm hover:bg-(--sidebar-active-bg)"
					>
						<span
							aria-hidden="true"
							className="grid size-6 shrink-0 place-items-center rounded-full bg-kumo-fill text-xs font-medium text-kumo-default"
						>
							{name.charAt(0).toUpperCase()}
						</span>
						<span className="truncate">{name}</span>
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
				<DropdownMenu.Item
					icon={QuestionIcon}
					onClick={() => navigate({ to: "/example" })}
				>
					How it works
				</DropdownMenu.Item>
				{user?.owner && (
					<DropdownMenu.Item
						icon={HandCoinsIcon}
						onClick={() => navigate({ to: "/owner" })}
					>
						Use, problems and payouts
					</DropdownMenu.Item>
				)}
				<DropdownMenu.Item icon={SignOutIcon} onClick={() => signOut()}>
					Sign out
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu>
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
						description="You can keep reading, writing and copying. Leave this tab open and your changes are sent when you’re back."
					/>
				</Notice>
			) : (
				access && <PlanNotice access={access} />
			)}
		</div>
	);
}

function Notice({ children }: { children: ReactNode }) {
	return <div className="px-4 py-3">{children}</div>;
}

function PlanNotice({ access }: { access: Access }) {
	return access.free ? (
		<FreeNotice free={access.free} />
	) : (
		<SubscriptionNotice access={access} />
	);
}

/** What someone new can do before they pay. */
function FreeNotice({ free }: { free: NonNullable<Access["free"]> }) {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const here = pathname === `/scripts/${free.scriptId}`;
	const used = free.scriptId !== null && (free.left === 0 || !here);
	// The first screen says it itself, and the example doesn't touch it.
	if (!used && !pathname.startsWith("/scripts/")) return null;
	if (!used && pathname === "/scripts/new") return null;
	if (pathname === "/example") return null;
	return (
		<Notice>
			<Banner
				variant="secondary"
				title={
					used
						? "Your free check is used"
						: here
							? `${free.left} of ${FREE_CLAIMS} free claims left for this draft`
							: `Check one draft free, up to ${FREE_CLAIMS} claims`
				}
				description={
					used
						? "You can still read, copy and finish that draft. Subscribe to check the next one."
						: here
							? "Lines you fix here aren’t counted again."
							: "No card needed."
				}
				action={
					<Button size="sm" onClick={() => navigate({ to: "/subscribe" })}>
						Subscribe, {PRICE}
					</Button>
				}
			/>
		</Notice>
	);
}

function SubscriptionNotice({ access }: { access: Access }) {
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
					action={action(`Subscribe, ${PRICE}`)}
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
					action={action("Keep subscription")}
				/>
			</Notice>
		);
	}
	return null;
}
