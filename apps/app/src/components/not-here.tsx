import { Empty } from "@cloudflare/kumo/components/empty";
import { Link } from "@tanstack/react-router";
import { Component, type ReactNode } from "react";
import { explain } from "../lib/act";

export function NotHere({
	title = "That isn’t here",
	description = "It may have been removed, or the link is wrong.",
}) {
	return (
		<Empty
			title={title}
			description={description}
			contents={
				<Link to="/" className="text-kumo-link underline">
					Go to your Library
				</Link>
			}
		/>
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
			/>
		);
	}
}
