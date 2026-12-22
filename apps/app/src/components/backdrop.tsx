import { COLORS } from "@better-context/brand/colors";
import { LiquidMetal, MeshGradient } from "@paper-design/shaders-react";
import { useState } from "react";
import quote from "../assets/quote.png";
import { wantsStill } from "./screen";

const SKY = [
	COLORS.canvas,
	COLORS.marker,
	COLORS["brand-night"],
	COLORS["canvas-2"],
	COLORS.marker,
];

/**
 * Soft blue sky behind something worth looking at. Fills its parent, which
 * needs a colour of its own for browsers without WebGL.
 */
export function Backdrop() {
	const [still] = useState(wantsStill);
	return (
		<MeshGradient
			aria-hidden="true"
			className="absolute inset-0"
			colors={SKY}
			distortion={0.7}
			swirl={0.25}
			speed={still ? 0 : 0.35}
			frame={12_000}
			// Too soft for anyone to see the pixels it would otherwise double.
			minPixelRatio={1}
		/>
	);
}

/**
 * The mark inside the logo, in liquid metal. The shader works out its shape on the main
 * thread, so it gets a small PNG: it enlarges an SVG first, which takes seconds.
 */
export function QuoteMark({ className }: { className: string }) {
	const [still] = useState(wantsStill);
	return (
		<div
			aria-hidden="true"
			className={`absolute aspect-8/5 w-44 sm:w-72 ${className}`}
		>
			<LiquidMetal
				className="quote-floats size-full [filter:contrast(0.6)_brightness(1.27)]"
				image={quote}
				colorBack="#00000000"
				colorTint={COLORS.canvas}
				scale={1}
				repetition={2}
				softness={0.5}
				distortion={0.08}
				contour={0.3}
				shiftRed={0}
				shiftBlue={0}
				speed={still ? 0 : 0.4}
				frame={4_000}
			/>
		</div>
	);
}
