import rateLimiter from "@convex-dev/rate-limiter/test";
import stripeComponent from "@convex-dev/stripe/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, components, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { sendEmail } from "../convex/lib/email";
import { fixesOf, problemOf } from "../convex/lib/fixes";
import {
	CLAIM_DAYS,
	CLAIMS,
	CLAIMS_AT_ONCE,
	FREE_CLAIMS,
} from "../convex/lib/plan";
import { canAge } from "../convex/lib/verdict";
import { checked } from "../convex/lib/views";
import { goneEmail } from "../convex/notices";
import schema from "../convex/schema";

// A draft from the first press to the finished text, with the model and the web
// left out: what a check stores, who may start one and what is told to whom.

vi.mock("@convex-dev/auth/server", async (original) => ({
	...(await original<typeof import("@convex-dev/auth/server")>()),
	getAuthUserId: async (ctx: {
		auth: { getUserIdentity(): Promise<{ subject: string } | null> };
	}) => (await ctx.auth.getUserIdentity())?.subject ?? null,
}));
const { later } = vi.hoisted(() => ({ later: [] as unknown[] }));
vi.mock("../convex/work", () => ({
	work: { enqueueAction: async () => {} },
	background: {
		enqueueAction: async (_ctx: unknown, _action: unknown, args: unknown) => {
			later.push(args);
		},
	},
}));

const modules = import.meta.glob([
	"../convex/**/*.ts",
	"../convex/_generated/*.js",
]);

beforeEach(() => {
	later.length = 0;
	vi.useFakeTimers();
	vi.setSystemTime(new Date("2027-01-05T00:00:00Z"));
	vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
	vi.useRealTimers();
});

async function setUp() {
	const t = convexTest(schema, modules);
	stripeComponent.register(t);
	rateLimiter.register(t);
	const person = async (name: string, status?: string) => {
		const userId = await t.run((ctx) =>
			ctx.db.insert("users", { name, email: `${name}@example.com` }),
		);
		if (status) {
			await t.mutation((ctx) =>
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
		}
		return { userId, as: t.withIdentity({ subject: userId }) };
	};
	type Person = Awaited<ReturnType<typeof person>>;
	const start = async (who: Person, body: string) => {
		const scriptId = await who.as.mutation(api.scripts.create, { body });
		await who.as.mutation(api.checks.start, { scriptId, body, from: 0 });
		return scriptId;
	};
	const spot = async (
		scriptId: Id<"scripts">,
		claims: { text: string; cited?: string[]; quotations?: string[] }[],
	) => {
		const run = await t.run(
			async (ctx) => (await ctx.db.get("scripts", scriptId))?.check?.run ?? 0,
		);
		await t.mutation(internal.checks.spotted, {
			scriptId,
			run,
			claims: claims.map((claim) => ({ queries: ["q"], ...claim })),
		});
	};
	return { t, person, start, spot };
}

const page = (url: string, text: string) => ({
	url,
	text,
	blocks: [{ kind: "paragraph" as const, start: 0, end: text.length }],
	publisher: new URL(url).hostname,
	retrievedAt: Date.now(),
});
const at = (text: string, words: string) => {
	const start = text.indexOf(words);
	if (start < 0) throw new Error(`Not on the page: ${words}`);
	return { start, end: start + words.length };
};
const lines = (count: number) =>
	Array.from({ length: count }, (_, n) => ({
		text: `Fact number ${n} is true.`,
	}));
const draftOf = (claims: { text: string }[]) =>
	claims.map((claim) => claim.text).join("\n");

test("one press covers so many claims, says so, and the next goes on", async () => {
	const { t, person, start, spot } = await setUp();
	const ann = await person("ann", "active");
	const claims = lines(CLAIMS_AT_ONCE + 3);
	const body = draftOf(claims);
	const scriptId = await start(ann, body);
	await spot(scriptId, claims);
	const first = await ann.as.query(api.scripts.get, { scriptId });
	expect(first.check).toMatchObject({ state: "spotted", left: 3 });
	expect(first.check?.skipped).toBeUndefined();

	for (const { _id } of await ann.as.query(api.scripts.claims, {
		scriptId,
	})) {
		await t.mutation(internal.checks.judged, {
			claimId: _id,
			verdict: "no_source",
			reason: "",
			findings: [],
			wordings: [],
			links: [],
		});
	}
	await ann.as.mutation(api.checks.start, {
		scriptId,
		body,
		from: first.revision,
	});
	await spot(scriptId, claims);
	const second = await ann.as.query(api.scripts.get, { scriptId });
	expect(second.check?.left).toBeUndefined();
	expect(await ann.as.query(api.scripts.claims, { scriptId })).toHaveLength(
		claims.length,
	);
});

test("one free check, for one draft, also after deleting the account", async () => {
	const { t, person, start, spot } = await setUp();
	const bob = await person("bob");
	const access = () => bob.as.query(api.billing.access, {});
	expect((await access()).free).toEqual({ scriptId: null, left: FREE_CLAIMS });

	const claims = lines(FREE_CLAIMS + 2);
	const scriptId = await start(bob, draftOf(claims));
	await spot(scriptId, claims);
	const script = await bob.as.query(api.scripts.get, { scriptId });
	expect(script.check?.skipped).toBe(2);
	expect((await access()).free).toEqual({ scriptId, left: 0 });
	await expect(start(bob, "Another draft.")).rejects.toThrow(
		/free check is used/,
	);
	await expect(
		bob.as.mutation(api.sources.save, { url: "https://a.com" }),
	).rejects.toThrow(/Subscribe/);

	await t.run((ctx) => ctx.db.delete("users", bob.userId));
	const again = await person("bob");
	await expect(start(again, "Me again.")).rejects.toThrow();
});

test("a subscription that ended doesn't get a free check", async () => {
	const { person, start } = await setUp();
	const cat = await person("cat", "canceled");
	await expect(start(cat, "A draft.")).rejects.toThrow(/Subscribe/);
});

const LINE =
	"Ann Lee said “sales grew forty percent last year” ([Post](https://bad.com/post)).";
const REPORT =
	"In the report, Ann Lee said sales grew nearly forty percent last year in all.";

async function judgedLine() {
	const all = await setUp();
	const dan = await all.person("dan", "active");
	const scriptId = await all.start(dan, `Intro.\n${LINE}`);
	const said = "sales grew forty percent last year";
	await all.spot(scriptId, [
		{ text: LINE, cited: ["https://bad.com/post"], quotations: [said] },
	]);
	const claim = async () => {
		const [one] = await dan.as.query(api.scripts.claims, { scriptId });
		if (!one) throw new Error("no claim");
		return one;
	};
	const claimId = (await claim())._id;
	const words = "sales grew nearly forty percent last year";
	const report = page("https://good.com/report", REPORT);
	await all.t.mutation(internal.checks.judged, {
		claimId,
		verdict: "supported",
		reason: "Yes.",
		findings: [{ page: report, ...at(REPORT, words), role: "supports" }],
		wordings: [{ page: report, ...at(REPORT, words), said, match: "differs" }],
		links: [{ url: "https://bad.com/post", says: "silent" }],
	});
	return { ...all, dan, scriptId, claim, claimId };
}

test("a wrong quotation and an empty link are found and fixed in one press", async () => {
	const { t, dan, scriptId, claim, spot } = await judgedLine();
	const found = checked(await claim());
	expect(problemOf(found)).toBe("misquoted");
	const [both] = fixesOf(found);
	expect(both).toBe(
		"Ann Lee said “sales grew nearly forty percent last year” ([Post](https://good.com/report)).",
	);

	// The next check knows the fixed line, so it isn't judged again.
	const body = `Intro.\n${both}`;
	const { revision } = await dan.as.query(api.scripts.get, { scriptId });
	await dan.as.mutation(api.checks.start, { scriptId, body, from: revision });
	await spot(scriptId, [{ text: both ?? "" }]);
	const claims = await dan.as.query(api.scripts.claims, { scriptId });
	expect(claims.map((one) => one.text)).toEqual([LINE]);

	await dan.as.mutation(api.scripts.finish, { scriptId });
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	const library = await dan.as.query(api.sources.list, {
		paginationOpts: { numItems: 10, cursor: null },
	});
	expect(library.page.map((source) => source.url)).toEqual([
		"https://good.com/report",
	]);
	const shelved = await t.run((ctx) => ctx.db.query("snapshots").collect());
	expect(shelved.map((snapshot) => snapshot.library)).toEqual([true]);
});

test("a verdict falls when its evidence can't be stored", async () => {
	const { t, person, start, spot } = await setUp();
	const eve = await person("eve", "active");
	const fay = await person("fay", "active");
	const { sourceId } = await fay.as.mutation(api.sources.saveFile, {
		name: "private.pdf",
		text: "Fay's secret is 42.",
	});
	const { snapshotId } = await fay.as.query(api.sources.get, { sourceId });
	if (!snapshotId) throw new Error("no copy");
	const scriptId = await start(eve, "The secret is 42.");
	await spot(scriptId, [{ text: "The secret is 42." }]);
	const [claim] = await eve.as.query(api.scripts.claims, { scriptId });
	if (!claim) throw new Error("no claim");
	await t.mutation(internal.checks.judged, {
		claimId: claim._id,
		verdict: "supported",
		reason: "",
		findings: [{ page: snapshotId, start: 0, end: 10, role: "supports" }],
		wordings: [],
		links: [],
	});
	const [after] = await eve.as.query(api.scripts.claims, { scriptId });
	expect(after).toMatchObject({ verdict: "no_source", evidence: [] });
});

test("a check looks in the writer's own files, and only theirs", async () => {
	const { t, person, start, spot } = await setUp();
	const gil = await person("gil", "active");
	const other = await person("hal", "active");
	const text =
		"Survey results\nOur customers saved eleven hours a week on invoices in 2026.";
	await gil.as.mutation(api.sources.saveFile, {
		name: "Survey 2026.pdf",
		text,
	});
	await other.as.mutation(api.sources.saveFile, { name: "Theirs.pdf", text });
	const said = "Our customers saved eleven hours a week on invoices.";
	const scriptId = await start(gil, said);
	await spot(scriptId, [{ text: said }]);
	const [claim] = await gil.as.query(api.scripts.claims, { scriptId });
	if (!claim) throw new Error("no claim");
	const job = await t.query(internal.checks.claimToJudge, {
		claimId: claim._id,
	});
	expect(job?.own.map((page) => [page.publisher, page.own])).toEqual([
		["Survey 2026", true],
	]);
});

test("claims that come in one by one keep to what one press covers", async () => {
	const { t, person, start } = await setUp();
	const ann = await person("ann", "active");
	const claims = lines(CLAIMS_AT_ONCE + 3).map((one) => ({
		...one,
		queries: ["q"],
	}));
	const scriptId = await start(ann, draftOf(claims));
	const all = { scriptId, run: 1, claims };
	await t.mutation(internal.checks.found, {
		...all,
		claims: claims.slice(0, 5),
	});
	await t.mutation(internal.checks.found, all);
	await t.mutation(internal.checks.found, all);
	await t.mutation(internal.checks.spotted, all);
	expect(await ann.as.query(api.scripts.claims, { scriptId })).toHaveLength(
		CLAIMS_AT_ONCE,
	);
	const script = await ann.as.query(api.scripts.get, { scriptId });
	expect(script.check).toMatchObject({ state: "spotted", left: 3 });
});

test("giving a source asks again", async () => {
	const { t, dan, claim, claimId } = await judgedLine();
	await dan.as.mutation(api.checks.give, {
		claimId,
		source: { url: "https://good.com/other" },
	});
	expect(await claim()).toMatchObject({ status: "waiting", evidence: [] });
	const job = await t.query(internal.checks.claimToJudge, { claimId });
	expect(job?.claim.given).toEqual(["https://good.com/other"]);

	// Not something to stand behind until there is a verdict.
	await dan.as.mutation(api.checks.keep, { claimId, kept: true });
	expect((await claim()).kept).toBeUndefined();
});

test("a source given for a half-fixed line is judged with that line", async () => {
	const { dan, claim, claimId } = await judgedLine();
	const line = LINE.replace("grew forty", "grew nearly forty");
	expect(fixesOf(checked(await claim()))).toContain(line);
	await dan.as.mutation(api.checks.give, {
		claimId,
		line,
		source: { url: "https://good.com/other" },
	});
	expect(await claim()).toMatchObject({
		status: "waiting",
		text: line,
		plain: "Ann Lee said “sales grew nearly forty percent last year” (Post).",
		links: [{ url: "https://bad.com/post" }],
		quotations: [{ said: "sales grew nearly forty percent last year" }],
	});
});

test("only a fix of ours can change the line that is judged", async () => {
	const { dan, claim, claimId } = await judgedLine();
	await dan.as.mutation(api.checks.give, {
		claimId,
		line: "Something else entirely.",
		source: { url: "https://good.com/other" },
	});
	expect((await claim()).text).toBe(LINE);
});

test("says which given page couldn't be opened, until another is given", async () => {
	const { t, dan, claim, claimId } = await judgedLine();
	const give = (url: string) =>
		dan.as.mutation(api.checks.give, { claimId, source: { url } });
	await give("https://closed.com/a");
	await t.mutation(internal.checks.judged, {
		claimId,
		verdict: "no_source",
		reason: "",
		findings: [],
		wordings: [],
		links: [],
		unopened: ["https://closed.com/a"],
	});
	expect((await claim()).unopened).toEqual(["https://closed.com/a"]);
	await give("https://good.com/other");
	expect((await claim()).unopened).toBeUndefined();
});

test("a page taken out of the Library stays out when a draft is finished", async () => {
	const { t, dan, scriptId, claim } = await judgedLine();
	const [quote] = (await claim()).evidence;
	if (!quote) throw new Error("no quote");
	const { sourceId } = quote;
	await dan.as.mutation(api.sources.remove, { sourceId });
	await dan.as.mutation(api.scripts.finish, { scriptId });
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	const source = await t.run((ctx) => ctx.db.get("sources", sourceId));
	expect(source?.deletedAt).toBeDefined();
	expect(source?.savedAt).toBeUndefined();
});

function emailIsSetUp() {
	vi.stubEnv("CLOUDFLARE_EMAIL_TOKEN", "test");
	vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "account");
}

test("the owner hears about a problem again, a day later, and after a failed email", async () => {
	emailIsSetUp();
	let works = false;
	const sent: string[] = [];
	vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
		if (works) sent.push(JSON.parse(init.body).text);
		return new Response("{}", { status: works ? 200 : 500 });
	});
	const { t, person } = await setUp();
	const { userId } = await person("own");
	await t.mutation(internal.users.setOwner, { userId, owner: true });
	const breaks = () =>
		t.mutation(internal.problems.add, { kind: "page", detail: "Broke" });
	const hours = async (count: number) => {
		vi.setSystemTime(Date.now() + count * 3_600_000);
		await t.mutation(internal.problems.sweep, {});
		await t.finishAllScheduledFunctions(vi.runAllTimers);
	};
	await breaks();
	await hours(1);
	expect(sent).toEqual([]);
	works = true;
	await hours(3);
	expect(sent).toEqual(["page (1): Broke"]);
	await hours(1);
	await breaks();
	await hours(5);
	expect(sent).toHaveLength(1);
	await hours(20);
	expect(sent).toEqual(["page (1): Broke", "page (2): Broke"]);
	await hours(48);
	expect(sent).toHaveLength(2);
});

test("tells someone once when a quote in a draft leaves its page", async () => {
	emailIsSetUp();
	const sent: { to: string; text: string }[] = [];
	vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
		sent.push(JSON.parse(init.body));
		return new Response("{}");
	});
	const { t, dan, scriptId, claim } = await judgedLine();
	await dan.as.mutation(api.scripts.finish, { scriptId });
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	const [quote] = (await claim()).evidence;
	if (!quote) throw new Error("no quote");
	const { url: _, ...gone } = page("https://good.com/report", "Rewritten.");
	await t.mutation(internal.recheck.compare, {
		sourceId: quote.sourceId,
		page: gone,
	});
	await t.mutation(internal.notices.sweep, {});
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	await t.mutation(internal.notices.sweep, {});
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	expect(sent).toHaveLength(1);
	expect(sent[0]?.to).toBe("dan@example.com");
	expect(sent[0]?.text).toContain("Used in: Intro.");
});

test("someone who can't be emailed is not tried again", async () => {
	emailIsSetUp();
	const refuse = (code: number) =>
		vi.stubGlobal("fetch", async () =>
			Response.json({ errors: [{ code }] }, { status: 400 }),
		);
	const email = { to: "a@example.com", subject: "Hi", text: "Hi" };
	refuse(10205);
	await sendEmail(email);
	refuse(10001);
	await expect(sendEmail(email)).rejects.toThrow("400 (10001)");
});

test("says what is gone in words", () => {
	const quote = {
		words: "It grew.",
		publisher: "Acme",
		sourceId: "s1",
		drafts: [],
	};
	expect(goneEmail([quote], "https://x.test").subject).toBe(
		"Acme no longer says what you quoted",
	);
	expect(goneEmail([quote, quote], "https://x.test").subject).toBe(
		"2 pages no longer say what you quoted",
	);
});

test("the same problem is one row, without addresses", async () => {
	const { t, person } = await setUp();
	const owner = await person("own");
	await t.mutation(internal.users.setOwner, {
		userId: owner.userId,
		owner: true,
	});
	for (const id of ["a", "b"]) {
		await t.mutation(internal.problems.add, {
			kind: "page",
			detail: `Couldn't read https://a.com/${id}`,
		});
	}
	const problems = await owner.as.query(api.problems.list, {});
	expect(problems).toMatchObject([
		{ count: 2, detail: "Couldn't read (address)" },
	]);
	const visitor = await person("vis");
	await expect(visitor.as.query(api.problems.list, {})).rejects.toThrow();
});

test("the tour is over for good once it was closed, and only for that person", async () => {
	const { person } = await setUp();
	const ann = await person("ann");
	const bob = await person("bob");
	expect((await ann.as.query(api.users.current))?.toured).toBeUndefined();
	await ann.as.mutation(api.users.endTour);
	await ann.as.mutation(api.users.endTour);
	expect((await ann.as.query(api.users.current))?.toured).toBe(true);
	expect((await bob.as.query(api.users.current))?.toured).toBeUndefined();
});

test("the list of drafts says how far each one is", async () => {
	const { person, start } = await setUp();
	const ann = await person("ann");
	const stage = async () => {
		const [draft] = await ann.as.query(api.scripts.list);
		return (
			draft && {
				checked: draft.checked,
				check: draft.check,
				finished: draft.finished,
			}
		);
	};
	await ann.as.mutation(api.scripts.create, { body: "Fact." });
	expect(await stage()).toEqual({
		checked: false,
		check: null,
		finished: false,
	});
	const scriptId = await start(ann, "Another fact.");
	expect(await stage()).toEqual({
		checked: true,
		check: "spotting",
		finished: false,
	});
	await ann.as.mutation(api.scripts.finish, { scriptId });
	expect(await stage()).toEqual({
		checked: true,
		check: "spotting",
		finished: true,
	});
});

test("a subscriber sees what is left, and when it starts again", async () => {
	const { person, start, spot } = await setUp();
	const ann = await person("ann", "active");
	const left = async () =>
		(await ann.as.query(api.billing.access)).claims ?? null;
	expect(await left()).toEqual({ left: CLAIMS, fullAt: null });

	const claims = lines(3);
	const scriptId = await start(ann, draftOf(claims));
	await spot(scriptId, claims);
	const used = await left();
	expect(used?.left).toBe(CLAIMS - 3);
	expect(used?.fullAt).toBeGreaterThan(Date.now());
	expect(used?.fullAt).toBeLessThanOrEqual(Date.now() + CLAIM_DAYS * 864e5);

	vi.setSystemTime(used?.fullAt ?? 0);
	expect(await left()).toEqual({ left: CLAIMS, fullAt: null });

	const bob = await person("bob");
	const access = await bob.as.query(api.billing.access);
	expect(access.claims).toBeNull();
	expect(access.free?.left).toBe(FREE_CLAIMS);
});

test("sites are trusted, blocked or neither, and reach the check", async () => {
	const { t, person, start, spot } = await setUp();
	const ivy = await person("ivy", "active");
	const set = (site: string, as: "trusted" | "blocked" | null) =>
		ivy.as.mutation(api.users.setSite, { site, as });
	await set(" https://www.WHO.int/news?id=1 ", "trusted");
	await set("spam.com", "trusted");
	await set("spam.com", "blocked");
	await set("gone.com", "blocked");
	await set("gone.com", null);
	// The search refuses these, which would stop every check.
	for (const site of ["not a site", "a..com", "foo_bar.com", "who.int."]) {
		await expect(set(site, "blocked")).rejects.toThrow(/address/);
	}
	await set("пример.рф", "trusted");
	await set("пример.рф", null);
	const scriptId = await start(ivy, "It has 5 users.");
	await spot(scriptId, [{ text: "It has 5 users." }]);
	const [claim] = await ivy.as.query(api.scripts.claims, { scriptId });
	if (!claim) throw new Error("no claim");
	const job = await t.query(internal.checks.claimToJudge, {
		claimId: claim._id,
	});
	expect(job?.sites).toEqual({ trusted: ["who.int"], blocked: ["spam.com"] });

	await t.run((ctx) =>
		ctx.db.patch("users", ivy.userId, {
			blocked: Array.from({ length: 100 }, (_, n) => `s${n}.com`),
		}),
	);
	await expect(set("more.com", "blocked")).rejects.toThrow(/100/);
});

const dated = (url: string, text: string, value: string) => ({
	...page(url, text),
	date: { value, kind: "published" as const, from: "page" as const },
});

test("a doubt waits for the writer, whose yes keeps the source", async () => {
	const { t, person, start, spot } = await setUp();
	const jan = await person("jan", "active");
	const line = "The app has 5 million users.";
	const scriptId = await start(jan, line);
	await spot(scriptId, [{ text: line }]);
	const claim = async () => {
		const [one] = await jan.as.query(api.scripts.claims, { scriptId });
		if (!one) throw new Error("no claim");
		return one;
	};
	const claimId = (await claim())._id;
	const judged = (url: string, published: string, unsure?: boolean) =>
		t.mutation(internal.checks.judged, {
			claimId,
			verdict: "supported",
			reason: "Yes.",
			...(unsure ? { unsure } : {}),
			findings: [
				{
					page: dated(url, line, published),
					start: 0,
					end: line.length,
					role: "supports",
				},
			],
			wordings: [],
			links: [],
		});
	const again = () =>
		jan.as.mutation(api.checks.give, {
			claimId,
			source: { url: "https://a.com/old" },
		});

	await judged("https://a.com/recent", "2026-12-20", true);
	expect(problemOf(checked(await claim()))).toBe("unsure");
	// Its source is two weeks old.
	expect(later).toEqual([]);

	await again();
	expect((await claim()).unsure).toBeUndefined();
	await judged("https://a.com/old", "2025-02-01");
	expect(problemOf(checked(await claim()))).toBeNull();
	expect(later).toEqual([{ claimId }]);
	const job = await t.query(internal.newer.claimToLookAt, { claimId });
	expect(job?.since).toBe("2025-02-01");

	const text = "It now has 7 million users.";
	const found = (of = line, since = "2025-02-01") =>
		t.mutation(internal.newer.found, {
			claimId,
			text: of,
			since,
			page: dated("https://b.com/new", text, "2026-06-01"),
			start: 0,
			end: text.length,
		});
	await found("Another line.");
	// Its source was another one when this lookup started.
	await found(line, "2024-01-01");
	expect((await claim()).newer).toBeUndefined();
	await found();
	const now = await claim();
	expect(problemOf(checked(now))).toBe("newer");
	expect(now.newer?.cite.text).toBe(text);
	// It isn't what the line rests on.
	expect(now.evidence.map((one) => one.cite.url)).toEqual([
		"https://a.com/old",
	]);

	const answer = (kept: boolean, doubt?: "newer") =>
		jan.as.mutation(api.checks.keep, {
			claimId,
			kept,
			...(doubt ? { doubt } : {}),
		});
	await answer(true, "newer");
	expect(problemOf(checked(await claim()))).toBeNull();
	await answer(false);
	expect(problemOf(checked(await claim()))).toBe("newer");
	await answer(true, "newer");
	expect((await claim()).kept).toBeUndefined();
	await jan.as.mutation(api.scripts.finish, { scriptId });
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	const library = await jan.as.query(api.sources.list, {
		paginationOpts: { numItems: 10, cursor: null },
	});
	expect(library.page.map((source) => source.url)).toContain(
		"https://a.com/old",
	);
	expect(library.page.map((source) => source.url)).not.toContain(
		"https://b.com/new",
	);

	await again();
	expect((await claim()).newer).toBeUndefined();
	// Too late: the line is being checked again.
	await found();
	expect((await claim()).newer).toBeUndefined();
});

test("a line that has a year, or no figure, can't go out of date", () => {
	expect(canAge("The app has 5 million users.")).toBe(true);
	expect(canAge("In 2024 the app had 5 million users.")).toBe(false);
	expect(canAge("The app is the largest.")).toBe(false);
});

test("a saved page of a blocked site isn't used, a pasted one is", async () => {
	const { t, person, start, spot } = await setUp();
	const kim = await person("kim", "active");
	const said = "Our customers saved eleven hours a week on invoices.";
	await t.run(async (ctx) => {
		for (const [url, origin] of [
			["https://www.spam.com/a", "web"],
			["https://spam.com/b", "pasted"],
			["https://good.com/c", "web"],
		] as const) {
			const sourceId = await ctx.db.insert("sources", {
				userId: kim.userId,
				url,
				origin,
				status: "ready",
				publisher: url,
			});
			await ctx.db.insert("snapshots", {
				userId: kim.userId,
				sourceId,
				text: said,
				blocks: [{ kind: "paragraph", start: 0, end: said.length }],
				retrievedAt: 0,
				library: true,
			});
		}
	});
	await kim.as.mutation(api.users.setSite, { site: "spam.com", as: "blocked" });
	const scriptId = await start(kim, said);
	await spot(scriptId, [{ text: said }]);
	const [claim] = await kim.as.query(api.scripts.claims, { scriptId });
	if (!claim) throw new Error("no claim");
	const job = await t.query(internal.checks.claimToJudge, {
		claimId: claim._id,
	});
	expect(job?.own.map((page) => page.url).sort()).toEqual([
		"https://good.com/c",
		"https://spam.com/b",
	]);
});
