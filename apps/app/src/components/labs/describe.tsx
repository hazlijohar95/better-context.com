import { Button } from "@cloudflare/kumo/components/button";
import { Input, InputArea } from "@cloudflare/kumo/components/input";
import { Select } from "@cloudflare/kumo/components/select";
import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { type ReactNode, useId, useState } from "react";
import {
	jsonFor,
	type Kind,
	type Style,
	type Wanted,
	wantedIn,
} from "../../lib/labs/describe";

const KINDS: { value: Kind; label: string }[] = [
	{ value: "text", label: "Text" },
	{ value: "number", label: "Number" },
	{ value: "flag", label: "Yes or no" },
	{ value: "list", label: "List" },
];

type Row = Wanted & { id: number };
const EMPTY: Wanted = { name: "", kind: "text" };
const rowsFrom = (wanted: readonly Wanted[]): Row[] =>
	(wanted.length > 0 ? wanted : [EMPTY]).map((one, id) => ({ ...one, id }));

/**
 * What to bring back, as a list of names. JSON that says more than a list can
 * is shown as it is, so nothing in it is lost.
 */
export function Describe({
	style,
	title,
	json,
	onChange,
	error,
	example,
	help,
}: {
	style: Style;
	title: string;
	json: string;
	onChange: (json: string) => void;
	error: string | undefined;
	example: string | undefined;
	/** About the JSON, for whoever writes it. */
	help: ReactNode;
}) {
	const [asJson, setAsJson] = useState(false);
	// A name being typed isn't in the JSON yet, so the rows are kept as well.
	const [kept, setKept] = useState<{ json: string; rows: Row[] }>();
	const titleId = useId();
	const wanted = wantedIn(json, style);
	if (asJson || wanted === null) {
		return (
			<div className="flex flex-col items-start gap-2">
				<InputArea
					className="font-mono text-sm"
					label={`${title}, as JSON`}
					description={help}
					{...(error ? { error } : {})}
					rows={8}
					spellCheck={false}
					placeholder={example ?? "{ }"}
					value={json}
					onValueChange={onChange}
				/>
				{wanted !== null && (
					<Button size="sm" variant="ghost" onClick={() => setAsJson(false)}>
						Write a list instead
					</Button>
				)}
			</div>
		);
	}
	const rows = kept?.json === json ? kept.rows : rowsFrom(wanted);
	const setRows = (next: Row[]) => {
		const written = jsonFor(next, style);
		setKept({ json: written, rows: next });
		onChange(written);
	};
	const edit = (id: number, part: Partial<Wanted>) =>
		setRows(rows.map((row) => (row.id === id ? { ...row, ...part } : row)));
	return (
		<fieldset aria-labelledby={titleId} className="flex min-w-0 flex-col gap-2">
			<span id={titleId} className="font-medium">
				{title}
			</span>
			{rows.map(({ id, name, kind }, index) => (
				<div key={id} className="flex items-center gap-2">
					<Input
						aria-label={`Name of field ${index + 1}`}
						className="min-w-0 flex-1"
						autoComplete="off"
						placeholder={index === 0 ? "Price per month" : "Another one"}
						value={name}
						onValueChange={(next) => edit(id, { name: next })}
					/>
					<Select<Kind>
						aria-label={`Kind of field ${index + 1}`}
						className="w-32 shrink-0"
						value={kind}
						onValueChange={(next) => next && edit(id, { kind: next })}
						items={KINDS}
					/>
					<Button
						variant="ghost"
						shape="square"
						icon={XIcon}
						aria-label={`Remove field ${index + 1}`}
						disabled={rows.length === 1 && name === ""}
						title={
							rows.length === 1 && name === "" ? "It’s empty already" : "Remove"
						}
						onClick={() => {
							const rest = rows.filter((row) => row.id !== id);
							setRows(rest.length > 0 ? rest : rowsFrom([]));
						}}
					/>
				</div>
			))}
			{error && <p className="text-sm text-kumo-danger">{error}</p>}
			{style === "schema" && (
				<p className="text-sm text-kumo-subtle">
					What the page doesn’t say can come back empty.
				</p>
			)}
			<div className="flex flex-wrap gap-2">
				<Button
					size="sm"
					icon={PlusIcon}
					onClick={() =>
						setRows([
							...rows,
							{ ...EMPTY, id: Math.max(...rows.map(({ id }) => id)) + 1 },
						])
					}
				>
					Add a field
				</Button>
				<Button size="sm" variant="ghost" onClick={() => setAsJson(true)}>
					Write JSON
				</Button>
			</div>
		</fieldset>
	);
}
