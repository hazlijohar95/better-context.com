import rateLimiter from "@convex-dev/rate-limiter/test";
import stripeComponent from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import schema from "../convex/schema";

vi.mock("@convex-dev/auth/server", async (original) => ({
	...(await original<typeof import("@convex-dev/auth/server")>()),
	getAuthUserId: async (ctx: {
		auth: { getUserIdentity(): Promise<{ subject: string } | null> };
	}) => (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const modules = import.meta.glob([
	"../convex/**/*.ts",
	"../convex/_generated/*.js",
]);
const LOGO = "https://media.example.com/icon.png";

const lookups = vi.fn<() => Response>();
beforeEach(() => {
	vi.stubEnv("CONTEXT_DEV_API_KEY", "test");
	vi.stubGlobal("fetch", async (url: string | URL | Request) =>
		String(url) === LOGO
			? new Response(new Uint8Array([1, 2, 3]), {
					headers: { "content-type": "image/png" },
				})
			: lookups(),
	);
	vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
	lookups.mockReset();
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
});
const found = () =>
	Response.json({ brand: { icon: { dark: null, light: { url: LOGO } } } });

async function setUp() {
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
		return t.withIdentity({ subject: userId });
	};
	return { customer: await person(true), visitor: await person(false) };
}
const sites = ["example.com"];

test("a site is looked up once, for everyone", async () => {
	lookups.mockImplementation(found);
	const { customer, visitor } = await setUp();
	const [logo] = await customer.action(api.logos.of, { sites });
	expect(logo?.type).toBe("image/png");
	expect(logo?.bytes.byteLength).toBe(3);
	expect(await visitor.action(api.logos.of, { sites })).toEqual([logo]);
	expect(lookups).toHaveBeenCalledTimes(1);
});

test("nobody spends credits without a subscription, or on what isn't a site", async () => {
	lookups.mockImplementation(found);
	const { customer, visitor } = await setUp();
	expect(await visitor.action(api.logos.of, { sites })).toEqual([null]);
	expect(
		await customer.action(api.logos.of, { sites: ["localhost", "a b.com"] }),
	).toEqual([null, null]);
	expect(lookups).not.toHaveBeenCalled();
});

test("a site without a logo is remembered, an outage is not", async () => {
	const { customer } = await setUp();
	lookups.mockImplementation(() => Response.json({}, { status: 503 }));
	expect(await customer.action(api.logos.of, { sites })).toEqual([null]);
	lookups.mockImplementation(() => Response.json({}, { status: 404 }));
	expect(await customer.action(api.logos.of, { sites })).toEqual([null]);
	expect(await customer.action(api.logos.of, { sites })).toEqual([null]);
	expect(lookups).toHaveBeenCalledTimes(2);
});
