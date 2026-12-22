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
vi.mock("../convex/work", () => {
	const pool = { enqueueAction: async () => {} };
	return { work: pool, background: pool };
});

const modules = import.meta.glob([
	"../convex/**/*.ts",
	"../convex/_generated/*.js",
]);

beforeEach(() => {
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

test("remembers the text the last check read, whatever is written after", async () => {
	const { person, start, spot } = await setUp();
	const ann = await person("ann", "active");
	const claims = lines(2);
	const body = draftOf(claims);
	const scriptId = await start(ann, body);
	const read = () => ann.as.query(api.scripts.checkedText, { scriptId });
	expect(await read()).toBe(body);
	await spot(scriptId, claims);
	expect(
		await ann.as.mutation(api.scripts.save, {
			scriptId,
			body: "Something else.",
			from: 0,
			replacing: "fix",
		}),
	).toMatchObject({ saved: true });
	expect(await read()).toBe(body);

	const bob = await person("bob", "active");
	await expect(
		bob.as.query(api.scripts.checkedText, { scriptId }),
	).rejects.toThrow();
});
