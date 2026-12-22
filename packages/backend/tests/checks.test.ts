import rateLimiter from "@convex-dev/rate-limiter/test";
import stripeComponent from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { requireCheck } from "../convex/lib/free";
import { FREE_CLAIMS } from "../convex/lib/plan";
import schema from "../convex/schema";

const { enqueued } = vi.hoisted(() => ({ enqueued: [] as unknown[] }));
// Sessions belong to the auth component; here the identity is the user.
vi.mock("@convex-dev/auth/server", async (original) => ({
	...(await original<typeof import("@convex-dev/auth/server")>()),
	getAuthUserId: async (ctx: {
		auth: { getUserIdentity(): Promise<{ subject: string } | null> };
	}) => (await ctx.auth.getUserIdentity())?.subject ?? null,
}));
vi.mock("../convex/work", () => {
	const pool = {
		enqueueAction: async (_ctx: unknown, _action: unknown, args: unknown) => {
			enqueued.push(args);
		},
	};
	return { work: pool, background: pool };
});

const modules = import.meta.glob([
	"../convex/**/*.ts",
	"../convex/_generated/*.js",
]);
beforeEach(() => {
	enqueued.length = 0;
});

const claim = (text: string) => ({ text, queries: ["q"] });

async function setup(body = "One is 1. Two is 2.") {
	const t = convexTest(schema, modules);
	rateLimiter.register(t);
	stripeComponent.register(t);
	const { userId, scriptId } = await t.run(async (ctx) => {
		const userId = await ctx.db.insert("users", {});
		const scriptId = await ctx.db.insert("scripts", {
			userId,
			title: "Script",
			body,
			revision: 0,
			updatedAt: 0,
			check: { run: 1, revision: 0, state: "spotting" },
		});
		// Pressing the button does this for someone who never subscribed.
		await requireCheck(ctx, { _id: scriptId, userId });
		return { userId, scriptId };
	});
	const as = t.withIdentity({ subject: userId });
	const claims = async () => await as.query(api.scripts.claims, { scriptId });
	const judged = (claimId: Id<"claims">) =>
		t.mutation(internal.checks.judged, {
			claimId,
			verdict: "no_source",
			reason: "Nothing says this.",
			findings: [],
			wordings: [],
			links: [],
		});
	return { t, as, userId, scriptId, claims, judged };
}

test("claims are checked once each, however often they are handed over", async () => {
	const { t, scriptId, claims } = await setup();
	const found = (run: number, ...texts: string[]) =>
		t.mutation(internal.checks.found, {
			scriptId,
			run,
			claims: texts.map(claim),
		});
	await found(1, "One is 1.");
	await found(1, "One is 1.", "Two is 2.");
	// A retried job starts over.
	await found(1, "One is 1.");
	// Another check's results come too late.
	await found(0, "Late.");
	expect((await claims()).map((one) => one.text)).toEqual([
		"One is 1.",
		"Two is 2.",
	]);
	expect(enqueued).toHaveLength(2);

	await t.mutation(internal.checks.spotted, {
		scriptId,
		run: 1,
		claims: ["One is 1.", "Two is 2."].map(claim),
	});
	expect(enqueued).toHaveLength(2);
	await found(1, "After the end.");
	expect(await claims()).toHaveLength(2);
});

test("a new check keeps verdicts that still hold and drops the rest", async () => {
	const { t, scriptId, claims, judged } = await setup();
	await t.mutation(internal.checks.found, {
		scriptId,
		run: 1,
		claims: ["One is 1.", "Two is 2."].map(claim),
	});
	const [one, two] = await claims();
	if (!one || !two) throw new Error("Missing claims");
	await judged(one._id);
	await judged(two._id);
	await t.run(async (ctx) => {
		await ctx.db.patch("scripts", scriptId, {
			body: "One is 1. Three is 3.",
			check: { run: 2, revision: 1, state: "spotting" },
		});
	});
	await t.mutation(internal.checks.found, {
		scriptId,
		run: 2,
		claims: ["One is 1.", "Three is 3."].map(claim),
	});
	expect(await claims()).toMatchObject([
		{ _id: one._id, status: "done" },
		{ text: "Three is 3.", status: "waiting" },
	]);
});

test("counts what the allowance left out, once", async () => {
	const texts = Array.from({ length: FREE_CLAIMS + 2 }, (_, n) => `Fact ${n}!`);
	const { t, scriptId } = await setup(texts.join(" "));
	const all = { scriptId, run: 1, claims: texts.map(claim) };
	await t.mutation(internal.checks.found, all);
	await t.mutation(internal.checks.spotted, all);
	const script = await t.run((ctx) => ctx.db.get("scripts", scriptId));
	expect(script?.check).toMatchObject({ state: "spotted", skipped: 2 });
	expect(enqueued).toHaveLength(FREE_CLAIMS);
});

test("a line can be kept as it is, by its owner, once it has a verdict", async () => {
	const { t, as, scriptId, claims, judged } = await setup();
	await t.mutation(internal.checks.found, {
		scriptId,
		run: 1,
		claims: [claim("One is 1.")],
	});
	const claimId = (await claims())[0]?._id;
	if (!claimId) throw new Error("Missing claim");
	await as.mutation(api.checks.keep, { claimId, kept: true });
	expect((await claims())[0]?.kept).toBeUndefined();
	await judged(claimId);
	await as.mutation(api.checks.keep, { claimId, kept: true });
	expect((await claims())[0]?.kept).toBe(true);
	await as.mutation(api.checks.keep, { claimId, kept: false });
	expect((await claims())[0]?.kept).toBeUndefined();

	const stranger = await t.run((ctx) => ctx.db.insert("users", {}));
	await expect(
		t
			.withIdentity({ subject: stranger })
			.mutation(api.checks.keep, { claimId, kept: true }),
	).rejects.toThrow("isn’t here");
});

test("the text for a post is kept with its script", async () => {
	const { as, scriptId } = await setup();
	const caption = async () =>
		(await as.query(api.scripts.get, { scriptId })).caption;
	await as.mutation(api.scripts.setCaption, { scriptId, text: "New video." });
	expect(await caption()).toBe("New video.");
	await as.mutation(api.scripts.setCaption, { scriptId, text: "  " });
	expect(await caption()).toBeUndefined();
	await expect(
		as.mutation(api.scripts.setCaption, { scriptId, text: "a".repeat(5_001) }),
	).rejects.toThrow("5,000");
});
