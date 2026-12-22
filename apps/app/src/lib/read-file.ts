// Takes the text out of a document in the browser, so the file never leaves it.

export const FILE_TYPES = ".pdf,.txt,.md,.markdown";
const MOST_BYTES = 50_000_000;

/** A reason written for the user. */
export class CannotRead extends Error {}

export async function readFile(file: File): Promise<string> {
	if (file.size > MOST_BYTES) {
		throw new CannotRead("This file is over 50 MB. Export a smaller one.");
	}
	if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
		return await readPdf(await file.arrayBuffer());
	}
	if (/\.(txt|md|markdown)$/i.test(file.name)) return await file.text();
	throw new CannotRead("Only PDF, .txt and .md files work here.");
}

async function readPdf(data: ArrayBuffer): Promise<string> {
	const [pdf, worker, { CharacterMaps }] = await Promise.all([
		import("pdfjs-dist"),
		import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
		import("./character-maps"),
	]);
	pdf.GlobalWorkerOptions.workerSrc = worker.default;
	const loading = pdf.getDocument({
		data,
		cMapPacked: true,
		BinaryDataFactory: CharacterMaps,
	});
	try {
		const document = await loading.promise;
		const pages: string[] = [];
		for (let number = 1; number <= document.numPages; number++) {
			const page = await document.getPage(number);
			const { items } = await page.getTextContent();
			pages.push(
				paragraphs(
					items.flatMap((item) =>
						"str" in item
							? [
									{
										text: item.str,
										ends: item.hasEOL,
										y: Number(item.transform[5]),
										height: item.height,
									},
								]
							: [],
					),
				),
			);
			page.cleanup();
		}
		return pages.join("\n\n");
	} catch (error) {
		if (error instanceof Error && error.name === "PasswordException") {
			throw new CannotRead("This PDF has a password. Save a copy without one.");
		}
		if (error instanceof Error && error.name === "InvalidPDFException") {
			throw new CannotRead("This PDF is damaged or isn’t a PDF.");
		}
		throw error;
	} finally {
		await loading.destroy();
	}
}

type Run = { text: string; ends: boolean; y: number; height: number };

/**
 * A PDF has lines, not paragraphs. A gap clearly larger than a line starts a new
 * one; otherwise lines are joined, and a word cut by a hyphen is made whole.
 */
export function paragraphs(runs: readonly Run[]): string {
	const lines: { text: string; y: number; height: number }[] = [];
	let line = { text: "", y: 0, height: 0 };
	for (const { text, ends, y, height } of runs) {
		if (line.text === "") line.y = y;
		line.text += text;
		line.height = Math.max(line.height, height);
		if (!ends) continue;
		lines.push(line);
		line = { text: "", y: 0, height: 0 };
	}
	lines.push(line);

	let out = "";
	let before: (typeof lines)[number] | undefined;
	for (const now of lines) {
		const text = now.text.trim();
		if (text === "") continue;
		if (!before) out = text;
		else if (Math.abs(before.y - now.y) > Math.max(before.height, 1) * 1.9) {
			out += `\n\n${text}`;
		} else if (/\p{Ll}-$/u.test(out) && /^\p{Ll}/u.test(text)) {
			out = out.slice(0, -1) + text;
		} else out += ` ${text}`;
		before = now;
	}
	return out;
}
