import type { Brand } from "./film";
import { type Context, fitLine, widest, write } from "./text";

const MARK = 46;

/** Whose clip it is: small, in the colour of the foot it stands over. */
export function drawSign(
	ctx: Context,
	brand: Brand | undefined,
	font: string,
	x: number,
	y: number,
	align: "left" | "center" = "left",
) {
	if (!brand?.name && !brand?.mark) return;
	const name = brand.name ? fitLine(ctx, brand.name, font, 620, 32) : null;
	const gap = brand.mark && name ? 14 : 0;
	const mark = brand.mark ? MARK : 0;
	const width = mark + gap + (name ? widest(ctx, name) : 0);
	const left = align === "center" ? x - width / 2 : x;
	ctx.save();
	ctx.textAlign = "left";
	if (brand.mark) {
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(brand.mark, left, y - MARK / 2, MARK, MARK);
	}
	if (name) write(ctx, name, left + mark + gap, y - name.size / 2);
	ctx.restore();
}
