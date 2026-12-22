import { formatDay } from "@better-context/backend/lib/cite";
import type { LabPage } from "@better-context/backend/lib/labs/pages";
import type { JsonObject } from "@better-context/backend/lib/labs/spec";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useLatestRuns } from "./runs";

const ROW =
	"flex w-full items-center justify-between gap-4 px-3 py-2 text-left hover:bg-kumo-tint";

/** Before there is a result: something to try, and what was asked before. */
export function Start({
	page,
	onTry,
}: {
	page: LabPage;
	onTry: (input: JsonObject) => void;
}) {
	const runs = useLatestRuns(5, page.slug);
	const { tries = [] } = page;
	if (tries.length === 0 && runs.length === 0) {
		return <p className="p-6 text-kumo-subtle">The result shows up here.</p>;
	}
	return (
		<div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-10">
			{tries.length > 0 && (
				<Rows title="Fill in an example">
					{tries.map(({ label, input }) => (
						<li key={label}>
							<button
								type="button"
								className={ROW}
								onClick={() => onTry(input)}
							>
								{label}
								<ArrowRightIcon className="shrink-0 text-kumo-subtle" />
							</button>
						</li>
					))}
				</Rows>
			)}
			{runs.length > 0 && (
				<Rows title="Open an earlier one">
					{runs.map(({ _id, _creationTime, about }) => (
						<li key={_id}>
							<Link
								to="/labs/$page"
								params={{ page: page.slug }}
								search={{ run: _id }}
								className={ROW}
							>
								<span className="truncate">{about || page.title}</span>
								<span className="shrink-0 text-sm text-kumo-subtle">
									{formatDay(_creationTime)}
								</span>
							</Link>
						</li>
					))}
				</Rows>
			)}
		</div>
	);
}

function Rows({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="flex flex-col gap-2">
			<h2 className="text-sm font-medium">{title}</h2>
			<ul className="divide-y divide-kumo-hairline overflow-hidden rounded-lg ring ring-kumo-hairline">
				{children}
			</ul>
		</section>
	);
}
