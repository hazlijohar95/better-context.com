import { v } from "convex/values";
import { mutation } from "./_generated/server";

// Longest address SMTP can deliver to (RFC 5321).
const MAX_LENGTH = 254;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Adds an email to the waitlist. Joining twice is not an error and looks the
 * same as joining once, so the form never reveals who is already on the list.
 */
export const join = mutation({
	args: { email: v.string() },
	returns: v.union(v.literal("joined"), v.literal("invalid")),
	handler: async (ctx, args) => {
		const email = args.email.trim().toLowerCase();
		if (email.length > MAX_LENGTH || !EMAIL.test(email)) return "invalid";
		const existing = await ctx.db
			.query("waitlist")
			.withIndex("by_email", (q) => q.eq("email", email))
			.first();
		if (!existing) await ctx.db.insert("waitlist", { email });
		return "joined";
	},
});
