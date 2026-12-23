export const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Arrives fast and slows into place. */
export const settle = (value: number) => 1 - (1 - clamp(value)) ** 4;

/** Speeds up, then slows down. */
export const smooth = (value: number) => {
	const t = clamp(value);
	return t * t * t * (t * (t * 6 - 15) + 10);
};

export const mix = (from: number, to: number, part: number) =>
	from + (to - from) * part;

/** Most of the way at once, then in place. */
export const snap = (value: number) => 1 - (1 - clamp(value)) ** 5;
