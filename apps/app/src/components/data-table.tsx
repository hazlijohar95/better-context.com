import { SkeletonLine } from "@cloudflare/kumo/components/loader";
import { Table } from "@cloudflare/kumo/components/table";
import type { ReactNode } from "react";

/** A row's line, without the stripes Kumo gives every other one. */
export const ROW = "border-b border-kumo-hairline even:bg-transparent";

/** A dense list: one line per thing, column names that stay in view. */
export function DataTable({
	head,
	children,
}: {
	/** The `Table.Head` cells. */
	head: ReactNode;
	/** One `OpenRow` each, or a `Table.Row` with `ROW` if it opens nothing. */
	children: ReactNode;
}) {
	return (
		<Table layout="fixed" className="[&_td]:px-4 [&_td]:py-2 [&_th]:px-4">
			<Table.Header variant="compact" sticky>
				<Table.Row>{head}</Table.Row>
			</Table.Header>
			<Table.Body>{children}</Table.Body>
		</Table>
	);
}

/**
 * A table row that opens something when pressed anywhere. It must also hold a
 * link to the same place, which is what keyboards and screen readers use.
 */
export function OpenRow({
	open,
	children,
}: {
	open: () => void;
	children: ReactNode;
}) {
	return (
		<Table.Row
			className="cursor-pointer border-b border-kumo-hairline even:bg-transparent hover:bg-kumo-tint even:hover:bg-kumo-tint active:bg-kumo-fill even:active:bg-kumo-fill has-[a:focus-visible]:bg-kumo-tint"
			onClick={(event) => {
				const { target, currentTarget } = event;
				// Menus and dialogs opened from a row are drawn elsewhere, but React
				// still reports their clicks here.
				if (!(target instanceof Element) || !currentTarget.contains(target)) {
					return;
				}
				if (target.closest("a, button")) return;
				// Selecting words to copy isn't asking to leave.
				if (window.getSelection()?.isCollapsed === false) return;
				open();
			}}
		>
			{children}
		</Table.Row>
	);
}

/** Holds the shape of a list while it loads, so nothing jumps when it arrives. */
export function LoadingRows({ label }: { label: string }) {
	return (
		<div role="status" aria-label={label}>
			{["a", "b", "c", "d", "e", "f", "g", "h"].map((row) => (
				<div
					key={row}
					className="flex h-10 items-center border-b border-kumo-hairline px-4"
				>
					<SkeletonLine minWidth={25} maxWidth={60} />
				</div>
			))}
		</div>
	);
}
