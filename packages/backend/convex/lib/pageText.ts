import type { Infer } from "convex/values";
import type { Nodes, PhrasingContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import type { vBlock } from "../schema";

export type Block = Infer<typeof vBlock>;

function inline(nodes: readonly PhrasingContent[]): string {
	return nodes
		.map((node): string => {
			switch (node.type) {
				case "text":
				case "inlineCode":
					return node.value;
				case "break":
					return " ";
				case "html":
					return /^<br\s*\/?>$/i.test(node.value) ? " " : "";
				default:
					return "children" in node ? inline(node.children) : "";
			}
		})
		.join("");
}

/**
 * Turns a page's Markdown into the one text everything refers to: the reader
 * draws `blocks` straight from it and quotes are positions in it, so what is
 * shown and what is quoted can't drift apart.
 */
export function pageText(markdown: string): { text: string; blocks: Block[] } {
	const tree = fromMarkdown(markdown, {
		extensions: [gfm()],
		mdastExtensions: [gfmFromMarkdown()],
	});
	const parts: string[] = [];
	const blocks: Block[] = [];
	let length = 0;

	const add = (kind: Block["kind"], raw: string) => {
		const text = kind === "code" ? raw : raw.replace(/\s+/g, " ").trim();
		if (text.trim() === "") return;
		blocks.push({ kind, start: length, end: length + text.length });
		parts.push(text);
		length += text.length + 1;
	};

	const walk = (node: Nodes, within: "paragraph" | "item" | "quote") => {
		switch (node.type) {
			case "heading":
				return add("heading", inline(node.children));
			case "paragraph":
				return add(within, inline(node.children));
			case "code":
				return add("code", node.value);
			case "tableRow":
				return add(
					"row",
					node.children.map((c) => inline(c.children)).join(" · "),
				);
			case "blockquote":
				return node.children.forEach((child) => {
					walk(child, "quote");
				});
			case "listItem":
				return node.children.forEach((child) => {
					walk(child, "item");
				});
			case "root":
			case "list":
			case "table":
				return node.children.forEach((child: Nodes) => {
					walk(child, within);
				});
			default:
				return;
		}
	};
	walk(tree, "paragraph");
	return { text: parts.join("\n"), blocks };
}

/** Text someone pasted: one block per line, words untouched. */
export function pastedText(raw: string): { text: string; blocks: Block[] } {
	const lines = raw.split(/\r?\n/).filter((line) => line.trim() !== "");
	const blocks: Block[] = [];
	let length = 0;
	for (const line of lines) {
		blocks.push({
			kind: "paragraph",
			start: length,
			end: length + line.length,
		});
		length += line.length + 1;
	}
	return { text: lines.join("\n"), blocks };
}

// A Convex document holds up to 1 MiB; this leaves room for the blocks.
const MAX_BYTES = 700_000;
const MAX_BLOCKS = 8_000;

export function fitsInSnapshot(page: { text: string; blocks: Block[] }) {
	return (
		page.blocks.length <= MAX_BLOCKS &&
		new TextEncoder().encode(page.text).length <= MAX_BYTES
	);
}

const termsOf = (text: string) =>
	new Set(text.toLowerCase().match(/[\p{L}]{4,}|\d[\d.,]*\d|\d/gu) ?? []);

/** What a full-text search takes at most. It ignores the words after that. */
const MOST_TERMS = 16;

/** The words of a text that say most about it: its numbers, then its long words. */
export function searchTerms(about: string): string {
	const terms = [...termsOf(about)].sort(
		(a, b) =>
			Number(/\d/.test(b)) - Number(/\d/.test(a)) || b.length - a.length,
	);
	const chosen: string[] = [];
	let count = 0;
	for (const term of terms) {
		// The search counts "1,000" as two words.
		const size = term.split(/[.,]/).length;
		if (count + size > MOST_TERMS) continue;
		chosen.push(term);
		count += size;
	}
	return chosen.join(" ") || about;
}

/** How much of `about` one block of the page covers at best, from 0 to 1. */
export function coverage(
	page: { text: string; blocks: readonly Block[] },
	about: string,
): number {
	const wanted = termsOf(about);
	let best = 0;
	for (const { start, end } of page.blocks) {
		const block = termsOf(page.text.slice(start, end));
		let shared = 0;
		for (const term of wanted) if (block.has(term)) shared++;
		best = Math.max(best, shared);
	}
	return wanted.size === 0 ? 0 : best / wanted.size;
}

/**
 * The parts of a long page that share the most words with `about`, in page
 * order, with […] where something was left out. A short page comes back whole.
 */
export function excerpt(
	page: { text: string; blocks: readonly Block[] },
	about: string,
	limit: number,
): string {
	if (page.text.length <= limit) return page.text;
	const terms = new Set(about.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
	const scored = page.blocks.map((block, index) => {
		const words = new Set(
			page.text
				.slice(block.start, block.end)
				.toLowerCase()
				.match(/[\p{L}\p{N}]{3,}/gu) ?? [],
		);
		let score = 0;
		for (const term of terms) if (words.has(term)) score++;
		return { index, score };
	});
	scored.sort((a, b) => b.score - a.score || a.index - b.index);

	const chosen = new Set<number>();
	let used = 0;
	for (const { index } of scored) {
		// A block is easier to judge next to the ones around it.
		for (const near of [index, index - 1, index + 1]) {
			const block = page.blocks[near];
			if (!block || chosen.has(near)) continue;
			const size = block.end - block.start + 1;
			if (used + size > limit) continue;
			chosen.add(near);
			used += size;
		}
		if (used > limit * 0.95) break;
	}
	const out: string[] = [];
	let previous = -1;
	for (const index of [...chosen].sort((a, b) => a - b)) {
		const block = page.blocks[index];
		if (!block) continue;
		if (index !== previous + 1) out.push("[…]");
		out.push(page.text.slice(block.start, block.end));
		previous = index;
	}
	return out.join("\n");
}
