import { Button } from "@cloudflare/kumo/components/button";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import type { ComponentProps, ReactNode, RefObject } from "react";
import { needsYou, type PlacedClaim } from "../lib/claims";
import { type Decide, LOOKS } from "./claim-row";
import { ClaimsPanel } from "./claims-panel";
import { Split } from "./screen";
import { ScriptEditor } from "./script-editor";

/** A draft and what a check made of it, side by side or one at a time. */
export function Review({
	check,
	text,
	setText,
	placed,
	loading = false,
	note = null,
	again = null,
	current,
	setCurrent,
	decide,
	field,
	readOnly = false,
	side,
	setSide,
	finish,
	download,
	tour,
}: {
	check: ComponentProps<typeof ClaimsPanel>["check"];
	text: string;
	setText: (text: string) => void;
	placed: readonly PlacedClaim[];
	loading?: boolean;
	/** Why the draft can't be checked right now. */
	note?: string | null;
	/** Runs the check again, when it can be. */
	again?: (() => void) | null;
	current: string | null;
	setCurrent: (claimId: string | null) => void;
	decide: Decide;
	field: RefObject<HTMLTextAreaElement | null>;
	readOnly?: boolean;
	/** Which side a narrow screen shows; a wide one has both. */
	side: "work" | "panel";
	setSide: (side: "work" | "panel") => void;
	finish: () => void;
	download: () => void;
	/** Notes for someone new, if they are being shown. */
	tour?: ReactNode;
}) {
	const open = placed.filter(needsYou).length;
	const picked = placed.find(({ claim }) => claim._id === current);
	return (
		<>
			<div className="border-b border-kumo-hairline px-4 py-2 @4xl:hidden">
				<Tabs
					size="sm"
					className="w-full"
					tabs={[
						{ value: "work", label: "Draft" },
						{
							value: "panel",
							label: open > 0 ? `Claims, ${open} to do` : "Claims",
						},
					]}
					value={side}
					onValueChange={(next) => setSide(next === "panel" ? next : "work")}
				/>
			</div>
			{tour}
			<Split
				shown={side}
				panel={
					<ClaimsPanel
						check={check}
						placed={placed}
						loading={loading}
						note={note}
						again={again}
						current={current}
						setCurrent={setCurrent}
						decide={decide}
						finish={finish}
						download={download}
					/>
				}
			>
				<ScriptEditor
					text={text}
					onChange={setText}
					claims={placed}
					current={current}
					onPick={setCurrent}
					field={field}
					readOnly={readOnly}
				/>
			</Split>
			{!tour && side === "work" && picked && (
				<div className="flex items-center gap-3 border-t border-kumo-hairline px-4 py-2 @4xl:hidden">
					<span className="text-xl leading-none">
						{LOOKS[picked.standing].icon}
					</span>
					<span className="flex-1 font-medium">
						{LOOKS[picked.standing].label || "Checking this line"}
					</span>
					<Button size="sm" onClick={() => setSide("panel")}>
						See why
					</Button>
				</div>
			)}
		</>
	);
}
