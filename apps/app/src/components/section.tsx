import type { ReactNode } from "react";

/** A titled part of a screen: its name on the left, or above without room. */
export function Section({
	id,
	title,
	action,
	children,
}: {
	/** For links to it. */
	id?: string;
	title: string;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section
			id={id}
			className="grid gap-x-8 gap-y-3 border-b border-kumo-hairline py-6 last:border-b-0 @2xl:grid-cols-[12rem_minmax(0,1fr)]"
		>
			<div className="flex items-center justify-between gap-3 @2xl:flex-col @2xl:items-start @2xl:justify-start">
				<h2 className="font-medium">{title}</h2>
				{action}
			</div>
			<div className="flex min-w-0 flex-col items-start gap-3">{children}</div>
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
		<dl className="grid w-full grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-x-6 gap-y-4">
			{items.map(({ label, value, note }) => (
				<div key={label} className="flex flex-col gap-0.5">
					<dt className="text-sm text-kumo-subtle">{label}</dt>
					<dd className="text-lg font-semibold tabular-nums">{value}</dd>
					{note && <dd className="text-sm text-kumo-subtle">{note}</dd>}
				</div>
			))}
		</dl>
	);
}
