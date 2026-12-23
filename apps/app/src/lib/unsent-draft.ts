import { api } from "@better-context/backend/api";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";

const keyFor = (userId: string) => `better-context:unsent:${userId}`;

function read(key: string): string {
	try {
		return localStorage.getItem(key) ?? "";
	} catch {
		return "";
	}
}

function write(key: string, text: string) {
	try {
		if (text) localStorage.setItem(key, text);
		else localStorage.removeItem(key);
	} catch {
		// Storage is full or blocked. The box still works, it just isn't kept.
	}
}

/**
 * What someone put in the new draft box and hasn't checked or saved. This
 * browser keeps it, so leaving the screen or reloading loses nothing. Kept per
 * account, because people share computers.
 */
export function useUnsentDraft(): [
	string,
	(text: string) => void,
	/** It is saved as a draft now. The box still shows it. */
	sent: () => void,
	/** Its reading closed, so the box shows what is kept again. */
	closed: () => void,
] {
	const user = useQuery(api.users.current);
	const key = user ? keyFor(user._id) : null;
	const kept = useMemo(() => (key ? read(key) : ""), [key]);
	const [typed, setTyped] = useState<string | null>(null);
	return [
		typed ?? kept,
		(text) => {
			setTyped(text);
			if (key) write(key, text);
		},
		() => {
			setTyped(typed ?? kept);
			if (key) write(key, "");
		},
		// Read again: what was sent isn't kept, but what was typed since is.
		() => setTyped(key ? read(key) : ""),
	];
}
