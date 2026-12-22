import type { ClipboardEvent } from "react";

// A draft copied from a document or a chat carries its links only as HTML. A
// text field drops them, and with them what the check most needs to see.

const BLOCKS = new Set(
	"P DIV LI UL OL H1 H2 H3 H4 H5 H6 BLOCKQUOTE PRE TR TABLE SECTION ARTICLE".split(
		" ",
	),
);

/** The page a link goes to, past the redirect some editors wrap it in. */
function target(href: string): string | null {
	try {
		const url = new URL(href);
		if (!/^https?:$/.test(url.protocol)) return null;
		const wrapped =
			/^(www\.)?google\.[a-z.]+$/.test(url.hostname) && url.pathname === "/url"
				? url.searchParams.get("q")
				: null;
		return wrapped ? target(wrapped) : url.href;
	} catch {
		return null;
	}
}

/** `-`, or the number an ordered list shows, which a [2] in the text may mean. */
function bullet(item: Element): string {
	const list = item.parentElement;
	if (list?.tagName !== "OL") return "-";
	const items = [...list.children].filter(({ tagName }) => tagName === "LI");
	const first = Number(list.getAttribute("start") ?? 1);
	return `${(Number.isInteger(first) ? first : 1) + items.indexOf(item)}.`;
}

function write(node: Node): string {
	if (node.nodeType === Node.TEXT_NODE) {
		return (node.textContent ?? "").replace(/[ \t\r\n]+/g, " ");
	}
	if (!(node instanceof Element)) return "";
	if (["STYLE", "SCRIPT", "HEAD", "TITLE"].includes(node.tagName)) return "";
	if (node.tagName === "BR") return "\n";
	const inside = [...node.childNodes].map(write).join("");
	if (node.tagName === "A") {
		const url = target(node.getAttribute("href") ?? "");
		const label = inside.trim();
		if (!url || label === "") return inside;
		if (/^https?:\/\//.test(label)) return url;
		const address = url.replaceAll("(", "%28").replaceAll(")", "%29");
		return inside.replace(label, () => {
			return `[${label.replace(/[[\]\n]/g, " ").trim()}](${address})`;
		});
	}
	if (node.tagName === "LI") return `\n${bullet(node)} ${inside.trim()}`;
	if (/^T[DH]$/.test(node.tagName) && node.nextElementSibling) {
		return `${inside}\t`;
	}
	if (/^H[1-6]$/.test(node.tagName)) return `\n\n${inside.trim()}\n\n`;
	if (node.tagName === "P") return `\n\n${inside}\n\n`;
	return BLOCKS.has(node.tagName) ? `\n${inside}\n` : inside;
}

/** The text with its links as Markdown, or null when it has none to keep. */
export function linkedText(html: string): string | null {
	if (!/<a\s[^>]*href=["']?https?:/i.test(html)) return null;
	const { body } = new DOMParser().parseFromString(html, "text/html");
	return write(body)
		.replace(/\u00a0/g, " ")
		.replace(/[ \t]*\n[ \t]*/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

/** What was copied, with its links, or null when plain text has all of it. */
export function richText(copied: DataTransfer | null): string | null {
	// An address copied with its page's title is still only an address.
	if (/^https?:\/\/\S+$/.test(copied?.getData("text/plain").trim() ?? "")) {
		return null;
	}
	const html = copied?.getData("text/html");
	return html ? linkedText(html) : null;
}

/** For a text field: pastes links as links. Typing and ⌘Z work as ever. */
export function pasteLinks(event: ClipboardEvent<HTMLTextAreaElement>) {
	const text = richText(event.clipboardData);
	if (!text) return;
	event.preventDefault();
	document.execCommand("insertText", false, text);
}
