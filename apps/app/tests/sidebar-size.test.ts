import { afterEach, describe, expect, it, vi } from "vitest";
import {
	clampWidth,
	readSidebar,
	SNAP,
	snapWidth,
	WIDTH,
	writeSidebar,
} from "../src/lib/sidebar-size";

function fakeStorage() {
	const items = new Map<string, string>();
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => items.set(key, value),
	});
	return items;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("sidebar width", () => {
	it("stays between the narrowest and widest", () => {
		expect(clampWidth(10)).toBe(WIDTH.least);
		expect(clampWidth(9999)).toBe(WIDTH.most);
		expect(clampWidth(300.6)).toBe(301);
	});

	it("settles on the usual width when a drag comes close", () => {
		expect(snapWidth(WIDTH.start + SNAP)).toBe(WIDTH.start);
		expect(snapWidth(WIDTH.start - SNAP)).toBe(WIDTH.start);
		expect(snapWidth(WIDTH.start + SNAP + 1)).toBe(WIDTH.start + SNAP + 1);
	});
});

describe("kept sidebar", () => {
	it("remembers the width and whether it was put away", () => {
		fakeStorage();
		writeSidebar({ width: 330 });
		writeSidebar({ open: false });
		expect(readSidebar()).toEqual({ width: 330, open: false });
	});

	it("keeps a stored width inside the limits", () => {
		fakeStorage().set("better-context:sidebar", JSON.stringify({ width: 5 }));
		expect(readSidebar()).toEqual({ width: WIDTH.least });
	});

	it("starts as usual when storage holds something else or is blocked", () => {
		fakeStorage().set("better-context:sidebar", "{not json");
		expect(readSidebar()).toEqual({});
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("blocked");
			},
			setItem: () => {
				throw new Error("blocked");
			},
		});
		expect(readSidebar()).toEqual({});
		expect(() => writeSidebar({ width: 300 })).not.toThrow();
	});
});
