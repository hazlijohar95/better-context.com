import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import { mine, userMutation, userQuery } from "./lib/functions";
import { LAB_DAYS } from "./lib/plan";

// Someone's history in Labs. An answer is a file, because it can be a few
// megabytes of screenshots, and its row and its file always go together.

const DAY_MS = 86_400_000;
const AT_ONCE = 100;

const row = ({ _id, _creationTime, page, about, credits }: Doc<"labRuns">) => ({
	_id,
	_creationTime,
	page,
	about,
	credits,
});

/** Newest first: all of it, or one page's. Reading it needs no subscription. */
export const list = userQuery({
	args: {
		page: v.optional(v.string()),
		paginationOpts: paginationOptsValidator,
	},
	handler: async (ctx, { page, paginationOpts }) => {
		const runs = ctx.db.query("labRuns");
		const result = await (page === undefined
			? runs.withIndex("by_user", (q) =>
					q.eq("userId", ctx.userId).eq("deletedAt", undefined),
				)
			: runs.withIndex("by_user_and_page", (q) =>
					q
						.eq("userId", ctx.userId)
						.eq("page", page)
						.eq("deletedAt", undefined),
				)
		)
			.order("desc")
			.paginate(paginationOpts);
		return { ...result, page: result.page.map(row) };
	},
});

export const get = userQuery({
	/** From the address bar, so it may not be an ID at all. */
	args: { runId: v.string() },
	handler: async (ctx, args) => {
		const id = ctx.db.normalizeId("labRuns", args.runId);
		const run = mine(ctx, id && (await ctx.db.get("labRuns", id)));
		return {
			...row(run),
			input: run.input,
			ms: run.ms,
			url: await ctx.storage.getUrl(run.file),
		};
	},
});

export const remove = userMutation({
	args: { runId: v.id("labRuns") },
	returns: v.null(),
	handler: async (ctx, { runId }) => {
		mine(ctx, await ctx.db.get("labRuns", runId));
		await ctx.db.patch("labRuns", runId, { deletedAt: Date.now() });
		return null;
	},
});

export const restore = userMutation({
	args: { runId: v.id("labRuns") },
	returns: v.null(),
	handler: async (ctx, { runId }) => {
		mine(ctx, await ctx.db.get("labRuns", runId));
		await ctx.db.patch("labRuns", runId, { deletedAt: undefined });
		return null;
	},
});

/** All of it, for good. */
export const clear = userMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		// Convex writes creation times in parts of a millisecond.
		await clearNow(ctx, ctx.userId, Date.now() + 1);
		return null;
	},
});

export const setKept = userMutation({
	args: { on: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { on }) => {
		await ctx.db.patch("users", ctx.userId, {
			noLabHistory: on ? undefined : true,
		});
		return null;
	},
});

async function drop(ctx: MutationCtx, runs: Doc<"labRuns">[]) {
	for (const { _id, file } of runs) {
		await ctx.storage.delete(file);
		await ctx.db.delete("labRuns", _id);
	}
}

/** Deletes some of someone's runs. Returns how many, so 0 means none are left. */
export async function forgetRuns(
	ctx: MutationCtx,
	userId: Id<"users">,
	until = Number.POSITIVE_INFINITY,
): Promise<number> {
	const runs = await ctx.db
		.query("labRuns")
		.withIndex("by_user", (q) => q.eq("userId", userId))
		.take(AT_ONCE);
	const old = runs.filter(({ _creationTime }) => _creationTime <= until);
	await drop(ctx, old);
	return old.length;
}

/** What comes in while it is being cleared isn't what they meant. */
async function clearNow(
	ctx: MutationCtx,
	userId: Id<"users">,
	until: number,
): Promise<void> {
	if ((await forgetRuns(ctx, userId, until)) < AT_ONCE) return;
	await ctx.scheduler.runAfter(0, internal.labRuns.clearMore, {
		userId,
		until,
	});
}

export const clearMore = internalMutation({
	args: { userId: v.id("users"), until: v.number() },
	returns: v.null(),
	handler: async (ctx, { userId, until }): Promise<null> => {
		await clearNow(ctx, userId, until);
		return null;
	},
});

/** Every day: runs past their time, and those removed long enough ago. */
export const expire = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx): Promise<null> => {
		const old = await ctx.db
			.query("labRuns")
			.withIndex("by_creation_time", (q) =>
				q.lt("_creationTime", Date.now() - LAB_DAYS * DAY_MS),
			)
			.take(AT_ONCE);
		await drop(ctx, old);
		const removed = await ctx.db
			.query("labRuns")
			.withIndex("by_deleted", (q) =>
				q.gt("deletedAt", 0).lt("deletedAt", Date.now() - DAY_MS),
			)
			.take(AT_ONCE);
		await drop(ctx, removed);
		if (old.length === AT_ONCE || removed.length === AT_ONCE) {
			await ctx.scheduler.runAfter(0, internal.labRuns.expire, {});
		}
		return null;
	},
});

// For `labs.call`

export const add = internalMutation({
	args: {
		userId: v.id("users"),
		page: v.string(),
		about: v.string(),
		input: v.string(),
		file: v.id("_storage"),
		credits: v.optional(v.number()),
		ms: v.number(),
	},
	returns: v.union(v.id("labRuns"), v.null()),
	handler: async (ctx, run) => {
		// They deleted their account while it was on its way.
		if (!(await ctx.db.get("users", run.userId))) {
			await ctx.storage.delete(run.file);
			return null;
		}
		return await ctx.db.insert("labRuns", run);
	},
});

export const fileOf = internalQuery({
	args: { userId: v.id("users"), runId: v.id("labRuns") },
	returns: v.union(v.id("_storage"), v.null()),
	handler: async (ctx, { userId, runId }) => {
		const run = await ctx.db.get("labRuns", runId);
		return run?.userId === userId ? run.file : null;
	},
});

/** Puts a longer answer in place of the one it goes on from. */
export const extend = internalMutation({
	args: {
		userId: v.id("users"),
		runId: v.id("labRuns"),
		/** The file it was made from. */
		before: v.id("_storage"),
		file: v.id("_storage"),
		credits: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, { userId, runId, before, file, credits = 0 }) => {
		const run = await ctx.db.get("labRuns", runId);
		// Removed for good, or added to by another tab in the meantime.
		if (run?.userId !== userId || run.file !== before) {
			await ctx.storage.delete(file);
			return null;
		}
		await ctx.storage.delete(before);
		await ctx.db.patch("labRuns", runId, {
			file,
			credits: (run.credits ?? 0) + credits,
		});
		return null;
	},
});
