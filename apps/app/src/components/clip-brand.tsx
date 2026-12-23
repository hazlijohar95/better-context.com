import { api } from "@better-context/backend/api";
import { LONGEST_NAME } from "@better-context/backend/lib/clip";
import type { BrandView } from "@better-context/backend/lib/views";
import { Button } from "@cloudflare/kumo/components/button";
import { Input } from "@cloudflare/kumo/components/input";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import type { Brand } from "../clip/film";
import { markOf } from "../clip/solid";
import { attempt } from "../lib/act";

/** What is kept, undefined until it is here, and the same to draw with. */
export function useBrand(): {
	saved: BrandView | null | undefined;
	brand?: Brand;
} {
	const saved = useQuery(api.brand.mine);
	const [brand, setBrand] = useState<Brand>();
	useEffect(() => {
		let current = true;
		brandOf(saved).then(
			(made) => current && setBrand(made),
			(error) => console.error(error),
		);
		return () => {
			current = false;
		};
	}, [saved]);
	return { saved, ...(brand ? { brand } : {}) };
}

async function brandOf(
	saved: BrandView | null | undefined,
): Promise<Brand | undefined> {
	if (!saved) return undefined;
	const { name, color, logo } = saved;
	return {
		...(name ? { name } : {}),
		...(color ? { color } : {}),
		...(logo
			? { mark: markOf(await imageOf(new Blob([logo], { type: "image/png" }))) }
			: {}),
	};
}

async function imageOf(file: Blob): Promise<HTMLImageElement> {
	const url = URL.createObjectURL(file);
	const image = new Image();
	image.src = url;
	try {
		await image.decode();
		return image;
	} finally {
		URL.revokeObjectURL(url);
	}
}

const LARGEST = 384;

/** Any picture the browser can read, as a small PNG. */
async function logoFrom(file: File): Promise<ArrayBuffer> {
	const image = await imageOf(file);
	// A drawing without a size of its own has none to go by.
	const wide = image.naturalWidth || LARGEST;
	const high = image.naturalHeight || LARGEST;
	const scale = Math.min(LARGEST / Math.max(wide, high), 1);
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(wide * scale));
	canvas.height = Math.max(1, Math.round(high * scale));
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("No canvas");
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
	const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
	if (!blob) throw new Error("No picture");
	return await blob.arrayBuffer();
}

const START = "#005aeb";

/** Kept a moment after a change, and on closing. */
function useDraft(saved: BrandView | null) {
	const set = useMutation(api.brand.set);
	const [brand, setBrand] = useState<BrandView>(saved ?? {});
	const waiting = useRef<(() => void) | null>(null);
	const kept = useRef(brand);
	useEffect(() => {
		if (kept.current === brand) return;
		waiting.current = () => {
			waiting.current = null;
			kept.current = brand;
			const { name, color, logo } = brand;
			void attempt(
				"Your brand wasn’t saved",
				set({
					...(name?.trim() ? { name } : {}),
					...(color ? { color } : {}),
					...(logo ? { logo } : {}),
				}),
			);
		};
		const timer = setTimeout(() => waiting.current?.(), 500);
		return () => clearTimeout(timer);
	}, [brand, set]);
	useEffect(() => () => waiting.current?.(), []);
	return {
		brand,
		change: (part: Partial<BrandView>) =>
			setBrand((now) => ({ ...now, ...part })),
	};
}

/** A colour, a logo and a name, kept for every clip, and off for this one. */
export function BrandFields({
	saved,
	signed,
	sign,
	disabled,
}: {
	saved: BrandView | null;
	signed: boolean;
	sign: (on: boolean) => void;
	disabled: boolean;
}) {
	const { brand, change } = useDraft(saved);
	const { name, color, logo } = brand;
	const [unreadable, setUnreadable] = useState(false);
	const file = useRef<HTMLInputElement>(null);

	async function choose(chosen: File | undefined) {
		if (!chosen) return;
		setUnreadable(false);
		try {
			change({ logo: await logoFrom(chosen) });
		} catch {
			setUnreadable(true);
		}
	}

	return (
		<fieldset className="flex flex-col gap-3 text-sm" disabled={disabled}>
			<legend className="mb-2 font-medium">Your brand</legend>
			<Input
				label="Name"
				size="sm"
				maxLength={LONGEST_NAME}
				value={name ?? ""}
				onChange={(event) => change({ name: event.target.value })}
			/>
			<div className="flex flex-wrap items-center gap-x-5 gap-y-2">
				<label className="flex items-center gap-2">
					<input
						type="color"
						className="h-7 w-9 rounded border border-kumo-line"
						value={color ?? START}
						onChange={(event) => change({ color: event.target.value })}
					/>
					Colour
				</label>
				{color && (
					<button
						type="button"
						className="text-kumo-link"
						onClick={() => change({ color: undefined })}
					>
						Use each source’s
					</button>
				)}
				<input
					ref={file}
					type="file"
					accept="image/*"
					className="hidden"
					aria-label="Logo file"
					onChange={(event) => {
						void choose(event.target.files?.[0]);
						event.target.value = "";
					}}
				/>
				<Button size="sm" onClick={() => file.current?.click()}>
					{logo ? "Change logo" : "Add your logo"}
				</Button>
				{logo && (
					<button
						type="button"
						className="text-kumo-link"
						onClick={() => change({ logo: undefined })}
					>
						Remove logo
					</button>
				)}
			</div>
			{unreadable && (
				<p role="alert" className="text-kumo-danger">
					That file isn’t a picture we can read. Try a PNG.
				</p>
			)}
			{(name || color || logo) && (
				<label className="flex items-center gap-2">
					<input
						type="checkbox"
						checked={signed}
						onChange={() => sign(!signed)}
					/>
					Use it in this clip
				</label>
			)}
			<p className="text-pretty text-kumo-subtle">
				It goes on every clip you make. The quotes keep their source’s name and
				logo.
			</p>
		</fieldset>
	);
}
