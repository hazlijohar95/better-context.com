import { FilePdfIcon } from "@phosphor-icons/react";
import { logoForLink } from "./logos";

/**
 * Whose page something is, at a glance: the site's logo if we have it, or its
 * first letter. Logos are never fetched from the web, which would tell someone
 * else what is in a Library.
 */
export function SiteMark({
	url,
	file = false,
	publisher,
}: {
	url: string | undefined;
	/** A document the user added. */
	file?: boolean | undefined;
	publisher: string;
}) {
	const logo = logoForLink(url);
	return (
		<span
			aria-hidden="true"
			className={`grid size-10 shrink-0 place-items-center rounded-xl font-semibold ${logo ? "bg-kumo-base ring ring-navy/5" : "bg-kumo-tint text-kumo-subtle"}`}
		>
			{logo ? (
				<img src={logo} alt="" className="size-6 object-contain" />
			) : file ? (
				<FilePdfIcon className="size-6" />
			) : (
				publisher
					.replace(/^www\./, "")
					.charAt(0)
					.toUpperCase()
			)}
		</span>
	);
}
