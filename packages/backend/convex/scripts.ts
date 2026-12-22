import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import {
	fail,
	mine,
	paidMutation,
	userMutation,
	userQuery,
} from "./lib/functions";
import { MAX_CAPTION, MAX_SCRIPT } from "./lib/input";
import { quoteView } from "./lib/views";

export const list = userQuery({
	args: {},
	handler: async (ctx) => {
		const scripts = await ctx.db
			.query("scripts")
			.withIndex("by_user", (q) =>
				q.eq("userId", ctx.userId).eq("deletedAt", undefined),
			)
			.order("desc")
			.take(200);
		return scripts.map(({ _id, title, body, updatedAt }) => ({
			_id,
			title,
			updatedAt,
			opening: body.trim().slice(0, 140),
		}));
	},
});

export const get = userQuery({
	/** From the address bar, so it may not be an ID at all. */
	args: { scriptId: v.string() },
	handler: async (ctx, args) => {
		const id = ctx.db.normalizeId("scripts", args.scriptId);
		const { userId: _, ...script } = mine(
			ctx,
			id && (await ctx.db.get("scripts", id)),
		);
		return script;
	},
});

/** The script's claims with their evidence, for whichever lines they still match. */
export const claims = userQuery({
	args: { scriptId: v.id("scripts") },
	handler: async (ctx, args) => {
		mine(ctx, await ctx.db.get("scripts", args.scriptId));
		const claims = await ctx.db
			.query("claims")
			.withIndex("by_script", (q) => q.eq("scriptId", args.scriptId))
			.take(200);
		return await Promise.all(
			claims.map(async ({ userId: _, queries: __, ...claim }) => {
				const evidence = await ctx.db
					.query("evidence")
					.withIndex("by_claim", (q) => q.eq("claimId", claim._id))
					.take(20);
				const quotes = await Promise.all(
					evidence.map(async ({ role, quoteId }) => {
						const quote = await ctx.db.get("quotes", quoteId);
						const source =
							quote && (await ctx.db.get("sources", quote.sourceId));
						return quote && source
							? { role, ...quoteView(source, quote) }
							: null;
					}),
				);
				return { ...claim, evidence: quotes.filter((q) => q !== null) };
			}),
		);
	},
});

function checkLength(body: string) {
	if (body.length > MAX_SCRIPT) {
		fail(
			"refused",
			`A script can have up to ${MAX_SCRIPT.toLocaleString("en")} characters.`,
		);
	}
}

export const create = paidMutation({
	args: { body: v.string() },
	handler: async (ctx, args) => {
		checkLength(args.body);
		const firstLine = args.body.trim().split("\n")[0] ?? "";
		const title =
			firstLine.length > 60
				? `${firstLine.slice(0, 60).replace(/\s+\S*$/, "")}…`
				: firstLine;
		return await ctx.db.insert("scripts", {
			userId: ctx.userId,
			title: title || "Untitled script",
			body: args.body,
			revision: 0,
			updatedAt: Date.now(),
		});
	},
});

export async function keepVersion(
	ctx: MutationCtx,
	script: Pick<Doc<"scripts">, "_id" | "userId">,
	body: string,
	reason: Doc<"scriptVersions">["reason"],
) {
	const latest = await ctx.db
		.query("scriptVersions")
		.withIndex("by_script", (q) => q.eq("scriptId", script._id))
		.order("desc")
		.first();
	if (body.trim() === "" || latest?.body === body) return;
	await ctx.db.insert("scriptVersions", {
		userId: script.userId,
		scriptId: script._id,
		body,
		reason,
	});
}

/**
 * Saves the text, unless another tab saved first. Then the caller gets that
 * text back and the user chooses; nothing is overwritten silently.
 */
export const save = userMutation({
	args: {
		scriptId: v.id("scripts"),
		body: v.string(),
		/** The revision this text was edited from. */
		from: v.number(),
		/** Why the text changed, when it's worth keeping a version of what it was. */
		replacing: v.optional(
			v.union(v.literal("fix"), v.literal("restore"), v.literal("conflict")),
		),
	},
	handler: async (ctx, args) => {
		checkLength(args.body);
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		if (script.body === args.body) {
			return { saved: true as const, revision: script.revision };
		}
		if (script.revision !== args.from) {
			// Kept before asking, so neither choice loses anything.
			await keepVersion(ctx, script, args.body, "conflict");
			return {
				saved: false as const,
				revision: script.revision,
				body: script.body,
			};
		}
		if (args.replacing) {
			await keepVersion(ctx, script, script.body, args.replacing);
		}
		const revision = script.revision + 1;
		await ctx.db.patch("scripts", script._id, {
			body: args.body,
			revision,
			updatedAt: Date.now(),
		});
		return { saved: true as const, revision };
	},
});

export const rename = userMutation({
	args: { scriptId: v.id("scripts"), title: v.string() },
	handler: async (ctx, args) => {
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		await ctx.db.patch("scripts", script._id, {
			title: args.title.trim().slice(0, 200) || "Untitled script",
		});
	},
});

/** What goes above the sources when the script is posted; see lib/post.ts. */
export const setCaption = userMutation({
	args: { scriptId: v.id("scripts"), text: v.string() },
	handler: async (ctx, args) => {
		if (args.text.length > MAX_CAPTION) {
			fail(
				"refused",
				`This text can have up to ${MAX_CAPTION.toLocaleString("en")} characters.`,
			);
		}
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		await ctx.db.patch("scripts", script._id, {
			caption: args.text.trim() ? args.text : undefined,
		});
	},
});

export const versions = userQuery({
	args: { scriptId: v.id("scripts") },
	handler: async (ctx, args) => {
		mine(ctx, await ctx.db.get("scripts", args.scriptId));
		const versions = await ctx.db
			.query("scriptVersions")
			.withIndex("by_script", (q) => q.eq("scriptId", args.scriptId))
			.order("desc")
			.take(30);
		return versions.map(({ _id, _creationTime, body, reason }) => ({
			_id,
			_creationTime,
			body,
			reason,
		}));
	},
});

export const remove = userMutation({
	args: { scriptId: v.id("scripts") },
	handler: async (ctx, args) => {
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		await ctx.db.patch("scripts", script._id, { deletedAt: Date.now() });
	},
});

export const restore = userMutation({
	args: { scriptId: v.id("scripts") },
	handler: async (ctx, args) => {
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		await ctx.db.patch("scripts", script._id, { deletedAt: undefined });
	},
});
