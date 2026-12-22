// Draws app-icon.svg at the sizes that must be PNG. Needs librsvg
// (`brew install librsvg`). Run it after changing the icon.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const at = (path: string) =>
	fileURLToPath(new URL(`../${path}`, import.meta.url));

const EXTENSION = "../../apps/extension/icons";
const FILES: [size: number, path: string][] = [
	[180, "assets/app-icon-180.png"],
	...[16, 32, 48, 128].map((size): [number, string] => [
		size,
		`${EXTENSION}/${size}.png`,
	]),
];

for (const [size, path] of FILES) {
	execFileSync("rsvg-convert", [
		"--width",
		String(size),
		"--output",
		at(path),
		at("assets/app-icon.svg"),
	]);
}
