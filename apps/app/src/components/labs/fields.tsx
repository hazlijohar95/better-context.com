import { OPTIONS } from "@better-context/backend/lib/labs/endpoints.gen";
import type { Field, Shape } from "@better-context/backend/lib/labs/spec";
import { Button } from "@cloudflare/kumo/components/button";
import { Checkbox } from "@cloudflare/kumo/components/checkbox";
import { Input, InputArea } from "@cloudflare/kumo/components/input";
import { Select } from "@cloudflare/kumo/components/select";
import { PlusIcon, XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
	applies,
	carried,
	type Draft,
	groupFields,
	isRequired,
	label,
	listStyle,
	type Problem,
	textOf,
	variantOf,
} from "../../lib/labs/draft";
import { Describe } from "./describe";

type Slot = {
	draft: Draft;
	onChange: (draft: Draft) => void;
	problems: readonly Problem[];
	path: string;
};
type InputProps = Slot & {
	shape: Shape;
	title: string;
	help: string | undefined;
	required: boolean;
};

/**
 * The inputs of a request. The ones in `lead`, the required ones and those of a
 * chosen output come first, and the rest wait under "More options".
 */
export function Fields({
	fields,
	lead,
	...slot
}: Slot & { fields: Field[]; lead: readonly string[] }) {
	const values = groupFields(slot.draft);
	const shown = fields.filter(
		// "Load more" fills in the cursor. As JSON it can still be written.
		(field) =>
			field.shape.kind !== "fixed" &&
			field.name !== "cursor" &&
			applies(field, values),
	);
	const isFirst = (field: Field) =>
		isRequired(field) || field.format || lead.includes(field.name);
	const row = (field: Field) => (
		<One key={field.name} field={field} values={values} {...slot} />
	);
	const first = shown.filter(isFirst);
	// Without any, there is nothing for the others to be more than.
	if (first.length === 0) {
		return <div className="flex flex-col gap-5">{shown.map(row)}</div>;
	}
	const rest = shown.filter((field) => !isFirst(field));
	return (
		<div className="flex flex-col gap-5">
			{first.map(row)}
			{rest.length > 0 && (
				<Fold
					title="More options"
					open={rest.some(({ name }) =>
						isWrong(slot.problems, slot.path ? `${slot.path}.${name}` : name),
					)}
				>
					{rest.map(row)}
				</Fold>
			)}
		</div>
	);
}

const isWrong = (problems: readonly Problem[], path: string) =>
	problems.some((one) => one.path === path || one.path.startsWith(`${path}.`));

/** One field of a group. Changing it changes the group. */
function One({
	field,
	values,
	onChange,
	problems,
	path,
}: Omit<Slot, "draft"> & { field: Field; values: Record<string, Draft> }) {
	return (
		<Any
			shape={field.shape}
			title={field.title ?? label(field.name)}
			help={field.help}
			required={isRequired(field)}
			draft={values[field.name]}
			onChange={(draft) =>
				onChange({ kind: "group", fields: { ...values, [field.name]: draft } })
			}
			problems={problems}
			path={path ? `${path}.${field.name}` : field.name}
		/>
	);
}

function Fold({
	title,
	open,
	children,
}: {
	title: string;
	/** Something in it needs attention. */
	open: boolean;
	children: ReactNode;
}) {
	return (
		<details
			open={open || undefined}
			className="rounded-lg ring ring-kumo-hairline"
		>
			<summary className="cursor-pointer px-3 py-2 text-sm font-medium">
				{title}
			</summary>
			<div className="flex flex-col gap-5 border-t border-kumo-hairline p-3">
				{children}
			</div>
		</details>
	);
}

/** Context.dev's words, with the names they put in backticks set apart. */
function Help({ children }: { children: string }) {
	return children.split("`").map((part, index) =>
		index % 2 === 1 ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: the text never changes
			<code key={index} className="text-[0.95em] break-words">
				{part}
			</code>
		) : (
			part
		),
	);
}

export function Any(props: InputProps) {
	const { shape, title, help, required, draft, onChange, problems, path } =
		props;
	const error = problems.find((one) => one.path === path)?.message;
	const shared = {
		label: titled(title, required),
		description: help && <Help>{help}</Help>,
		...(error ? { error } : {}),
	};
	const written = {
		...shared,
		value: textOf(draft),
		onValueChange: (value: string) => onChange(value),
	};
	switch (shape.kind) {
		case "fixed":
			return null;
		case "text":
			return shape.long ? (
				<InputArea {...written} rows={3} placeholder={shape.example} />
			) : (
				<Input
					{...written}
					type={title === "Password" ? "password" : "text"}
					autoComplete="off"
					spellCheck={false}
					placeholder={shape.example ?? shape.default}
				/>
			);
		case "number":
			return (
				<Input
					{...written}
					inputMode="decimal"
					autoComplete="off"
					placeholder={shape.default?.toString()}
				/>
			);
		case "json": {
			const style = styleOf(path);
			if (style) {
				return (
					<Describe
						style={style}
						title="What to bring back"
						json={textOf(draft)}
						onChange={onChange}
						error={error}
						example={shape.example}
						help={shared.description}
					/>
				);
			}
			return (
				<InputArea
					{...written}
					rows={6}
					spellCheck={false}
					className="font-mono text-sm"
					placeholder={shape.example ?? "{ }"}
				/>
			);
		}
		case "pairs":
			return (
				<InputArea
					{...written}
					label={`${shared.label}, one per line`}
					rows={2}
					spellCheck={false}
					placeholder="Name: value"
				/>
			);
		case "flag":
			return (
				<div className="flex flex-col gap-1">
					<Checkbox
						label={title}
						checked={typeof draft === "boolean" ? draft : !!shape.default}
						onCheckedChange={(checked) => onChange(checked)}
					/>
					{help && (
						<p className="pl-6 text-sm text-kumo-subtle">
							<Help>{help}</Help>
						</p>
					)}
				</div>
			);
		case "choice":
			return (
				<Choice
					{...shared}
					value={textOf(draft)}
					onValueChange={onChange}
					options={(OPTIONS[shape.options] ?? []).map((value) => ({
						value,
						label: value,
					}))}
					unset={
						required ? null : shape.default ? `${shape.default} (usual)` : "Any"
					}
				/>
			);
		case "variants":
			return <Variants {...props} shape={shape} error={error} />;
		case "list":
			return <List {...props} shape={shape} error={error} />;
		case "group": {
			// Their names say it all, and there are eleven.
			if (/(^|\.)formats$/.test(path)) {
				return (
					<Box title={title} help={undefined}>
						<div className="grid grid-cols-2 gap-x-4 gap-y-3 @5xl:grid-cols-3">
							{shape.fields.map((field) => (
								<Inside
									key={field.name}
									{...props}
									field={{ ...field, help: undefined }}
								/>
							))}
						</div>
					</Box>
				);
			}
			const inside = shape.fields.map((field) => (
				<Inside key={field.name} field={field} {...props} />
			));
			// What is needed stays open. The rest has settings that work as they are.
			return required ? (
				<Box title={title} help={help}>
					{inside}
				</Box>
			) : (
				<Fold title={title} open={isWrong(problems, path)}>
					{inside}
				</Fold>
			);
		}
	}
}

/** JSON that only says which fields to bring back can be written as a list. */
function styleOf(path: string) {
	if (/(^|\.)jsonParams\.schema$/.test(path)) return "schema";
	return /(^|\.)json_format$/.test(path) ? "example" : null;
}

function Inside({ field, draft, ...slot }: Slot & { field: Field }) {
	const values = groupFields(draft);
	if (field.shape.kind === "fixed" || !applies(field, values)) return null;
	return (
		<One
			field={field}
			values={values}
			onChange={slot.onChange}
			problems={slot.problems}
			path={slot.path}
		/>
	);
}

function Box({
	title,
	help,
	children,
}: {
	title: string;
	help: string | undefined;
	children: ReactNode;
}) {
	return (
		<fieldset className="flex min-w-0 flex-col gap-4 rounded-lg p-3 ring ring-kumo-hairline">
			<legend className="float-left w-full font-medium">{title}</legend>
			{help && (
				<p className="text-sm text-kumo-subtle">
					<Help>{help}</Help>
				</p>
			)}
			{children}
		</fieldset>
	);
}

function Choice({
	options,
	unset,
	value,
	onValueChange,
	...rest
}: {
	label: string;
	description?: ReactNode;
	error?: string;
	options: { value: string; label: string }[];
	/** What leaving it out means, or null when it can't be. */
	unset: string | null;
	value: string;
	onValueChange: (value: string) => void;
}) {
	return (
		<Select<string>
			{...rest}
			value={value}
			onValueChange={(next) => onValueChange(next ?? "")}
			items={[{ value: "", label: unset ?? "Choose one" }, ...options]}
		/>
	);
}

const titled = (title: string, required: boolean) =>
	required ? `${title} (required)` : title;

type With<K extends Shape["kind"]> = Omit<InputProps, "shape"> & {
	shape: Extract<Shape, { kind: K }>;
	error: string | undefined;
};

function Variants({ shape, error, ...props }: With<"variants">) {
	const { title, help, required, draft, onChange, problems, path } = props;
	const { pick, value } = variantOf(draft, required);
	const picked = pick === null ? undefined : shape.variants[pick];
	const slot: Slot = {
		draft: value,
		onChange: (next) =>
			pick !== null && onChange({ kind: "variant", pick, value: next }),
		problems,
		path,
	};
	return (
		<div className="flex flex-col gap-4">
			<Choice
				// One that is needed starts on the first, so it is never missing.
				label={title}
				description={help && <Help>{help}</Help>}
				{...(error && !picked ? { error } : {})}
				options={shape.variants.map((one, index) => ({
					value: String(index),
					label: one.title,
				}))}
				unset={required ? null : "Not set"}
				value={pick === null ? "" : String(pick)}
				onValueChange={(next) => {
					const to = next === "" ? undefined : shape.variants[Number(next)];
					onChange(
						to && {
							kind: "variant",
							pick: Number(next),
							value: carried(picked?.shape, to.shape, value),
						},
					);
				}}
			/>
			{picked && picked.shape.kind !== "fixed" && (
				<div
					className={
						// The whole form is one of these at times, and isn't inside anything.
						path === ""
							? "flex flex-col gap-5"
							: "flex flex-col gap-4 border-l-2 border-kumo-hairline pl-3"
					}
				>
					{picked.shape.kind === "group" ? (
						<Fields {...slot} fields={picked.shape.fields} lead={[]} />
					) : (
						<Any
							{...slot}
							shape={picked.shape}
							title={picked.title}
							help={undefined}
							required
						/>
					)}
				</div>
			)}
		</div>
	);
}

function List({ shape, error, ...props }: With<"list">) {
	const { title, help, required, draft, onChange, problems, path } = props;
	const style = listStyle(shape.item);
	const name = titled(title, required);
	if (style.as === "ticks") {
		const values =
			typeof draft === "object" && draft.kind === "ticked" ? draft.values : [];
		return (
			<Box title={name} help={help}>
				<div className="flex flex-wrap gap-x-5 gap-y-2">
					{style.options.map((option) => (
						<Checkbox
							key={option}
							label={option}
							checked={values.includes(option)}
							onCheckedChange={(checked) =>
								onChange({
									kind: "ticked",
									values: checked
										? [...values, option]
										: values.filter((one) => one !== option),
								})
							}
						/>
					))}
				</div>
				{error && <p className="text-sm text-kumo-danger">{error}</p>}
			</Box>
		);
	}
	if (style.as === "lines") {
		return (
			<InputArea
				label={`${name}, one per line`}
				description={help && <Help>{help}</Help>}
				{...(error ? { error } : {})}
				rows={style.into ? 6 : 2}
				spellCheck={false}
				value={textOf(draft)}
				onValueChange={(value) => onChange(value)}
			/>
		);
	}
	const items =
		typeof draft === "object" && draft.kind === "items" ? draft.items : [];
	const setItems = (next: typeof items) =>
		onChange(next.length > 0 ? { kind: "items", items: next } : undefined);
	return (
		<Box title={name} help={help}>
			{items.map((item, index) => (
				<div key={item.id} className="flex items-start gap-2">
					<div className="min-w-0 flex-1">
						<Any
							shape={shape.item}
							title={`${title} ${index + 1}`}
							help={undefined}
							required
							draft={item.value}
							onChange={(value) =>
								setItems(
									items.map((one) =>
										one.id === item.id ? { ...one, value } : one,
									),
								)
							}
							problems={problems}
							path={`${path}.${index}`}
						/>
					</div>
					<Button
						size="sm"
						variant="ghost"
						shape="square"
						icon={XIcon}
						aria-label={`Remove ${index + 1} from ${title}`}
						onClick={() => setItems(items.filter(({ id }) => id !== item.id))}
					/>
				</div>
			))}
			{error && <p className="text-sm text-kumo-danger">{error}</p>}
			<Button
				size="sm"
				icon={PlusIcon}
				className="self-start"
				onClick={() =>
					setItems([
						...items,
						{
							id: Math.max(-1, ...items.map(({ id }) => id)) + 1,
							value: undefined,
						},
					])
				}
			>
				Add
			</Button>
		</Box>
	);
}
