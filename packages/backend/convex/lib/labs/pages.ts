import { MADE } from "./made";
import type { JsonObject, Shape } from "./spec";

// The screens in Labs: one per Context.dev endpoint, in our words. What each one
// takes and costs comes from endpoints.gen.ts. The ones in made.ts share an
// endpoint and ask for one thing only.

/** Goes on from a result to another page, with what the result already says. */
export type Next = {
	to: string;
	label: string;
	/** Inputs of the other page, and the field of the result each one is in. */
	take: Record<string, string>;
	/** Inputs that are always the same. */
	also?: Record<string, string>;
};

export type LabPage = {
	slug: string;
	endpoint: string;
	title: string;
	about: string;
	/** Optional inputs worth seeing at once. Required ones always are. */
	lead?: string[];
	/** What the form starts with. A link from a result adds to it. */
	start?: JsonObject;
	/** Requests to try, offered until there is a result. */
	tries?: { label: string; input: JsonObject }[];
	/** The page its ID comes from. Labs leaves these out of its list. */
	from?: string;
	/** Where to make one of the things this page lists. */
	make?: { to: string; label: string };
	/** Makes a table of the results, with these fields: `target.url`. */
	columns?: string[];
	/** Asked before it runs, because it can't be taken back or reaches further. */
	confirm?: string;
	/** For the result as a whole. */
	next?: Next[];
	/** For each thing in a list of results. */
	each?: Next[];
	/** Asks for this in place of everything the endpoint takes. */
	form?: Shape;
	/** What it costs, when that is less than the endpoint can. */
	cost?: string;
	/** What can go in the Library: the page asked for, what was found, or the file. */
	saves?: "page" | "found" | "file";
};

const readPage: Next = { to: "scrape", label: "Read it", take: { url: "url" } };
const seeBrand: Next = {
	to: "brand",
	label: "See the brand",
	take: { domain: "domain" },
	also: { type: "by_domain" },
};

const monitorLinks = (id: string): Next[] => [
	{ to: "monitor", label: "Open", take: { monitor_id: id } },
	{ to: "monitor-changes", label: "Changes", take: { monitor_id: id } },
	{ to: "monitor-runs", label: "Runs", take: { monitor_id: id } },
	{ to: "monitor-run-now", label: "Run now", take: { monitor_id: id } },
	{ to: "monitor-edit", label: "Edit", take: { monitor_id: id } },
	{ to: "monitor-delete", label: "Delete", take: { monitor_id: id } },
];
const runLinks: Next[] = [
	{
		to: "monitor-run",
		label: "Open",
		take: { monitor_id: "monitor_id", run_id: "id" },
	},
	{ to: "change", label: "What changed", take: { change_id: "change_id" } },
	{ to: "monitor", label: "Monitor", take: { monitor_id: "monitor_id" } },
];
const changeLinks: Next[] = [
	{ to: "change", label: "Open", take: { change_id: "id" } },
	{ to: "monitor", label: "Monitor", take: { monitor_id: "monitor_id" } },
];
const batchLinks: Next[] = [
	{ to: "batch", label: "Progress", take: { batch_id: "id" } },
	{ to: "batch-results", label: "Results", take: { batch_id: "id" } },
	{ to: "batch-cancel", label: "Cancel", take: { batch_id: "id" } },
	{ to: "batch-delete", label: "Delete", take: { batch_id: "id" } },
];
const deliveryLinks: Next[] = [
	{ to: "delivery", label: "Open", take: { delivery_id: "id" } },
	{ to: "delivery-attempts", label: "Attempts", take: { delivery_id: "id" } },
	{ to: "delivery-retry", label: "Send again", take: { delivery_id: "id" } },
];
const policyLinks: Next[] = [
	{ to: "policy", label: "Open", take: { policy_id: "id" } },
	{ to: "policy-edit", label: "Edit", take: { policy_id: "id" } },
	{ to: "policy-delete", label: "Delete", take: { policy_id: "id" } },
];

const POLICY_REACH =
	"A policy for the organization or for our API key also decides which pages Better Context can read for everyone who uses it.";

export type Group = {
	title: string;
	pages: LabPage[];
	/** About our Context.dev account, not something to look up. */
	ours?: true;
};

export const GROUPS: Group[] = [
	{
		title: "Read pages and files",
		pages: [
			{
				slug: "scrape",
				tries: [
					{
						label: "A pricing page, with a screenshot",
						input: {
							url: "https://stripe.com/pricing",
							formats: { markdown: true, screenshot: true },
						},
					},
					{
						label: "Only the facts you describe",
						input: {
							url: "https://stripe.com/pricing",
							formats: { json: true },
							jsonParams: {
								schema: {
									type: "object",
									properties: { card_fee: { type: "string" } },
								},
							},
						},
					},
				],
				endpoint: "POST /web/scrape",
				title: "Scrape a page",
				about:
					"Text, HTML, a screenshot, images, products, or fields you describe.",
				lead: ["formats"],
				start: { formats: { markdown: true } },
				saves: "page",
			},
			{
				slug: "crawl",
				tries: [
					{
						label: "Five pages of some docs",
						input: { url: "https://docs.context.dev", maxPages: 5 },
					},
				],
				endpoint: "POST /web/crawl",
				title: "Crawl a site",
				about: "Follows links from one page and returns the text of each.",
				start: { maxPages: 10 },
				lead: ["maxPages", "maxDepth", "urlRegex"],
				saves: "found",
			},
			{
				slug: "map",
				tries: [
					{
						label: "Pages about pricing",
						input: { domain: "stripe.com", search: "pricing", maxLinks: 20 },
					},
				],
				endpoint: "GET /web/urls",
				title: "Map a site",
				about: "Lists the addresses on a site, or only those about a topic.",
				lead: ["search", "maxLinks"],
				each: [readPage],
				saves: "found",
			},
			{
				slug: "parse",
				endpoint: "POST /parse",
				title: "Read a file",
				about:
					"Turns a PDF, Word, Excel or PowerPoint file or a picture into text.",
				lead: ["ocr", "describeFigures"],
				saves: "file",
			},
		],
	},
	{ title: "Videos, posts and reviews", pages: MADE },
	{
		title: "Search and answers",
		pages: [
			{
				slug: "search",
				tries: [
					{ label: "The web", input: { query: "vector databases", limit: 10 } },
					{
						label: "News",
						input: {
							query: "stablecoin rules",
							index: { id: "news" },
							limit: 10,
						},
					},
					{
						label: "Companies",
						input: {
							query: "accounting software in Malaysia",
							index: { id: "companies" },
							limit: 10,
						},
					},
					{
						label: "Laws and official records",
						input: {
							query: "influencer advertising disclosure rules",
							index: {
								id: "web",
								includeDomains: ["ftc.gov", "gov.uk", "europa.eu"],
							},
							limit: 10,
						},
					},
				],
				endpoint: "POST /search",
				title: "Search",
				about: "The web, news, papers, people or companies, from one box.",
				lead: ["index", "limit"],
				each: [readPage],
				saves: "found",
			},
			{
				slug: "answer",
				start: { mode: "fast" },
				tries: [
					{
						label: "A fact with its source",
						input: {
							mode: "fast",
							task: "What is the current LTS version of Node.js?",
						},
					},
				],
				endpoint: "POST /web/answers",
				title: "Ask a question",
				about:
					"Researches the web and answers with its sources. Fast costs 10 credits, and ultra 100.",
				lead: ["mode", "json_format"],
				saves: "found",
			},
			{
				slug: "news",
				tries: [
					{
						label: "A topic",
						input: {
							searchBy: {
								type: "natural_language",
								query: "stablecoin regulation",
							},
							limit: 10,
						},
					},
				],
				endpoint: "POST /news/search",
				title: "News",
				about: "Articles about a topic, a company or a stock.",
				lead: ["filterBy", "limit"],
				each: [readPage],
				saves: "found",
			},
			{
				slug: "scholar",
				tries: [
					{
						label: "A subject",
						input: { query: "retrieval augmented generation", limit: 10 },
					},
				],
				endpoint: "POST /scholar/search",
				title: "Papers",
				about: "Academic papers, with the full text where there is one.",
				lead: ["filterBy", "sort", "limit"],
				each: [readPage],
				saves: "found",
			},
		],
	},
	{
		title: "Companies and people",
		pages: [
			{
				slug: "brand",
				tries: [
					{
						label: "By domain",
						input: { type: "by_domain", domain: "stripe.com" },
					},
					{
						label: "From a card statement",
						input: {
							type: "by_transaction",
							transaction_info: "AMZN MKTP US*2H4",
						},
					},
				],
				endpoint: "POST /brand",
				title: "Brand",
				about:
					"Logos, colours, fonts, links and facts about a company, from its domain, name, email, ticker or a line on a card statement.",
			},
			{
				slug: "brand-search",
				tries: [{ label: "Half a name", input: { query: "strip" } }],
				endpoint: "GET /brand/search",
				title: "Find a brand",
				about: "Suggests companies as a name is typed.",
				each: [seeBrand],
			},
			{
				slug: "brand-prefetch",
				endpoint: "POST /utility/prefetch",
				title: "Prepare a brand",
				about:
					"Fetches a brand ahead of time, so asking for it later is quick.",
			},
			{
				slug: "companies",
				tries: [
					{
						label: "By description",
						input: { query: "accounting software companies in Malaysia" },
					},
				],
				endpoint: "POST /company/search",
				title: "Find companies",
				about: "Companies that fit a description.",
				lead: ["mode", "filters"],
				each: [seeBrand],
			},
			{
				slug: "people",
				tries: [
					{
						label: "By description",
						input: {
							type: "semantic",
							query: "head of developer relations at an API company",
						},
					},
					{
						label: "By title and place",
						input: { type: "explicit", titles: ["CTO"], countries: ["MY"] },
					},
				],
				endpoint: "POST /people/search",
				title: "Find people",
				about:
					"People who fit a description, or exact titles, skills and places.",
			},
			{
				slug: "person",
				endpoint: "POST /people/enrich",
				title: "Look up a person",
				about:
					"A work profile from an email, a social link or a name and company.",
				lead: ["email", "social_urls", "name", "company"],
			},
			{
				slug: "naics",
				tries: [{ label: "A domain", input: { input: "stripe.com" } }],
				endpoint: "GET /web/naics",
				title: "NAICS codes",
				about:
					"The North American industry codes for a company. Context.dev is retiring this one.",
			},
			{
				slug: "sic",
				tries: [{ label: "A domain", input: { input: "stripe.com" } }],
				endpoint: "GET /web/sic",
				title: "SIC codes",
				about:
					"The older US industry codes for a company. Context.dev is retiring this one.",
			},
		],
	},
	{
		title: "Monitors",
		ours: true,
		pages: [
			{
				slug: "monitors",
				make: { to: "monitor-create", label: "Watch something" },
				columns: [
					"name",
					"status",
					"target.url",
					"target.query",
					"last_run_at",
					"last_change_at",
				],
				endpoint: "GET /monitors",
				title: "Your monitors",
				about: "Pages, sites and searches that are being watched.",
				each: monitorLinks("id"),
			},
			{
				slug: "monitor-create",
				tries: [
					{
						label: "Any change to a page, daily",
						input: {
							mode: "web",
							name: "Stripe pricing",
							target: { type: "page", url: "https://stripe.com/pricing" },
							change_detection: { type: "exact" },
							schedule: { type: "interval", frequency: 1, unit: "days" },
						},
					},
					{
						label: "News on a topic, weekly",
						input: {
							mode: "web",
							name: "Stablecoin rules",
							target: { type: "search", query: "stablecoin regulation" },
							schedule: { type: "interval", frequency: 7, unit: "days" },
						},
					},
				],
				endpoint: "POST /monitors",
				title: "Watch something",
				about:
					"Looks at a page, a site, a search or facts on a page again and again, and notes what changed. It uses credits on every run until you pause or delete it.",
				lead: ["schedule", "change_detection"],
				next: monitorLinks("id"),
			},
			{
				slug: "monitor-all-changes",
				endpoint: "GET /monitors/changes",
				title: "What changed",
				about: "Changes found by every monitor, newest first.",
				each: changeLinks,
			},
			{
				slug: "monitor-all-runs",
				columns: [
					"completed_at",
					"status",
					"change_detected",
					"credits_charged",
					"skip_reason",
				],
				endpoint: "GET /monitors/runs",
				title: "Every run",
				about: "Runs of every monitor, and whether they worked.",
				each: runLinks,
			},
			{
				slug: "monitor-credits",
				columns: ["name", "runs", "credits"],
				endpoint: "GET /monitors/credit-usage",
				title: "What monitors cost",
				about: "Credits used by each monitor.",
				each: monitorLinks("monitor_id"),
			},
			{
				slug: "monitor-limits",
				endpoint: "GET /monitors/limits",
				title: "How many you can have",
				about: "Monitors in use, and the most your plan allows.",
			},
			{
				slug: "monitor",
				from: "monitors",
				endpoint: "GET /monitors/{monitor_id}",
				title: "One monitor",
				about: "What it watches, how often, and how the last run went.",
				next: monitorLinks("id"),
			},
			{
				slug: "monitor-edit",
				from: "monitors",
				endpoint: "PATCH /monitors/{monitor_id}",
				title: "Edit or pause a monitor",
				about: "Fill in only what should change. The rest stays as it is.",
				lead: ["status", "name", "schedule"],
				next: monitorLinks("id"),
			},
			{
				slug: "monitor-run-now",
				from: "monitors",
				endpoint: "POST /monitors/{monitor_id}/run",
				title: "Run a monitor now",
				about: "Runs it once, without waiting for its next time.",
				next: [
					{
						to: "monitor-run",
						label: "See this run",
						take: { monitor_id: "monitor_id", run_id: "run_id" },
					},
				],
			},
			{
				slug: "monitor-runs",
				columns: [
					"completed_at",
					"status",
					"change_detected",
					"credits_charged",
					"skip_reason",
				],
				from: "monitors",
				endpoint: "GET /monitors/{monitor_id}/runs",
				title: "A monitor’s runs",
				about: "Each time it looked.",
				each: runLinks,
			},
			{
				slug: "monitor-run",
				from: "monitors",
				endpoint: "GET /monitors/{monitor_id}/runs/{run_id}",
				title: "One run",
				about: "How one run went.",
				next: runLinks.slice(1),
			},
			{
				slug: "monitor-changes",
				from: "monitors",
				endpoint: "GET /monitors/{monitor_id}/changes",
				title: "A monitor’s changes",
				about: "What one monitor has found.",
				each: changeLinks,
			},
			{
				slug: "change",
				from: "monitors",
				endpoint: "GET /monitors/changes/{change_id}",
				title: "One change",
				about: "What was there before, and what is there now.",
				next: changeLinks.slice(1),
			},
			{
				slug: "monitor-secret",
				from: "monitors",
				endpoint: "POST /monitors/{monitor_id}/webhook/rotate-secret",
				title: "New webhook secret",
				about: "Replaces the secret that signs a monitor’s webhooks.",
				confirm:
					"The old secret stops working. Whatever receives this webhook needs the new one.",
			},
			{
				slug: "monitor-delete",
				from: "monitors",
				endpoint: "DELETE /monitors/{monitor_id}",
				title: "Delete a monitor",
				about: "Stops it for good. To stop it for a while, pause it instead.",
				confirm: "The monitor stops, and it can’t be brought back.",
			},
		],
	},
	{
		title: "Batches",
		ours: true,
		pages: [
			{
				slug: "batches",
				make: { to: "batch-submit", label: "Start a batch" },
				columns: [
					"mode",
					"status",
					"progress.succeeded",
					"progress.failed",
					"credits.net",
					"timing.created_at",
				],
				endpoint: "GET /batch/list",
				title: "Your batches",
				about: "Large jobs, running and finished.",
				each: batchLinks,
			},
			{
				slug: "batch-submit",
				tries: [
					{
						label: "Two pages",
						input: {
							input: {
								mode: "scrape",
								data: {
									urls: [
										{ url: "https://example.com" },
										{ url: "https://example.org" },
									],
									formats: { markdown: true },
								},
							},
						},
					},
				],
				endpoint: "POST /batch/submit",
				title: "Start a batch",
				about:
					"Scrapes a list of pages or crawls a whole site, up to 100,000 pages, while you do something else.",
				confirm:
					"A batch pays for every page it reads. Check the number of pages before you start.",
				next: batchLinks,
			},
			{
				slug: "batch",
				from: "batches",
				endpoint: "GET /batch/{batch_id}",
				title: "One batch",
				about: "How far it is, and what it cost.",
				next: batchLinks.slice(1),
			},
			{
				slug: "batch-results",
				from: "batches",
				endpoint: "GET /batch/{batch_id}/results",
				title: "A batch’s results",
				about: "The pages it read, once it is done.",
				each: [readPage],
			},
			{
				slug: "batch-cancel",
				from: "batches",
				endpoint: "POST /batch/{batch_id}/cancel",
				title: "Cancel a batch",
				about: "Stops reading. Pages already read stay.",
				confirm: "Pages that weren’t read yet won’t be.",
				next: batchLinks.slice(0, 2),
			},
			{
				slug: "batch-delete",
				from: "batches",
				endpoint: "DELETE /batch/{batch_id}",
				title: "Delete a batch",
				about: "Removes a batch and what it found.",
				confirm: "The batch and its results can’t be brought back.",
			},
			{
				slug: "batch-storage",
				endpoint: "PUT /batch/storage",
				title: "Save batches to S3",
				about: "Sends the results of every batch to a bucket of yours.",
			},
			{
				slug: "batch-storage-clear",
				endpoint: "DELETE /batch/storage",
				title: "Stop saving to S3",
				about: "Forgets the bucket. Files already in it stay.",
				confirm: "New batches won’t be saved to your bucket any more.",
			},
		],
	},
	{
		title: "Webhooks",
		ours: true,
		pages: [
			{
				slug: "deliveries",
				columns: ["event", "status", "url", "created_at", "delivered_at"],
				endpoint: "POST /webhooks/deliveries",
				title: "Deliveries",
				about:
					"Webhooks sent for batches or monitors, and whether they arrived.",
				each: deliveryLinks,
			},
			{
				slug: "delivery",
				from: "deliveries",
				endpoint: "GET /webhooks/deliveries/{delivery_id}",
				title: "One delivery",
				about: "Where it went and what came back.",
				next: deliveryLinks.slice(1),
			},
			{
				slug: "delivery-attempts",
				columns: [
					"attempt",
					"trigger",
					"http_status",
					"started_at",
					"completed_at",
				],
				from: "deliveries",
				endpoint: "GET /webhooks/deliveries/{delivery_id}/attempts",
				title: "Attempts",
				about: "Every try at one delivery.",
			},
			{
				slug: "delivery-retry",
				from: "deliveries",
				endpoint: "POST /webhooks/deliveries/{delivery_id}/retry",
				title: "Send a webhook again",
				about: "Tries one delivery again.",
				next: deliveryLinks.slice(0, 2),
			},
		],
	},
	{
		title: "Account",
		ours: true,
		pages: [
			{
				slug: "usage",
				endpoint: "GET /org/usage",
				title: "Credits left",
				about: "Your balance, your plan and when credits are added.",
			},
			{
				slug: "usage-history",
				endpoint: "GET /org/usage/history",
				title: "Credits over time",
				about: "Credits and requests by hour, day or month.",
				lead: ["interval", "group_by"],
			},
			{
				slug: "logs",
				columns: ["timestamp", "method", "path", "status_code", "credits_used"],
				endpoint: "GET /org/logs",
				title: "Requests",
				about:
					"Everything sent with your organization’s keys, Better Context’s own checks included.",
				lead: ["errors_only", "path"],
				each: [
					{ to: "log", label: "Open", take: { request_id: "request_id" } },
					{
						to: "feedback",
						label: "Report it",
						take: { request_id: "request_id" },
					},
				],
			},
			{
				slug: "log",
				from: "logs",
				endpoint: "GET /org/logs/{request_id}",
				title: "One request",
				about: "What was sent and what came back.",
			},
			{
				slug: "profiles",
				endpoint: "GET /org/browser/profiles",
				title: "Browser profiles",
				about: "Signed-in sessions a scrape can use. A scrape can make one.",
			},
			{
				slug: "policies",
				make: { to: "policy-create", label: "New policy" },
				columns: ["name", "applies_to", "allowed_domains", "blocked_domains"],
				endpoint: "GET /access-policies",
				title: "Access policies",
				about: "Which sites requests may and may not read.",
				each: policyLinks,
			},
			{
				slug: "policy-create",
				endpoint: "POST /access-policies",
				title: "New access policy",
				about: "Allows or blocks sites for some requests, a key or everything.",
				lead: ["allowed_domains", "blocked_domains", "applies_to"],
				confirm: POLICY_REACH,
				next: policyLinks,
			},
			{
				slug: "policy",
				from: "policies",
				endpoint: "GET /access-policies/{policy_id}",
				title: "One access policy",
				about: "What it allows and blocks, and where it applies.",
				next: policyLinks.slice(1),
			},
			{
				slug: "policy-edit",
				from: "policies",
				endpoint: "PATCH /access-policies/{policy_id}",
				title: "Edit an access policy",
				about: "Fill in only what should change. The rest stays as it is.",
				lead: ["name", "allowed_domains", "blocked_domains", "applies_to"],
				confirm: POLICY_REACH,
				next: policyLinks,
			},
			{
				slug: "policy-delete",
				from: "policies",
				endpoint: "DELETE /access-policies/{policy_id}",
				title: "Delete an access policy",
				about: "Requests stop following it.",
				confirm: "The policy stops at once, and it can’t be brought back.",
			},
			{
				slug: "feedback",
				endpoint: "POST /feedback",
				title: "Tell Context.dev",
				about:
					"Reports a problem with a request to the people who run the API.",
				lead: ["request_id"],
				confirm: "This is sent to Context.dev, outside Better Context.",
			},
		],
	},
];

export const PAGES: LabPage[] = GROUPS.flatMap(({ pages }) => pages);

/** The page a request came from, or the one that is all of its endpoint. */
export const pageFor = (
	endpoint: string,
	slug?: string,
): LabPage | undefined => {
	const pages = PAGES.filter((page) => page.endpoint === endpoint);
	return (
		pages.find((page) => page.slug === slug) ?? pages.find(({ form }) => !form)
	);
};
