import { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Link } from "@tanstack/react-router";
import { ConvexError } from "convex/values";
import { Component, type ReactNode } from "react";
import type { Icon } from "wobli";
import anomalyAlert from "wobli/icons/anomaly-alert";
import error404 from "wobli/icons/error-404";
import { convex } from "../convex";
import { explain } from "../lib/act";
import { Picture } from "./picture";
import { TopBar } from "./screen";

export function NotHere({
	title = "That isn’t here",
	description = "It may have been removed, or the link is wrong.",
	icon = error404,
	reload = false,
}: {
	title?: string;
	description?: string;
	icon?: Icon;
	/** Offer another try, when one could help. */
	reload?: boolean;
}) {
	return (
		<>
			<TopBar>{null}</TopBar>
			<div className="flex flex-col items-center gap-1 px-4 py-16 text-center">
				<Picture icon={icon} />
				<h1 className="font-semibold">{title}</h1>
				<p className="text-kumo-subtle">{description}</p>
				<div className="mt-3 flex items-center gap-4">
					{reload && (
						<Button size="sm" onClick={() => window.location.reload()}>
							Reload
						</Button>
					)}
					<Link to="/" className="text-kumo-link underline">
						Go to your Library
					</Link>
				</div>
			</div>
		</>
	);
}

/** A page that can't be shown, without losing the rest of the app. */
export class PageError extends Component<
	{ children: ReactNode; at: string },
	{ error: unknown; at: string } | { error: null }
> {
	state: { error: unknown; at: string } | { error: null } = { error: null };

	static getDerivedStateFromError(error: unknown) {
		return { error, at: "" };
	}

	componentDidCatch(error: unknown) {
		// Refusals are written for the user. Anything else is ours to hear about.
		if (error instanceof ConvexError) return;
		const message = error instanceof Error ? error.message : String(error);
		convex
			.mutation(api.problems.screen, { message: message.slice(0, 500) })
			.catch(console.error);
	}

	componentDidUpdate(previous: { at: string }) {
		// Going somewhere else is a fresh start.
		if (this.state.error !== null && previous.at !== this.props.at) {
			this.setState({ error: null });
		}
	}

	render() {
		if (this.state.error === null) return this.props.children;
		return (
			<NotHere
				title="We can’t show this"
				description={explain(this.state.error)}
				icon={anomalyAlert}
				reload={!(this.state.error instanceof ConvexError)}
			/>
		);
	}
}
