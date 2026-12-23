import { OPTIONS } from "@better-context/backend/lib/labs/endpoints.gen";
import type { Field, Shape } from "@better-context/backend/lib/labs/spec";
import { Button } from "@cloudflare/kumo/components/button";
import { Checkbox } from "@cloudflare/kumo/components/checkbox";
import { Input, InputArea } from "@cloudflare/kumo/components/input";
import { Select } from "@cloudflare/kumo/components/select";
import {
	BracketsCurlyIcon,
	BroadcastIcon,
	CameraIcon,
	CaretRightIcon,
	CodeIcon,
	FileIcon,
	GitDiffIcon,
	HighlighterIcon,
	type Icon,
	ImagesIcon,
	MarkdownLogoIcon,
	PlusIcon,
	TableIcon,
	TagIcon,
	XIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
	applies,
	type Draft,
	groupFields,
	isRequired,
	label,
	listStyle,
	type Problem,
	textOf,
	variantOf,
} from "../../lib/labs/draft";
import { Logo, logoFor, WithLogos } from "../logos";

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
			title={label(field.name)}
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
			className="rounded-xl ring ring-kumo-hairline"
		>
			<summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 font-medium hover:bg-kumo-tint [&::-webkit-details-marker]:hidden">
				{title}
				<CaretRightIcon
					aria-hidden="true"
					className="shrink-0 text-kumo-subtle transition-transform motion-reduce:transition-none [[open]>summary>&]:rotate-90"
				/>
			</summary>
			<div className="flex flex-col gap-5 px-4 pt-2 pb-4">{children}</div>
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
			// biome-ignore lint/suspicious/noArrayIndexKey: the text never changes
			<WithLogos key={index}>{part}</WithLogos>
		),
	);
}

export function Any(props: InputProps) {
	const { shape, title, help, required, draft, onChange, problems, path } =
		props;
	const error = problems.find((one) => one.path === path)?.message;
	const shared = {
		label: titled(title, required),
		// The placeholder shows what a page's address looks like.
		description: help && !/^Public HTTP or HTTPS URL to \w+\.$/.test(help) && (
			<Help>{help}</Help>
		),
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
					placeholder={
						shape.example ??
						shape.default ??
						(path === "url" ? "https://example.com" : undefined)
					}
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
		case "json":
			return (
				<InputArea
					{...written}
					rows={6}
					spellCheck={false}
					className="font-mono text-sm"
					placeholder={shape.example ?? "{ }"}
				/>
			);
		case "pairs":
			return (
				<InputArea
					{...written}
					label={titled(`${title}, one per line`, required)}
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
						label: withLogo(value),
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
					<Formats
						title={title}
						fields={shape.fields}
						draft={draft}
						onChange={onChange}
					/>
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

const FORMATS = new Map<string, Icon>([
	["html", CodeIcon],
	["markdown", MarkdownLogoIcon],
	["screenshot", CameraIcon],
	["images", ImagesIcon],
	["bytes", FileIcon],
	["parse", TableIcon],
	["product", TagIcon],
	["highlights", HighlighterIcon],
	["json", BracketsCurlyIcon],
	["network", BroadcastIcon],
	["changes", GitDiffIcon],
]);

/** What to get back, as tiles to switch on. Each says what it is on hover. */
function Formats({
	title,
	fields,
	draft,
	onChange,
}: Pick<Slot, "draft" | "onChange"> & { title: string; fields: Field[] }) {
	const values = groupFields(draft);
	return (
		<fieldset className="min-w-0">
			<legend className="mb-2 font-medium">{title}</legend>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
				{fields.map(({ name, help, shape }) => {
					const value = values[name];
					const Picture = FORMATS.get(name) ?? FileIcon;
					return (
						<label
							key={name}
							title={help?.replaceAll("`", "")}
							className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-3 ring ring-kumo-hairline transition-colors select-none hover:bg-kumo-tint has-checked:bg-kumo-brand/5 has-checked:font-medium has-checked:text-kumo-brand has-checked:ring-[1.5px] has-checked:ring-kumo-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-kumo-brand motion-reduce:transition-none pointer-coarse:min-h-11"
						>
							<input
								type="checkbox"
								className="sr-only"
								checked={
									typeof value === "boolean"
										? value
										: shape.kind === "flag" && shape.default === true
								}
								onChange={(event) =>
									onChange({
										kind: "group",
										fields: { ...values, [name]: event.target.checked },
									})
								}
							/>
							<Picture aria-hidden="true" className="size-4.5 shrink-0" />
							<span className="truncate">{label(name)}</span>
						</label>
					);
				})}
			</div>
		</fieldset>
	);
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
	title: ReactNode;
	help: string | undefined;
	children: ReactNode;
}) {
	return (
		<fieldset className="flex min-w-0 flex-col gap-4 rounded-xl p-4 ring ring-kumo-hairline">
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
	label: ReactNode;
	description?: ReactNode;
	error?: string;
	options: { value: string; label: ReactNode }[];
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

const titled = (title: string, required: boolean): ReactNode =>
	required ? (
		<>
			{title} <span className="font-normal text-kumo-subtle">Required</span>
		</>
	) : (
		title
	);

/** A choice such as `amazon-reviews`, with the logo of the site it is for. */
function withLogo(value: string): ReactNode {
	const logo = logoFor(value);
	return logo ? (
		<span className="flex items-center gap-2">
			<Logo src={logo} />
			{value}
		</span>
	) : (
		value
	);
}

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
				label={titled(title, required)}
				description={help && <Help>{help}</Help>}
				{...(error && !picked ? { error } : {})}
				options={shape.variants.map((one, index) => ({
					value: String(index),
					label: one.title,
				}))}
				unset={required ? null : "Not set"}
				value={pick === null ? "" : String(pick)}
				onValueChange={(next) =>
					onChange(
						next === ""
							? undefined
							: { kind: "variant", pick: Number(next), value: undefined },
					)
				}
			/>
			{picked && picked.shape.kind !== "fixed" && (
				<div className="flex flex-col gap-4 border-l-2 border-kumo-hairline pl-3">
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
				label={titled(`${title}, one per line`, required)}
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
