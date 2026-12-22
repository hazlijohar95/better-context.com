import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { ownerQuery, userMutation } from "./lib/functions";
import { spend } from "./lib/limits";
import type { vEvent } from "./schema";

// Whether the product works for people, counted here and not by another company.
// A row says what was done and when, never what was written.

export async function note(
	ctx: MutationCtx,
	userId: Id<"users">,
	name: Infer<typeof vEvent>,
	scriptId?: Id<"scripts">,
) {
	await ctx.db.insert("events", {
		userId,
		name,
		...(scriptId ? { scriptId } : {}),
	});
}

/** For what happens only in the browser. */
export const took = userMutation({
	args: { name: v.union(v.literal("card"), v.literal("clip")) },
	returns: v.null(),
	handler: async (ctx, { name }) => {
		await spend(ctx, "event", ctx.userId, "That’s a lot at once.");
		await note(ctx, ctx.userId, name);
		return null;
	},
});

const MONTH_MS = 30 * 86_400_000;
const MOST = 8_000;

/** How many people got how far in the last 30 days. */
export const reach = ownerQuery({
	args: {},
	handler: async (ctx) => {
		const since = Date.now() - MONTH_MS;
		const events = await ctx.db
			.query("events")
			.withIndex("by_creation_time", (q) => q.gt("_creationTime", since))
			.order("desc")
			.take(MOST);
		const people = (name: Infer<typeof vEvent>) =>
			new Set(events.filter((e) => e.name === name).map((e) => e.userId)).size;
		const drafts = new Map<string, Set<string>>();
		for (const { name, userId, scriptId } of events) {
			if (name !== "checked" || !scriptId) continue;
			drafts.set(userId, (drafts.get(userId) ?? new Set()).add(scriptId));
		}
		return {
			checked: people("checked"),
			fixed: people("fixed"),
			finished: people("finished"),
			card: people("card"),
			clip: people("clip"),
			/** Checked a second draft. */
			returned: [...drafts.values()].filter((all) => all.size > 1).length,
			/** Older events didn't fit, so the counts are too low. */
			partial: events.length === MOST,
		};
	},
});
