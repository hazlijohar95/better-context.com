import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
	env,
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import { emailWorks, sendEmail } from "./lib/email";
import { accessOf, userMutation } from "./lib/functions";

// Tells people when a page stops saying what they quoted. At most one email a
// day, and only about quotes that are still gone when it is sent.

/** Called when a kept quote leaves its page. */
export async function quoteLeft(
	ctx: MutationCtx,
	quote: { _id: Id<"quotes">; userId: Id<"users"> },
) {
	if (!emailWorks()) return;
	await ctx.db.insert("notices", { userId: quote.userId, quoteId: quote._id });
}

export const setEmail = userMutation({
	args: { on: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { on }) => {
		await ctx.db.patch("users", ctx.userId, { noEmail: on ? undefined : true });
		return null;
	},
});

/** Once a day. */
export const sweep = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const waiting = await ctx.db.query("notices").take(2_000);
		const users = new Set(waiting.map((notice) => notice.userId));
		for (const userId of users) {
			await ctx.scheduler.runAfter(0, internal.notices.tell, { userId });
		}
		return null;
	},
});

const vGone = v.object({
	words: v.string(),
	publisher: v.string(),
	sourceId: v.id("sources"),
	drafts: v.array(v.string()),
});

export const waiting = internalQuery({
	args: { userId: v.id("users") },
	returns: v.object({
		to: v.union(v.string(), v.null()),
		notices: v.array(v.id("notices")),
		gone: v.array(vGone),
	}),
	handler: async (ctx, { userId }) => {
		const user = await ctx.db.get("users", userId);
		const { state } = await accessOf(ctx, userId);
		const notices = await ctx.db
			.query("notices")
			.withIndex("by_user", (q) => q.eq("userId", userId))
			.take(50);
		const gone = [];
		for (const quoteId of new Set(notices.map((notice) => notice.quoteId))) {
			const quote = await ctx.db.get("quotes", quoteId);
			const source = quote && (await ctx.db.get("sources", quote.sourceId));
			if (!quote || !source || quote.deletedAt || !quote.goneSince) continue;
			const evidence = await ctx.db
				.query("evidence")
				.withIndex("by_quote", (q) => q.eq("quoteId", quoteId))
				.take(10);
			const drafts = new Set<string>();
			for (const { claimId } of evidence) {
				const claim = await ctx.db.get("claims", claimId);
				const script = claim && (await ctx.db.get("scripts", claim.scriptId));
				if (script && !script.deletedAt) drafts.add(script.title);
			}
			gone.push({
				words: quote.text,
				publisher: source.publisher,
				sourceId: source._id,
				drafts: [...drafts],
			});
		}
		return {
			to: state === "active" && !user?.noEmail ? (user?.email ?? null) : null,
			notices: notices.map((notice) => notice._id),
			gone,
		};
	},
});

export const clear = internalMutation({
	args: { notices: v.array(v.id("notices")) },
	returns: v.null(),
	handler: async (ctx, args) => {
		for (const id of args.notices) {
			if (await ctx.db.get("notices", id)) await ctx.db.delete("notices", id);
		}
		return null;
	},
});

type Gone = {
	words: string;
	publisher: string;
	sourceId: string;
	drafts: string[];
};

export function goneEmail(gone: readonly Gone[], site: string) {
	const one = gone.length === 1;
	const short = (words: string) => {
		const line = words.replace(/\s+/g, " ");
		return line.length > 200 ? `${line.slice(0, 200).trimEnd()}…` : line;
	};
	return {
		subject: one
			? `${gone[0]?.publisher} no longer says what you quoted`
			: `${gone.length} pages no longer say what you quoted`,
		text: [
			one
				? "We read this page again and your quote isn’t on it any more:"
				: "We read these pages again and your quotes aren’t on them any more:",
			...gone.map((quote) =>
				[
					`“${short(quote.words)}”`,
					quote.publisher,
					...(quote.drafts.length > 0
						? [`Used in: ${quote.drafts.join(", ")}`]
						: []),
					`${site}/sources/${quote.sourceId}`,
				].join("\n"),
			),
			"The page may have been corrected, moved or rewritten. Your copy from the day you saved it is still there.",
			`Don’t want these? Turn them off in Settings: ${site}/settings`,
		].join("\n\n"),
	};
}

export const tell = internalAction({
	args: { userId: v.id("users") },
	returns: v.null(),
	handler: async (ctx, args): Promise<null> => {
		const {
			to,
			notices,
			gone,
		}: {
			to: string | null;
			notices: Id<"notices">[];
			gone: (Gone & { sourceId: Id<"sources"> })[];
		} = await ctx.runQuery(internal.notices.waiting, args);
		if (to && gone.length > 0) {
			try {
				await sendEmail({
					to,
					...goneEmail(gone, env.SITE_URL),
					key: `gone-${notices[0]}-${notices.length}`,
				});
			} catch (error) {
				// They stay, so tomorrow tries again.
				await ctx.runMutation(internal.problems.add, {
					kind: "email",
					detail: String(error),
				});
				return null;
			}
		}
		await ctx.runMutation(internal.notices.clear, { notices });
		return null;
	},
});
