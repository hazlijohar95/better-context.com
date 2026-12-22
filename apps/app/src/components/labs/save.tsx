import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { Button } from "@cloudflare/kumo/components/button";
import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { createContext, useContext, useState } from "react";
import { useBlocked } from "../../lib/access";
import { attempt } from "../../lib/act";

// From Labs to the Library. A page is read again when it is saved: quotes are
// positions in our own copy, never in something a tool returned.

/** Set around results whose pages are worth keeping. */
const SavesContext = createContext(false);
export const SavesProvider = SavesContext.Provider;
export const useSaves = () => useContext(SavesContext);

type Saved = { sourceId: Id<"sources"> };

function Save({
	run,
	what,
	quiet,
}: {
	run: () => Promise<Saved>;
	/** For screen readers, where many of these follow each other. */
	what: string;
	/** Beside other links, once for each result. */
	quiet: boolean;
}) {
	const blocked = useBlocked();
	const [busy, setBusy] = useState(false);
	const [saved, setSaved] = useState<Saved>();
	if (saved) {
		return (
			<Link
				to="/sources/$sourceId"
				params={{ sourceId: saved.sourceId }}
				className="text-sm whitespace-nowrap text-kumo-link underline"
			>
				Open in your Library
			</Link>
		);
	}
	const save = async () => {
		setBusy(true);
		setSaved(await attempt("It wasn’t saved", run()));
		setBusy(false);
	};
	const name = `Save ${what} to your Library`;
	return quiet ? (
		<button
			type="button"
			aria-label={name}
			disabled={blocked !== null || busy}
			title={blocked ?? undefined}
			onClick={save}
			className="text-sm whitespace-nowrap text-kumo-link underline disabled:text-kumo-subtle disabled:no-underline"
		>
			{busy ? "Saving…" : "Save to Library"}
		</button>
	) : (
		<Button
			size="sm"
			icon={BookmarkSimpleIcon}
			aria-label={name}
			loading={busy}
			disabled={blocked !== null}
			title={blocked ?? undefined}
			onClick={save}
		>
			Save to Library
		</Button>
	);
}

export function SavePage({
	url,
	quiet = false,
}: {
	url: string;
	quiet?: boolean;
}) {
	const save = useMutation(api.sources.save);
	return <Save run={() => save({ url })} what={url} quiet={quiet} />;
}

export function SaveFile({ name, text }: { name: string; text: string }) {
	const save = useMutation(api.sources.saveFile);
	return <Save run={() => save({ name, text })} what={name} quiet={false} />;
}
