import type { RunResult } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import { emailWorks, sendEmail } from "./lib/email";
import { ownerQuery, userMutation } from "./lib/functions";
import { spend } from "./lib/limits";

// What broke, kept where the owner can see it and emailed once a day per
// problem. The same problem is one row with a count, so an outage is one line.

const DAY_MS = 86_400_000;

export async function report(ctx: MutationCtx, kind: string, raw: string) {
	const [message = ""] = raw.split(/\n\s+at /);
	const detail = message
		.replace(/https?:\/\/\S+/g, "(address)")
		.replace(/\b[\w-]{20,}\b/g, "(id)")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, 300);
	console.error("Problem", kind, detail);
	const now = Date.now();
	const known = await ctx.db
		.query("problems")
		.withIndex("by_kind_and_detail", (q) =>
			q.eq("kind", kind).eq("detail", detail),
		)
		.first();
	if (known) {
		await ctx.db.patch("problems", known._id, {
			count: known.count + 1,
			lastAt: now,
		});
	} else {
		await ctx.db.insert("problems", { kind, detail, count: 1, lastAt: now });
	}
}

/** A job that ran out of attempts. */
export const reportJob = (ctx: MutationCtx, kind: string, result: RunResult) =>
	result.kind === "failed" ? report(ctx, kind, result.error) : undefined;

/** For actions, which have no database of their own. */
export const add = internalMutation({
	args: { kind: v.string(), detail: v.string() },
	returns: v.null(),
	handler: async (ctx, { kind, detail }) => {
		await report(ctx, kind, detail);
		return null;
	},
});

/** A screen that broke in someone's browser. */
export const screen = userMutation({
	args: { message: v.string() },
	returns: v.null(),
	handler: async (ctx, { message }) => {
		await spend(ctx, "event", ctx.userId, "That’s a lot at once.");
		await report(ctx, "screen", message);
		return null;
	},
});

export const list = ownerQuery({
	args: {},
	handler: async (ctx) =>
		await ctx.db.query("problems").withIndex("by_last").order("desc").take(20),
});

/** Every hour: tells the owner about new problems, and forgets old ones. */
export const sweep = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const now = Date.now();
		const old = await ctx.db
			.query("problems")
			.withIndex("by_last", (q) => q.lt("lastAt", now - 30 * DAY_MS))
			.take(100);
		for (const { _id } of old) await ctx.db.delete("problems", _id);
		if (!emailWorks()) return null;
		const problems = await ctx.db
			.query("problems")
			.withIndex("by_last")
			.order("desc")
			.take(500);
		const untold = problems.filter(
			({ lastAt, toldAt = 0 }) => lastAt > toldAt && toldAt < now - DAY_MS,
		);
		if (untold.length === 0) return null;
		await ctx.scheduler.runAfter(0, internal.problems.tell, {
			problems: untold.map(({ _id }) => _id),
			lines: untold.map((p) => `${p.kind} (${p.count}): ${p.detail}`),
			at: now,
		});
		return null;
	},
});

export const owners = internalQuery({
	args: {},
	returns: v.array(v.string()),
	handler: async (ctx) => {
		const users = await ctx.db
			.query("users")
			.withIndex("by_owner", (q) => q.eq("owner", true))
			.take(10);
		return users.flatMap((user) => user.email ?? []);
	},
});

/** Only once an email was accepted, so a failed one is tried again in an hour. */
export const told = internalMutation({
	args: { problems: v.array(v.id("problems")), at: v.number() },
	returns: v.null(),
	handler: async (ctx, { problems, at }) => {
		for (const id of problems) {
			if (await ctx.db.get("problems", id)) {
				await ctx.db.patch("problems", id, { toldAt: at });
			}
		}
		return null;
	},
});

export const tell = internalAction({
	args: {
		problems: v.array(v.id("problems")),
		lines: v.array(v.string()),
		at: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, { problems, lines, at }): Promise<null> => {
		const owners: string[] = await ctx.runQuery(internal.problems.owners);
		let sent = false;
		for (const to of owners) {
			try {
				await sendEmail({
					to,
					subject: `Better Context: ${lines.length} ${lines.length === 1 ? "problem" : "problems"}`,
					text: lines.join("\n\n"),
					key: `problems-${at}-${to}`,
				});
				sent = true;
			} catch (error) {
				console.error("An owner wasn't told about problems", error);
			}
		}
		if (sent) await ctx.runMutation(internal.problems.told, { problems, at });
		return null;
	},
});
