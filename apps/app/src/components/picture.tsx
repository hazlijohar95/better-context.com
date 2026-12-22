import type { Icon, Palette } from "wobli";
import { Sticker } from "wobli/react";

/** The app's own colours, as hex because a canvas can't read our CSS variables. */
const PALETTE: Partial<Palette> = {
	main: "#005aeb",
	deep: "#0b2747",
	tint: "#cfe4fd",
	gold: "#ffe232",
	ink: "#0b2747",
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
	return (
		<div
			aria-hidden="true"
			className="shrink-0"
			// The drawings leave room around them that reads as an indent. Below, it
			// keeps them off the words.
			style={{ width: size, margin: size * -0.1, marginBottom: 0 }}
		>
			<Sticker icon={icon} palette={PALETTE} loop={busy} />
		</div>
	);
}
