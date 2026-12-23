import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";
import { useNavigate } from "@tanstack/react-router";
import { type Way, waysFor } from "../../lib/labs/ways";

/**
 * One box for a link or a question. It opens the page that takes it, filled in.
 * Nothing is spent until it is run there.
 */
export function AskBox({
	raw,
	setRaw,
}: {
	raw: string;
	setRaw: (raw: string) => void;
}) {
	const navigate = useNavigate();
	const ways = waysFor(raw);
	const open = ({ slug, given }: Way) =>
		void navigate({
			to: "/labs/$page",
			params: { page: slug },
			search: { given },
		});
	return (
		<form
			className="flex w-full max-w-2xl flex-col rounded-[28px] bg-kumo-base shadow-xl shadow-navy/10 ring ring-navy/5 transition-shadow duration-300 focus-within:shadow-2xl focus-within:shadow-navy/15 focus-within:ring-kumo-brand/40 motion-reduce:transition-none"
			onSubmit={(event) => {
				event.preventDefault();
				if (ways[0]) open(ways[0]);
			}}
		>
			<Input
				aria-label="A link, a question or a tool"
				placeholder="Paste a link or ask anything"
				className="h-16 w-full rounded-[28px] bg-transparent px-6 text-lg ring-0 focus:ring-0"
				autoComplete="off"
				// As much as a search for people takes.
				maxLength={500}
				value={raw}
				onValueChange={setRaw}
			/>
			{ways.length > 0 && (
				<div className="flex flex-wrap items-center gap-2 px-4 pb-4">
					{ways.map((way, index) => (
						<Button
							key={way.slug}
							type={index === 0 ? "submit" : "button"}
							variant={index === 0 ? "primary" : "secondary"}
							className="rounded-full px-4"
							{...(index === 0 ? {} : { onClick: () => open(way) })}
						>
							{way.label}
						</Button>
					))}
				</div>
			)}
		</form>
	);
}
