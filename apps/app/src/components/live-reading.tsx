import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import type { Span } from "@better-context/backend/lib/locate";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { attempt } from "../lib/act";
import { hasNewWords, placeClaims } from "../lib/claims";
import { useKeepLine } from "../lib/optimistic";
import { useScriptText } from "../lib/script-text";
import { cutRange } from "../lib/words";
import { Reading, type Rest } from "./reading";

type Script = FunctionReturnType<typeof api.scripts.get>;
type Claims = FunctionReturnType<typeof api.scripts.claims>;

/** A saved draft being checked, read on the sheet that grows out of the box. */
export function LiveReading({
	scriptId,
	form,
	starts,
}: {
	scriptId: Id<"scripts">;
	form: HTMLFormElement;
	/** The draft was just sent, so its check has yet to start. */
	starts: boolean;
}) {
	const script = useQuery(api.scripts.get, { scriptId });
	const claims = useQuery(api.scripts.claims, { scriptId });
	if (!script || !claims) return null;
	return (
		<Sheet
			key={scriptId}
			script={script}
			claims={claims}
			form={form}
			starts={starts}
		/>
	);
}

function Sheet({
	script,
	claims,
	form,
	starts,
}: {
	script: Script;
	claims: Claims;
	form: HTMLFormElement;
	starts: boolean;
}) {
	const scriptId = script._id;
	const { check } = script;
	const editing = useScriptText(script);
	const { text } = editing;
	const placed = useMemo(() => placeClaims(text, claims), [text, claims]);
	const [current, setCurrent] = useState<string | null>(null);
	const checkedText = useQuery(api.scripts.checkedText, { scriptId });
	/** There are words of the writer's own, which nobody has checked. */
	const edited = useMemo(() => {
		if (checkedText === undefined) return false;
		// Without that text, a line that is gone may have been rewritten.
		return checkedText === null
			? placed.some(({ standing }) => standing === "changed")
			: hasNewWords(checkedText, text, claims);
	}, [checkedText, text, claims, placed]);
	const [starting, setStarting] = useState(starts && !check);
	/** What takes back each decision, the last one at the end. */
	const [undos, setUndos] = useState<readonly Undo[]>([]);
	const startCheck = useMutation(api.checks.start);
	const finish = useMutation(api.scripts.finish);
	const keepLine = useKeepLine();
	const navigate = useNavigate();

	const openPage = useCallback(
		() =>
			void navigate({
				to: "/scripts/$scriptId",
				params: { scriptId },
				replace: true,
			}),
		[navigate, scriptId],
	);

	const start = async () => {
		setStarting(true);
		setCurrent(null);
		const started = await attempt(
			"The check didn’t start",
			startCheck({ scriptId, body: text, from: editing.revision() }).then(
				() => true,
			),
		);
		setStarting(false);
		if (started) setUndos([]);
	};

	const arrived = useRef(false);
	useEffect(() => {
		if (arrived.current) return;
		arrived.current = true;
		if (!starts) return;
		// Out of the address, so loading the page again doesn't start another.
		void navigate({
			to: "/scripts/new",
			search: { draft: scriptId },
			replace: true,
		});
		if (!check) void start();
	});

	// The page has what this sheet leaves out: which of two texts to keep, and a
	// draft that was never checked.
	const lost = editing.conflict !== null || (!check && !starting);
	useEffect(() => {
		if (lost) openPage();
	}, [lost, openPage]);

	const change = ({ start, end }: Span, words: string) => {
		const next = text.slice(0, start) + words + text.slice(end);
		editing.replaceBecause("fix");
		editing.setText(next);
		setUndos([...undos, { kind: "text", was: text, now: next }]);
	};
	const keep = (claimId: Claims[number]["_id"], kept: boolean) =>
		void attempt("That wasn’t saved", keepLine({ claimId, kept }));
	const last = undos.at(-1);
	const undo = () => {
		if (!last) return;
		setUndos(undos.slice(0, -1));
		setCurrent(null);
		if (last.kind === "keep") keep(last.claimId, !last.kept);
		else {
			editing.replaceBecause("fix");
			editing.setText(last.was);
		}
	};

	const rest = ((): Rest | undefined => {
		if (editing.state === "failed") {
			return { says: "Not saved", press: "Try again", go: editing.retry };
		}
		if (check?.state === "failed") {
			return {
				says: "The check didn’t finish",
				press: "Try again",
				go: start,
			};
		}
		if (check?.skipped) {
			return {
				says: `${check.skipped} not checked`,
				press: "See why",
				go: openPage,
			};
		}
		if (check?.left) {
			return {
				says: `${check.left} more to check`,
				press: "Check more",
				go: start,
			};
		}
		if (edited) {
			return { says: "Edit not checked", press: "Check it", go: start };
		}
		return undefined;
	})();

	return (
		<Reading
			form={form}
			text={text}
			placed={placed}
			total={placed.length}
			done={
				!starting &&
				check !== undefined &&
				check.state !== "spotting" &&
				!placed.some(({ standing }) => standing === "working")
			}
			current={current}
			setCurrent={setCurrent}
			decide={{
				reword: (one, words) => {
					if (one.span) change(one.span, words);
				},
				cut: ({ span }) => {
					if (span) change(cutRange(text, span), "");
				},
				keep: ({ claim }, kept) => {
					keep(claim._id, kept);
					setUndos([...undos, { kind: "keep", claimId: claim._id, kept }]);
				},
			}}
			// Text that changed elsewhere since isn't ours to put back.
			undo={last && (last.kind === "keep" || last.now === text) ? undo : null}
			rest={rest}
			// Keeping its sources is a favour, so a failure doesn't stop anyone.
			copied={() => void finish({ scriptId }).catch(console.error)}
			close={openPage}
		/>
	);
}

type Undo =
	| { kind: "text"; was: string; now: string }
	| { kind: "keep"; claimId: Claims[number]["_id"]; kept: boolean };
