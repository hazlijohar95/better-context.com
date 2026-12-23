import { z } from "zod";

/** The sidebar's width in pixels: where it starts, and how far it can go. */
export const WIDTH = { start: 260, least: 220, most: 420 } as const;
/** How close to `WIDTH.start` a drag comes before it settles there. */
export const SNAP = 8;

const KEY = "better-context:sidebar";
const Kept = z
	.object({ width: z.number().finite(), open: z.boolean() })
	.partial();
type Kept = z.infer<typeof Kept>;

export const clampWidth = (width: number) =>
	Math.round(Math.min(WIDTH.most, Math.max(WIDTH.least, width)));

/** The width a drag lands on: the usual one, when it comes close. */
export const snapWidth = (width: number) =>
	Math.abs(width - WIDTH.start) <= SNAP ? WIDTH.start : width;

/** How the sidebar was left in this browser. Nothing when storage is blocked. */
export function readSidebar(): Kept {
	try {
		const raw = localStorage.getItem(KEY);
		const { width, open } = raw === null ? {} : Kept.parse(JSON.parse(raw));
		return {
			...(width !== undefined && { width: clampWidth(width) }),
			...(open !== undefined && { open }),
		};
	} catch {
		return {};
	}
}

export function writeSidebar(change: Kept) {
	try {
		localStorage.setItem(KEY, JSON.stringify({ ...readSidebar(), ...change }));
	} catch {
		// Storage is full or blocked. The sidebar starts as usual next time.
	}
}
