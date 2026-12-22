import type { Id } from "@better-context/backend/dataModel";
import type { Json, JsonObject } from "@better-context/backend/lib/labs/spec";
import { useSyncExternalStore } from "react";
import type { Draft } from "./draft";

// What someone was doing on each page of Labs. Answers cost credits, so going
// somewhere else and back, even while one is on its way, doesn't lose them.

export type Answer =
	| { ok: true; value: Json; ms: number }
	| { ok: false; code: string | null; status: number | null; message: string };

export type Visit = {
	draft: Draft;
	/** The request as JSON, while it is being edited that way. */
	raw: string | null;
	/** When what is on its way was asked for. */
	since: number | null;
	answer: Answer | null;
	/** What the answer was asked with, to ask for the rest. */
	asked: JsonObject;
	/** What it was about, in a few words. */
	about: string;
	/** Where the answer is in their history, if it is kept. */
	runId: Id<"labRuns"> | null;
};

/** What a page opens with: a draft, and maybe an answer from before. */
export type Opening = Pick<Visit, "draft"> &
	Partial<Pick<Visit, "answer" | "asked" | "about" | "runId">>;

/** Screenshots are large, so only the latest are kept. */
const KEPT = 20;
const visits = new Map<string, Visit>();
const listeners = new Set<() => void>();

export function visitOf(key: string): Visit | undefined {
	return visits.get(key);
}

export function change(key: string, part: Partial<Visit>) {
	const visit = visits.get(key);
	if (!visit) return;
	visits.set(key, { ...visit, ...part });
	for (const listener of listeners) listener();
}

function open(key: string, start: () => Opening): Visit {
	const found = visits.get(key);
	if (found) return found;
	for (const [other, { since }] of visits) {
		if (visits.size < KEPT) break;
		if (since === null) visits.delete(other);
	}
	const visit: Visit = {
		raw: null,
		since: null,
		answer: null,
		asked: {},
		about: "",
		runId: null,
		...start(),
	};
	visits.set(key, visit);
	return visit;
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/** The visit to a page, which opens with this the first time. */
export function useVisit(key: string, start: () => Opening): Visit {
	const read = () => open(key, start);
	return useSyncExternalStore(subscribe, read, read);
}
