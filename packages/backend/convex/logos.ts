import ContextDev from "context.dev";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, internalMutation, internalQuery } from "./_generated/server";
import { accessOf, userAction } from "./lib/functions";
import { limits } from "./lib/limits";
import { BRIEF } from "./lib/web";

// Clips show the logo of the site a quote is from, to say whose words they are.

const KEEP_MS = 90 * 86_400_000;
const AT_ONCE = 10;
/** A document holds 1 MB; a logo that comes near isn't one. */
const MOST_BYTES = 400_000;
const TYPES = ["image/png", "image/svg+xml", "image/jpeg", "image/webp"];
const SITE = /^(?=.{4,253}$)([a-z0-9-]{1,63}\.)+[a-z0-9-]{2,63}$/;

const vImage = v.object({ bytes: v.bytes(), type: v.string() });
type Image = { bytes: ArrayBuffer; type: string };

/**
 * The logo of each site, or null. A clip can do without, so nothing here stops
 * one: a site that can't be looked up now is just left out.
 */
export const of = userAction({
	args: { sites: v.array(v.string()) },
	returns: v.array(v.union(vImage, v.null())),
	handler: async (ctx, { sites }): Promise<(Image | null)[]> => {
		const { userId } = ctx;
		return await Promise.all(
			sites.slice(0, AT_ONCE).map(async (site) => {
				if (!SITE.test(site)) return null;
				const kept: { image: Image | null; fresh: boolean } | null =
					await ctx.runQuery(internal.logos.kept, { site });
				if (kept?.fresh) return kept.image;
				const may: boolean = await ctx.runMutation(internal.logos.claim, {
					userId,
				});
				if (!may) return kept?.image ?? null;
				try {
					const image = await find(site);
					await ctx.runMutation(internal.logos.keep, {
						site,
						...(image ? { image } : {}),
					});
					return image;
				} catch (error) {
					console.error(`No logo for ${site} this time`, error);
					return kept?.image ?? null;
				}
			}),
		);
	},
});

/** Null when there is none. Throws when asking again later could help. */
async function find(site: string): Promise<Image | null> {
	const client = new ContextDev({ apiKey: env.CONTEXT_DEV_API_KEY });
	let url: string | undefined;
	try {
		const { brand } = await client.brand.lookup(
			{ type: "by_domain", domain: site, maxSpeed: true },
			BRIEF,
		);
		// Clips are dark, so the one made for that comes first.
		url = (brand.icon.dark ?? brand.icon.light)?.url;
	} catch (error) {
		if (
			error instanceof ContextDev.BadRequestError ||
			error instanceof ContextDev.NotFoundError ||
			error instanceof ContextDev.UnprocessableEntityError
		) {
			return null;
		}
		throw error;
	}
	if (!url) return null;
	const response = await fetch(url);
	if (!response.ok) throw new Error(`The image answered ${response.status}`);
	const type = response.headers.get("content-type")?.split(";")[0]?.trim();
	const bytes = await response.arrayBuffer();
	if (!type || !TYPES.includes(type) || bytes.byteLength > MOST_BYTES) {
		return null;
	}
	return { bytes, type };
}

export const kept = internalQuery({
	args: { site: v.string() },
	returns: v.union(
		v.object({ image: v.union(vImage, v.null()), fresh: v.boolean() }),
		v.null(),
	),
	handler: async (ctx, { site }) => {
		const logo = await ctx.db
			.query("logos")
			.withIndex("by_site", (q) => q.eq("site", site))
			.unique();
		return (
			logo && {
				image: logo.image ?? null,
				fresh: Date.now() - logo.foundAt < KEEP_MS,
			}
		);
	},
});

/** Whether they can have one more looked up. */
export const claim = internalMutation({
	args: { userId: v.id("users") },
	returns: v.boolean(),
	handler: async (ctx, { userId }: { userId: Id<"users"> }) => {
		if ((await accessOf(ctx, userId)).state !== "active") return false;
		return (await limits.limit(ctx, "logo", { key: userId })).ok;
	},
});

export const keep = internalMutation({
	args: { site: v.string(), image: v.optional(vImage) },
	returns: v.null(),
	handler: async (ctx, { site, image }) => {
		const logo = { site, foundAt: Date.now(), ...(image ? { image } : {}) };
		const before = await ctx.db
			.query("logos")
			.withIndex("by_site", (q) => q.eq("site", site))
			.unique();
		if (before) await ctx.db.replace("logos", before._id, logo);
		else await ctx.db.insert("logos", logo);
		return null;
	},
});
