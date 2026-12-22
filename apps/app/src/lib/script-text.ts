import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { useMutation } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { explain } from "./act";

type Version = { body: string; revision: number };
export type SaveState = "saved" | "saving" | "failed";

const Draft = z.object({ body: z.string(), from: z.number() });
const draftKey = (id: string) => `better-context:draft:${id}`;

function readDraft(id: string) {
	try {
		const raw = localStorage.getItem(draftKey(id));
		return raw === null ? null : Draft.parse(JSON.parse(raw));
	} catch {
		return null;
	}
}

function writeDraft(id: string, draft: z.infer<typeof Draft> | null) {
	try {
		if (draft) localStorage.setItem(draftKey(id), JSON.stringify(draft));
		else localStorage.removeItem(draftKey(id));
	} catch {
		// Storage is full or blocked. Autosave to the server still runs.
	}
}

/**
 * The text being edited. Typing is kept in this browser at once and on the
 * server a moment later. If another tab saved in between, nothing is
 * overwritten: `conflict` holds the other text until the user chooses.
 */
export function useScriptText(script: Version & { _id: Id<"scripts"> }) {
	const id = script._id;
	const saveScript = useMutation(api.scripts.save);
	const [draft] = useState(() => readDraft(id));
	const [text, setTextState] = useState(draft?.body ?? script.body);
	const [state, setState] = useState<SaveState>("saved");
	const [error, setError] = useState<string | null>(null);
	const [conflict, setConflict] = useState<Version | null>(null);
	/** The server's version this text was edited from. */
	const base = useRef<Version>(
		draft ? { body: "", revision: draft.from } : script,
	);
	const latest = useRef(text);
	const sending = useRef<string | null>(null);
	const replacing = useRef<"fix" | "restore" | "conflict" | undefined>(
		undefined,
	);

	const setText = useCallback(
		(next: string) => {
			latest.current = next;
			setTextState(next);
			writeDraft(id, { body: next, from: base.current.revision });
		},
		[id],
	);

	const settle = useCallback(
		(version: Version) => {
			base.current = version;
			if (latest.current === version.body) {
				writeDraft(id, null);
				setState("saved");
			} else {
				writeDraft(id, { body: latest.current, from: version.revision });
			}
		},
		[id],
	);

	const flush = useCallback(async () => {
		const body = latest.current;
		if (sending.current !== null || body === base.current.body) return;
		sending.current = body;
		setState("saving");
		try {
			const result = await saveScript({
				scriptId: id,
				body,
				from: base.current.revision,
				...(replacing.current ? { replacing: replacing.current } : {}),
			});
			setError(null);
			if (result.saved) {
				replacing.current = undefined;
				settle({ body, revision: result.revision });
			} else {
				setConflict({ body: result.body, revision: result.revision });
			}
		} catch (cause) {
			setError(explain(cause));
			setState("failed");
			return;
		} finally {
			sending.current = null;
		}
		// Typed on while that was on its way.
		if (latest.current !== body) void flush();
	}, [id, saveScript, settle]);

	useEffect(() => {
		if (conflict || text === base.current.body) return;
		setState("saving");
		const timer = setTimeout(() => void flush(), 700);
		return () => clearTimeout(timer);
	}, [text, conflict, flush]);

	// A newer version arrived: our own save, a check, or another tab.
	useEffect(() => {
		if (script.revision <= base.current.revision && base.current.body !== "") {
			return;
		}
		const newer = { body: script.body, revision: script.revision };
		if (script.body === latest.current || script.body === sending.current) {
			settle(newer);
		} else if (
			latest.current === base.current.body &&
			script.revision > base.current.revision
		) {
			latest.current = script.body;
			setTextState(script.body);
			settle(newer);
		}
		// Otherwise both changed. The next save reports it.
	}, [script.body, script.revision, settle]);

	return {
		text,
		setText,
		state,
		error,
		retry: () => void flush(),
		/** The revision to hand to the server with this text. */
		revision: () => base.current.revision,
		/** The next save keeps a version of what it replaces. */
		replaceBecause: (reason: "fix" | "restore") => {
			replacing.current = reason;
		},
		conflict,
		keepMine: () => {
			if (!conflict) return;
			base.current = conflict;
			replacing.current = "conflict";
			setConflict(null);
		},
		useOther: () => {
			if (!conflict) return;
			latest.current = conflict.body;
			setTextState(conflict.body);
			settle(conflict);
			setConflict(null);
		},
	};
}
