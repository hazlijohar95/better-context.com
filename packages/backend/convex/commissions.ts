import type { WithoutSystemFields } from "convex/server";
import { v } from "convex/values";
import Stripe from "stripe";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	type ActionCtx,
	env,
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import {
	commissionLeft,
	commissionOn,
	HOLD_DAYS,
	paidBeforeTax,
	rateFor,
} from "./lib/commission";
import type { vFlag } from "./schema";
import { work } from "./work";

// What referrers earn. Stripe says what was paid and what went back; this keeps
// the ledger. It never sends money: payouts.ts prepares payouts, a person pays.

const DAY_MS = 86_400_000;

type Purse = Pick<Doc<"referrers">, "pending" | "ready" | "due" | "paid">;
type Counts = Pick<
	Doc<"referralProgram">,
	"referrers" | "joined" | "subscribed"
>;

type Program = WithoutSystemFields<Doc<"referralProgram">>;

const NEW_PROGRAM: Program = {
	open: true,
	pending: 0,
	ready: 0,
	due: 0,
	paid: 0,
	referrers: 0,
	joined: 0,
	subscribed: 0,
};

export async function programOf(ctx: QueryCtx): Promise<Program> {
	return (await ctx.db.query("referralProgram").first()) ?? NEW_PROGRAM;
}

export async function patchProgram(
	ctx: MutationCtx,
	change: (now: Program) => Partial<Program>,
) {
	const program = await ctx.db.query("referralProgram").first();
	if (program) {
		await ctx.db.patch("referralProgram", program._id, change(program));
	} else {
		await ctx.db.insert("referralProgram", {
			...NEW_PROGRAM,
			...change(NEW_PROGRAM),
		});
	}
}

/**
 * The only way a balance changes. The caller changes the ledger in the same
 * transaction, so the two can't come apart.
 */
export async function move(
	ctx: MutationCtx,
	referrerId: Id<"referrers">,
	by: Partial<Purse>,
): Promise<void> {
	const referrer = await ctx.db.get("referrers", referrerId);
	if (!referrer) throw new Error(`No referrer ${referrerId}`);
	const add = (now: Purse): Purse => ({
		pending: now.pending + (by.pending ?? 0),
		ready: now.ready + (by.ready ?? 0),
		due: now.due + (by.due ?? 0),
		paid: now.paid + (by.paid ?? 0),
	});
	const purse = add(referrer);
	await ctx.db.patch("referrers", referrerId, {
		...purse,
		earned: purse.pending + purse.ready + purse.due + purse.paid,
	});
	await patchProgram(ctx, add);
}

export async function count(ctx: MutationCtx, what: keyof Counts) {
	await patchProgram(ctx, (now) => ({ [what]: now[what] + 1 }));
}

// ---- From Stripe's webhook (http.ts). A throw makes Stripe send it again. ----

type Hook = Pick<ActionCtx, "runMutation">;

/** Only a month of the subscription earns, not a one-off or a correction. */
const MONTHLY = ["subscription_create", "subscription_cycle"];

export async function onInvoicePaid(
	ctx: Hook,
	invoice: Stripe.Invoice,
): Promise<void> {
	const userId = invoice.parent?.subscription_details?.metadata?.userId;
	if (!userId || !MONTHLY.includes(invoice.billing_reason ?? "")) return;
	const paid = paidBeforeTax({
		paid: invoice.amount_paid,
		total: invoice.total,
		totalBeforeTax: invoice.total_excluding_tax ?? invoice.total,
	});
	if (paid === 0) return;
	await ctx.runMutation(internal.commissions.record, {
		userId,
		invoiceId: invoice.id,
		paid,
		currency: invoice.currency,
		customerId: idOf(invoice.customer),
	});
}

/** For a refund, and for one that failed. Reads the total from Stripe either way. */
export async function onRefund(
	ctx: Hook,
	refund: { charge: string | { id: string } | null },
): Promise<void> {
	const chargeId = idOf(refund.charge);
	if (!chargeId) return;
	const stripe = new Stripe(env.STRIPE_SECRET_KEY);
	const charge = await stripe.charges.retrieve(chargeId);
	const invoiceId = await invoiceOf(stripe, charge.payment_intent);
	if (!invoiceId || charge.amount === 0) return;
	await ctx.runMutation(internal.commissions.settle, {
		invoiceId,
		refunded: charge.amount_refunded / charge.amount,
	});
}

/** `disputed` is whether the bank has the money right now. */
export async function onDispute(
	ctx: Hook,
	dispute: Stripe.Dispute,
	disputed: boolean,
): Promise<void> {
	const stripe = new Stripe(env.STRIPE_SECRET_KEY);
	const invoiceId = await invoiceOf(stripe, dispute.payment_intent);
	if (!invoiceId) return;
	await ctx.runMutation(internal.commissions.settle, { invoiceId, disputed });
}

function idOf(object: string | { id: string } | null): string | undefined {
	return typeof object === "string" ? object : object?.id;
}

async function invoiceOf(
	stripe: Stripe,
	paymentIntent: string | { id: string } | null,
): Promise<string | undefined> {
	const id = idOf(paymentIntent);
	if (!id) return undefined;
	const { data } = await stripe.invoicePayments.list({
		payment: { type: "payment_intent", payment_intent: id },
		limit: 1,
	});
	return data[0] && idOf(data[0].invoice);
}

// ---- The ledger ----

/** Writes down what a friend's payment earns. Safe to call twice. */
export const record = internalMutation({
	args: {
		userId: v.string(),
		invoiceId: v.string(),
		paid: v.number(),
		currency: v.string(),
		customerId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const friendId = ctx.db.normalizeId("users", args.userId);
		if (!friendId) return null;
		const referral = await ctx.db
			.query("referrals")
			.withIndex("by_friend", (q) => q.eq("friendId", friendId))
			.unique();
		if (!referral || referral.state === "rejected") return null;
		const referrer = await ctx.db.get("referrers", referral.referrerId);
		if (referrer?.state !== "active") return null;
		if ((await linesOf(ctx, args.invoiceId)).length > 0) return null;
		if (args.currency !== "usd") {
			// Balances are in dollars. Adding another currency would be wrong money,
			// and retrying wouldn't help, so this needs a person.
			console.error(
				`Referral commission skipped: invoice ${args.invoiceId} is in ${args.currency}`,
			);
			return null;
		}

		const month = referral.paidMonths + 1;
		const amount = commissionOn(args.paid, month);
		const now = Date.now();
		await ctx.db.insert("commissions", {
			referrerId: referrer._id,
			referralId: referral._id,
			invoiceId: args.invoiceId,
			amount,
			state: referral.state === "review" ? "held" : "pending",
			readyAt: now + HOLD_DAYS * DAY_MS,
			payment: {
				paid: args.paid,
				month,
				rate: rateFor(month),
				refunded: 0,
				disputed: false,
			},
		});
		await move(ctx, referrer._id, { pending: amount });
		await ctx.db.patch("referrals", referral._id, {
			paidMonths: month,
			lastPaidAt: now,
		});
		if (month === 1) {
			await ctx.db.patch("referrers", referrer._id, {
				subscribed: referrer.subscribed + 1,
			});
			await count(ctx, "subscribed");
			if (args.customerId) {
				await work.enqueueAction(ctx, internal.commissions.compareCards, {
					referralId: referral._id,
					customerId: args.customerId,
				});
			}
		}
		return null;
	},
});

function linesOf(ctx: QueryCtx, invoiceId: string) {
	return ctx.db
		.query("commissions")
		.withIndex("by_invoice", (q) => q.eq("invoiceId", invoiceId))
		.collect();
}

/**
 * Brings a payment's commission to what it should be now. It adds the difference
 * as a line, so events can repeat or arrive in any order. If the commission was
 * already paid out, the difference comes off the next payout.
 */
export const settle = internalMutation({
	args: {
		invoiceId: v.string(),
		refunded: v.optional(v.number()),
		disputed: v.optional(v.boolean()),
	},
	returns: v.null(),
	handler: async (ctx, { invoiceId, refunded, disputed }) => {
		const lines = await linesOf(ctx, invoiceId);
		const origin = lines.find((line) => line.payment);
		if (!origin?.payment) return null;
		const payment = {
			...origin.payment,
			refunded: refunded ?? origin.payment.refunded,
			disputed: disputed ?? origin.payment.disputed,
		};
		await ctx.db.patch("commissions", origin._id, { payment });

		const referrer = await ctx.db.get("referrers", origin.referrerId);
		if (origin.state === "void" || referrer?.state === "left") return null;
		const left = commissionLeft({ commission: origin.amount, ...payment });
		const amount = left - lines.reduce((sum, line) => sum + line.amount, 0);
		if (amount === 0) return null;
		// Next to the original while that is still inside the hold, so the two
		// become ready together. Otherwise it counts at once.
		const waiting = origin.state === "pending" || origin.state === "held";
		await ctx.db.insert("commissions", {
			referrerId: origin.referrerId,
			referralId: origin.referralId,
			invoiceId,
			amount,
			state: waiting ? origin.state : "ready",
			readyAt: waiting ? origin.readyAt : Date.now(),
		});
		await move(
			ctx,
			origin.referrerId,
			waiting ? { pending: amount } : { ready: amount },
		);
		return null;
	},
});

const BATCH = 200;

/** Every hour: commissions whose hold is over become ready to pay. */
export const mature = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const lines = await ctx.db
			.query("commissions")
			.withIndex("by_state_and_ready_at", (q) =>
				q.eq("state", "pending").lte("readyAt", Date.now()),
			)
			.take(BATCH);
		const sums = new Map<Id<"referrers">, number>();
		for (const line of lines) {
			await ctx.db.patch("commissions", line._id, { state: "ready" });
			sums.set(line.referrerId, (sums.get(line.referrerId) ?? 0) + line.amount);
		}
		for (const [referrerId, sum] of sums) {
			await move(ctx, referrerId, { pending: -sum, ready: sum });
		}
		if (lines.length === BATCH) {
			await ctx.scheduler.runAfter(0, internal.commissions.mature, {});
		}
		return null;
	},
});

/** Drops a referrer's unpaid lines after they delete their account. */
export const voidUnpaid = internalMutation({
	args: { referrerId: v.id("referrers") },
	returns: v.null(),
	handler: async (ctx, { referrerId }) => {
		for (const state of ["pending", "held", "ready"] as const) {
			const lines = await ctx.db
				.query("commissions")
				.withIndex("by_referrer_and_state", (q) =>
					q.eq("referrerId", referrerId).eq("state", state),
				)
				.take(BATCH);
			if (lines.length === 0) continue;
			await voidLines(ctx, lines);
			await ctx.scheduler.runAfter(0, internal.commissions.voidUnpaid, {
				referrerId,
			});
			return null;
		}
		return null;
	},
});

/** Unpaid lines of one referrer. */
async function voidLines(ctx: MutationCtx, lines: Doc<"commissions">[]) {
	const [first] = lines;
	if (!first) return;
	let pending = 0;
	let ready = 0;
	for (const line of lines) {
		if (line.state === "ready") ready -= line.amount;
		else pending -= line.amount;
		await ctx.db.patch("commissions", line._id, { state: "void" });
	}
	await move(ctx, first.referrerId, { pending, ready });
}

// ---- Looking for people who referred themselves ----

/**
 * After a friend's first payment: is it the referrer's own card, or one another
 * friend of theirs already used? Then a person decides; see owner.ts.
 */
export const compareCards = internalAction({
	args: { referralId: v.id("referrals"), customerId: v.string() },
	returns: v.null(),
	handler: async (ctx, { referralId, customerId }): Promise<null> => {
		const stripe = new Stripe(env.STRIPE_SECRET_KEY);
		const card = (await cardsOf(stripe, customerId))[0];
		if (!card) return null;
		const referrerCustomer: string | null = await ctx.runQuery(
			internal.commissions.customerOfReferrer,
			{ referralId },
		);
		const own = referrerCustomer ? await cardsOf(stripe, referrerCustomer) : [];
		await ctx.runMutation(internal.commissions.noteCard, {
			referralId,
			card,
			own: own.includes(card),
		});
		return null;
	},
});

/** Fingerprints of the cards behind a customer's latest payments, newest first. */
async function cardsOf(stripe: Stripe, customer: string): Promise<string[]> {
	const { data } = await stripe.charges.list({ customer, limit: 20 });
	return data
		.filter((charge) => charge.paid)
		.map((charge) => charge.payment_method_details?.card?.fingerprint)
		.filter((fingerprint) => typeof fingerprint === "string");
}

export const customerOfReferrer = internalQuery({
	args: { referralId: v.id("referrals") },
	returns: v.union(v.string(), v.null()),
	handler: async (ctx, { referralId }): Promise<string | null> => {
		const referral = await ctx.db.get("referrals", referralId);
		const referrer =
			referral && (await ctx.db.get("referrers", referral.referrerId));
		if (!referrer) return null;
		const customer = await ctx.runQuery(
			components.stripe.public.getCustomerByUserId,
			{ userId: referrer.userId },
		);
		return customer?.stripeCustomerId ?? null;
	},
});

export const noteCard = internalMutation({
	args: { referralId: v.id("referrals"), card: v.string(), own: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { referralId, card, own }) => {
		const referral = await ctx.db.get("referrals", referralId);
		if (!referral || referral.card) return null;
		const twin = await ctx.db
			.query("referrals")
			.withIndex("by_referrer_and_card", (q) =>
				q.eq("referrerId", referral.referrerId).eq("card", card),
			)
			.first();
		await ctx.db.patch("referrals", referralId, { card });
		if (own) await review(ctx, referral, "own_card");
		else if (twin) await review(ctx, referral, "shared_card");
		return null;
	},
});

async function review(
	ctx: MutationCtx,
	referral: Doc<"referrals">,
	flag: typeof vFlag.type,
) {
	if (referral.state !== "active") return;
	await ctx.db.patch("referrals", referral._id, { state: "review", flag });
	for (const line of await linesOfReferral(ctx, referral._id)) {
		if (line.state === "pending") {
			await ctx.db.patch("commissions", line._id, { state: "held" });
		}
	}
}

/** About one line a month, so one friend's fit in a transaction. */
function linesOfReferral(ctx: QueryCtx, referralId: Id<"referrals">) {
	return ctx.db
		.query("commissions")
		.withIndex("by_referral", (q) => q.eq("referralId", referralId))
		.collect();
}

/** The owner's answer. Accepting lets the hold run on; rejecting voids it all. */
export async function decide(
	ctx: MutationCtx,
	referral: Doc<"referrals">,
	accept: boolean,
) {
	if (referral.state !== "review") return;
	await ctx.db.patch("referrals", referral._id, {
		state: accept ? "active" : "rejected",
	});
	const lines = await linesOfReferral(ctx, referral._id);
	if (!accept) {
		const unpaid = ["pending", "held", "ready"];
		await voidLines(
			ctx,
			lines.filter((line) => unpaid.includes(line.state)),
		);
		return;
	}
	for (const line of lines) {
		if (line.state === "held") {
			await ctx.db.patch("commissions", line._id, { state: "pending" });
		}
	}
}

/** What one friend has brought in, refunds taken off. */
export async function earnedFrom(
	ctx: QueryCtx,
	referralId: Id<"referrals">,
): Promise<number> {
	return (await linesOfReferral(ctx, referralId))
		.filter((line) => line.state !== "void")
		.reduce((sum, line) => sum + line.amount, 0);
}
