// The product's parts, each with a studio render in public/images/objects/
// (generated with Codex image generation, white background, 768 px square WebP).
// Used by the hero's product rail and the "What you get" shelf, the way
// apple.com/store reuses one product shot across its nav and shelves.

export type ProductObject = {
	id: "script" | "claim" | "sources" | "date" | "caveat" | "clip";
	label: string;
	href: string;
	image: string;
};

const image = (id: ProductObject["id"]) => `/images/objects/${id}.webp`;

export const objects: readonly ProductObject[] = [
	{ id: "script", label: "Script", href: "#demo", image: image("script") },
	{ id: "claim", label: "Claims", href: "#demo", image: image("claim") },
	{ id: "sources", label: "Sources", href: "#built", image: image("sources") },
	{ id: "date", label: "Dates", href: "#built", image: image("date") },
	{ id: "caveat", label: "Caveats", href: "#built", image: image("caveat") },
	{ id: "clip", label: "Clips", href: "#clips", image: image("clip") },
];

export function objectById(id: ProductObject["id"]): ProductObject {
	const found = objects.find((item) => item.id === id);
	if (!found) throw new Error(`Unknown object: ${id}`);
	return found;
}
