import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { type QueryCtx, query } from "./_generated/server";
import { LONGEST_NAME } from "./lib/clip";
import { fail, userMutation } from "./lib/functions";
import type { BrandView } from "./lib/views";

// How someone signs their clips: a colour, a logo and a name. Never a source's.

const COLOR = /^#[0-9a-f]{6}$/;
/** The app makes it a PNG of at most 384 pixels, which is far below this. */
const MOST_BYTES = 400_000;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const brandOf = (ctx: Pick<QueryCtx, "db">, userId: Id<"users">) =>
	ctx.db
		.query("brands")
		.withIndex("by_user", (q) => q.eq("userId", userId))
		.unique();

/** Null when they have none, and when signed out. */
export const mine = query({
	args: {},
	handler: async (ctx): Promise<BrandView | null> => {
		const userId = await getAuthUserId(ctx);
		const brand = userId && (await brandOf(ctx, userId));
		if (!brand) return null;
		const { name, color, logo } = brand;
		return { name, color, logo };
	},
});

/** Replaces all of it. With nothing in it, there is no brand any more. */
export const set = userMutation({
	args: {
		name: v.optional(v.string()),
		color: v.optional(v.string()),
		logo: v.optional(v.bytes()),
	},
	returns: v.null(),
	handler: async (ctx, { color, logo, ...rest }) => {
		const name = rest.name?.replace(/\s+/g, " ").trim() || undefined;
		if (name && name.length > LONGEST_NAME) {
			fail("refused", `A name can have up to ${LONGEST_NAME} characters.`);
		}
		if (color !== undefined && !COLOR.test(color)) {
			fail("refused", "Choose a colour such as #ffe232.");
		}
		if (logo) {
			const start = new Uint8Array(logo.slice(0, PNG.length));
			if (logo.byteLength > MOST_BYTES || PNG.some((b, i) => start[i] !== b)) {
				fail("refused", "That picture can’t be used as a logo.");
			}
		}
		const known = await brandOf(ctx, ctx.userId);
		if (!name && !color && !logo) {
			if (known) await ctx.db.delete("brands", known._id);
			return null;
		}
		const brand = { userId: ctx.userId, name, color, logo };
		if (known) await ctx.db.replace("brands", known._id, brand);
		else await ctx.db.insert("brands", brand);
		return null;
	},
});
