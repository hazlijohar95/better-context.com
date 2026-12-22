import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Every table below `waitlist` belongs to one user and carries their `userId`.
// Nothing is shared between users.

export const vDate = v.object({
	/** YYYY-MM-DD */
	value: v.string(),
	kind: v.union(v.literal("published"), v.literal("effective")),
	/** The page's own data, its text, or the user. Never a guess. */
	from: v.union(v.literal("page"), v.literal("text"), v.literal("you")),
});

export const vBlock = v.object({
	kind: v.union(
		v.literal("heading"),
		v.literal("paragraph"),
		v.literal("item"),
		v.literal("quote"),
		v.literal("code"),
		v.literal("row"),
	),
	start: v.number(),
	end: v.number(),
});

export const vReadFailure = v.union(
	v.literal("blocked"),
	v.literal("not_found"),
	v.literal("empty"),
	v.literal("too_long"),
	v.literal("unavailable"),
);

export const vVerdict = v.union(
	v.literal("supported"),
	v.literal("needs_context"),
	v.literal("contradicted"),
	v.literal("no_source"),
);

export const vRole = v.union(
	v.literal("supports"),
	v.literal("limits"),
	v.literal("contradicts"),
);

export default defineSchema({
	/**
	 * One row per person who has signed in. A copy of their Google profile,
	 * refreshed at each sign-in; identity lives in the auth components, so never
	 * look a user up by email.
	 */
	users: defineTable({
		name: v.optional(v.string()),
		email: v.optional(v.string()),
		picture: v.optional(v.string()),
	}),
	/** People who asked to be told when the product opens. */
	waitlist: defineTable({
		/** Trimmed and lowercased, so one person is one row. */
		email: v.string(),
	}).index("by_email", ["email"]),

	/** A page someone saved, or one a check found. */
	sources: defineTable({
		userId: v.id("users"),
		/** Absent for pasted text without a link. */
		url: v.optional(v.string()),
		/** `pasted` text came from the user and was never matched to a live page. */
		origin: v.union(v.literal("web"), v.literal("pasted")),
		status: v.union(
			v.literal("reading"),
			v.literal("ready"),
			v.literal("failed"),
		),
		failure: v.optional(vReadFailure),
		title: v.optional(v.string()),
		publisher: v.string(),
		date: v.optional(vDate),
		/** The newest copy of the page. Quotes keep pointing at the copy they came from. */
		snapshotId: v.optional(v.id("snapshots")),
		/** When it joined the Library. Absent while only a check has used it. */
		savedAt: v.optional(v.number()),
		/** When the page was last compared with its quotes. */
		checkedAt: v.optional(v.number()),
		/** Set once it has a kept quote; see recheck.ts. */
		nextCheckAt: v.optional(v.number()),
		/** The last comparison couldn't open the page. */
		unreachable: v.optional(v.boolean()),
		deletedAt: v.optional(v.number()),
	})
		.index("by_user_and_url", ["userId", "url"])
		.index("by_library", ["userId", "deletedAt", "savedAt"])
		.index("by_next_check", ["nextCheckAt"])
		.index("by_deleted", ["deletedAt"]),
	/** The text of a page at one moment. Never edited: quotes are positions in it. */
	snapshots: defineTable({
		userId: v.id("users"),
		sourceId: v.id("sources"),
		text: v.string(),
		blocks: v.array(vBlock),
		retrievedAt: v.number(),
	})
		.index("by_source", ["sourceId"])
		.index("by_user", ["userId"]),
	/** `text` is always `snapshot.text.slice(start, end)`, cut by the server. */
	quotes: defineTable({
		userId: v.id("users"),
		sourceId: v.id("sources"),
		snapshotId: v.id("snapshots"),
		start: v.number(),
		end: v.number(),
		text: v.string(),
		/** Copied from the snapshot. */
		retrievedAt: v.number(),
		/** When this statement took effect, if its own text says so. */
		date: v.optional(vDate),
		caveat: v.optional(
			v.object({
				text: v.string(),
				/** A caveat from a check stays; the user's own can be edited. */
				from: v.union(v.literal("check"), v.literal("you")),
			}),
		),
		/** Set when a later reading no longer had these words. */
		goneSince: v.optional(v.number()),
		savedAt: v.optional(v.number()),
		deletedAt: v.optional(v.number()),
	})
		.index("by_source", ["sourceId"])
		.index("by_snapshot", ["snapshotId", "start", "end"])
		.index("by_user", ["userId"])
		.index("by_deleted", ["deletedAt"])
		.searchIndex("search_text", {
			searchField: "text",
			filterFields: ["userId", "deletedAt"],
		}),

	scripts: defineTable({
		userId: v.id("users"),
		title: v.string(),
		body: v.string(),
		/** Goes up by one per save, so a second tab can't overwrite the first. */
		revision: v.number(),
		updatedAt: v.number(),
		check: v.optional(
			v.object({
				/** Which check this is. Results of an earlier one are ignored. */
				run: v.number(),
				/** The script's revision when it started. */
				revision: v.number(),
				state: v.union(
					v.literal("spotting"),
					v.literal("spotted"),
					v.literal("failed"),
				),
				/** Claims left out because of the monthly allowance. */
				skipped: v.optional(v.number()),
			}),
		),
		deletedAt: v.optional(v.number()),
	})
		.index("by_user", ["userId", "deletedAt", "updatedAt"])
		.index("by_deleted", ["deletedAt"]),
	scriptVersions: defineTable({
		userId: v.id("users"),
		scriptId: v.id("scripts"),
		body: v.string(),
		reason: v.union(
			v.literal("check"),
			v.literal("fix"),
			v.literal("restore"),
			v.literal("conflict"),
		),
	})
		.index("by_script", ["scriptId"])
		.index("by_user", ["userId"]),
	/**
	 * A line of a script that needs a source. It is tied to the line's exact words
	 * (`locate`), so editing the line leaves the verdict behind.
	 */
	claims: defineTable({
		userId: v.id("users"),
		scriptId: v.id("scripts"),
		run: v.number(),
		text: v.string(),
		queries: v.array(v.string()),
		status: v.union(
			v.literal("waiting"),
			v.literal("searching"),
			v.literal("reading"),
			v.literal("comparing"),
			v.literal("done"),
			v.literal("failed"),
		),
		/** How many pages are being read or compared. */
		pages: v.optional(v.number()),
		verdict: v.optional(vVerdict),
		reason: v.optional(v.string()),
		suggestion: v.optional(v.string()),
	})
		.index("by_script", ["scriptId"])
		.index("by_user", ["userId"]),
	evidence: defineTable({
		userId: v.id("users"),
		claimId: v.id("claims"),
		quoteId: v.id("quotes"),
		role: vRole,
	})
		.index("by_claim", ["claimId"])
		.index("by_quote", ["quoteId"])
		.index("by_user", ["userId"]),
});
