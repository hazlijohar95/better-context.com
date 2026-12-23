import { COLORS } from "@better-context/brand/colors";
import { useEffect, useRef } from "react";
import { type Icon, type Palette, type Player, play } from "wobli";
import { Sticker } from "wobli/react";

const PALETTE: Partial<Palette> = {
	main: COLORS.brand,
	deep: COLORS.navy,
	tint: COLORS.marker,
	gold: COLORS.gold,
	ink: COLORS.navy,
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

/**
 * A drawing on a tile. It plays once when it comes up, and again when the tile
 * calls `replay`, for whoever points at it.
 */
export function useDrawing(icon: Icon) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const player = useRef<Player>(null);
	useEffect(() => {
		if (!canvas.current) return;
		const playing = play(canvas.current, icon, {
			palette: PALETTE,
			loop: false,
		});
		player.current = playing;
		return () => playing.stop();
	}, [icon]);
	return {
		replay: () => player.current?.replay(),
		drawing: (
			<span aria-hidden="true" className="w-full max-w-36">
				<canvas ref={canvas} className="aspect-square w-full" />
			</span>
		),
	};
}
