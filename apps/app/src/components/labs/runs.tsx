import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { attempt, offerUndo, toasts } from "../../lib/act";

export type Run = FunctionReturnType<typeof api.labRuns.list>["page"][number];

/** The last few, for the places that lead back to them. */
export function useLatestRuns(count: number, page?: string): Run[] {
	const runs = useQuery(api.labRuns.list, {
		...(page ? { page } : {}),
		paginationOpts: { numItems: count, cursor: null },
	});
	return runs?.page.slice(0, count) ?? [];
}

/** Takes one out at once, and offers to put it back. */
export function useRemoveRun() {
	const remove = useMutation(api.labRuns.remove).withOptimisticUpdate(
		(store, { runId }) => {
			for (const { args, value } of store.getAllQueries(api.labRuns.list)) {
				if (!value) continue;
				const page = value.page.filter(({ _id }) => _id !== runId);
				store.setQuery(api.labRuns.list, args, { ...value, page });
			}
		},
	);
	const restore = useMutation(api.labRuns.restore);
	return async (runId: Id<"labRuns">) => {
		const done = await attempt("It wasn’t removed", remove({ runId }));
		if (done === undefined) return;
		offerUndo("Removed from your history", () => {
			void attempt("It wasn’t put back", restore({ runId }));
		});
	};
}

/** Can't be undone, so it asks. */
export function ClearRuns() {
	const clear = useMutation(api.labRuns.clear);
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger render={<Button size="sm">Clear history</Button>} />
			<Dialog className="p-6">
				<Dialog.Title className="text-lg font-semibold">
					Clear your Labs history?
				</Dialog.Title>
				<Dialog.Description className="mt-2 text-kumo-subtle">
					Every answer in it is deleted now. What you saved to your Library
					stays.
				</Dialog.Description>
				<div className="mt-5 flex gap-2">
					<Button
						variant="destructive"
						loading={busy}
						onClick={async () => {
							setBusy(true);
							const done = await attempt("It wasn’t cleared", clear());
							setBusy(false);
							if (done === undefined) return;
							setOpen(false);
							toasts.add({ title: "History cleared", timeout: 2_500 });
						}}
					>
						Clear history
					</Button>
					<Button onClick={() => setOpen(false)}>Keep it</Button>
				</div>
			</Dialog>
		</Dialog.Root>
	);
}
