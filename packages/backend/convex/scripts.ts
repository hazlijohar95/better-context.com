import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { note } from "./events";
import { OPENING } from "./lib/draft";
import { fixesOf } from "./lib/fixes";
import { requireNewDraft } from "./lib/free";
import { fail, mine, userMutation, userQuery } from "./lib/functions";
import { MAX_CAPTION, MAX_SCRIPT } from "./lib/input";
import { locator } from "./lib/locate";
import { checked, claimView } from "./lib/views";
import { keepIt } from "./quotes";

/** More than any draft that fits has. */
export const MOST_CLAIMS = 250;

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
		return scripts.map(
			({ _id, title, body, updatedAt, check, finishedAt }) => ({
				_id,
				title,
				updatedAt,
				opening: body.trim().slice(0, OPENING),
				checked: check !== undefined,
				check: check?.state ?? null,
				finished: finishedAt !== undefined,
			}),
		);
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
	/** From the address bar too, beside `get`, so it may not be an ID at all. */
	args: { scriptId: v.string() },
	handler: async (ctx, args) => {
		const id = ctx.db.normalizeId("scripts", args.scriptId);
		const { _id: scriptId } = mine(
			ctx,
			id && (await ctx.db.get("scripts", id)),
		);
		const claims = await ctx.db
			.query("claims")
			.withIndex("by_script", (q) => q.eq("scriptId", scriptId))
			.take(MOST_CLAIMS);
		return await Promise.all(claims.map((claim) => claimView(ctx, claim)));
	},
});

function checkLength(body: string) {
	if (body.length > MAX_SCRIPT) {
		fail(
			"refused",
			`A draft can have up to ${MAX_SCRIPT.toLocaleString("en")} characters.`,
		);
	}
}

export const create = userMutation({
	args: { body: v.string() },
	handler: async (ctx, args) => {
		await requireNewDraft(ctx, ctx.userId);
		checkLength(args.body);
		const firstLine = args.body.trim().split("\n")[0] ?? "";
		const title =
			firstLine.length > 60
				? `${firstLine.slice(0, 60).replace(/\s+\S*$/, "")}…`
				: firstLine;
		return await ctx.db.insert("scripts", {
			userId: ctx.userId,
			title: title || "Untitled draft",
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
	if (latest?.body === body) return latest._id;
	if (body.trim() === "") return undefined;
	return await ctx.db.insert("scriptVersions", {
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
			if (args.replacing === "fix") {
				await note(ctx, ctx.userId, "fixed", script._id);
			}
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
			title: args.title.trim().slice(0, 200) || "Untitled draft",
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

/** The text the last check read, to tell what was written since. */
export const checkedText = userQuery({
	args: { scriptId: v.id("scripts") },
	handler: async (ctx, args) => {
		const { check } = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		if (!check?.version) return null;
		return (await ctx.db.get("scriptVersions", check.version))?.body ?? null;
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

/**
 * The finished text was taken out. What it rests on joins the Library, where it
 * is read again every week, so the writer hears when a source changes.
 */
export const finish = userMutation({
	args: { scriptId: v.id("scripts") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const script = mine(ctx, await ctx.db.get("scripts", args.scriptId));
		await ctx.db.patch("scripts", script._id, { finishedAt: Date.now() });
		await note(ctx, ctx.userId, "finished", script._id);
		const find = locator(script.body);
		const claims = await ctx.db
			.query("claims")
			.withIndex("by_script", (q) => q.eq("scriptId", script._id))
			.take(MOST_CLAIMS);
		const kept = new Set<Id<"quotes">>();
		for (const claim of claims) {
			if (claim.status !== "done" || claim.kept) continue;
			const view = await claimView(ctx, claim);
			const lines = [claim.text, ...fixesOf(checked(view))];
			if (!lines.some((line) => find(line) !== null)) continue;
			const quoted = view.quotations.flatMap(({ found }) => found?.quote ?? []);
			for (const quote of [...view.evidence, ...quoted]) {
				if (!quote.kept) kept.add(quote._id);
			}
		}
		if (kept.size > 0) {
			await ctx.scheduler.runAfter(0, internal.scripts.keepSources, {
				quoteIds: [...kept].slice(0, 60),
			});
		}
		return null;
	},
});

/** A few at a time: keeping a quote touches its whole page, which can be large. */
export const keepSources = internalMutation({
	args: { quoteIds: v.array(v.id("quotes")) },
	returns: v.null(),
	handler: async (ctx, { quoteIds }): Promise<null> => {
		for (const quoteId of quoteIds.slice(0, 5)) {
			const quote = await ctx.db.get("quotes", quoteId);
			const source = quote && (await ctx.db.get("sources", quote.sourceId));
			// Taken out of the Library by hand, so it stays out.
			if (!source || quote.deletedAt || source.deletedAt) continue;
			await keepIt(ctx, quoteId);
		}
		const rest = quoteIds.slice(5);
		if (rest.length > 0) {
			await ctx.scheduler.runAfter(0, internal.scripts.keepSources, {
				quoteIds: rest,
			});
		}
		return null;
	},
});
