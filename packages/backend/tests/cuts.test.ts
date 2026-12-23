import rateLimiter from "@convex-dev/rate-limiter/test";
import stripeComponent from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, test, vi } from "vitest";
import { api, components, internal } from "../convex/_generated/api";
import type { Quote } from "../convex/lib/clip";
import { checkCuts, promptFor } from "../convex/lib/cuts";
import { scenesOf } from "../convex/lib/scenes";
import schema from "../convex/schema";

const { ask } = vi.hoisted(() => ({
	ask: vi.fn<(question: { user: string }) => unknown>(),
}));
vi.mock("../convex/lib/ai", async (original) => ({
	...(await original<typeof import("../convex/lib/ai")>()),
	ask: async (question: { user: string }) => ({ answer: ask(question) }),
}));
vi.mock("@convex-dev/auth/server", async (original) => ({
	...(await original<typeof import("@convex-dev/auth/server")>()),
	getAuthUserId: async (ctx: {
		auth: { getUserIdentity(): Promise<{ subject: string } | null> };
	}) => (await ctx.auth.getUserIdentity())?.subject ?? null,
}));
beforeEach(() => {
	ask.mockReset();
});

const quote = (text: string, more: Partial<Quote> = {}): Quote => ({
	text,
	publisher: "Example Wire",
	retrievedAt: 0,
	pasted: false,
	...more,
});
const show = (at: number, highlight: string, number: string | null = null) => ({
	kind: "quote" as const,
	quote: at,
	number,
	highlight,
});
type Scenes = Parameters<typeof checkCuts>[0][number]["scenes"];
const cut = (name: string, ...scenes: Scenes) => ({
	name,
	why: "Why.",
	look: "poster" as const,
	scenes,
});

describe("what a model proposes", () => {
	const caveat = "Counted differently.";
	const quotes = [
		quote("It had 70 billion daily views.", { caveat }),
		quote("It has 200 billion daily views!", { caveat }),
		quote("Costs rose 120% in a year."),
	];

	it("gets its caveats without having been asked for them", () => {
		const { cuts, problems } = checkCuts(
			[
				cut(
					"Both",
					{
						kind: "compare",
						first: { quote: 1, number: "70 billion" },
						second: { quote: 2, number: "200 billion" },
					},
					show(3, "in a year", "120%"),
				),
				cut("One by one", show(1, "daily views"), show(2, "200 billion")),
				cut("Costs", show(3, "Costs rose")),
			],
			quotes,
		);
		expect(problems).toEqual([]);
		expect(
			cuts.map(({ clip }) => scenesOf(clip, quotes).map(({ kind }) => kind)),
		).toEqual([
			["compare", "caveat", "quote"],
			["quote", "quote", "caveat"],
			["quote"],
		]);
	});

	it("is dropped when it isn't in the quotes, and is told why", () => {
		const { cuts, problems } = checkCuts(
			[
				cut("Invented", show(3, "Costs doubled")),
				cut("Cut short", show(3, "in a year", "20%")),
				cut("Elsewhere", show(9, "Costs")),
				cut("No page", { kind: "page", quote: 3, highlight: "Costs" }),
				cut("Empty"),
			],
			quotes,
		);
		expect(cuts).toEqual([]);
		expect(problems).toEqual([
			"“Invented”: Scene 1 uses “Costs doubled”, which isn't in quote 3 as a whole.",
			"“Cut short”: Scene 1 uses “20%”, which isn't in quote 3 as a whole.",
			"“Elsewhere”: Scene 1 shows quote 9, which isn't there.",
			"“No page”: Scene 1 shows a page, but only the quote is at hand.",
			"“Empty”: It has no scenes.",
		]);
	});

	it("has to be a different story, not only a different look", () => {
		const same = cut("Again", show(3, "in a year"));
		const { cuts, problems } = checkCuts(
			[cut("Costs", show(3, "Costs")), { ...same, look: "editorial" }],
			quotes,
		);
		expect(cuts).toHaveLength(1);
		expect(problems).toEqual([
			"“Again”: It is the same as another cut, apart from its look.",
			"There are only 2 cuts.",
		]);
		const alone = [
			cut("Loud", show(1, "in a year")),
			{ ...cut("Calm", show(1, "in a year")), look: "editorial" as const },
		];
		expect(checkCuts(alone, quotes.slice(2)).cuts).toHaveLength(2);
	});

	it("shows quotes that share a caveat together", () => {
		const { problems } = checkCuts([cut("One", show(1, "daily"))], quotes);
		expect(problems[0]).toBe(
			"“One”: It shows quote 1 without another that has the same caveat, which is about both.",
		);
	});

	it("is told which amounts can be compared", () => {
		expect(promptFor(quotes)).toMatch(
			/can show:\n- quote 1 "70 billion" and quote 2 "200 billion"$/,
		);
		expect(promptFor(quotes.slice(1))).toContain("No two of these");
	});

	it("can't go on for too long", () => {
		const long = quote("word ".repeat(100).trim());
		const { problems } = checkCuts(
			[cut("Long", show(1, "word"), show(2, "word"))],
			[long, long],
		);
		expect(problems[0]).toMatch(/^“Long”: It takes 70 seconds/);
	});
});

const modules = import.meta.glob([
	"../convex/**/*.ts",
	"../convex/_generated/*.js",
]);
const PAGE = "Before it. Costs rose 120% in a year. After it.";

async function setUp(origin: "web" | "file" = "web") {
	const t = convexTest(schema, modules);
	stripeComponent.register(t);
	rateLimiter.register(t);
	const person = async (pays: boolean) => {
		const userId = await t.run((ctx) => ctx.db.insert("users", {}));
		if (pays) {
			await t.mutation((ctx) =>
				ctx.runMutation(components.stripe.private.handleSubscriptionCreated, {
					stripeSubscriptionId: `sub_${userId}`,
					stripeCustomerId: `cus_${userId}`,
					status: "active",
					currentPeriodEnd: 0,
					cancelAtPeriodEnd: false,
					priceId: "price_test",
					metadata: { userId },
				}),
			);
		}
		const quoteId = await t.run(async (ctx) => {
			const sourceId = await ctx.db.insert("sources", {
				userId,
				origin,
				status: "ready",
				publisher: "Example Wire",
			});
			const snapshotId = await ctx.db.insert("snapshots", {
				userId,
				sourceId,
				text: PAGE,
				blocks: [],
				retrievedAt: 0,
			});
			const [start, end] = [11, 37];
			return await ctx.db.insert("quotes", {
				userId,
				sourceId,
				snapshotId,
				start,
				end,
				text: PAGE.slice(start, end),
				retrievedAt: 0,
			});
		});
		return { as: t.withIdentity({ subject: userId }), quoteId };
	};
	return { t, customer: await person(true), visitor: await person(false) };
}
const onPage = cut("Page", { kind: "page", quote: 1, highlight: "Costs rose" });
const good = [
	cut("Large", show(1, "Costs rose", "120%")),
	cut("Words", show(1, "Costs rose")),
	onPage,
];

test("cuts come with the page around a quote they show there", async () => {
	ask.mockReturnValue({ cuts: good });
	const { customer } = await setUp();
	const quoteIds = [customer.quoteId];
	const { cuts, around } = await customer.as.action(api.cuts.propose, {
		quoteIds,
	});
	expect(cuts.map(({ name }) => name)).toEqual(["Large", "Words", "Page"]);
	expect(around).toEqual([{ before: "Before it. ", after: " After it." }]);
	expect(ask).toHaveBeenCalledTimes(1);
	// The page itself isn't the model's business.
	expect(ask.mock.calls[0]?.[0].user).not.toContain("Before it");
});

test("what was wrong is sent back once, and what is still wrong is dropped", async () => {
	const { customer } = await setUp();
	const quoteIds = [customer.quoteId];
	const bad = cut("Bad", show(1, "Costs doubled"));
	ask.mockReturnValue({ cuts: [...good.slice(0, 2), bad] });
	const { cuts } = await customer.as.action(api.cuts.propose, { quoteIds });
	expect(cuts.map(({ name }) => name)).toEqual(["Large", "Words"]);
	expect(ask).toHaveBeenCalledTimes(2);
	expect(ask.mock.calls[1]?.[0].user).toContain("“Costs doubled”");
});

test("the text around a quote in someone's own file stays there", async () => {
	const { customer } = await setUp("file");
	ask.mockReturnValue({ cuts: good });
	const { cuts, around } = await customer.as.action(api.cuts.propose, {
		quoteIds: [customer.quoteId],
	});
	expect(cuts.map(({ name }) => name)).toEqual(["Large", "Words"]);
	expect(around).toEqual([null]);
});

test("nobody asks a model without a subscription, or about another's quotes", async () => {
	const { customer, visitor } = await setUp();
	await expect(
		visitor.as.action(api.cuts.propose, { quoteIds: [visitor.quoteId] }),
	).rejects.toThrow("Subscribe");
	await expect(
		customer.as.action(api.cuts.propose, { quoteIds: [visitor.quoteId] }),
	).rejects.toThrow("isn’t here");
	expect(ask).not.toHaveBeenCalled();
});

test("a clip is changed as asked, and left alone when that breaks a rule", async () => {
	const { customer } = await setUp();
	const { quoteId } = customer;
	const words = { start: 0, end: 10 };
	const clip = {
		look: "poster" as const,
		unsigned: true as const,
		beats: [{ kind: "quote" as const, quote: 0, mark: words }],
	};
	const change = () =>
		customer.as.action(api.cuts.change, {
			quoteIds: [quoteId],
			clip,
			request: "Calmer, on its page",
		});
	const scenes = [{ kind: "page", quote: 1, highlight: "Costs rose" }];
	ask.mockReturnValue({ look: "minimal", scenes, said: "Slower now." });
	expect(await change()).toEqual({
		clip: {
			look: "minimal",
			unsigned: true,
			beats: [{ kind: "article", quote: 0, mark: words }],
		},
		said: "Slower now.",
	});
	expect(ask.mock.calls[0]?.[0].user).toContain("Calmer, on its page");

	ask.mockReset();
	const invented = [{ kind: "page", quote: 1, highlight: "Costs doubled" }];
	ask.mockReturnValue({ look: "minimal", scenes: invented, said: "Done." });
	const kept = await change();
	expect(kept.clip).toEqual(clip);
	expect(kept.said).toContain("nothing was changed");
	expect(ask).toHaveBeenCalledTimes(2);
});

test("a clip is kept as it was left, for its owner only", async () => {
	const { customer, visitor } = await setUp();
	const about = customer.quoteId;
	const quoteIds = [customer.quoteId];
	const clip = {
		look: "terminal" as const,
		beats: [{ kind: "quote" as const, quote: 0, mark: { start: 0, end: 5 } }],
	};
	const saved = () => customer.as.query(api.clips.saved, { about });
	await customer.as.mutation(api.clips.save, { about, clip, quoteIds });
	expect(await saved()).toEqual({ clip, quoteIds });
	expect(await visitor.as.query(api.clips.saved, { about })).toBeNull();

	const lost = { ...clip, beats: [{ kind: "caveat" as const, quote: 1 }] };
	await expect(
		customer.as.mutation(api.clips.save, { about, clip: lost, quoteIds }),
	).rejects.toThrow("can’t be saved");
	await customer.as.mutation(api.clips.save, { about, clip: null, quoteIds });
	expect(await saved()).toBeNull();
});

test("a page is shown to its owner, and never from a file", async () => {
	const { customer, visitor } = await setUp();
	const { quoteId } = customer;
	expect(await customer.as.query(api.clips.page, { quoteId })).toEqual({
		before: "Before it. ",
		after: " After it.",
	});
	await expect(visitor.as.query(api.clips.page, { quoteId })).rejects.toThrow(
		"isn’t here",
	);
	const { customer: other } = await setUp("file");
	expect(
		await other.as.query(api.clips.page, { quoteId: other.quoteId }),
	).toBeNull();
});

test("a brand is a short name, a colour and a real PNG", async () => {
	const { customer, visitor } = await setUp();
	const logo = new Uint8Array([
		0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1,
	]).buffer;
	const brand = { name: "Hazli  Makes ", color: "#7a2ff0", logo };
	await customer.as.mutation(api.brand.set, brand);
	const mine = await customer.as.query(api.brand.mine);
	expect(mine).toMatchObject({ name: "Hazli Makes", color: "#7a2ff0" });
	expect(mine?.logo?.byteLength).toBe(9);
	expect(await visitor.as.query(api.brand.mine)).toBeNull();
	for (const wrong of [
		{ name: "x".repeat(41) },
		{ color: "red" },
		{ logo: new Uint8Array([60, 115, 118, 103]).buffer },
	]) {
		await expect(customer.as.mutation(api.brand.set, wrong)).rejects.toThrow();
	}
	await customer.as.mutation(api.brand.set, {});
	expect(await customer.as.query(api.brand.mine)).toBeNull();
});

test("a clip goes for good with what it was made from", async () => {
	const { t, customer } = await setUp();
	const { quoteId } = customer;
	const beats = [
		{ kind: "quote" as const, quote: 0, mark: { start: 0, end: 5 } },
	];
	await customer.as.mutation(api.clips.save, {
		about: quoteId,
		clip: { look: "poster", beats },
		quoteIds: [quoteId],
	});
	await t.run((ctx) => ctx.db.patch("quotes", quoteId, { deletedAt: 1 }));
	await t.mutation(internal.trash.empty, {});
	expect(await t.run((ctx) => ctx.db.query("clips").collect())).toEqual([]);
});
