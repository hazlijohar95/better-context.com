import rateLimiter from "@convex-dev/rate-limiter/test";
import stripeComponent from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, components, internal } from "../convex/_generated/api";
import { requestFor } from "../convex/labs";
import { ENDPOINTS, OPTIONS } from "../convex/lib/labs/endpoints.gen";
import { forCustomers, isOpen, mostOf, oursIn } from "../convex/lib/labs/most";
import { PAGES } from "../convex/lib/labs/pages";
import { split } from "../convex/lib/labs/request";
import type { Field, Shape } from "../convex/lib/labs/spec";
import { LAB_CREDITS } from "../convex/lib/plan";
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

const sent = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", sent));
afterEach(() => {
	sent.mockReset();
	vi.unstubAllGlobals();
});
const answer = (body: unknown, status = 200, used?: number) =>
	sent.mockImplementation(async () =>
		Response.json(body, {
			status,
			headers: used === undefined ? {} : { "x-credits-used": String(used) },
		}),
	);

async function setUp() {
	const t = convexTest(schema, modules);
	stripeComponent.register(t);
	rateLimiter.register(t);
	const person = async ({ owner = false, pays = false }) => {
		const userId = await t.run((ctx) => ctx.db.insert("users", {}));
		await t.mutation(internal.users.setOwner, { userId, owner });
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
	return {
		t,
		owner: await person({ owner: true }),
		customer: await person({ pays: true }),
		visitor: await person({}),
		person,
	};
}
type Person = Awaited<ReturnType<typeof setUp>>["customer"];
const left = async (who: Person) =>
	(await who.query(api.billing.access, {})).labs?.left;
const ask = (who: Person, endpoint: string, input: object) =>
	who.action(api.labs.call, { endpoint, input: JSON.stringify(input) });

/** Every input of an endpoint, whichever variant it is in. */
function fieldsOf(shape: Shape): Field[] {
	if (shape.kind === "group") return shape.fields;
	if (shape.kind !== "variants") return [];
	return shape.variants.flatMap((one) => fieldsOf(one.shape));
}

test("every endpoint has one page, and every page an endpoint", () => {
	const whole = PAGES.filter(({ form }) => !form);
	expect(whole.map(({ endpoint }) => endpoint).sort()).toEqual(
		Object.keys(ENDPOINTS).sort(),
	);
	expect(new Set(PAGES.map(({ slug }) => slug)).size).toBe(PAGES.length);
});

test("pages only name inputs and pages that exist", () => {
	const inputs = (slug: string) => {
		const page = PAGES.find((one) => one.slug === slug);
		const endpoint = page && ENDPOINTS[page.endpoint];
		if (!endpoint) throw new Error(`No page ${slug}`);
		return fieldsOf(endpoint.input).map(({ name }) => name);
	};
	for (const { slug, lead = [], next = [], each = [] } of PAGES) {
		expect(inputs(slug), slug).toEqual(expect.arrayContaining(lead));
		for (const { to, take, also = {} } of [...next, ...each]) {
			expect(inputs(to), `${slug} to ${to}`).toEqual(
				expect.arrayContaining(Object.keys({ ...take, ...also })),
			);
		}
	}
});

test("a page that needs an ID says which list it comes from", () => {
	const slugs = new Set(PAGES.map(({ slug }) => slug));
	for (const { slug, endpoint, from, make } of PAGES) {
		expect(from !== undefined, slug).toBe(endpoint.includes("{"));
		for (const other of [from, make?.to]) {
			if (other) expect(slugs, slug).toContain(other);
		}
	}
});

test("everything that deletes asks first", () => {
	for (const { endpoint, confirm } of PAGES) {
		if (endpoint.startsWith("DELETE ")) expect(confirm, endpoint).toBeTruthy();
	}
});

test("every list of choices is there", () => {
	const check = (shape: Shape): void => {
		if (shape.kind === "choice") {
			expect(OPTIONS[shape.options]?.length, shape.options).toBeGreaterThan(1);
		} else if (shape.kind === "list") check(shape.item);
		else if (shape.kind === "group") {
			for (const field of shape.fields) check(field.shape);
		} else if (shape.kind === "variants") {
			for (const one of shape.variants) check(one.shape);
		}
	};
	for (const { input } of Object.values(ENDPOINTS)) check(input);
});

test("nobody uses Labs without signing in and paying", async () => {
	const { t, visitor } = await setUp();
	const request = { endpoint: "GET /brand/search", input: '{"query":"a"}' };
	await expect(t.action(api.labs.call, request)).rejects.toThrow("Sign in");
	await expect(visitor.action(api.labs.call, request)).rejects.toThrow(
		"Subscribe to use Labs",
	);
	await expect(visitor.mutation(api.labs.uploadUrl, {})).rejects.toThrow(
		"Subscribe to use Labs",
	);
	expect(sent).not.toHaveBeenCalled();
});

test("customers can’t reach what belongs to our whole account", async () => {
	const { customer } = await setUp();
	const closed = Object.keys(ENDPOINTS).filter((name) => !isOpen(name));
	expect(closed).toEqual(
		expect.arrayContaining([
			"GET /org/logs",
			"GET /org/usage",
			"GET /monitors",
			"DELETE /batch/{batch_id}",
		]),
	);
	for (const endpoint of closed) {
		await expect(ask(customer, endpoint, {})).rejects.toThrow(
			"Labs doesn’t have that.",
		);
	}
	for (const input of [
		{ sharedParams: { profile: { type: "existing", profileId: "p" } } },
		{ formats: { changes: true } },
		{ policies: ["pol_1"] },
		{ tags: ["a"] },
	]) {
		await expect(
			ask(customer, "POST /web/scrape", { url: "https://a.example", ...input }),
		).rejects.toThrow("can’t be used here");
	}
	expect(sent).not.toHaveBeenCalled();
	expect(await left(customer)).toBe(LAB_CREDITS);
});

test("open pages lead only to open pages, and hide our inputs", () => {
	const open = PAGES.filter(({ endpoint }) => isOpen(endpoint));
	expect(open).toHaveLength(24);
	const slugs = open.map(({ slug }) => slug);
	for (const { slug, endpoint, tries = [], next = [], each = [] } of open) {
		for (const { to } of [...next, ...each]) expect(slugs, slug).toContain(to);
		const input = ENDPOINTS[endpoint]?.input;
		if (!input) throw new Error(`No endpoint for ${slug}`);
		const names = fieldsOf(forCustomers(input)).map(({ name }) => name);
		expect(names, slug).not.toContain("policies");
		expect(names, slug).not.toContain("tags");
		for (const one of tries) {
			expect(oursIn(one.input), slug).toBeUndefined();
			const most = mostOf(endpoint, one.input);
			expect(most, `${slug}: ${one.label}`).toBeLessThanOrEqual(20);
		}
	}
	const scrape = ENDPOINTS["POST /web/scrape"];
	if (!scrape) throw new Error("No scrape");
	const text = JSON.stringify(forCustomers(scrape.input));
	expect(text).not.toContain('"name":"profile"');
	expect(text).not.toContain('"name":"changes"');
	expect(text).toContain('"name":"actions"');
});

test("the most a request can cost", () => {
	const cases: [string, Record<string, unknown>, unknown][] = [
		["POST /web/scrape", {}, 1],
		["POST /web/scrape", { formats: { json: true, product: true } }, 6],
		["POST /web/scrape", { sharedParams: { actions: [{}] } }, 2],
		[
			"POST /web/scrape",
			{ sharedParams: { parsers: { pdf: { ocr: "auto", endPage: 5 } } } },
			6,
		],
		["POST /web/crawl", {}, 100],
		["POST /web/crawl", { maxPages: 7 }, 7],
		["POST /web/crawl", { maxPages: "7" }, 500],
		["POST /web/crawl", { maxPages: -7 }, 500],
		["GET /web/urls", { search: "a" }, 2],
		["POST /parse", {}, 1],
		["POST /parse", { extension: "png", ocr: true }, 2],
		["POST /parse", { forceOcr: true, pdf: { start: 3, end: 5 } }, 4],
		["POST /search", { limit: 12, index: { id: "web", highlights: {} } }, 4],
		["POST /search", { index: { id: "people" } }, 10],
		["POST /search", { index: { id: "people", mode: "ultra" } }, 50],
		["POST /search", { index: { id: "companies", mode: "ultra" } }, 10],
		["POST /search", { index: { id: "new" } }, 50],
		["POST /web/answers", {}, 100],
		["POST /web/answers", { mode: "fast" }, 10],
		["POST /people/search", { mode: "ultra" }, 50],
		["GET /org/logs", {}, null],
	];
	for (const [endpoint, input, most] of cases) {
		expect(mostOf(endpoint, input), JSON.stringify(input)).toBe(most);
	}
	// Nobody knows how many pages a scan has.
	expect(mostOf("POST /parse", { ocr: true })).toHaveProperty("needs");
	expect(
		mostOf("POST /web/scrape", {
			sharedParams: { parsers: { pdf: { ocr: "auto" } } },
		}),
	).toHaveProperty("needs");
});

test("counts what a request really cost, and shows only their credits", async () => {
	const { customer, person } = await setUp();
	answer(
		{
			results: [],
			request_id: "ours",
			key_metadata: { credits_consumed: 3, credits_remaining: 4577 },
		},
		200,
		3,
	);
	const result = await ask(customer, "POST /web/crawl", {
		url: "https://a.example",
		maxPages: 40,
	});
	expect(result.ok && JSON.parse(result.json ?? "")).toEqual({
		results: [],
		key_metadata: { credits_consumed: 3, credits_remaining: 97 },
	});
	expect(await left(customer)).toBe(97);
	expect(await left(await person({ pays: true }))).toBe(LAB_CREDITS);
	// Without a price it counts as the most, never as free.
	answer({ results: [] });
	await ask(customer, "GET /web/naics", { input: "a.example" });
	expect(await left(customer)).toBe(87);
});

test("requests at the same time can’t pass the limit", async () => {
	const { customer } = await setUp();
	answer({ results: [] }, 200, 40);
	const crawl = { url: "https://a.example", maxPages: 40 };
	const results = await Promise.allSettled(
		[1, 2, 3, 4].map(() => ask(customer, "POST /web/crawl", crawl)),
	);
	expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(
		2,
	);
	expect(sent).toHaveBeenCalledTimes(2);
	expect(await left(customer)).toBe(20);
	await expect(ask(customer, "POST /web/crawl", crawl)).rejects.toThrow(
		"This can cost up to 40 credits and you have 20.",
	);
	await expect(
		ask(customer, "POST /web/crawl", { ...crawl, maxPages: 500 }),
	).rejects.toThrow("up to 500 credits");
	// Thirty days later it starts again.
	vi.useFakeTimers({ now: Date.now() + 31 * 86_400_000, toFake: ["Date"] });
	expect((await ask(customer, "POST /web/crawl", crawl)).ok).toBe(true);
	vi.useRealTimers();
});

test("what fails is free, and our own troubles stay ours", async () => {
	const { t, customer } = await setUp();
	const scrape = { url: "https://a.example" };
	answer({ error_code: "X", message: "The page is gone" }, 404, 1);
	expect(await ask(customer, "POST /web/scrape", scrape)).toMatchObject({
		message: "The page is gone",
	});
	expect(await left(customer)).toBe(99);
	answer({ error_code: "X", message: "Broken" }, 500);
	await ask(customer, "POST /web/scrape", scrape);
	expect(await left(customer)).toBe(99);

	const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
	answer({ error_code: "USAGE_EXCEEDED", message: "3 remain" }, 402);
	const refused = await ask(customer, "POST /web/scrape", scrape);
	expect(refused).toMatchObject({ ok: false, status: null, code: null });
	expect(JSON.stringify(refused)).not.toContain("3 remain");
	const problems = await t.run((ctx) => ctx.db.query("problems").collect());
	expect(problems).toMatchObject([{ kind: "labs" }]);
	quiet.mockRestore();
	expect(await left(customer)).toBe(99);
});

test("an owner has no limit", async () => {
	const { owner } = await setUp();
	answer({ results: [] }, 200, 500);
	const crawl = { url: "https://a.example", maxPages: 500 };
	expect((await ask(owner, "POST /web/crawl", crawl)).ok).toBe(true);
	expect((await ask(owner, "GET /org/usage", {})).ok).toBe(true);
});

test("Convex accepts every scheduled job", async () => {
	expect((await import("../convex/crons")).default).toBeDefined();
});

test("files that were never sent go after a day", async () => {
	const { t } = await setUp();
	await t.run((ctx) => ctx.storage.store(new Blob(["Hello"])));
	const files = () => t.run((ctx) => ctx.db.system.query("_storage").collect());
	await t.mutation(internal.labs.sweep, {});
	expect(await files()).toHaveLength(1);
	vi.useFakeTimers({ now: Date.now() + 25 * 3_600_000, toFake: ["Date"] });
	await t.mutation(internal.labs.sweep, {});
	expect(await files()).toHaveLength(0);
	vi.useRealTimers();
});

test("puts each input where Context.dev expects it", async () => {
	const { owner } = await setUp();
	answer({ data: [] });
	await owner.action(api.labs.call, {
		endpoint: "GET /monitors/{monitor_id}/runs",
		input: '{"monitor_id":"mon_1","limit":5}',
	});
	const [url, init] = sent.mock.calls[0] ?? [];
	expect(String(url)).toBe(
		"https://api.context.dev/v1/monitors/mon_1/runs?limit=5",
	);
	expect(init?.method?.toLowerCase()).toBe("get");
	expect(init?.body).toBeUndefined();

	await owner.action(api.labs.call, {
		endpoint: "POST /web/scrape",
		input: '{"url":"https://example.com","formats":{"markdown":true}}',
	});
	expect(JSON.parse(String(sent.mock.calls[1]?.[1]?.body))).toEqual({
		url: "https://example.com",
		formats: { markdown: true },
	});
});

test("an ID can’t lead to another endpoint", () => {
	const endpoint = ENDPOINTS["DELETE /monitors/{monitor_id}"];
	if (!endpoint) throw new Error("The endpoint is gone");
	for (const id of ["..", "a/b", "a?b", "", "%2e%2e", undefined, 1]) {
		expect(() => requestFor(endpoint, { monitor_id: id })).toThrow();
	}
	expect(requestFor(endpoint, { monitor_id: "mon_1-a" }).path).toBe(
		"/monitors/mon_1-a",
	);
});

test("refuses what isn’t in the catalogue", async () => {
	const { owner } = await setUp();
	for (const endpoint of ["GET /secrets", "constructor", "toString"]) {
		await expect(
			owner.action(api.labs.call, { endpoint, input: "{}" }),
		).rejects.toThrow("Labs doesn’t have that.");
	}
	expect(sent).not.toHaveBeenCalled();
});

test("says what Context.dev said, and never sends twice", async () => {
	const { owner } = await setUp();
	answer(
		{
			error_code: "INPUT_VALIDATION_ERROR",
			message: [{ code: "x", path: ["formats", "json"], message: "Required" }],
		},
		400,
	);
	const request = { endpoint: "POST /web/scrape", input: '{"url":"x"}' };
	expect(await owner.action(api.labs.call, request)).toEqual({
		ok: false,
		status: 400,
		code: "INPUT_VALIDATION_ERROR",
		message: "formats.json: Required",
	});
	answer({ error_code: "INTERNAL_ERROR", message: "Broken" }, 500);
	expect(await owner.action(api.labs.call, request)).toMatchObject({
		status: 500,
		message: "Broken",
	});
	expect(sent).toHaveBeenCalledTimes(2);
});

test("a file is sent as it is, and not kept", async () => {
	const { t, owner } = await setUp();
	answer({ markdown: "Hello" });
	const file = await t.run((ctx) => ctx.storage.store(new Blob(["Hello"])));
	await owner.action(api.labs.call, {
		endpoint: "POST /parse",
		input: '{"extension":"txt","ocr":true}',
		file,
	});
	const [url, init] = sent.mock.calls[0] ?? [];
	expect(String(url)).toContain("/parse?extension=txt&ocr=true");
	expect(await new Response(init?.body).text()).toBe("Hello");
	expect(await t.run((ctx) => ctx.storage.get(file))).toBeNull();
});

test("a result too large to return is kept for an hour", async () => {
	vi.useFakeTimers();
	const { t, owner } = await setUp();
	answer({ markdown: "x".repeat(5_000_001) });
	const crawl = () =>
		owner.action(api.labs.call, {
			endpoint: "POST /web/crawl",
			input: '{"url":"https://example.com"}',
		});
	const large = { ok: true, url: expect.any(String) };
	await owner.mutation(api.labRuns.setKept, { on: false });
	expect(await crawl()).toMatchObject(large);
	expect(await filesOf(t)).toHaveLength(1);
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	expect(await filesOf(t)).toHaveLength(0);
	// The one in their history does for both.
	await owner.mutation(api.labRuns.setKept, { on: true });
	expect(await crawl()).toMatchObject(large);
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	expect(await filesOf(t)).toHaveLength(1);
	vi.useRealTimers();
});

test("a request goes to the parts its endpoint has, and nowhere else", () => {
	const get = (name: string) => {
		const found = ENDPOINTS[name];
		if (!found) throw new Error(`No ${name}`);
		return found;
	};
	expect(
		split(get("GET /org/logs"), { path: "/brand", limit: 5 }),
	).toMatchObject({ path: "/org/logs", query: { path: "/brand", limit: 5 } });
	expect(
		split(get("GET /monitors/{monitor_id}"), { monitor_id: "mon_1" }),
	).toMatchObject({ path: "/monitors/mon_1", body: {} });
	for (const id of ["../org/logs", "a/b", "a?b=1", "", undefined, 3]) {
		expect(
			split(get("GET /monitors/{monitor_id}"), { monitor_id: id }),
		).toEqual({ wrong: "monitor_id" });
	}
});

const runs = async (who: Person, page?: string) =>
	(
		await who.query(api.labRuns.list, {
			...(page ? { page } : {}),
			paginationOpts: { numItems: 50, cursor: null },
		})
	).page;
const filesOf = (t: Awaited<ReturnType<typeof setUp>>["t"]) =>
	t.run((ctx) => ctx.db.system.query("_storage").collect());

test("an answer is in the history of whoever paid for it, and nobody else’s", async () => {
	const { t, customer, person } = await setUp();
	answer({ results: [{ url: "https://a.example" }] }, 200, 1);
	const result = await ask(customer, "POST /search", { query: "shorts" });
	const [run] = await runs(customer);
	expect(run).toMatchObject({ page: "search", about: "shorts", credits: 1 });
	expect(result).toMatchObject({ ok: true, runId: run?._id });
	if (!run) throw new Error("Nothing was kept");
	const other = await person({ pays: true });
	expect(await runs(other)).toEqual([]);
	await expect(
		other.query(api.labRuns.get, { runId: run._id }),
	).rejects.toThrow("isn’t here any more");
	await expect(
		other.mutation(api.labRuns.remove, { runId: run._id }),
	).rejects.toThrow("isn’t here any more");
	const [file] = await t.run((ctx) => ctx.db.query("labRuns").collect());
	const kept = await t.run(async (ctx) =>
		(await ctx.storage.get(file?.file ?? ("" as never)))?.text(),
	);
	expect(JSON.parse(kept ?? "")).toEqual(
		result.ok && JSON.parse(result.json ?? ""),
	);
});

test("keeps no failures, nothing of our account, and no secrets", async () => {
	const { owner, customer } = await setUp();
	answer({ data: [] });
	await ask(owner, "GET /org/logs", {});
	await ask(owner, "POST /web/scrape", {
		url: "https://a.example",
		zdr: "enabled",
	});
	await ask(customer, "POST /utility/prefetch", {
		type: "brand",
		domain: "a.example",
	});
	answer({ message: "Broken" }, 500);
	await ask(customer, "POST /web/scrape", { url: "https://a.example" });
	expect([...(await runs(owner)), ...(await runs(customer))]).toEqual([]);

	answer({ results: [] }, 200, 1);
	await ask(customer, "POST /web/scrape", {
		url: "https://a.example",
		sharedParams: {
			headers: { Cookie: "s3cret" },
			customProxy: { host: "h", password: "s3cret" },
			actions: [{ type: "perform", action: "Type s3cret and sign in" }],
			country: "my",
		},
	});
	const [run] = await runs(customer);
	const { input } = await customer.query(api.labRuns.get, {
		runId: run?._id ?? "",
	});
	expect(JSON.parse(input)).toEqual({
		url: "https://a.example",
		sharedParams: { country: "my" },
	});
});

test("more of an answer joins what is already there", async () => {
	const { t, customer } = await setUp();
	answer({ results: [1, 2], next_cursor: "c" }, 200, 1);
	const first = await ask(customer, "POST /news/search", { limit: 2 });
	if (!first.ok || !first.runId) throw new Error("Nothing was kept");
	answer({ results: [3] }, 200, 1);
	await customer.action(api.labs.call, {
		endpoint: "POST /news/search",
		input: '{"limit":2,"cursor":"c"}',
		adds: first.runId,
	});
	expect(await runs(customer)).toMatchObject([{ credits: 2 }]);
	const files = await filesOf(t);
	expect(files).toHaveLength(1);
	const text = await t.run(async (ctx) =>
		files[0] ? (await ctx.storage.get(files[0]._id))?.text() : "",
	);
	expect(JSON.parse(text ?? "").results).toEqual([1, 2, 3]);
});

test("history can be off, and then nothing is kept", async () => {
	const { t, customer } = await setUp();
	await customer.mutation(api.labRuns.setKept, { on: false });
	answer({ results: [] }, 200, 1);
	const result = await ask(customer, "POST /search", { query: "a" });
	expect(result).not.toHaveProperty("runId");
	expect(await runs(customer)).toEqual([]);
	expect(await filesOf(t)).toEqual([]);
});

test("a ready-made page keeps its own name, and a made-up one doesn’t", async () => {
	const { customer } = await setUp();
	answer({ parsed: { requested: true } }, 200, 1);
	const call = (page: string) =>
		customer.action(api.labs.call, {
			endpoint: "POST /web/scrape",
			input: '{"url":"https://a.example"}',
			page,
		});
	await call("tiktok");
	await call("search");
	expect((await runs(customer)).map(({ page }) => page)).toEqual([
		"scrape",
		"tiktok",
	]);
	expect(await runs(customer, "tiktok")).toHaveLength(1);
});

test("removing can be undone, clearing can’t, and answers go after a month", async () => {
	const { t, customer } = await setUp();
	answer({ results: [] }, 200, 1);
	const ids = [];
	for (const query of ["a", "b", "c"]) {
		const result = await ask(customer, "POST /search", { query });
		if (!result.ok || !result.runId) throw new Error("Nothing was kept");
		ids.push(result.runId);
	}
	const [runId] = ids;
	if (!runId) throw new Error("No runs");
	await customer.mutation(api.labRuns.remove, { runId });
	expect(await runs(customer)).toHaveLength(2);
	await customer.mutation(api.labRuns.restore, { runId });
	expect(await runs(customer)).toHaveLength(3);
	await customer.mutation(api.labRuns.remove, { runId });

	const DAY = 86_400_000;
	const start = Date.now();
	vi.useFakeTimers({ now: start + 2 * DAY, toFake: ["Date"] });
	await t.mutation(internal.labs.sweep, {});
	expect(await filesOf(t)).toHaveLength(3);
	await t.mutation(internal.labRuns.expire, {});
	expect(await filesOf(t)).toHaveLength(2);
	vi.setSystemTime(start + 31 * DAY);
	await t.mutation(internal.labRuns.expire, {});
	expect(await filesOf(t)).toHaveLength(0);
	await ask(customer, "POST /search", { query: "d" });
	await customer.mutation(api.labRuns.clear, {});
	expect(await runs(customer)).toEqual([]);
	expect(await filesOf(t)).toEqual([]);
	vi.useRealTimers();
});

test("an answer that arrives after the account is gone isn’t kept", async () => {
	const { t, customer } = await setUp();
	const user = await customer.query(api.users.current, {});
	if (!user) throw new Error("No user");
	const file = await t.run((ctx) => ctx.storage.store(new Blob(["{}"])));
	await t.run((ctx) => ctx.db.delete("users", user._id));
	const kept = await t.mutation(internal.labRuns.add, {
		userId: user._id,
		page: "search",
		about: "a",
		input: "{}",
		file,
		ms: 1,
	});
	expect(kept).toBeNull();
	expect(await filesOf(t)).toEqual([]);
});

test("deleting an account deletes its answers from Labs", async () => {
	const { t, customer } = await setUp();
	answer({ results: [] }, 200, 1);
	await ask(customer, "POST /search", { query: "a" });
	const user = await customer.query(api.users.current, {});
	if (!user) throw new Error("No user");
	vi.useFakeTimers();
	await t.mutation(internal.account.forgetData, { userId: user._id });
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	vi.useRealTimers();
	expect(await t.run((ctx) => ctx.db.query("labRuns").collect())).toEqual([]);
	expect(await filesOf(t)).toEqual([]);
});
