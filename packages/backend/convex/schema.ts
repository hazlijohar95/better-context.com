import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
	/** People who asked to be told when the product opens. */
	waitlist: defineTable({
		/** Trimmed and lowercased, so one person is one row. */
		email: v.string(),
	}).index("by_email", ["email"]),
});
