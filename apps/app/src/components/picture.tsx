import { COLORS } from "@better-context/brand/colors";
import type { Icon, Palette } from "wobli";
import { Sticker } from "wobli/react";
import { useDark } from "../lib/theme";

const LIGHT: Partial<Palette> = {
	main: COLORS.brand,
	deep: COLORS.navy,
	tint: COLORS.marker,
	gold: COLORS.gold,
	ink: COLORS.navy,
};
/** The same drawing on a dark page, where its lines have to be light. */
const DARK: Partial<Palette> = {
	main: COLORS["brand-night"],
	deep: COLORS.navy,
	tint: COLORS["marker-night"],
	gold: COLORS.gold,
	ink: COLORS.marker,
};

/**
 * A small moving drawing for a screen with little else on it. The words beside
 * it say the same thing, so screen readers skip it. It plays once and then holds
 * still, unless something is going on that it stands for.
 */
export function Picture({
	icon,
	size = 144,
	busy = false,
}: {
	icon: Icon;
	size?: number;
	/** Keeps moving, while people wait. */
	busy?: boolean;
}) {
	const dark = useDark();
	return (
		<div
			aria-hidden="true"
			className="shrink-0"
			// The drawings leave room around them that reads as an indent. Below, it
			// keeps them off the words.
			style={{ width: size, margin: size * -0.1, marginBottom: 0 }}
		>
			<Sticker icon={icon} palette={dark ? DARK : LIGHT} loop={busy} />
		</div>
	);
}
