import type { FailureCode } from "@better-context/backend/lib/functions";
import { createKumoToastManager } from "@cloudflare/kumo/components/toast";
import { ConvexError } from "convex/values";

export const toasts = createKumoToastManager();

/** What went wrong, in words written for the user when the server has them. */
export function explain(error: unknown): string {
	if (error instanceof ConvexError) {
		const data: unknown = error.data;
		if (
			typeof data === "object" &&
			data !== null &&
			"message" in data &&
			typeof data.message === "string"
		) {
			return data.message;
		}
	}
	console.error(error);
	return "Something went wrong on our side. Please try again.";
}

/** Whether the server refused for this reason. */
export function failedWith(error: unknown, code: FailureCode): boolean {
	if (!(error instanceof ConvexError)) return false;
	const data: unknown = error.data;
	return (
		typeof data === "object" &&
		data !== null &&
		"code" in data &&
		data.code === code
	);
}

/** Runs an action the user asked for. If it fails, says so and returns undefined. */
export async function attempt<T>(
	title: string,
	action: Promise<T>,
): Promise<T | undefined> {
	try {
		return await action;
	} catch (error) {
		toasts.add({ title, description: explain(error), variant: "error" });
		return undefined;
	}
}

/** Says something was done and offers to take it back. */
export function offerUndo(title: string, undo: () => void) {
	// What had the focus went with it. Keyboards go on from here, not the top.
	if (document.activeElement === document.body) {
		document.getElementById("main")?.focus();
	}
	const id = toasts.add({
		title,
		timeout: 8_000,
		actions: [
			{
				children: "Undo",
				size: "sm",
				onClick: () => {
					toasts.close(id);
					undo();
				},
			},
		],
	});
}

export async function copy(text: string, done: string) {
	try {
		await navigator.clipboard.writeText(text);
		toasts.add({ title: done, timeout: 2_500 });
	} catch {
		toasts.add({
			title: "Your browser blocked copying",
			description: text,
			timeout: 30_000,
		});
	}
}

export function download(name: string, content: Blob) {
	const url = URL.createObjectURL(content);
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function fileName(title: string, extension: string): string {
	const base = title
		.normalize("NFKD")
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60)
		.toLowerCase();
	return `${base || "sources"}.${extension}`;
}
