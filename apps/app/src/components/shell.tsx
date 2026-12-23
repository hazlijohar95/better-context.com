import { api } from "@better-context/backend/api";
import { formatDay } from "@better-context/backend/lib/cite";
import { CLAIMS, FREE_CLAIMS, PRICE } from "@better-context/backend/lib/plan";
import { Wordmark } from "@better-context/brand/logo";
import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import { Meter } from "@cloudflare/kumo/components/meter";
import { Sidebar, useSidebar } from "@cloudflare/kumo/components/sidebar";
import { type LinkComponentProps, LinkProvider } from "@cloudflare/kumo/utils";
import { useAuthActions } from "@convex-dev/auth/react";
import {
	BooksIcon,
	CaretUpDownIcon,
	CheckCircleIcon,
	CircleIcon,
	FileTextIcon,
	FlaskIcon,
	GearIcon,
	GiftIcon,
	HandCoinsIcon,
	PlusIcon,
	QuestionIcon,
	SignOutIcon,
	WarningIcon,
	WifiSlashIcon,
} from "@phosphor-icons/react";
import {
	Link,
	useLocation,
	useNavigate,
	useSearch,
} from "@tanstack/react-router";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	forwardRef,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useState,
} from "react";
import type { Icon } from "wobli";
import choosePlan from "wobli/icons/choose-plan";
import giftCard from "wobli/icons/gift-card";
import {
	type Access,
	useAccess,
	useCanStart,
	useClaimsLeft,
	useStripe,
} from "../lib/access";
import { useOffline } from "../lib/connection";
import {
	readSidebar,
	snapWidth,
	WIDTH,
	writeSidebar,
} from "../lib/sidebar-size";
import { ClaimsLeft } from "./claims-left";
import { useDrawing } from "./picture";

/** Lets Kumo's links go through the router instead of reloading the page. */
const RouterLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(
	function RouterLink({ href, to: _, ...rest }, ref) {
		return <Link ref={ref} to={href ?? "/"} {...rest} />;
	},
);

export function Shell({ children }: { children: ReactNode }) {
	const [kept] = useState(readSidebar);
	return (
		<LinkProvider component={RouterLink}>
			<Sidebar.Provider
				collapsible="offcanvas"
				resizable
				defaultOpen={kept.open ?? true}
				defaultWidth={kept.width ?? WIDTH.start}
				minWidth={WIDTH.least}
				maxWidth={WIDTH.most}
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

/**
 * The sidebar's right edge. Drag it or use the arrow keys to change the width,
 * and go past the narrowest to put the sidebar away. A double-click brings back
 * the usual width. This browser remembers both.
 */
function Edge() {
	const { width, setWidth, isResizing, open, isMobile } = useSidebar();
	// Settles on the usual width when a drag comes close, before it is drawn.
	useLayoutEffect(() => {
		if (isResizing && snapWidth(width) !== width) setWidth(snapWidth(width));
	}, [isResizing, width, setWidth]);
	useEffect(() => {
		const later = setTimeout(() => writeSidebar({ width }), 300);
		return () => clearTimeout(later);
	}, [width]);
	useEffect(() => writeSidebar({ open }), [open]);
	// The pointer leaves the edge as it drags, and a frame on the page would catch it.
	useEffect(() => {
		if (!isResizing) return;
		const root = document.documentElement;
		root.dataset.resizing = "";
		return () => {
			delete root.dataset.resizing;
		};
	}, [isResizing]);
	// On a phone the sidebar slides over the page, at the width of the screen.
	if (isMobile) return null;
	return (
		<Sidebar.ResizeHandle
			role="separator"
			aria-orientation="vertical"
			aria-valuenow={width}
			aria-valuemin={WIDTH.least}
			aria-valuemax={WIDTH.most}
			onDoubleClick={() => setWidth(WIDTH.start)}
			className="after:duration-200 hover:after:bg-kumo-brand/50 hover:after:delay-200 focus-visible:outline-none! focus-visible:after:bg-kumo-brand active:after:bg-kumo-brand active:after:delay-0 in-[[data-resizing]]:after:bg-kumo-brand motion-reduce:after:transition-none"
		/>
	);
}

/** How many drafts stay one click away. The rest are under Drafts. */
const RECENT = 8;

function Places() {
	const { pathname } = useLocation();
	const scripts = useQuery(api.scripts.list);
	const canStart = useCanStart();
	const { setOpenMobile } = useSidebar();

	// On a phone the sidebar covers the page it just opened.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when the page changes
	useEffect(() => setOpenMobile(false), [pathname]);

	return (
		<Sidebar aria-label="Main" className="max-md:[--sidebar-width:16.25rem]">
			<Edge />
			<Sidebar.Header className="h-12 border-b-0">
				<Wordmark className="mx-2 h-6" />
			</Sidebar.Header>
			<Sidebar.Content>
				<Sidebar.Group>
					<Sidebar.Menu>
						{/* Where to start, said as what it does. */}
						<Sidebar.MenuButton
							href={canStart ? "/scripts/new" : "/subscribe"}
							icon={
								<span className="-m-px grid size-4.5 shrink-0 place-items-center rounded-full bg-kumo-brand">
									<PlusIcon weight="bold" className="size-2.5 text-white!" />
								</span>
							}
							active={pathname === "/scripts/new"}
							className="font-medium"
						>
							New draft
						</Sidebar.MenuButton>
						<Sidebar.MenuButton
							href="/scripts"
							icon={FileTextIcon}
							active={pathname === "/scripts"}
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
				<FreeCard />
				<Sidebar.Menu>
					<Sidebar.MenuButton
						href="/invite"
						icon={GiftIcon}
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

/** What the subscription has left. Someone on the free check gets `FreeCard`. */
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
						className="h-auto! w-full justify-start gap-1.5 rounded-xl px-1.5 py-1.5 text-left hover:bg-(--sidebar-active-bg)"
					>
						<Avatar name={name} picture={user?.picture} />
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="truncate text-sm leading-snug font-medium">
								{name}
							</span>
							{user?.email && user.email !== name && (
								<span className="truncate text-xs leading-snug font-normal text-kumo-subtle">
									{user.email}
								</span>
							)}
						</span>
						<CaretUpDownIcon className="size-4 shrink-0 text-kumo-subtle" />
					</Button>
				}
			/>
			<DropdownMenu.Content
				side="top"
				align="start"
				className="w-(--anchor-width)"
			>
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

/** Their Google picture, or the first letter of their name without one. */
function Avatar({
	name,
	picture,
}: {
	name: string;
	picture: string | undefined;
}) {
	const [broken, setBroken] = useState(false);
	if (picture && !broken) {
		return (
			<img
				src={picture}
				alt=""
				referrerPolicy="no-referrer"
				onError={() => setBroken(true)}
				className="size-7 shrink-0 rounded-full object-cover ring ring-navy/10"
			/>
		);
	}
	return (
		<span
			aria-hidden="true"
			className="grid size-7 shrink-0 place-items-center rounded-full bg-kumo-tint text-xs font-semibold text-navy ring ring-navy/10"
		>
			{name.charAt(0).toUpperCase()}
		</span>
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
	return access.free ? <FreeNotice /> : <SubscriptionNotice access={access} />;
}

/** Where someone new stands with their free check, or null where it goes unsaid. */
function useFree() {
	const { free } = useAccess();
	const { pathname } = useLocation();
	const { draft } = useSearch({ strict: false });
	if (!free) return null;
	// Its own page, or the new draft screen while it is being checked there.
	const here =
		free.scriptId !== null &&
		(pathname === `/scripts/${free.scriptId}` ||
			(pathname === "/scripts/new" && draft === free.scriptId));
	const used = free.scriptId !== null && (free.left === 0 || !here);
	// The first screen says it itself, and the example doesn't touch it.
	if (!used && !pathname.startsWith("/scripts/")) return null;
	if (!used && !here && pathname === "/scripts/new") return null;
	if (pathname === "/example") return null;
	return {
		icon: used ? choosePlan : giftCard,
		/** Claims left on the free draft, while it is open. */
		left: here && !used ? free.left : null,
		title: used
			? "You’ve used your free check"
			: here
				? `${free.left} of ${FREE_CLAIMS} free claims left`
				: "Check one draft free",
		description: used
			? "That draft stays yours to read, copy and finish."
			: here
				? "Lines you fix here aren’t counted again."
				: `Up to ${FREE_CLAIMS} claims. No card needed.`,
	};
}

/** The free check, at the foot of the sidebar. Its drawing plays again on hover. */
function FreeCard() {
	const free = useFree();
	if (!free) return null;
	return <FreeCardOf {...free} />;
}

function FreeCardOf({
	icon,
	left,
	title,
	description,
}: NonNullable<ReturnType<typeof useFree>>) {
	const navigate = useNavigate();
	const { drawing, replay } = useDrawing(icon);
	return (
		<div
			onPointerEnter={replay}
			className="draft-settles mb-2 flex flex-col gap-3 rounded-2xl bg-kumo-base p-4 shadow-md shadow-navy/5 ring ring-navy/5"
		>
			<span className="-m-2 mb-0 grid size-18">{drawing}</span>
			<div>
				<p className="leading-snug font-semibold tracking-tight text-balance">
					{title}
				</p>
				<p className="mt-1 text-sm leading-snug text-pretty text-kumo-subtle">
					{description}
				</p>
			</div>
			{left !== null && (
				<Meter
					label="Free claims checked"
					showValue={false}
					value={FREE_CLAIMS - left}
					max={FREE_CLAIMS}
				/>
			)}
			<div className="flex flex-col gap-1.5">
				<Button
					variant="primary"
					className="w-full justify-center rounded-full"
					onClick={() => navigate({ to: "/subscribe" })}
				>
					Subscribe
				</Button>
				<p className="text-center text-xs text-kumo-subtle">
					{PRICE}, {CLAIMS} claims
				</p>
			</div>
		</div>
	);
}

/** On a phone the sidebar is put away, so the free check shows over the page. */
function FreeNotice() {
	const free = useFree();
	const navigate = useNavigate();
	if (!free) return null;
	return (
		<div className="md:hidden">
			<Notice>
				<Offer
					icon={free.icon}
					title={free.title}
					description={free.description}
					onSubscribe={() => navigate({ to: "/subscribe" })}
				/>
			</Notice>
		</div>
	);
}

/** A card that floats over the page, with a drawing that plays again on hover. */
function Offer({
	icon,
	title,
	description,
	onSubscribe,
}: {
	icon: Icon;
	title: string;
	description: string;
	onSubscribe: () => void;
}) {
	const { drawing, replay } = useDrawing(icon);
	return (
		<div
			onPointerEnter={replay}
			className="draft-settles mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl bg-kumo-base p-3 shadow-lg shadow-navy/5 ring ring-navy/5"
		>
			<span className="grid size-14 shrink-0 place-items-center rounded-full bg-kumo-tint *:scale-125">
				{drawing}
			</span>
			<div className="min-w-0 flex-1 basis-48">
				<p className="leading-snug font-semibold tracking-tight">{title}</p>
				<p className="text-sm leading-snug text-pretty text-kumo-subtle">
					{description}
				</p>
			</div>
			<div className="flex w-full shrink-0 items-center justify-between gap-3 pl-1">
				<span className="flex flex-col text-sm leading-snug whitespace-nowrap">
					<span className="font-medium">{PRICE}</span>
					<span className="text-kumo-subtle">Checks {CLAIMS} claims</span>
				</span>
				<Button
					variant="primary"
					className="rounded-full px-5"
					onClick={onSubscribe}
				>
					Subscribe
				</Button>
			</div>
		</div>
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
