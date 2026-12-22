import type { Id } from "@better-context/backend/dataModel";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { NewDraft } from "../components/new-draft";
import { useCanStart } from "../lib/access";

export const Route = createFileRoute("/scripts/new")({
	validateSearch: z.object({
		/** The draft being checked over this screen. */
		draft: z.string().optional().catch(undefined),
		/** Set when it was just sent, so its check has yet to start. */
		check: z.literal(1).optional().catch(undefined),
	}),
	component: NewScript,
});

function NewScript() {
	const { draft, check } = Route.useSearch();
	const canStart = useCanStart();
	/** Checking the free draft uses it up, which mustn't close the screen. */
	const [allowed] = useState(canStart);
	// The list says why not, and offers to subscribe.
	if (!allowed && !canStart && !draft) {
		return <Navigate to="/scripts" replace />;
	}
	return (
		<NewDraft
			reading={
				draft
					? { scriptId: draft as Id<"scripts">, starts: check === 1 }
					: undefined
			}
		/>
	);
}
