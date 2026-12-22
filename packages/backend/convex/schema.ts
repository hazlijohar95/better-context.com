import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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
});
