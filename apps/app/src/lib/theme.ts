import { useSyncExternalStore } from "react";

// Light or dark, kept in this browser: a laptop and a phone can differ. Kumo's
// colours follow `data-mode` on the page.

export type Theme = "light" | "dark" | "system";

const KEY = "theme";
const DARK = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

/** Runs before anything is drawn, so a dark page never flashes white. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t==="dark"||(t==="system"&&matchMedia("${DARK}").matches))document.documentElement.dataset.mode="dark"}catch(e){}`;

function stored(): Theme {
	try {
		const value = localStorage.getItem(KEY);
		return value === "dark" || value === "system" ? value : "light";
	} catch {
		return "light";
	}
}

function modeNow(): "light" | "dark" {
	const theme = stored();
	if (theme !== "system") return theme;
	return window.matchMedia(DARK).matches ? "dark" : "light";
}

function changed() {
	document.documentElement.dataset.mode = modeNow();
	for (const listener of listeners) listener();
}

export function setTheme(theme: Theme) {
	try {
		localStorage.setItem(KEY, theme);
	} catch {
		// Without storage it can't be remembered, so it stays as it is.
	}
	changed();
}

/** Follows the system and other tabs. The app calls it once, for as long as it runs. */
export function followTheme() {
	const media = window.matchMedia(DARK);
	media.addEventListener("change", changed);
	window.addEventListener("storage", changed);
	return () => {
		media.removeEventListener("change", changed);
		window.removeEventListener("storage", changed);
	};
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const useTheme = (): Theme =>
	useSyncExternalStore(subscribe, stored, () => "light");

/** Whether it is dark now, for what CSS can't colour. */
export const useDark = (): boolean =>
	useSyncExternalStore(
		subscribe,
		() => modeNow() === "dark",
		() => false,
	);
