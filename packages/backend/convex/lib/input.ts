// What someone put in the box: a link, a script, or something we can explain.

export type Input =
	| { kind: "empty" }
	| { kind: "link"; url: string; host: string }
	| { kind: "script"; words: number }
	| { kind: "invalid"; reason: string };

export const MAX_SCRIPT = 50_000;
export const MAX_URL = 2_000;
export const MAX_QUOTE = 2_000;
export const MAX_CAPTION = 5_000;

/** Parameters that say where a visitor came from, not which page this is. */
const TRACKING =
	/^(utm_\w+|fbclid|gclid|dclid|msclkid|igshid|igsh|mc_cid|mc_eid|si|ref_src)$/i;

const LINK =
	/^(https?:\/\/\S+|[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?)$/i;

export function parseInput(raw: string): Input {
	const text = raw.trim();
	if (text === "") return { kind: "empty" };
	if (LINK.test(text)) return parseLink(text);
	if (text.length > MAX_SCRIPT) {
		return {
			kind: "invalid",
			reason: `That’s ${text.length.toLocaleString("en")} characters. A script can have up to ${MAX_SCRIPT.toLocaleString("en")}.`,
		};
	}
	return { kind: "script", words: text.split(/\s+/).length };
}

export function parseLink(text: string): Input {
	let url: URL;
	try {
		url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
	} catch {
		return { kind: "invalid", reason: "That link isn’t complete." };
	}
	if (url.href.length > MAX_URL) {
		return { kind: "invalid", reason: "That link is too long." };
	}
	const isAddress = /^[\d.]+$/.test(url.hostname) || url.hostname.includes(":");
	if (
		!url.hostname.includes(".") &&
		!isAddress &&
		url.hostname !== "localhost"
	) {
		return { kind: "invalid", reason: "That link isn’t complete." };
	}
	if (!url.hostname.includes(".") || isAddress) {
		return { kind: "invalid", reason: "Only pages on the public web work." };
	}
	url.username = "";
	url.password = "";
	url.hash = "";
	for (const name of [...url.searchParams.keys()]) {
		if (TRACKING.test(name)) url.searchParams.delete(name);
	}
	return {
		kind: "link",
		url: url.href,
		host: url.hostname.replace(/^www\./, ""),
	};
}
