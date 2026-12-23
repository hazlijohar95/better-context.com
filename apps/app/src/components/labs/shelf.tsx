import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import type { LabPage } from "@better-context/backend/lib/labs/pages";
import { Link } from "@tanstack/react-router";
import type { Icon } from "wobli";
import aiSearchAnswer from "wobli/icons/ai-search-answer";
import candidateMatch from "wobli/icons/candidate-match";
import documentScan from "wobli/icons/document-scan";
import graduationCap from "wobli/icons/graduation-cap";
import integrationsHub from "wobli/icons/integrations-hub";
import megaphoneLaunch from "wobli/icons/megaphone-launch";
import newsletterBlast from "wobli/icons/newsletter-blast";
import orgChart from "wobli/icons/org-chart";
import pageBuilder from "wobli/icons/page-builder";
import profileCreated from "wobli/icons/profile-created";
import routeNavigation from "wobli/icons/route-navigation";
import searchMagnifier from "wobli/icons/search-magnifier";
import { leastOf } from "../../lib/labs/price";
import { useDrawing } from "../picture";

/** The tools most people come for. The others are small links under them. */
const PICTURES = new Map<string, Icon>([
	["scrape", pageBuilder],
	["crawl", integrationsHub],
	["map", routeNavigation],
	["parse", documentScan],
	["search", searchMagnifier],
	["answer", aiSearchAnswer],
	["news", newsletterBlast],
	["scholar", graduationCap],
	["brand", megaphoneLaunch],
	["companies", orgChart],
	["people", candidateMatch],
	["person", profileCreated],
]);

/** One group of tools. */
export function Shelf({ title, pages }: { title: string; pages: LabPage[] }) {
	const tiles = pages.flatMap((page) => {
		const icon = PICTURES.get(page.slug);
		return icon ? [{ page, icon }] : [];
	});
	const others = pages.filter(({ slug }) => !PICTURES.has(slug));
	return (
		<section className="flex flex-col gap-4">
			<h3 className="px-1 text-xl font-semibold tracking-tight">{title}</h3>
			{tiles.length > 0 && (
				<ul className="grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:gap-4">
					{tiles.map(({ page, icon }) => (
						<li key={page.slug}>
							<Tile page={page} icon={icon} />
						</li>
					))}
				</ul>
			)}
			{others.length > 0 && (
				<ul className="flex flex-wrap gap-2">
					{others.map(({ slug, title: name, about }) => (
						<li key={slug}>
							<Link
								to="/labs/$page"
								params={{ page: slug }}
								title={about}
								className="flex min-h-9 items-center rounded-full! bg-kumo-tint px-4 text-sm font-medium transition-colors hover:bg-kumo-hairline motion-reduce:transition-none pointer-coarse:min-h-11"
							>
								{name}
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

function Tile({ page, icon }: { page: LabPage; icon: Icon }) {
	const { drawing, replay } = useDrawing(icon);
	return (
		<Link
			to="/labs/$page"
			params={{ page: page.slug }}
			title={page.about}
			onPointerEnter={replay}
			className="flex h-full flex-col items-center rounded-[28px]! bg-kumo-tint px-4 pt-3 pb-5 text-center transition duration-300 motion-safe:hover:-translate-y-1 hover:bg-kumo-base hover:shadow-xl hover:shadow-navy/10 motion-safe:active:scale-[0.98] motion-reduce:transition-none"
		>
			{drawing}
			<span className="font-semibold">{page.title}</span>
			<span className="text-sm text-kumo-subtle">
				{leastOf(ENDPOINTS[page.endpoint])}
			</span>
		</Link>
	);
}
