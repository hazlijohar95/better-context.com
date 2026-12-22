import { vResultValidator, vWorkId } from "@convex-dev/workpool";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import {
	fail,
	mine,
	paidMutation,
	userMutation,
	userQuery,
} from "./lib/functions";
import { parseLink } from "./lib/input";
import { shelve } from "./lib/library";
import { spend } from "./lib/limits";
import { fitsInSnapshot, pastedText } from "./lib/pageText";
import { keptQuotes, quoteView, sourceView } from "./lib/views";
import { readPage } from "./lib/web";
import { reportJob } from "./problems";
import { vBlock, vDate, vReadFailure } from "./schema";
import { work } from "./work";

const DAY_MS = 86_400_000;

/** The Library: newest first, each source with the quotes kept from it. */
export const list = userQuery({
	args: { paginationOpts: paginationOptsValidator },
	handler: async (ctx, args) => {
		const result = await ctx.db
			.query("sources")
			.withIndex("by_library", (q) =>
				q.eq("userId", ctx.userId).eq("deletedAt", undefined).gt("savedAt", 0),
			)
			.order("desc")
			.paginate(args.paginationOpts);
		return {
			...result,
			page: await Promise.all(
				result.page.map(async (source) => ({
					...sourceView(source),
					quotes: await keptQuotes(ctx, source),
				})),
			),
		};
	},
});

/** Kept quotes whose words match, best match first. */
export const search = userQuery({
	args: { text: v.string() },
	handler: async (ctx, args) => {
		const found = await ctx.db
			.query("quotes")
			.withSearchIndex("search_text", (q) =>
				q
					.search("text", args.text)
					.eq("userId", ctx.userId)
					.eq("deletedAt", undefined),
			)
			.take(30);
		const views = await Promise.all(
			found.map(async (quote) => {
				const source = await ctx.db.get("sources", quote.sourceId);
				return source && source.deletedAt === undefined
					? quoteView(source, quote)
					: null;
			}),
		);
		return views
			.filter((view) => view?.kept === true)
			.filter((v) => v !== null);
	},
});

export const get = userQuery({
	/** From the address bar, so it may not be an ID at all. */
	args: { sourceId: v.string() },
	handler: async (ctx, args) => {
		const id = ctx.db.normalizeId("sources", args.sourceId);
		const source = mine(ctx, id && (await ctx.db.get("sources", id)));
		return { ...sourceView(source), quotes: await keptQuotes(ctx, source) };
	},
});

/** Separate from `get` because it is large and never changes. */
export const snapshot = userQuery({
	/** From the address bar, so it may not be an ID at all. */
	args: { snapshotId: v.string() },
	handler: async (ctx, args) => {
		const id = ctx.db.normalizeId("snapshots", args.snapshotId);
		const { userId: _, ...snapshot } = mine(
			ctx,
			id && (await ctx.db.get("snapshots", id)),
		);
		return snapshot;
	},
});

/** Saves a link. Saving one twice opens the first. */
export const save = paidMutation({
	args: {
		url: v.string(),
		/** Words selected on the page, so reading it can make sure to get them. */
		words: v.optional(v.string()),
	},
	handler: (ctx, args) => saveLink(ctx, args.url, args.words),
});

export async function saveLink(
	ctx: MutationCtx & { userId: Id<"users"> },
	address: string,
	words?: string,
): Promise<{ sourceId: Id<"sources">; already: boolean }> {
	const link = parseLink(address.trim());
	if (link.kind !== "link") {
		return fail(
			"refused",
			link.kind === "invalid" ? link.reason : "That isn’t a link.",
		);
	}
	const existing = await ctx.db
		.query("sources")
		.withIndex("by_user_and_url", (q) =>
			q.eq("userId", ctx.userId).eq("url", link.url),
		)
		.first();
	if (existing) {
		const already =
			existing.savedAt !== undefined && existing.deletedAt === undefined;
		if (!already) {
			await ctx.db.patch("sources", existing._id, {
				savedAt: Date.now(),
				deletedAt: undefined,
			});
			await shelve(ctx, existing._id);
		}
		if (existing.status === "failed") await read(ctx, existing._id, words);
		return { sourceId: existing._id, already };
	}
	const sourceId = await ctx.db.insert("sources", {
		userId: ctx.userId,
		url: link.url,
		origin: "web",
		status: "reading",
		publisher: link.host,
		savedAt: Date.now(),
	});
	await read(ctx, sourceId, words);
	return { sourceId, already: false };
}

async function read(
	ctx: MutationCtx & { userId: Id<"users"> },
	sourceId: Id<"sources">,
	words?: string,
) {
	await spend(ctx, "readPage", ctx.userId, "That’s a lot of pages today.");
	await ctx.db.patch("sources", sourceId, {
		status: "reading",
		failure: undefined,
	});
	await work.enqueueAction(
		ctx,
		internal.sources.readNow,
		{ sourceId, ...(words ? { words } : {}) },
		{
			onComplete: internal.sources.readGaveUp,
			onCompleteExcludeKinds: ["success"],
			context: { sourceId },
		},
	);
}

export const retry = paidMutation({
	args: { sourceId: v.id("sources") },
	handler: async (ctx, args) => {
		const source = mine(ctx, await ctx.db.get("sources", args.sourceId));
		if (source.status === "failed" && source.url) await read(ctx, source._id);
	},
});

/**
 * Text the user pasted, for pages we can't open. It is kept apart from pages we
 * read ourselves: `origin: "pasted"` shows on every quote and citation.
 */
export const savePasted = paidMutation({
	args: {
		/** The source that couldn't be read, if this replaces it. */
		sourceId: v.optional(v.id("sources")),
		title: v.optional(v.string()),
		text: v.string(),
	},
	handler: async (ctx, args) => {
		const { text, blocks } = pastedText(args.text);
		if (text === "") fail("refused", "Paste the text you want to keep.");
		if (!fitsInSnapshot({ text, blocks })) {
			fail("refused", "That text is too long to keep in one piece.");
		}
		const title = args.title?.trim().slice(0, 200);
		let sourceId = args.sourceId;
		if (sourceId) {
			const source = mine(ctx, await ctx.db.get("sources", sourceId));
			if (source.status !== "failed") {
				fail("refused", "This page has already been read.");
			}
		} else {
			sourceId = await ctx.db.insert("sources", {
				userId: ctx.userId,
				origin: "pasted",
				status: "reading",
				publisher: title || "Pasted text",
				savedAt: Date.now(),
			});
		}
		const snapshotId = await ctx.db.insert("snapshots", {
			userId: ctx.userId,
			sourceId,
			text,
			blocks,
			retrievedAt: Date.now(),
		});
		await ctx.db.patch("sources", sourceId, {
			origin: "pasted",
			status: "ready",
			failure: undefined,
			snapshotId,
			...(title ? { title } : {}),
		});
		await shelve(ctx, sourceId);
		return { sourceId };
	},
});

/**
 * A document of the user's own, such as a report, a brief or a transcript. The
 * browser takes the text out of the file, so the file itself is never uploaded.
 */
export const saveFile = paidMutation({
	args: { name: v.string(), text: v.string() },
	handler: async (ctx, args) => {
		const { text, blocks } = pastedText(args.text);
		if (text === "") {
			fail(
				"refused",
				"There’s no text in this file. If it’s a scan, it needs text recognition first.",
			);
		}
		if (!fitsInSnapshot({ text, blocks })) {
			fail("refused", "This file is too long to keep in one piece. Split it.");
		}
		await spend(ctx, "readPage", ctx.userId, "That’s a lot of files today.");
		const title = args.name.trim().slice(0, 200) || "Untitled file";
		const now = Date.now();
		const sourceId = await ctx.db.insert("sources", {
			userId: ctx.userId,
			origin: "file",
			status: "ready",
			publisher: title.replace(/\.[a-z0-9]{1,5}$/i, ""),
			title,
			savedAt: now,
		});
		const snapshotId = await ctx.db.insert("snapshots", {
			userId: ctx.userId,
			sourceId,
			text,
			blocks,
			retrievedAt: now,
		});
		await ctx.db.patch("sources", sourceId, { snapshotId });
		await shelve(ctx, sourceId);
		return { sourceId };
	},
});

/** Sets or clears a date the page didn't state. */
export const setDate = userMutation({
	args: {
		sourceId: v.id("sources"),
		date: v.union(
			v.null(),
			v.object({ value: v.string(), kind: vDate.fields.kind }),
		),
	},
	handler: async (ctx, args) => {
		const source = mine(ctx, await ctx.db.get("sources", args.sourceId));
		const day = args.date?.value;
		if (
			day !== undefined &&
			(!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)))
		) {
			fail("refused", "That isn’t a date.");
		}
		await ctx.db.patch("sources", source._id, {
			date: args.date ? { ...args.date, from: "you" } : undefined,
		});
	},
});

export const remove = userMutation({
	args: { sourceId: v.id("sources") },
	handler: async (ctx, args) => {
		const source = mine(ctx, await ctx.db.get("sources", args.sourceId));
		await ctx.db.patch("sources", source._id, { deletedAt: Date.now() });
		await shelve(ctx, source._id);
	},
});

export const restore = userMutation({
	args: { sourceId: v.id("sources") },
	handler: async (ctx, args) => {
		const source = mine(ctx, await ctx.db.get("sources", args.sourceId));
		await ctx.db.patch("sources", source._id, { deletedAt: undefined });
		await shelve(ctx, source._id);
	},
});

// Reading a page

export const urlOf = internalQuery({
	args: { sourceId: v.id("sources") },
	returns: v.union(v.string(), v.null()),
	handler: async (ctx, args) =>
		(await ctx.db.get("sources", args.sourceId))?.url ?? null,
});

export const readNow = internalAction({
	args: { sourceId: v.id("sources"), words: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { words, ...args }): Promise<null> => {
		const url: string | null = await ctx.runQuery(internal.sources.urlOf, args);
		if (url === null) return null;
		const reading = await readPage(url, DAY_MS, words ? [words] : []);
		if (!reading.ok) {
			return await ctx.runMutation(internal.sources.readFailed, {
				...args,
				failure: reading.failure,
			});
		}
		const { url: _, ...page } = reading.page;
		return await ctx.runMutation(internal.sources.readDone, { ...args, page });
	},
});

export const vPage = v.object({
	text: v.string(),
	blocks: v.array(vBlock),
	title: v.optional(v.string()),
	publisher: v.string(),
	date: v.optional(vDate),
	retrievedAt: v.number(),
});

export const readDone = internalMutation({
	args: { sourceId: v.id("sources"), page: vPage },
	returns: v.null(),
	handler: async (ctx, { sourceId, page }) => {
		const source = await ctx.db.get("sources", sourceId);
		// Deleted, or already filled in by pasted text while this was running.
		if (source?.status !== "reading") return null;
		const { text, blocks, retrievedAt, ...about } = page;
		const snapshotId = await ctx.db.insert("snapshots", {
			userId: source.userId,
			sourceId,
			text,
			blocks,
			retrievedAt,
		});
		await ctx.db.patch("sources", sourceId, {
			...about,
			status: "ready",
			snapshotId,
		});
		await shelve(ctx, sourceId);
		return null;
	},
});

export const readFailed = internalMutation({
	args: { sourceId: v.id("sources"), failure: vReadFailure },
	returns: v.null(),
	handler: async (ctx, args) => {
		const source = await ctx.db.get("sources", args.sourceId);
		if (source?.status === "reading") {
			await ctx.db.patch("sources", source._id, {
				status: "failed",
				failure: args.failure,
			});
		}
		return null;
	},
});

/** Every attempt threw. */
export const readGaveUp = internalMutation({
	args: {
		workId: vWorkId,
		context: v.object({ sourceId: v.id("sources") }),
		result: vResultValidator,
	},
	returns: v.null(),
	handler: async (ctx, { context, result }): Promise<null> => {
		await reportJob(ctx, "page", result);
		const source = await ctx.db.get("sources", context.sourceId);
		if (source?.status === "reading") {
			await ctx.db.patch("sources", source._id, {
				status: "failed",
				failure: "unavailable",
			});
		}
		return null;
	},
});

/**
 * Marks what is in the Library already, so checks find it. Run once after the
 * version that added `snapshots.library`: `convex run sources:shelveAll`
 */
export const shelveAll = internalMutation({
	args: { cursor: v.optional(v.union(v.string(), v.null())) },
	returns: v.null(),
	handler: async (ctx, { cursor = null }): Promise<null> => {
		const { page, isDone, continueCursor } = await ctx.db
			.query("sources")
			.paginate({ numItems: 8, cursor });
		for (const { _id } of page) await shelve(ctx, _id);
		if (!isDone) {
			await ctx.scheduler.runAfter(0, internal.sources.shelveAll, {
				cursor: continueCursor,
			});
		}
		return null;
	},
});
