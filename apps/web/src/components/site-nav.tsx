import { APP_URL } from "#/content/site";
import { Wordmark } from "./logo";

// Rooted, so they also work from /privacy.
const links = [
	{ href: "/#essentials", label: "Essentials" },
	{ href: "/#demo", label: "Demo" },
	{ href: "/#built", label: "Checks" },
	{ href: "/#clips", label: "Clips" },
	{ href: "/#faq", label: "FAQ" },
];

export function SiteNav() {
	return (
		<header className="fixed inset-x-0 top-0 z-50 border-b border-black/[0.06] bg-white/80 backdrop-blur-[20px] backdrop-saturate-[1.8]">
			<nav
				aria-label="Main"
				className="mx-auto flex h-11 max-w-[1024px] items-center justify-between px-4 text-fine sm:px-[22px]"
			>
				<a
					href="/#top"
					aria-label="better-context.com home"
					className="flex text-[0.9375rem] text-ink sm:text-base"
				>
					<Wordmark />
				</a>
				<ul className="hidden items-center gap-9 text-ink/80 md:flex">
					{links.map((link) => (
						<li key={link.href}>
							<a href={link.href} className="transition-colors hover:text-ink">
								{link.label}
							</a>
						</li>
					))}
				</ul>
				<a
					href={APP_URL}
					className="rounded-full bg-cta px-3 py-1 text-fine whitespace-nowrap text-white transition-colors hover:bg-cta-hover"
				>
					Check a draft
				</a>
			</nav>
		</header>
	);
}
