import rateLimiter from "@convex-dev/rate-limiter/test";
import stripeComponent from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import Stripe from "stripe";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, components, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { leave } from "../convex/referrals";
import schema from "../convex/schema";

const { enqueued } = vi.hoisted(() => ({
	enqueued: [] as { referralId: string; customerId: string }[],
}));
// Sessions belong to the auth component; here the identity is the user.
vi.mock("@convex-dev/auth/server", async (original) => ({
	...(await original<typeof import("@convex-dev/auth/server")>()),
	getAuthUserId: async (ctx: {
		auth: { getUserIdentity(): Promise<{ subject: string } | null> };
	}) => (await ctx.auth.getUserIdentity())?.subject ?? null,
}));
vi.mock("../convex/work", () => ({
	work: {
		enqueueAction: async (
			_ctx: unknown,
			_action: unknown,
			args: { referralId: string; customerId: string },
		) => {
			enqueued.push(args);
		},
	},
}));

const modules = import.meta.glob([
	"../convex/**/*.ts",
	"../convex/_generated/*.js",
]);
const DAY = 86_400_000;

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(new Date("2027-01-05T00:00:00Z"));
	enqueued.length = 0;
});
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	vi.useRealTimers();
});

async function setUp() {
	const t = convexTest(schema, modules);
	stripeComponent.register(t);
	rateLimiter.register(t);
	const person = async (name: string) => {
		const userId = await t.run((ctx) =>
			ctx.db.insert("users", { name, email: `${name}@example.com` }),
		);
		return { userId, as: t.withIdentity({ subject: userId }) };
	};
	const subscribe = (userId: string, status = "active") =>
		t.mutation((ctx) =>
			ctx.runMutation(components.stripe.private.handleSubscriptionCreated, {
				stripeSubscriptionId: `sub_${userId}`,
				stripeCustomerId: `cus_${userId}`,
				status,
				currentPeriodEnd: 0,
				cancelAtPeriodEnd: false,
				priceId: "price_test",
				metadata: { userId },
			}),
		);
	const referrer = await person("Aisha");
	await subscribe(referrer.userId);
	await referrer.as.mutation(api.referrals.join, {});
	const owner = await person("Owner");
	await t.mutation(internal.users.setOwner, {
		userId: owner.userId,
		owner: true,
	});

	const me = async () => {
		const { referrer: r } = await referrer.as.query(api.referrals.overview, {});
		if (!r) throw new Error("not a referrer");
		return r;
	};
	const purse = async () => {
		const { pending, ready, due, paid, earned } = await me();
		expect(earned).toBe(pending + ready + due + paid);
		return { pending, ready, due, paid };
	};
	const friend = async (name: string) => {
		const who = await person(name);
		const claimed = await who.as.mutation(api.referrals.claim, {
			code: (await me()).code,
		});
		expect(claimed).toBe("claimed");
		return who;
	};
	let invoices = 0;
	const pay = async (userId: string, paid = 1800, invoiceId?: string) => {
		const id = invoiceId ?? `in_${++invoices}`;
		await t.mutation(internal.commissions.record, {
			userId,
			invoiceId: id,
			paid,
			currency: "usd",
			customerId: `cus_${userId}`,
		});
		return id;
	};
	const later = async (days: number) => {
		vi.setSystemTime(Date.now() + days * DAY);
		await t.mutation(internal.commissions.mature, {});
	};
	const drain = () => t.finishAllScheduledFunctions(vi.runAllTimers);
	/** Enough paid months to be above the smallest payout. */
	const earnPayout = async (userId: string) => {
		const ids = [await pay(userId, 900)];
		for (let i = 0; i < 4; i++) ids.push(await pay(userId));
		return ids;
	};
	/** The books balance, whatever happened before. */
	const audit = async () => {
		const errors = vi.spyOn(console, "error");
		await t.mutation(internal.audit.run, {});
		await drain();
		expect(errors).not.toHaveBeenCalled();
		const program = await owner.as.query(api.owner.program, {});
		expect(program).toMatchObject({ mismatches: 0 });
		return program;
	};
	return {
		t,
		person,
		subscribe,
		referrer,
		owner,
		me,
		purse,
		friend,
		pay,
		later,
		drain,
		earnPayout,
		audit,
	};
}

// ---- Who belongs to whom ----

test("only the first link counts, and only before subscribing", async () => {
	const s = await setUp();
	const code = (await s.me()).code;
	const friend = await s.friend("Ben");
	expect(await friend.as.query(api.referrals.invited, {})).toBe(true);
	expect(await friend.as.mutation(api.referrals.claim, { code })).toBe("kept");
	expect(await s.referrer.as.mutation(api.referrals.claim, { code })).toBe(
		"subscribed",
	);
	const stranger = await s.person("Cy");
	expect(
		await stranger.as.mutation(api.referrals.claim, { code: "nobody-22222" }),
	).toBe("unknown");
	await s.subscribe(stranger.userId, "canceled");
	expect(await stranger.as.mutation(api.referrals.claim, { code })).toBe(
		"subscribed",
	);
	expect(await s.me()).toMatchObject({ joined: 1, subscribed: 0 });
});

test("a first payment that never went through still counts as new", async () => {
	const s = await setUp();
	const friend = await s.person("Ben");
	await s.subscribe(friend.userId, "incomplete_expired");
	const { code } = await s.me();
	expect(await friend.as.mutation(api.referrals.claim, { code })).toBe(
		"claimed",
	);
});

test("deleting an account doesn't earn a second half-price month", async () => {
	const s = await setUp();
	const first = await s.friend("Ben");
	await s.t.run((ctx) => ctx.db.delete("users", first.userId));
	const again = await s.person("Ben");
	expect(
		await again.as.mutation(api.referrals.claim, { code: (await s.me()).code }),
	).toBe("used");
	expect(await again.as.query(api.referrals.invited, {})).toBe(false);
});

test("the discount is for the first subscription only", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	await s.subscribe(friend.userId, "canceled");
	expect(await friend.as.query(api.referrals.invited, {})).toBe(false);
});

test("someone who never subscribed can't refer", async () => {
	const s = await setUp();
	const nobody = await s.person("Dee");
	await expect(nobody.as.mutation(api.referrals.join, {})).rejects.toThrow();
});

test("a link shows a first name and nothing else, until it is turned off", async () => {
	const s = await setUp();
	const { code } = await s.me();
	expect(await s.t.query(api.referrals.lookup, { code })).toEqual({
		name: "Aisha",
	});
	await s.owner.as.mutation(api.owner.setOpen, { open: false });
	expect(await s.t.query(api.referrals.lookup, { code })).toBeNull();
	await s.owner.as.mutation(api.owner.setOpen, { open: true });
	const [row] = (
		await s.owner.as.query(api.owner.referrers, {
			paginationOpts: { numItems: 1, cursor: null },
		})
	).page;
	if (!row) throw new Error("no referrer");
	await s.owner.as.mutation(api.owner.setBlocked, {
		referrerId: row._id,
		blocked: true,
	});
	expect(await s.t.query(api.referrals.lookup, { code })).toBeNull();
});

test("friends are listed without saying who they are", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	await s.pay(friend.userId, 900);
	const { page } = await s.referrer.as.query(api.referrals.friends, {
		paginationOpts: { numItems: 10, cursor: null },
	});
	expect(page).toMatchObject([{ paidMonths: 1, earned: 270 }]);
	expect(JSON.stringify(page)).not.toMatch(/ben/i);
	expect(JSON.stringify(page)).not.toContain(friend.userId);
});

// ---- What is earned ----

test("each paid month earns its rate, however often Stripe says so", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	await s.pay(friend.userId, 900, "in_a");
	await s.pay(friend.userId, 900, "in_a");
	expect(await s.purse()).toMatchObject({ pending: 270 });
	for (let month = 2; month <= 13; month++) await s.pay(friend.userId);
	expect((await s.purse()).pending).toBe(270 + 5 * 540 + 6 * 270 + 90);
	expect(await s.me()).toMatchObject({ joined: 1, subscribed: 1 });
	expect(enqueued).toHaveLength(1);
	await s.audit();
});

test("a stranger's payment earns nobody anything", async () => {
	const s = await setUp();
	await s.pay((await s.person("Cy")).userId);
	await s.pay("not-an-id");
	expect(await s.purse()).toMatchObject({ pending: 0 });
});

test("a payment in another currency is reported, not guessed", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	const errors = vi.spyOn(console, "error").mockImplementation(() => {});
	await s.t.mutation(internal.commissions.record, {
		userId: friend.userId,
		invoiceId: "in_myr",
		paid: 8000,
		currency: "myr",
	});
	expect(errors).toHaveBeenCalledOnce();
	expect(await s.purse()).toMatchObject({ pending: 0 });
});

test("money is held for 30 days", async () => {
	const s = await setUp();
	await s.pay((await s.friend("Ben")).userId);
	await s.later(29);
	expect(await s.purse()).toMatchObject({ pending: 540, ready: 0 });
	await s.later(1.01);
	expect(await s.purse()).toMatchObject({ pending: 0, ready: 540 });
	await s.audit();
});

test("maturing more than one batch", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	for (let i = 0; i < 205; i++) await s.pay(friend.userId, 1000);
	const { pending } = await s.purse();
	await s.later(31);
	await s.drain();
	expect(await s.purse()).toMatchObject({ pending: 0, ready: pending });
});

// ---- What goes back ----

test("refunds during the hold come off, in any order and any number of times", async () => {
	const s = await setUp();
	const invoiceId = await s.pay((await s.friend("Ben")).userId);
	const settle = (change: { refunded?: number; disputed?: boolean }) =>
		s.t.mutation(internal.commissions.settle, { invoiceId, ...change });
	await settle({ refunded: 0.5 });
	await settle({ refunded: 0.5 });
	expect(await s.purse()).toMatchObject({ pending: 270, ready: 0 });
	await settle({ disputed: true });
	expect(await s.purse()).toMatchObject({ pending: 0 });
	await settle({ disputed: false });
	expect(await s.purse()).toMatchObject({ pending: 270 });
	// The refund failed at the bank.
	await settle({ refunded: 0 });
	expect(await s.purse()).toMatchObject({ pending: 540 });
	await settle({ refunded: 1 });
	await s.later(31);
	expect(await s.purse()).toMatchObject({ pending: 0, ready: 0 });
	await s.audit();
});

test("a refund after the payout comes off the next one", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	const [, second] = await s.earnPayout(friend.userId);
	if (!second) throw new Error("no invoice");
	await s.referrer.as.mutation(api.referrals.setPaypal, { email: "a@b.co" });
	await s.later(31);
	await s.t.mutation(internal.payouts.prepareAll, {});
	await s.drain();
	const [payout] = await s.owner.as.query(api.payouts.due, {});
	if (!payout) throw new Error("no payout");
	await s.owner.as.mutation(api.payouts.settlePaid, { payoutId: payout._id });
	await s.t.mutation(internal.commissions.settle, {
		invoiceId: second,
		refunded: 1,
	});
	expect(await s.purse()).toEqual({
		pending: 0,
		ready: -540,
		due: 0,
		paid: 2430,
	});
	await s.pay(friend.userId);
	await s.later(31);
	expect(await s.purse()).toMatchObject({ ready: 0 });
	await s.audit();
});

test("a refund for someone who wasn't referred is ignored", async () => {
	const s = await setUp();
	await s.t.mutation(internal.commissions.settle, {
		invoiceId: "in_other",
		refunded: 1,
	});
	expect(await s.purse()).toMatchObject({ pending: 0, ready: 0 });
});

// ---- People who refer themselves ----

test("the same card waits for the owner; rejecting voids it", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	await s.pay(friend.userId, 900);
	const [job] = enqueued;
	const referralId = job?.referralId as Id<"referrals">;
	await s.t.mutation(internal.commissions.noteCard, {
		referralId,
		card: "fp_1",
		own: true,
	});
	await s.pay(friend.userId);
	await s.later(40);
	expect(await s.purse()).toMatchObject({ pending: 810, ready: 0 });
	const [flagged] = await s.owner.as.query(api.owner.reviews, {});
	expect(flagged).toMatchObject({ flag: "own_card", held: 810 });
	await s.owner.as.mutation(api.owner.review, { referralId, accept: false });
	await s.pay(friend.userId);
	expect(await s.purse()).toMatchObject({ pending: 0, ready: 0 });
	await s.audit();
});

test("accepting a flagged friend pays what was held", async () => {
	const s = await setUp();
	const one = await s.friend("Ben");
	const two = await s.friend("Cy");
	await s.pay(one.userId, 900);
	await s.pay(two.userId, 900);
	for (const { referralId } of enqueued) {
		await s.t.mutation(internal.commissions.noteCard, {
			referralId: referralId as Id<"referrals">,
			card: "fp_same",
			own: false,
		});
	}
	const flagged = await s.owner.as.query(api.owner.reviews, {});
	expect(flagged.map((f) => f.flag)).toEqual(["shared_card"]);
	await s.later(31);
	expect(await s.purse()).toMatchObject({ pending: 270, ready: 270 });
	const [first] = flagged;
	if (!first) throw new Error("nothing flagged");
	await s.owner.as.mutation(api.owner.review, {
		referralId: first._id,
		accept: true,
	});
	await s.later(0);
	expect(await s.purse()).toMatchObject({ pending: 0, ready: 540 });
	await s.audit();
});

test("cards are compared with the referrer's own", async () => {
	const s = await setUp();
	await s.t.mutation((ctx) =>
		ctx.runMutation(components.stripe.public.createOrUpdateCustomer, {
			stripeCustomerId: "cus_aisha",
			metadata: { userId: s.referrer.userId },
		}),
	);
	await s.pay((await s.friend("Ben")).userId, 900);
	const [job] = enqueued;
	if (!job) throw new Error("not queued");
	stubStripe(() => ({
		data: [
			{
				paid: true,
				payment_method_details: { card: { fingerprint: "fp_1" } },
			},
		],
	}));
	await s.t.action(internal.commissions.compareCards, {
		referralId: job.referralId as Id<"referrals">,
		customerId: job.customerId,
	});
	expect(await s.owner.as.query(api.owner.reviews, {})).toMatchObject([
		{ flag: "own_card" },
	]);
});

// ---- Paying ----

test("a payout needs an address and $20, and is prepared once", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	await s.earnPayout(friend.userId);
	await s.later(31);
	const prepare = async () => {
		await s.owner.as.mutation(api.payouts.prepareNow, {});
		await s.drain();
		return await s.owner.as.query(api.payouts.due, {});
	};
	expect(await prepare()).toEqual([]);
	await expect(
		s.referrer.as.mutation(api.referrals.setPaypal, { email: "nope" }),
	).rejects.toThrow();
	await s.referrer.as.mutation(api.referrals.setPaypal, { email: "A@b.co" });
	expect(await prepare()).toMatchObject([{ amount: 2430, paypal: "a@b.co" }]);
	expect(await prepare()).toHaveLength(1);
	await s.audit();
});

test("a payout can be paid, undone and sent back, once each", async () => {
	const s = await setUp();
	await s.earnPayout((await s.friend("Ben")).userId);
	await s.referrer.as.mutation(api.referrals.setPaypal, { email: "a@b.co" });
	await s.later(31);
	await s.t.mutation(internal.payouts.prepareAll, {});
	await s.drain();
	const [payout] = await s.owner.as.query(api.payouts.due, {});
	if (!payout) throw new Error("no payout");
	const payoutId = payout._id;
	await s.owner.as.mutation(api.payouts.settlePaid, { payoutId });
	await expect(
		s.owner.as.mutation(api.payouts.settlePaid, { payoutId }),
	).rejects.toThrow();
	expect(await s.purse()).toMatchObject({ due: 0, paid: 2430 });
	await s.owner.as.mutation(api.payouts.undoPaid, { payoutId });
	expect(await s.purse()).toMatchObject({ due: 2430, paid: 0 });
	await s.owner.as.mutation(api.payouts.giveBack, { payoutId });
	expect(await s.purse()).toMatchObject({ ready: 2430, due: 0 });
	const { paypal, payoutProblem } = await s.me();
	expect(paypal).toBeUndefined();
	expect(payoutProblem).toContain("a@b.co");
	const program = await s.audit();
	expect(program).toMatchObject({ ready: 2430, due: 0, paid: 0 });
});

test("leaving gives up what isn't in a payout, and keeps the code taken", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	await s.earnPayout(friend.userId);
	await s.referrer.as.mutation(api.referrals.setPaypal, { email: "a@b.co" });
	await s.later(31);
	await s.t.mutation(internal.payouts.prepareAll, {});
	await s.drain();
	const late = await s.pay(friend.userId);
	const { code } = await s.me();
	await s.t.mutation((ctx) => leave(ctx, s.referrer.userId));
	await s.drain();
	expect(await s.purse()).toEqual({ pending: 0, ready: 0, due: 2430, paid: 0 });
	expect(await s.t.query(api.referrals.lookup, { code })).toBeNull();
	await s.pay(friend.userId);
	await s.t.mutation(internal.commissions.settle, {
		invoiceId: late,
		refunded: 1,
	});
	const [payout] = await s.owner.as.query(api.payouts.due, {});
	if (!payout) throw new Error("no payout");
	await s.owner.as.mutation(api.payouts.giveBack, { payoutId: payout._id });
	expect(await s.purse()).toEqual({ pending: 0, ready: 0, due: 0, paid: 0 });
	await s.audit();
});

test("the nightly check notices a wrong balance", async () => {
	const s = await setUp();
	await s.pay((await s.friend("Ben")).userId);
	await s.t.run(async (ctx) => {
		const row = await ctx.db.query("referrers").first();
		if (row) await ctx.db.patch("referrers", row._id, { pending: 1 });
	});
	const errors = vi.spyOn(console, "error").mockImplementation(() => {});
	await s.t.mutation(internal.audit.run, {});
	await s.drain();
	expect(errors).toHaveBeenCalledOnce();
	expect(await s.owner.as.query(api.owner.program, {})).toMatchObject({
		mismatches: 1,
	});
});

test("only the owner sees or changes the program", async () => {
	const s = await setUp();
	const page = { paginationOpts: { numItems: 1, cursor: null } };
	for (const who of [s.referrer.as, s.t]) {
		await expect(who.query(api.owner.program, {})).rejects.toThrow();
		await expect(who.query(api.owner.reviews, {})).rejects.toThrow();
		await expect(who.query(api.owner.referrers, page)).rejects.toThrow();
		await expect(who.query(api.payouts.due, {})).rejects.toThrow();
		await expect(
			who.mutation(api.owner.setOpen, { open: false }),
		).rejects.toThrow();
		await expect(who.mutation(api.payouts.prepareNow, {})).rejects.toThrow();
	}
});

// ---- From Stripe, signed, over HTTP ----

/** Answers the Stripe SDK's requests. */
function stubStripe(answer: (path: string, body: string) => unknown) {
	vi.stubGlobal(
		"fetch",
		async (input: string | URL | Request, init?: RequestInit) => {
			const url = new URL(input instanceof Request ? input.url : input);
			return Response.json(answer(url.pathname, String(init?.body ?? "")));
		},
	);
}

test("checkout halves the first month for a friend and nobody else", async () => {
	const s = await setUp();
	const bodies: URLSearchParams[] = [];
	stubStripe((path, body) => {
		if (path.endsWith("/customers")) return { id: `cus_${body.length}` };
		bodies.push(new URLSearchParams(body));
		return { id: "cs_1", url: "https://checkout.stripe.com/x" };
	});
	await (await s.friend("Ben")).as.action(api.billing.checkout, {});
	await (await s.person("Cy")).as.action(api.billing.checkout, {});
	const seen = bodies.map((body) => [
		body.get("discounts[0][coupon]"),
		body.get("allow_promotion_codes"),
	]);
	// Stripe refuses a session that has both.
	expect(seen).toEqual([
		["referral-half-first-month", null],
		[null, "true"],
	]);
});

test("paid, refunded and disputed invoices arrive through the webhook", async () => {
	const s = await setUp();
	const friend = await s.friend("Ben");
	const stripe = new Stripe("sk_test_x");
	let events = 0;
	const send = async (type: string, object: object) => {
		const payload = JSON.stringify({
			id: `evt_${++events}`,
			object: "event",
			type,
			created: Math.floor(Date.now() / 1000),
			data: { object },
		});
		const signature = await stripe.webhooks.generateTestHeaderStringAsync({
			payload,
			secret: "whsec_test",
		});
		const response = await s.t.fetch("/stripe/webhook", {
			method: "POST",
			body: payload,
			headers: { "stripe-signature": signature },
		});
		expect(response.status).toBe(200);
	};
	const invoice = {
		id: "in_web",
		customer: "cus_ben",
		status: "paid",
		billing_reason: "subscription_create",
		currency: "usd",
		amount_due: 972,
		amount_paid: 972,
		total: 972,
		total_excluding_tax: 900,
		created: 1,
		metadata: {},
		parent: {
			subscription_details: {
				subscription: "sub_ben",
				metadata: { userId: friend.userId },
			},
		},
	};
	await send("invoice.paid", invoice);
	expect(await s.purse()).toMatchObject({ pending: 270 });
	await send("invoice.paid", {
		...invoice,
		id: "in_manual",
		billing_reason: "manual",
	});
	expect(await s.purse()).toMatchObject({ pending: 270 });

	let refunded = 486;
	const charge = () => ({
		id: "ch_1",
		amount: 972,
		amount_refunded: refunded,
		refunded: false,
		payment_intent: "pi_1",
	});
	stubStripe((path) =>
		path.includes("/charges/")
			? charge()
			: { data: [{ id: "inpay_1", invoice: "in_web" }] },
	);
	await send("charge.refunded", charge());
	expect(await s.purse()).toMatchObject({ pending: 135 });
	refunded = 0;
	await send("refund.failed", { id: "re_1", charge: "ch_1", status: "failed" });
	expect(await s.purse()).toMatchObject({ pending: 270 });
	const dispute = { id: "dp_1", charge: "ch_1", payment_intent: "pi_1" };
	await send("charge.dispute.funds_withdrawn", dispute);
	expect(await s.purse()).toMatchObject({ pending: 0 });
	await send("charge.dispute.funds_reinstated", dispute);
	expect(await s.purse()).toMatchObject({ pending: 270 });
	await s.audit();
});
