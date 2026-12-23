import { OPENING, plainText } from "@better-context/backend/lib/draft";

// The words on a draft's sheet in the list.

/** A title cut right after a sentence is whole, and needs no dots. */
export const titleOf = (title: string): string =>
	title.replace(/(?<=[.?!:])\s*…$/, "");

/**
 * How a draft goes on after its title. Most titles are the draft's own first
 * words, which nobody needs to read twice.
 */
export function afterTitle(title: string, opening: string): string {
	// It stops wherever the server cut it, which can be inside a word.
	const cut = opening.length === OPENING;
	const whole = cut ? opening.replace(/[\s\p{P}]*\S*$/u, "…") : opening;
	const text = plainText(whole).trim();
	const start = title.replace(/…$/, "").trim();
	const rest = text.startsWith(start) ? text.slice(start.length).trim() : text;
	return rest === "…" ? "" : rest;
}

/** The day something changed, the way people say it. */
export function dayOf(time: number, now = new Date()): string {
	const date = new Date(time);
	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (date.toDateString() === now.toDateString()) return "Today";
	if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
	return date.toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
	});
}

/** The same inside a sentence: "Checked today". */
export const onDay = (time: number, now?: Date): string =>
	dayOf(time, now).replace(/^(Today|Yesterday)$/, (day) => day.toLowerCase());
