import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { LOOK_NAMES } from "./lib/clip";

// Every table from `sources` to `evidence` belongs to one user and carries their
// `userId`. Nothing in them is shared between users. The referral tables below
// them link two users, and outlive their accounts because they record money.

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

/** Why a line its sources back is still worth a look, in the order they are asked. */
export const vDoubt = v.union(v.literal("unsure"), v.literal("newer"));
export const vRole = v.union(
	v.literal("supports"),
	v.literal("limits"),
	v.literal("contradicts"),
);

/** What a page the writer links to does for the line. `silent`: nothing about it. */
export const vLinkSays = v.union(
	v.literal("backs"),
	v.literal("limits"),
	v.literal("contradicts"),
	v.literal("silent"),
	/** We read it, or part of it, and can't tell. */
	v.literal("unsure"),
	/** We couldn't open it. */
	v.literal("unread"),
);

const vSpan = v.object({ start: v.number(), end: v.number() });
const vSide = v.object({ quote: v.number(), figure: vSpan });

/** `Clip` of lib/clip.ts. A comparison has two sides; a validator can't say so. */
export const vClip = v.object({
	look: v.union(...LOOK_NAMES.map((name) => v.literal(name))),
	unsigned: v.optional(v.literal(true)),
	beats: v.array(
		v.union(
			v.object({
				kind: v.literal("quote"),
				quote: v.number(),
				figure: v.optional(vSpan),
				mark: vSpan,
			}),
			v.object({ kind: v.literal("article"), quote: v.number(), mark: vSpan }),
			v.object({ kind: v.literal("compare"), sides: v.array(vSide) }),
			v.object({ kind: v.literal("caveat"), quote: v.number() }),
		),
	),
});

/** What people do that tells whether the product works for them; see events.ts. */
export const vEvent = v.union(
	v.literal("checked"),
	v.literal("fixed"),
	v.literal("finished"),
	v.literal("card"),
	v.literal("clip"),
);

export const vFlag = v.union(
	/** The friend paid with a card the referrer also pays with. */
	v.literal("own_card"),
	/** Two friends of one referrer paid with the same card. */
	v.literal("shared_card"),
);

/**
 * Where money is. In cents, and the same four places for one referrer and for the
 * whole program. Only `move` in commissions.ts changes them.
 */
const purse = {
	/** Earned, still inside the hold. */
	pending: v.number(),
	/** Past the hold, waiting for the next payout. Below zero after a late refund. */
	ready: v.number(),
	/** In a payout that hasn't been sent. */
	due: v.number(),
	paid: v.number(),
};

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
		/** Can see and pay every referrer. Set by hand; see `users.setOwner`. */
		owner: v.optional(v.boolean()),
		/** Doesn't want email about their quotes. */
		noEmail: v.optional(v.boolean()),
		/** Has seen the tour, or closed it. It never opens by itself again. */
		toured: v.optional(v.literal(true)),
		/** Sites a check searches first, and ones it never uses; see `Sites`. */
		trusted: v.optional(v.array(v.string())),
		blocked: v.optional(v.array(v.string())),
		/** Doesn't want answers from Labs kept. */
		noLabHistory: v.optional(v.boolean()),
	}).index("by_owner", ["owner"]),

	/**
	 * What someone looked up in Labs, so an answer they paid for is still there
	 * tomorrow. Goes after 30 days; see labRuns.ts.
	 */
	labRuns: defineTable({
		userId: v.id("users"),
		/** The page of Labs, by its slug. */
		page: v.string(),
		/** What it was about: an address, a question, the name of a file. */
		about: v.string(),
		/** The request as JSON, without what could be a secret. */
		input: v.string(),
		/** The answer as JSON. Nothing else points at this file. */
		file: v.id("_storage"),
		credits: v.optional(v.number()),
		ms: v.number(),
		deletedAt: v.optional(v.number()),
	})
		.index("by_user", ["userId", "deletedAt"])
		.index("by_user_and_page", ["userId", "page", "deletedAt"])
		.index("by_file", ["file"])
		.index("by_deleted", ["deletedAt"]),

	/** A page someone saved, or one a check found. */
	sources: defineTable({
		userId: v.id("users"),
		/** Absent for files and pasted text without a link. */
		url: v.optional(v.string()),
		/**
		 * `pasted` text came from the user and was never matched to a live page.
		 * `file` is the text of a document they added.
		 */
		origin: v.union(v.literal("web"), v.literal("pasted"), v.literal("file")),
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
		/** The newest copy of something in the Library, so checks look here first. */
		library: v.optional(v.literal(true)),
	})
		.index("by_source", ["sourceId"])
		.index("by_user", ["userId"])
		.searchIndex("search_library", {
			searchField: "text",
			filterFields: ["userId", "library"],
		}),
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
		/** What the user wrote to post with it, above the sources. */
		caption: v.optional(v.string()),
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
				/** Claims left out because the allowance is used up. */
				skipped: v.optional(v.number()),
				/** Claims past what one check covers. Checking again goes on there. */
				left: v.optional(v.number()),
			}),
		),
		/** When the finished text was last taken out. */
		finishedAt: v.optional(v.number()),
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
		/** The line as it stands in the script, with its links. */
		text: v.string(),
		/** The line without its links, when that is different. */
		plain: v.optional(v.string()),
		queries: v.array(v.string()),
		/** The links behind it, as written, and what each page turned out to say. */
		links: v.optional(
			v.array(v.object({ url: v.string(), says: v.optional(vLinkSays) })),
		),
		nearby: v.optional(v.array(v.string())),
		/** What it quotes. `evidence.said` has what the pages say there. */
		quotations: v.optional(v.array(v.string())),
		/** Sources the writer gave for this line, after a first answer. */
		given: v.optional(v.array(v.id("sources"))),
		/** Those of them that couldn't be opened. */
		unopened: v.optional(v.array(v.string())),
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
		/** Whose pages those are, such as "nasa.gov". */
		sites: v.optional(v.array(v.string())),
		verdict: v.optional(vVerdict),
		reason: v.optional(v.string()),
		suggestion: v.optional(v.string()),
		/** Two readings came to different answers; `verdict` is the fuller one's. */
		unsure: v.optional(v.boolean()),
		/** A newer figure than the line's, from a page published after its source. */
		newer: v.optional(v.id("quotes")),
		/** The last of those two they looked at and found the line right in spite of. */
		agreed: v.optional(vDoubt),
		/** They have seen the verdict and stand behind the line as it is. */
		kept: v.optional(v.boolean()),
	})
		.index("by_script", ["scriptId"])
		.index("by_user", ["userId"]),
	evidence: defineTable({
		userId: v.id("users"),
		claimId: v.id("claims"),
		quoteId: v.id("quotes"),
		role: vRole,
		/**
		 * Set when this is the passage behind a quotation in the line: the words the
		 * line has, and whether the page has exactly those.
		 */
		said: v.optional(v.string()),
		match: v.optional(v.union(v.literal("exact"), v.literal("differs"))),
	})
		.index("by_claim", ["claimId"])
		.index("by_quote", ["quoteId"])
		.index("by_user", ["userId"]),

	/**
	 * The one check someone gets before paying. Kept under a hash of their email
	 * after they leave, so an account can't be deleted for another.
	 */
	freeChecks: defineTable({
		/** SHA-256 of the email. */
		emailHash: v.string(),
		scriptId: v.id("scripts"),
		/** Claims judged so far. */
		claims: v.number(),
	}).index("by_email_hash", ["emailHash"]),
	/**
	 * Logos of the sites quotes come from, for clips. Public, so everyone shares
	 * them and a site is looked up once; see logos.ts.
	 */
	logos: defineTable({
		site: v.string(),
		/** Absent when the site has none we can use. */
		image: v.optional(v.object({ bytes: v.bytes(), type: v.string() })),
		foundAt: v.number(),
	}).index("by_site", ["site"]),
	/** How someone signs their clips; see brand.ts. */
	brands: defineTable({
		userId: v.id("users"),
		name: v.optional(v.string()),
		/** Such as "#ffe232". */
		color: v.optional(v.string()),
		/** A PNG. */
		logo: v.optional(v.bytes()),
	}).index("by_user", ["userId"]),
	/** A clip as someone left it; see clips.ts. */
	clips: defineTable({
		userId: v.id("users"),
		/** The ID of the draft, claim or quote it is made from. */
		about: v.string(),
		clip: vClip,
		/** What the numbers in `clip` stand for. */
		quoteIds: v.array(v.id("quotes")),
	}).index("by_user", ["userId", "about"]),
	/** Quotes that left their page and that their owner hasn't been told about. */
	notices: defineTable({
		userId: v.id("users"),
		quoteId: v.id("quotes"),
	}).index("by_user", ["userId"]),
	/** One row per thing done. Never what was written or read. */
	events: defineTable({
		userId: v.id("users"),
		name: vEvent,
		scriptId: v.optional(v.id("scripts")),
	}).index("by_user", ["userId"]),
	/** Things that broke, for whoever runs this. Emptied after 30 days. */
	problems: defineTable({
		kind: v.string(),
		detail: v.string(),
		count: v.number(),
		lastAt: v.number(),
		/** When the owner was last emailed about it. */
		toldAt: v.optional(v.number()),
	})
		.index("by_kind_and_detail", ["kind", "detail"])
		.index("by_last", ["lastAt"]),

	/** Someone with a referral link. Kept after they leave, so the code stays theirs. */
	referrers: defineTable({
		userId: v.id("users"),
		code: v.string(),
		state: v.union(
			v.literal("active"),
			/** By the owner: the link is off and nothing more is earned or paid. */
			v.literal("blocked"),
			/** Deleted their account. */
			v.literal("left"),
		),
		/** Where payouts go. */
		paypal: v.optional(v.string()),
		/** Why the last payout came back. Cleared when they change `paypal`. */
		payoutProblem: v.optional(v.string()),
		...purse,
		/** `pending + ready + due + paid`, stored so it can be sorted by. */
		earned: v.number(),
		/** Friends who signed in with the link, and those who then paid. */
		joined: v.number(),
		subscribed: v.number(),
	})
		.index("by_user", ["userId"])
		.index("by_code", ["code"])
		.index("by_state_and_ready", ["state", "ready"])
		.index("by_earned", ["earned"]),
	/** One friend, tied for good to the first link they signed in with. */
	referrals: defineTable({
		referrerId: v.id("referrers"),
		friendId: v.id("users"),
		/**
		 * SHA-256 of the friend's email, so deleting an account and coming back
		 * doesn't earn a second half-price month.
		 */
		emailHash: v.optional(v.string()),
		state: v.union(
			v.literal("active"),
			/** Something looks wrong. Commissions are held until the owner decides. */
			v.literal("review"),
			v.literal("rejected"),
		),
		flag: v.optional(vFlag),
		/** Stripe's fingerprint of the first card they paid with. */
		card: v.optional(v.string()),
		/** Months paid so far. Decides the rate, so a gap doesn't cost anything. */
		paidMonths: v.number(),
		lastPaidAt: v.optional(v.number()),
	})
		.index("by_friend", ["friendId"])
		.index("by_email_hash", ["emailHash"])
		.index("by_referrer", ["referrerId"])
		.index("by_referrer_and_card", ["referrerId", "card"])
		.index("by_state", ["state"]),
	/**
	 * The ledger. An amount never changes: a refund or a dispute adds a line that
	 * takes back, so what happened can always be read off and added up.
	 */
	commissions: defineTable({
		referrerId: v.id("referrers"),
		referralId: v.id("referrals"),
		invoiceId: v.string(),
		/** Cents. Below zero when it takes back. */
		amount: v.number(),
		state: v.union(
			v.literal("pending"),
			/** Like pending, but waiting for the owner as well. */
			v.literal("held"),
			v.literal("ready"),
			/** In `payoutId`, whether that has been sent or not. */
			v.literal("payout"),
			/** Never paid, and won't be: rejected, or the referrer left. */
			v.literal("void"),
		),
		readyAt: v.number(),
		payoutId: v.optional(v.id("payouts")),
		/** The payment that earned it. Absent on lines that correct one. */
		payment: v.optional(
			v.object({
				/** What the friend paid, before tax. */
				paid: v.number(),
				month: v.number(),
				rate: v.number(),
				refunded: v.number(),
				disputed: v.boolean(),
			}),
		),
	})
		.index("by_invoice", ["invoiceId"])
		.index("by_referral", ["referralId"])
		.index("by_referrer_and_state", ["referrerId", "state"])
		.index("by_state_and_ready_at", ["state", "readyAt"])
		.index("by_payout", ["payoutId"]),
	payouts: defineTable({
		referrerId: v.id("referrers"),
		amount: v.number(),
		/** The address when it was prepared. */
		paypal: v.string(),
		state: v.union(
			v.literal("due"),
			v.literal("paid"),
			/** It couldn't be sent; the money went back to `ready`. */
			v.literal("returned"),
		),
		settledAt: v.optional(v.number()),
		/** PayPal's transaction ID, if the owner kept it. */
		reference: v.optional(v.string()),
	})
		.index("by_state", ["state"])
		.index("by_referrer", ["referrerId"]),
	/** One row: the program as a whole. */
	referralProgram: defineTable({
		/** Off means no new links or friends. What was promised is still paid. */
		open: v.boolean(),
		...purse,
		referrers: v.number(),
		joined: v.number(),
		subscribed: v.number(),
		/** The nightly check that every balance equals its ledger; see audit.ts. */
		auditedAt: v.optional(v.number()),
		/** Referrers whose balance didn't match in the latest check. */
		mismatches: v.optional(v.number()),
	}),
});
