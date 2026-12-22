import { api } from "@better-context/backend/api";
import { PAGES } from "@better-context/backend/lib/labs/pages";
import { CommandPalette } from "@cloudflare/kumo/components/command-palette";
import {
	BooksIcon,
	ClockCounterClockwiseIcon,
	FileTextIcon,
	FlaskIcon,
	GearIcon,
	type Icon,
	MagnifyingGlassIcon,
	QuestionIcon,
	UserPlusIcon,
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { iconOf } from "../lib/labs/icons";
import { endpointFor } from "../lib/labs/price";

type Place = { href: string; title: string; words: string; icon: Icon };
type Group = { label: string; places: Place[] };

const PLACES: Place[] = [
	{
		href: "/scripts",
		title: "Drafts",
		words: "scripts new",
		icon: FileTextIcon,
	},
	{
		href: "/",
		title: "Library",
		words: "pages sources files",
		icon: BooksIcon,
	},
	{ href: "/?view=quotes", title: "Quotes", words: "library", icon: BooksIcon },
	{ href: "/labs", title: "Labs", words: "tools", icon: FlaskIcon },
	{
		href: "/labs/history",
		title: "Labs history",
		words: "recent answers results",
		icon: ClockCounterClockwiseIcon,
	},
	{
		href: "/settings",
		title: "Settings",
		words: "billing plan card invoices dark theme email account privacy export",
		icon: GearIcon,
	},
	{
		href: "/invite",
		title: "Invite friends",
		words: "referral earn",
		icon: UserPlusIcon,
	},
	{
		href: "/example",
		title: "How it works",
		words: "help example",
		icon: QuestionIcon,
	},
];
/** Without a search, the list stays short enough to read. */
const DRAFTS_AT_FIRST = 5;

/** Goes anywhere from the keyboard: places, drafts and tools in Labs. */
export function Jump() {
	const [open, setOpen] = useState(false);
	useEffect(() => {
		const press = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() !== "k" || event.shiftKey || event.altKey) {
				return;
			}
			if (!event.metaKey && !event.ctrlKey) return;
			event.preventDefault();
			setOpen((was) => !was);
		};
		window.addEventListener("keydown", press);
		return () => window.removeEventListener("keydown", press);
	}, []);
	return (
		<>
			<button
				type="button"
				aria-keyshortcuts="Meta+K Control+K"
				onClick={() => setOpen(true)}
				className="flex h-8 w-full items-center gap-2 rounded-md px-3 text-sm text-kumo-subtle ring ring-kumo-hairline hover:bg-kumo-tint pointer-coarse:h-11"
			>
				<MagnifyingGlassIcon aria-hidden />
				<span className="flex-1 text-left">Go to…</span>
				<kbd className="font-sans text-xs pointer-coarse:hidden">
					{/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K"}
				</kbd>
			</button>
			{open && <Palette onClose={() => setOpen(false)} />}
		</>
	);
}

function Palette({ onClose }: { onClose: () => void }) {
	const [find, setFind] = useState("");
	const navigate = useNavigate();
	const scripts = useQuery(api.scripts.list) ?? [];
	const owner = useQuery(api.users.current)?.owner === true;
	const words = find.toLowerCase().split(/\s+/).filter(Boolean);
	const fits = ({ title, words: more }: Place) =>
		words.every((word) => `${title} ${more}`.toLowerCase().includes(word));
	const drafts = scripts.map(
		({ _id, title }): Place => ({
			href: `/scripts/${_id}`,
			title,
			words: "draft",
			icon: FileTextIcon,
		}),
	);
	const tools = PAGES.filter(
		(page) => !page.from && endpointFor(page, owner),
	).map(
		({ slug, title, about }): Place => ({
			href: `/labs/${slug}`,
			title,
			words: `${about} labs`,
			icon: iconOf(slug) ?? FlaskIcon,
		}),
	);
	const groups: Group[] = [
		{ label: "Go to", places: PLACES.filter(fits) },
		{
			label: "Drafts",
			places:
				words.length > 0
					? drafts.filter(fits)
					: drafts.slice(0, DRAFTS_AT_FIRST),
		},
		{ label: "Labs", places: words.length > 0 ? tools.filter(fits) : [] },
	].filter(({ places }) => places.length > 0);
	const go = ({ href }: Place, newTab = false) => {
		onClose();
		if (newTab) window.open(href, "_blank", "noopener");
		else void navigate({ href });
	};
	return (
		<CommandPalette.Root<Group, Place>
			open
			onOpenChange={(next) => !next && onClose()}
			items={groups}
			value={find}
			onValueChange={setFind}
			itemToStringValue={({ label }) => label}
			getSelectableItems={(all) => all.flatMap(({ places }) => places)}
			onSelect={(place, { newTab }) => go(place, newTab)}
		>
			<CommandPalette.Input placeholder="A draft, a tool in Labs, a setting…" />
			<CommandPalette.List>
				<CommandPalette.Results>
					{({ label, places }: Group) => (
						<CommandPalette.Group key={label} items={places}>
							<CommandPalette.GroupLabel>{label}</CommandPalette.GroupLabel>
							<CommandPalette.Items>
								{(place: Place) => (
									<CommandPalette.Item
										key={place.href}
										value={place}
										onClick={(event) =>
											go(place, event.metaKey || event.ctrlKey)
										}
									>
										<span className="flex min-w-0 items-center gap-3">
											<place.icon
												aria-hidden
												className="shrink-0 text-kumo-subtle"
											/>
											<span className="truncate">{place.title}</span>
										</span>
									</CommandPalette.Item>
								)}
							</CommandPalette.Items>
						</CommandPalette.Group>
					)}
				</CommandPalette.Results>
				<CommandPalette.Empty>Nothing fits “{find}”</CommandPalette.Empty>
			</CommandPalette.List>
		</CommandPalette.Root>
	);
}
