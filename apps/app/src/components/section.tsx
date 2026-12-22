import type { ReactNode } from "react";

/** A titled part of a page, with a line above it. */
export function Section({
	title,
	action,
	children,
}: {
	title: string;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="flex flex-col items-start gap-3 border-t border-kumo-hairline pt-6">
			<div className="flex min-h-8 w-full flex-wrap items-center justify-between gap-3">
				<h2 className="font-semibold">{title}</h2>
				{action}
			</div>
			{children}
		</section>
	);
}

/** Amounts side by side, each with what it means under it. */
export function Figures({
	items,
}: {
	items: { label: string; value: string; note?: string }[];
}) {
	return (
		<dl className="grid w-full grid-cols-1 gap-px overflow-hidden rounded-lg bg-kumo-hairline ring ring-kumo-hairline sm:auto-cols-fr sm:grid-flow-col">
			{items.map(({ label, value, note }) => (
				<div key={label} className="flex flex-col gap-1 bg-kumo-base p-4">
					<dt className="text-sm text-kumo-subtle">{label}</dt>
					<dd className="text-2xl font-semibold tabular-nums">{value}</dd>
					{note && <dd className="text-sm text-kumo-subtle">{note}</dd>}
				</div>
			))}
		</dl>
	);
}
