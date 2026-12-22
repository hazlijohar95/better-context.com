import { plainText } from "@better-context/backend/lib/draft";
import { useMemo } from "react";
import { compare, type Piece } from "../lib/words";

/** The line as it is above the line as it could be, with the changes marked. */
export function Rewrite({ from: was, to: will }: { from: string; to: string }) {
	const [from, to] = [plainText(was), plainText(will)];
	const marks = useMemo(() => compare(from, to), [from, to]);
	// Only a link changed.
	if (from === to) return <p>{to}</p>;
	return (
		<div className="flex flex-col gap-2">
			<p className="text-kumo-subtle">
				<span className="sr-only">Your line: </span>
				{marks ? <Marked pieces={marks.from} as="del" /> : from}
			</p>
			<p className="text-xl leading-snug font-medium tracking-tight text-pretty">
				<span className="sr-only">Rewrite: </span>
				{marks ? <Marked pieces={marks.to} as="ins" /> : to}
			</p>
		</div>
	);
}

/** Words with the ones that changed struck out or highlighted. */
export function Marked({
	pieces,
	as: Tag,
}: {
	pieces: readonly Piece[];
	as: "del" | "ins";
}) {
	let at = 0;
	return pieces.map(({ text, changed }) => {
		const key = at;
		at += text.length;
		if (!changed) return <span key={key}>{text}</span>;
		return (
			<Tag
				key={key}
				className={
					Tag === "del"
						? "decoration-(--text-color-kumo-danger)"
						: "marker rounded-sm no-underline"
				}
			>
				{text}
			</Tag>
		);
	});
}
