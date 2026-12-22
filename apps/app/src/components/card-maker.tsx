import { api } from "@better-context/backend/api";
import type { Citable } from "@better-context/backend/lib/cite";
import { Button } from "@cloudflare/kumo/components/button";
import { Dialog } from "@cloudflare/kumo/components/dialog";
import { CopyIcon, DownloadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { drawCard, SHAPES, type Shape } from "../card/draw";
import { attempt, download, fileName, toasts } from "../lib/act";

const ALL = ["portrait", "wide"] as const satisfies readonly Shape[];

/** Previews a quote as a picture to post beside the text, and makes the file. */
export function CardMaker({
	cite,
	close,
}: {
	cite: Citable;
	close: () => void;
}) {
	return (
		<Dialog.Root open onOpenChange={(open) => !open && close()}>
			<Dialog
				size="lg"
				className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6"
			>
				<div className="flex items-start justify-between gap-4">
					<div className="flex flex-col gap-1">
						<Dialog.Title className="text-lg font-semibold">
							Source card
						</Dialog.Title>
						<Dialog.Description className="text-sm text-kumo-subtle">
							A picture of the source to post with your text.
						</Dialog.Description>
					</div>
					<Dialog.Close
						render={
							<Button
								variant="ghost"
								shape="square"
								icon={XIcon}
								aria-label="Close"
							/>
						}
					/>
				</div>
				<Card cite={cite} />
			</Dialog>
		</Dialog.Root>
	);
}

/** Its own component, so the canvas is there when it is first drawn. */
function Card({ cite }: { cite: Citable }) {
	const [shape, setShape] = useState<Shape>("portrait");
	const [fits, setFits] = useState(true);
	const canvas = useRef<HTMLCanvasElement>(null);
	const took = useMutation(api.events.took);
	const { width, height } = SHAPES[shape];

	useEffect(() => {
		const ctx = canvas.current?.getContext("2d");
		if (ctx) setFits(drawCard(ctx, cite, shape));
	}, [cite, shape]);

	const picture = () =>
		new Promise<Blob>((resolve, reject) => {
			canvas.current?.toBlob(
				(blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
				"image/png",
			);
		});
	const count = () => {
		took({ name: "card" }).catch(console.error);
	};
	const problem = fits ? undefined : "This quote is too long for a card";

	return (
		<>
			<canvas
				ref={canvas}
				width={width}
				height={height}
				role="img"
				aria-label={`${cite.publisher}: “${cite.text}”`}
				className="mx-auto mt-5 block max-h-[55dvh] max-w-full rounded-md ring ring-kumo-hairline"
			/>
			{problem && (
				<p className="mt-3 text-sm text-kumo-danger" role="status">
					{problem}. Save a shorter part of it from the page.
				</p>
			)}
			<div className="mt-5 flex flex-wrap items-center gap-3">
				<fieldset className="mr-auto flex gap-4 text-sm">
					<legend className="sr-only">Shape</legend>
					{ALL.map((one) => (
						<label key={one} className="flex items-center gap-1.5">
							<input
								type="radio"
								name="shape"
								checked={shape === one}
								onChange={() => setShape(one)}
							/>
							{SHAPES[one].label}
						</label>
					))}
				</fieldset>
				<Button
					icon={CopyIcon}
					disabled={!fits}
					title={problem}
					onClick={async () => {
						try {
							// Safari only allows this if the picture is still a promise.
							await navigator.clipboard.write([
								new ClipboardItem({ "image/png": picture() }),
							]);
							toasts.add({ title: "Card copied", timeout: 2_500 });
							count();
						} catch (error) {
							console.error(error);
							toasts.add({
								variant: "error",
								title: "Your browser blocked copying",
								description: "Download it instead.",
							});
						}
					}}
				>
					Copy
				</Button>
				<Button
					variant="primary"
					icon={DownloadSimpleIcon}
					disabled={!fits}
					title={problem}
					onClick={async () => {
						const blob = await attempt("The card wasn’t made", picture());
						if (!blob) return;
						download(fileName(cite.publisher, "png"), blob);
						count();
					}}
				>
					Download PNG
				</Button>
			</div>
		</>
	);
}
