import { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";
import { XIcon } from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { useState } from "react";
import { attempt } from "../lib/act";

type List = "trusted" | "blocked";

const ABOUT: Record<List, { title: string; note: string; example: string }> = {
	trusted: {
		title: "Search these first",
		note: "Checks look here before the rest of the web.",
		example: "who.int",
	},
	blocked: {
		title: "Never use these",
		note: "Checks leave them out, unless your draft links to them.",
		example: "example.com",
	},
};

/** Which sites a check searches first, and which it leaves out. */
export function Sites(sites: { [list in List]?: string[] | undefined }) {
	return (
		<div className="flex w-full flex-col gap-7">
			<SiteList list="trusted" sites={sites.trusted ?? []} />
			<SiteList list="blocked" sites={sites.blocked ?? []} />
		</div>
	);
}

function SiteList({ list, sites }: { list: List; sites: readonly string[] }) {
	const { title, note, example } = ABOUT[list];
	const [site, setSite] = useState("");
	const [busy, setBusy] = useState(false);
	const save = useMutation(api.users.setSite);
	return (
		<div className="flex flex-col gap-2">
			<p>
				{title}
				<span className="block text-sm text-kumo-subtle">{note}</span>
			</p>
			<form
				className="flex max-w-sm gap-2"
				onSubmit={async (event) => {
					event.preventDefault();
					if (site.trim() === "" || busy) return;
					setBusy(true);
					const saved = await attempt(
						"The site wasn’t added",
						save({ site, as: list }),
					);
					setBusy(false);
					if (saved !== undefined) setSite("");
				}}
			>
				<Input
					aria-label={title}
					placeholder={example}
					autoComplete="off"
					autoCapitalize="none"
					spellCheck={false}
					className="min-w-0 flex-1"
					value={site}
					onChange={(event) => setSite(event.target.value)}
				/>
				<Button
					type="submit"
					loading={busy}
					disabled={site.trim() === ""}
					title={site.trim() === "" ? "Type a site first" : undefined}
				>
					Add
				</Button>
			</form>
			{sites.length > 0 && (
				<ul className="flex flex-wrap gap-2" aria-label={title}>
					{sites.map((one) => (
						<li
							key={one}
							className="flex items-center gap-1 rounded-md bg-kumo-tint py-0.5 pr-0.5 pl-2.5"
						>
							<span className="break-all">{one}</span>
							<Button
								size="sm"
								variant="ghost"
								shape="square"
								icon={XIcon}
								aria-label={`Remove ${one}`}
								title="Remove"
								onClick={() =>
									attempt(
										"The site wasn’t removed",
										save({ site: one, as: null }),
									)
								}
							/>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
