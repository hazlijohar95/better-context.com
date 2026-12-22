// Fonts in many Japanese, Chinese and Korean PDFs name one of these tables and
// don't carry it. Without it their text can't be read. One is fetched when a file
// asks for it.

const FILES = import.meta.glob<string>(
	"../../node_modules/pdfjs-dist/cmaps/*.bcmap",
	{ query: "?url&no-inline", import: "default", eager: true },
);
const urls = new Map(
	Object.entries(FILES).map(([path, url]) => [path.split("/").at(-1), url]),
);

/** Where pdf.js gets the data it doesn't come with. */
export class CharacterMaps {
	async fetch({ filename }: { kind: string; filename: string }) {
		const url = urls.get(filename);
		if (!url) throw new Error(`No ${filename}`);
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${filename}: ${response.status}`);
		return new Uint8Array(await response.arrayBuffer());
	}
}
