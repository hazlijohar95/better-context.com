import type { api } from "@better-context/backend/api";
import { Button } from "@cloudflare/kumo/components/button";
import { Loader } from "@cloudflare/kumo/components/loader";
import {
	CheckCircleIcon,
	CircleDashedIcon,
	TrashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { Link, useNavigate } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import noteTaking from "wobli/icons/note-taking";
import { useCheckBlocked } from "../lib/access";
import { afterTitle, dayOf, titleOf } from "../lib/sheet";
import { useDrawing } from "./picture";

type Listed = FunctionReturnType<typeof api.scripts.list>[number];

/** The grid every sheet lies in. */
export const SHEETS =
	"grid w-full max-w-5xl gap-4 @xl:grid-cols-2 @3xl:grid-cols-3";

const SHEET = "h-60 w-full rounded-[28px]!";
/** What a sheet does when it is pointed at or pressed. */
export const LIFTS =
	"transition duration-300 hover:shadow-xl hover:shadow-navy/10 motion-safe:hover:-translate-y-1 motion-safe:active:scale-[0.98] motion-reduce:transition-none";

function progress({ check, finished }: Listed): {
	icon: ReactNode;
	label: string;
} {
	if (check === "spotting") {
		return { icon: <Loader size={16} />, label: "Checking" };
	}
	if (check === "failed") {
		return {
			icon: <WarningCircleIcon weight="fill" className="text-kumo-warning" />,
			label: "Didn’t finish",
		};
	}
	if (finished) {
		return {
			icon: <CheckCircleIcon weight="fill" className="text-kumo-success" />,
			label: "Finished",
		};
	}
	return check
		? { icon: <CheckCircleIcon />, label: "Checked" }
		: { icon: <CircleDashedIcon />, label: "Not checked" };
}

/** A draft as a sheet of paper, with its own first words on it. */
export function Sheet({
	script,
	remove,
}: {
	script: Listed;
	remove: () => void;
}) {
	const { icon, label } = progress(script);
	return (
		<div className="group relative">
			<Link
				to="/scripts/$scriptId"
				params={{ scriptId: script._id }}
				className={`${SHEET} ${LIFTS} flex flex-col gap-2 bg-kumo-base p-6 shadow-md shadow-navy/5 ring ring-navy/5`}
			>
				<span className="line-clamp-2 shrink-0 pr-6 text-xl leading-snug font-semibold tracking-tight text-balance">
					{titleOf(script.title)}
				</span>
				<span className="line-clamp-3 text-[15px] leading-relaxed text-pretty text-kumo-subtle">
					{afterTitle(script.title, script.opening)}
				</span>
				<span className="mt-auto flex shrink-0 items-center gap-1.5 text-sm text-kumo-subtle">
					<span aria-hidden="true" className="text-base">
						{icon}
					</span>
					{label}
					<span className="ml-auto">{dayOf(script.updatedAt)}</span>
				</span>
			</Link>
			{/* Beside the link, not in it, and out of the way until it is wanted. */}
			<Button
				variant="ghost"
				size="sm"
				shape="square"
				icon={TrashIcon}
				className="absolute top-4 right-4 transition-opacity focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100 motion-reduce:transition-none"
				aria-label={`Remove ${script.title}`}
				onClick={remove}
			/>
		</div>
	);
}

/** The first sheet is the one that isn't written yet. */
export function NewSheet() {
	const blocked = useCheckBlocked();
	const navigate = useNavigate();
	const { drawing, replay } = useDrawing(noteTaking);
	return (
		<button
			type="button"
			disabled={blocked !== null}
			title={blocked ?? undefined}
			onPointerEnter={replay}
			onClick={() => navigate({ to: "/scripts/new" })}
			className={`${SHEET} flex flex-col items-center justify-center bg-kumo-tint pb-3 text-lg font-semibold tracking-tight ${blocked === null ? `${LIFTS} hover:bg-kumo-base` : "text-kumo-subtle"}`}
		>
			{drawing}
			New draft
		</button>
	);
}

/** Holds the shape of the sheets while they load. */
export function LoadingSheets({ label }: { label: string }) {
	return (
		<div role="status" aria-label={label} className={SHEETS}>
			{["a", "b", "c"].map((sheet) => (
				<div
					key={sheet}
					className={`${SHEET} animate-pulse bg-kumo-tint motion-reduce:animate-none`}
				/>
			))}
		</div>
	);
}
