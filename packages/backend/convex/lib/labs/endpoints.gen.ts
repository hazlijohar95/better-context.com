// Written by scripts/labs-spec.ts from https://docs.context.dev/openapi.json. Don't edit.
import type { Endpoint } from "./spec";

export const OPTIONS: Record<string, readonly string[]> = {
	applies_to: ["request", "api_keys", "organization"],
	category: [
		"bug",
		"docs_mismatch",
		"friction",
		"feature_gap",
		"quality_degradation",
		"bad_brand",
		"other",
	],
	theme: ["light", "dark"],
	direction: ["down", "up", "left", "right"],
	amount: ["viewport", "max"],
	ocr: ["off", "auto"],
	inlineImages: ["placeholder", "preserve"],
	sourcePreference: ["html-conversion", "markdown-direct"],
	area: ["viewport", "fullPage"],
	format: ["png", "jpeg", "webp"],
	enrich: ["dimensions", "classification", "file"],
	dedupe: ["none", "visual"],
	parser: [
		"google-maps",
		"google-maps-reviews",
		"google-play",
		"google-play-reviews",
		"app-store",
		"app-store-reviews",
		"g2-reviews",
		"instagram-profile",
		"instagram-post",
		"instagram-feed",
		"tiktok-profile",
		"tiktok-video",
		"tiktok-feed",
		"tiktok-comments",
		"tiktok-followers",
		"tiktok-following",
		"tiktok-user-search",
		"reddit-post",
		"reddit-search",
		"reddit-subreddit",
		"reddit-user",
		"yelp-search",
		"yelp-reviews",
		"tripadvisor-reviews",
		"amazon-search",
		"amazon-product",
		"amazon-pricing",
		"amazon-bestsellers",
		"amazon-seller",
		"amazon-reviews",
		"emails",
		"phone-numbers",
		"links",
	],
	sort: ["newest", "oldest", "relevant", "highest", "lowest"],
	compareBy: ["content", "etag"],
	behavior: ["fail", "return-partial"],
	zdr: ["enabled", "disabled"],
	interval: ["hour", "day", "month"],
	group_by: ["path", "key_id", "status_code"],
	status: [
		"pending",
		"delivering",
		"retrying",
		"delivered",
		"failed",
		"cancelled",
	],
	exchange: [
		"AMEX",
		"AMS",
		"AQS",
		"ASX",
		"ATH",
		"BER",
		"BME",
		"BRU",
		"BSE",
		"BUD",
		"BUE",
		"BVC",
		"CBOE",
		"CNQ",
		"CPH",
		"DFM",
		"DOH",
		"DUB",
		"DUS",
		"DXE",
		"EGX",
		"FSX",
		"HAM",
		"HEL",
		"HKSE",
		"HOSE",
		"ICE",
		"IOB",
		"IST",
		"JKT",
		"JNB",
		"JPX",
		"KLS",
		"KOE",
		"KSC",
		"KUW",
		"LIS",
		"LSE",
		"MCX",
		"MEX",
		"MIL",
		"MUN",
		"NASDAQ",
		"NEO",
		"NSE",
		"NYSE",
		"NZE",
		"OSL",
		"OTC",
		"PAR",
		"PNK",
		"PRA",
		"RIS",
		"SAO",
		"SAU",
		"SES",
		"SET",
		"SGO",
		"SHH",
		"SHZ",
		"SIX",
		"STO",
		"STU",
		"TAI",
		"TAL",
		"TLV",
		"TSX",
		"TSXV",
		"TWO",
		"VIE",
		"WSE",
		"XETRA",
	],
	sourceCountry: [
		"ae",
		"ar",
		"au",
		"bg",
		"br",
		"ca",
		"cg",
		"ch",
		"cl",
		"cn",
		"cz",
		"de",
		"fi",
		"fr",
		"gb",
		"hk",
		"ie",
		"il",
		"in",
		"it",
		"jp",
		"kr",
		"mx",
		"ng",
		"nl",
		"pk",
		"qa",
		"sa",
		"se",
		"sg",
		"tr",
		"ua",
		"us",
		"za",
	],
	articleLanguage: [
		"am",
		"ar",
		"az",
		"be",
		"bg",
		"bn",
		"ca",
		"ceb",
		"cs",
		"cy",
		"da",
		"de",
		"el",
		"en",
		"es",
		"et",
		"eu",
		"fa",
		"fi",
		"fr",
		"gu",
		"ha",
		"haw",
		"he",
		"hi",
		"hr",
		"hu",
		"hy",
		"id",
		"is",
		"it",
		"ja",
		"ka",
		"kk",
		"kn",
		"ko",
		"ku",
		"ky",
		"lo",
		"lt",
		"lv",
		"mk",
		"ml",
		"mn",
		"mr",
		"ms",
		"ne",
		"nl",
		"no",
		"or",
		"pa",
		"pl",
		"ps",
		"pt",
		"ro",
		"ru",
		"sk",
		"sl",
		"so",
		"sq",
		"sr",
		"sv",
		"sw",
		"ta",
		"te",
		"th",
		"tl",
		"tr",
		"uk",
		"ur",
		"uz",
		"vi",
		"yo",
		"zh",
	],
	articleType: ["editorial", "press_release", "regulatory_filing", "advisory"],
	type: ["relevance", "newest"],
	sort2: ["relevance", "date_desc"],
	mode: ["fast", "ultra"],
	extension: [
		"warc",
		"warc.gz",
		"txt",
		"text",
		"md",
		"markdown",
		"html",
		"htm",
		"xhtml",
		"xml",
		"rss",
		"atom",
		"csv",
		"tsv",
		"yaml",
		"yml",
		"py",
		"java",
		"js",
		"jsx",
		"mjs",
		"cjs",
		"json",
		"jsonl",
		"ndjson",
		"php",
		"sh",
		"bash",
		"zsh",
		"fish",
		"rb",
		"ts",
		"tsx",
		"rtf",
		"srt",
		"css",
		"scss",
		"less",
		"styl",
		"sass",
		"svg",
		"pdf",
		"docx",
		"doc",
		"xlsx",
		"xlsm",
		"xlsb",
		"xltx",
		"xltm",
		"xls",
		"pptx",
		"pptm",
		"ppsx",
		"ppsm",
		"potx",
		"potm",
		"ppt",
		"pps",
		"pot",
		"jpg",
		"jpeg",
		"jpe",
		"png",
		"gif",
		"bmp",
		"tiff",
		"tif",
		"webp",
		"ppm",
		"pbm",
		"pgm",
		"pnm",
	],
	country: [
		"ad",
		"ae",
		"af",
		"ag",
		"ai",
		"al",
		"am",
		"ao",
		"ar",
		"at",
		"au",
		"aw",
		"az",
		"ba",
		"bb",
		"bd",
		"be",
		"bf",
		"bg",
		"bh",
		"bi",
		"bj",
		"bm",
		"bn",
		"bo",
		"bq",
		"br",
		"bs",
		"bw",
		"by",
		"bz",
		"ca",
		"cd",
		"cf",
		"cg",
		"ch",
		"ci",
		"cl",
		"cm",
		"cn",
		"co",
		"cr",
		"cv",
		"cw",
		"cy",
		"cz",
		"de",
		"dj",
		"dk",
		"dm",
		"do",
		"dz",
		"ec",
		"ee",
		"eg",
		"es",
		"et",
		"fi",
		"fj",
		"fr",
		"ga",
		"gb",
		"gd",
		"ge",
		"gf",
		"gg",
		"gh",
		"gm",
		"gn",
		"gp",
		"gq",
		"gr",
		"gt",
		"gu",
		"gw",
		"gy",
		"hk",
		"hn",
		"hr",
		"ht",
		"hu",
		"id",
		"ie",
		"il",
		"im",
		"in",
		"iq",
		"ir",
		"is",
		"it",
		"je",
		"jm",
		"jo",
		"jp",
		"ke",
		"kg",
		"kh",
		"kn",
		"kr",
		"kw",
		"ky",
		"kz",
		"la",
		"lb",
		"lc",
		"lk",
		"lr",
		"ls",
		"lt",
		"lu",
		"lv",
		"ly",
		"ma",
		"mc",
		"md",
		"me",
		"mf",
		"mg",
		"mk",
		"ml",
		"mm",
		"mn",
		"mo",
		"mq",
		"mr",
		"mt",
		"mu",
		"mv",
		"mw",
		"mx",
		"my",
		"mz",
		"na",
		"nc",
		"ne",
		"ng",
		"ni",
		"nl",
		"no",
		"np",
		"nz",
		"om",
		"pa",
		"pe",
		"pf",
		"pg",
		"ph",
		"pk",
		"pl",
		"pr",
		"ps",
		"pt",
		"py",
		"qa",
		"re",
		"ro",
		"rs",
		"ru",
		"rw",
		"sa",
		"sc",
		"sd",
		"se",
		"sg",
		"si",
		"sk",
		"sl",
		"sm",
		"sn",
		"so",
		"sr",
		"ss",
		"st",
		"sv",
		"sx",
		"sy",
		"sz",
		"tc",
		"td",
		"tg",
		"th",
		"tj",
		"tl",
		"tm",
		"tn",
		"tr",
		"tt",
		"tw",
		"tz",
		"ua",
		"ug",
		"us",
		"uy",
		"uz",
		"vc",
		"ve",
		"vg",
		"vi",
		"vn",
		"ye",
		"yt",
		"za",
		"zm",
		"zw",
	],
	force_language: [
		"afrikaans",
		"albanian",
		"amharic",
		"arabic",
		"armenian",
		"assamese",
		"aymara",
		"azeri",
		"basque",
		"belarusian",
		"bengali",
		"bosnian",
		"bulgarian",
		"burmese",
		"cantonese",
		"catalan",
		"cebuano",
		"chinese",
		"corsican",
		"croatian",
		"czech",
		"danish",
		"dutch",
		"english",
		"esperanto",
		"estonian",
		"farsi",
		"fijian",
		"finnish",
		"french",
		"galician",
		"georgian",
		"german",
		"greek",
		"guarani",
		"gujarati",
		"haitian-creole",
		"hausa",
		"hawaiian",
		"hebrew",
		"hindi",
		"hmong",
		"hungarian",
		"icelandic",
		"igbo",
		"indonesian",
		"irish",
		"italian",
		"japanese",
		"javanese",
		"kannada",
		"kazakh",
		"khmer",
		"kinyarwanda",
		"korean",
		"kurdish",
		"kyrgyz",
		"lao",
		"latin",
		"latvian",
		"lingala",
		"lithuanian",
		"luxembourgish",
		"macedonian",
		"malagasy",
		"malay",
		"malayalam",
		"maltese",
		"maori",
		"marathi",
		"mongolian",
		"nepali",
		"norwegian",
		"odia",
		"oromo",
		"pashto",
		"pidgin",
		"polish",
		"portuguese",
		"punjabi",
		"quechua",
		"romanian",
		"russian",
		"samoan",
		"scottish-gaelic",
		"serbian",
		"sesotho",
		"shona",
		"sindhi",
		"sinhala",
		"slovak",
		"slovene",
		"somali",
		"spanish",
		"sundanese",
		"swahili",
		"swedish",
		"tagalog",
		"tajik",
		"tamil",
		"tatar",
		"telugu",
		"thai",
		"tibetan",
		"tigrinya",
		"tongan",
		"tswana",
		"turkish",
		"turkmen",
		"ukrainian",
		"urdu",
		"uyghur",
		"uzbek",
		"vietnamese",
		"welsh",
		"wolof",
		"xhosa",
		"yiddish",
		"yoruba",
		"zulu",
	],
	country2: [
		"af",
		"al",
		"dz",
		"as",
		"ad",
		"ao",
		"ai",
		"aq",
		"ag",
		"ar",
		"am",
		"aw",
		"au",
		"at",
		"az",
		"bs",
		"bh",
		"bd",
		"bb",
		"by",
		"be",
		"bz",
		"bj",
		"bm",
		"bt",
		"bo",
		"ba",
		"bw",
		"bv",
		"br",
		"io",
		"bn",
		"bg",
		"bf",
		"bi",
		"kh",
		"cm",
		"ca",
		"cv",
		"ky",
		"cf",
		"td",
		"cl",
		"cn",
		"cx",
		"cc",
		"co",
		"km",
		"cg",
		"cd",
		"ck",
		"cr",
		"ci",
		"hr",
		"cu",
		"cy",
		"cz",
		"dk",
		"dj",
		"dm",
		"do",
		"ec",
		"eg",
		"sv",
		"gq",
		"er",
		"ee",
		"et",
		"fk",
		"fo",
		"fj",
		"fi",
		"fr",
		"gf",
		"pf",
		"tf",
		"ga",
		"gm",
		"ge",
		"de",
		"gh",
		"gi",
		"gr",
		"gl",
		"gd",
		"gp",
		"gu",
		"gt",
		"gn",
		"gw",
		"gy",
		"ht",
		"hm",
		"va",
		"hn",
		"hk",
		"hu",
		"is",
		"in",
		"id",
		"ir",
		"iq",
		"ie",
		"il",
		"it",
		"jm",
		"jp",
		"jo",
		"kz",
		"ke",
		"ki",
		"kp",
		"kr",
		"kw",
		"kg",
		"la",
		"lv",
		"lb",
		"ls",
		"lr",
		"ly",
		"li",
		"lt",
		"lu",
		"mo",
		"mk",
		"mg",
		"mw",
		"my",
		"mv",
		"ml",
		"mt",
		"mh",
		"mq",
		"mr",
		"mu",
		"yt",
		"mx",
		"fm",
		"md",
		"mc",
		"mn",
		"ms",
		"ma",
		"mz",
		"mm",
		"na",
		"nr",
		"np",
		"nl",
		"an",
		"nc",
		"nz",
		"ni",
		"ne",
		"ng",
		"nu",
		"nf",
		"mp",
		"no",
		"om",
		"pk",
		"pw",
		"ps",
		"pa",
		"pg",
		"py",
		"pe",
		"ph",
		"pn",
		"pl",
		"pt",
		"pr",
		"qa",
		"re",
		"ro",
		"ru",
		"rw",
		"sh",
		"kn",
		"lc",
		"pm",
		"vc",
		"ws",
		"sm",
		"st",
		"sa",
		"sn",
		"rs",
		"sc",
		"sl",
		"sg",
		"sk",
		"si",
		"sb",
		"so",
		"za",
		"gs",
		"es",
		"lk",
		"sd",
		"sr",
		"sj",
		"sz",
		"se",
		"ch",
		"sy",
		"tw",
		"tj",
		"tz",
		"th",
		"tl",
		"tg",
		"tk",
		"to",
		"tt",
		"tn",
		"tr",
		"tm",
		"tc",
		"tv",
		"ug",
		"ua",
		"ae",
		"gb",
		"us",
		"um",
		"uy",
		"uz",
		"vu",
		"ve",
		"vn",
		"vg",
		"vi",
		"wf",
		"eh",
		"ye",
		"zm",
		"zw",
	],
	country3: [
		"AD",
		"AE",
		"AF",
		"AG",
		"AI",
		"AL",
		"AM",
		"AO",
		"AQ",
		"AR",
		"AS",
		"AT",
		"AU",
		"AW",
		"AX",
		"AZ",
		"BA",
		"BB",
		"BD",
		"BE",
		"BF",
		"BG",
		"BH",
		"BI",
		"BJ",
		"BL",
		"BM",
		"BN",
		"BO",
		"BQ",
		"BR",
		"BS",
		"BT",
		"BV",
		"BW",
		"BY",
		"BZ",
		"CA",
		"CC",
		"CD",
		"CF",
		"CG",
		"CH",
		"CI",
		"CK",
		"CL",
		"CM",
		"CN",
		"CO",
		"CR",
		"CU",
		"CV",
		"CW",
		"CX",
		"CY",
		"CZ",
		"DE",
		"DJ",
		"DK",
		"DM",
		"DO",
		"DZ",
		"EC",
		"EE",
		"EG",
		"EH",
		"ER",
		"ES",
		"ET",
		"FI",
		"FJ",
		"FK",
		"FM",
		"FO",
		"FR",
		"GA",
		"GB",
		"GD",
		"GE",
		"GF",
		"GG",
		"GH",
		"GI",
		"GL",
		"GM",
		"GN",
		"GP",
		"GQ",
		"GR",
		"GS",
		"GT",
		"GU",
		"GW",
		"GY",
		"HK",
		"HM",
		"HN",
		"HR",
		"HT",
		"HU",
		"ID",
		"IE",
		"IL",
		"IM",
		"IN",
		"IO",
		"IQ",
		"IR",
		"IS",
		"IT",
		"JE",
		"JM",
		"JO",
		"JP",
		"KE",
		"KG",
		"KH",
		"KI",
		"KM",
		"KN",
		"KP",
		"KR",
		"KW",
		"KY",
		"KZ",
		"LA",
		"LB",
		"LC",
		"LI",
		"LK",
		"LR",
		"LS",
		"LT",
		"LU",
		"LV",
		"LY",
		"MA",
		"MC",
		"MD",
		"ME",
		"MF",
		"MG",
		"MH",
		"MK",
		"ML",
		"MM",
		"MN",
		"MO",
		"MP",
		"MQ",
		"MR",
		"MS",
		"MT",
		"MU",
		"MV",
		"MW",
		"MX",
		"MY",
		"MZ",
		"NA",
		"NC",
		"NE",
		"NF",
		"NG",
		"NI",
		"NL",
		"NO",
		"NP",
		"NR",
		"NU",
		"NZ",
		"OM",
		"PA",
		"PE",
		"PF",
		"PG",
		"PH",
		"PK",
		"PL",
		"PM",
		"PN",
		"PR",
		"PS",
		"PT",
		"PW",
		"PY",
		"QA",
		"RE",
		"RO",
		"RS",
		"RU",
		"RW",
		"SA",
		"SB",
		"SC",
		"SD",
		"SE",
		"SG",
		"SH",
		"SI",
		"SJ",
		"SK",
		"SL",
		"SM",
		"SN",
		"SO",
		"SR",
		"SS",
		"ST",
		"SV",
		"SX",
		"SY",
		"SZ",
		"TC",
		"TD",
		"TF",
		"TG",
		"TH",
		"TJ",
		"TK",
		"TL",
		"TM",
		"TN",
		"TO",
		"TR",
		"TT",
		"TV",
		"TW",
		"TZ",
		"UA",
		"UG",
		"UM",
		"US",
		"UY",
		"UZ",
		"VA",
		"VC",
		"VE",
		"VG",
		"VI",
		"VN",
		"VU",
		"WF",
		"WS",
		"YE",
		"YT",
		"ZA",
		"ZM",
		"ZW",
	],
	queryBy: ["name", "domain"],
	type2: ["original_sic", "latest_sec"],
	type3: ["brand", "styleguide"],
	search_by: ["name", "url", "instructions", "tags"],
	search_type: ["exact", "prefix"],
	status2: ["active", "paused", "failed"],
	target_type: ["page", "sitemap", "extract", "search"],
	change_detection_type: ["exact", "semantic"],
	direction2: ["up", "down", "left", "right"],
	unit: ["minutes", "hours", "days"],
	events: ["change.detected", "run.completed"],
	status3: ["active", "paused"],
	status4: ["queued", "running", "completed", "failed", "skipped"],
	status5: [
		"pending",
		"queued",
		"running",
		"cancelling",
		"completed",
		"cancelled",
		"failed",
	],
	seniorities: [
		"internship",
		"entry_level",
		"associate",
		"mid_senior_level",
		"director",
		"executive",
	],
	functions: [
		"accounting",
		"administrative",
		"advertising",
		"analyst",
		"art_creative",
		"business_development",
		"consulting",
		"customer_service",
		"design",
		"distribution",
		"education",
		"engineering",
		"finance",
		"general_business",
		"health_care_provider",
		"human_resources",
		"information_technology",
		"legal",
		"management",
		"manufacturing",
		"marketing",
		"other",
		"product_management",
		"production",
		"project_management",
		"public_relations",
		"purchasing",
		"quality_assurance",
		"research",
		"sales",
		"science",
		"strategy_planning",
		"supply_chain",
		"training",
		"writing_editing",
	],
};

export const ENDPOINTS: Record<string, Endpoint> = {
	"GET /access-policies": {
		method: "get",
		path: "/access-policies",
		cost: "0 credits",
		params: [
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 25 },
					help: "Maximum number of access policies to return per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /access-policies": {
		method: "post",
		path: "/access-policies",
		cost: "0 credits",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "name",
					shape: { kind: "text", example: "Research sources" },
					required: true,
					help: "Display name for the access policy.",
				},
				{
					name: "allowed_domains",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "arxiv.org",\n  "*.gov"\n]',
					},
					help: "Domains requests can reach, including their subdomains. Send this or `blocked_domains`, not both.",
				},
				{
					name: "blocked_domains",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "facebook.com",\n  "tiktok.com"\n]',
					},
					help: "Domains requests cannot reach, including their subdomains. Send this or `allowed_domains`, not both.",
				},
				{
					name: "applies_to",
					shape: { kind: "choice", options: "applies_to", default: "request" },
					help: "Where the policy applies: `request` only when a request lists it, `api_keys` to every request from those keys, or `organization` to every request.",
				},
				{
					name: "api_key_ids",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "ctxt_keyid_4b7e2f9a1c8d4e6fa3b5c7d9e1f20a4b"\n]',
					},
					help: "IDs of the API keys this policy applies to. Required when `applies_to` is `api_keys`, and rejected otherwise.",
				},
			],
		},
	},
	"GET /access-policies/{policy_id}": {
		method: "get",
		path: "/access-policies/{policy_id}",
		cost: "0 credits",
		params: [{ name: "policy_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "policy_id",
					shape: {
						kind: "text",
						example: "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e",
					},
					required: true,
					help: "ID of the access policy.",
				},
			],
		},
	},
	"PATCH /access-policies/{policy_id}": {
		method: "patch",
		path: "/access-policies/{policy_id}",
		cost: "0 credits",
		params: [{ name: "policy_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "policy_id",
					shape: {
						kind: "text",
						example: "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e",
					},
					required: true,
					help: "ID of the access policy.",
				},
				{
					name: "name",
					shape: { kind: "text", example: "Research sources" },
					help: "Display name for the access policy.",
				},
				{
					name: "allowed_domains",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "arxiv.org",\n  "*.gov"\n]',
					},
					help: "New list of allowed domains. Makes the policy an allowlist. Send this or `blocked_domains`, not both.",
				},
				{
					name: "blocked_domains",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "facebook.com",\n  "tiktok.com"\n]',
					},
					help: "New list of blocked domains. Makes the policy a blocklist. Send this or `allowed_domains`, not both.",
				},
				{
					name: "applies_to",
					shape: { kind: "choice", options: "applies_to" },
					help: "Where the policy applies: `request` only when a request lists it, `api_keys` to every request from those keys, or `organization` to every request.",
				},
				{
					name: "api_key_ids",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "ctxt_keyid_4b7e2f9a1c8d4e6fa3b5c7d9e1f20a4b"\n]',
					},
					help: "IDs of the API keys this policy applies to. Required when `applies_to` is `api_keys`, and rejected otherwise.",
				},
			],
		},
	},
	"DELETE /access-policies/{policy_id}": {
		method: "delete",
		path: "/access-policies/{policy_id}",
		cost: "0 credits",
		params: [{ name: "policy_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "policy_id",
					shape: {
						kind: "text",
						example: "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e",
					},
					required: true,
					help: "ID of the access policy.",
				},
			],
		},
	},
	"POST /feedback": {
		method: "post",
		path: "/feedback",
		cost: "0 credits",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "request_id",
					shape: {
						kind: "text",
						example: "3f1c2a6e-8b4d-4c1e-9f0a-2d7b5e6c8a91",
					},
					help: "ID of the API call you're reporting, from its `request_id` or `X-Request-Id` header. Send this, `url`, or both.",
				},
				{
					name: "category",
					shape: { kind: "choice", options: "category" },
					required: true,
					help: "Kind of issue. Use `quality_degradation` for wrong or incomplete results and `bad_brand` for wrong or outdated brand data.",
				},
				{
					name: "note",
					shape: {
						kind: "text",
						long: true,
						example:
							"Markdown drops the plan comparison table; expected all 4 rows.",
					},
					required: true,
					help: "What went wrong and what you expected instead. Leave out API keys and personal data.",
				},
				{
					name: "url",
					shape: { kind: "text", example: "https://stripe.com/pricing" },
					help: "URL you're reporting, such as a crawled page or a docs page. Send this, `request_id`, or both.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
			],
		},
	},
	"GET /org/logs": {
		method: "get",
		path: "/org/logs",
		cost: "0 credits",
		params: [
			{ name: "from", in: "query" },
			{ name: "to", in: "query" },
			{ name: "path", in: "query" },
			{ name: "key_id", in: "query" },
			{ name: "status_code", in: "query" },
			{ name: "error_code", in: "query" },
			{ name: "errors_only", in: "query" },
			{ name: "tags", in: "query" },
			{ name: "search", in: "query" },
			{ name: "page", in: "query" },
			{ name: "limit", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "from",
					shape: { kind: "text", example: "2026-09-10T00:00:00Z" },
					help: "Return requests at or after this time. Defaults to 24 hours before `to`.",
				},
				{
					name: "to",
					shape: { kind: "text", example: "2026-09-11T00:00:00Z" },
					help: "Return requests at or before this time. Defaults to now.",
				},
				{
					name: "path",
					shape: { kind: "text", example: "/brand" },
					help: "Filter by endpoint path, with or without the `/v1` prefix.",
				},
				{
					name: "key_id",
					shape: { kind: "text" },
					help: "Filter by the ID of the API key that made the request.",
				},
				{
					name: "status_code",
					shape: { kind: "number", min: 100, max: 599 },
					help: "Filter by exact HTTP status code.",
				},
				{
					name: "error_code",
					shape: { kind: "text", example: "WEBSITE_ACCESS_ERROR" },
					help: "Filter by the `error_code` returned in the response.",
				},
				{
					name: "errors_only",
					shape: { kind: "flag", default: false },
					help: "Return only requests that failed with a 4xx or 5xx status.",
				},
				{
					name: "tags",
					shape: { kind: "text", example: "nightly-import,team-alpha" },
					help: "Comma-separated tags. Returns requests that have any of them. Up to 20.",
				},
				{
					name: "search",
					shape: { kind: "text", example: "acme.com" },
					help: "Text to find in the request query or body, such as a domain. Not case-sensitive.",
				},
				{
					name: "page",
					shape: { kind: "number", min: 1, max: 1000, default: 1 },
					help: "Page number, starting at 1.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 50 },
					help: "Maximum number of log entries to return per page.",
				},
			],
		},
	},
	"GET /org/logs/{request_id}": {
		method: "get",
		path: "/org/logs/{request_id}",
		cost: "0 credits",
		params: [{ name: "request_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "request_id",
					shape: { kind: "text" },
					required: true,
					help: "ID of the request, from its response's `request_id` or `X-Request-Id` header.",
				},
			],
		},
	},
	"GET /org/browser/profiles": {
		method: "get",
		path: "/org/browser/profiles",
		cost: "0 credits",
		params: [
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 25 },
					help: "Maximum number of profiles to return per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /web/scrape": {
		method: "post",
		path: "/web/scrape",
		cost: "From 1 credit",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "url",
					shape: { kind: "text" },
					required: true,
					help: "Public HTTP or HTTPS URL to scrape.",
				},
				{
					name: "formats",
					shape: {
						kind: "group",
						fields: [
							{
								name: "html",
								shape: { kind: "flag", default: false },
								help: "Return the rendered HTML.",
							},
							{
								name: "markdown",
								shape: { kind: "flag", default: false },
								help: "Return clean Markdown of the page, or a video's transcript.",
							},
							{
								name: "screenshot",
								shape: { kind: "flag", default: false },
								help: "Return a screenshot of the page.",
							},
							{
								name: "images",
								shape: { kind: "flag", default: false },
								help: "Return the images found on the page.",
							},
							{
								name: "bytes",
								shape: { kind: "flag", default: false },
								help: "Return the original file or response body, untouched.",
							},
							{
								name: "parse",
								shape: { kind: "flag", default: false },
								help: "Return fields extracted with your CSS rules or a prebuilt parser, as `parsed`.",
							},
							{
								name: "product",
								shape: { kind: "flag", default: false },
								help: "Return product details such as name, price, and availability.",
							},
							{
								name: "highlights",
								shape: { kind: "flag", default: false },
								help: "Return Markdown excerpts relevant to `highlightsParams.query`.",
							},
							{
								name: "json",
								shape: { kind: "flag", default: false },
								help: "Return structured data that matches your own schema (`jsonParams.schema`).",
							},
							{
								name: "network",
								shape: { kind: "flag", default: false },
								help: "Return the API responses a page loads, such as the JSON behind prices, from URLs matching `networkParams.urls`. Raise `sharedParams.waitFor` for late data. Adds 1 credit and skips the cache.",
							},
							{
								name: "changes",
								shape: { kind: "flag", default: false },
								help: "Report whether the page changed since your last scrape. Always reads the live page, so `maxAgeMs` is ignored. Not available with ZDR.",
							},
						],
					},
					help: 'Outputs to return. Turn on as many as you need in one request. Defaults to Markdown (`{ "markdown": true }`).',
				},
				{
					name: "sharedParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "profile",
								shape: {
									kind: "variants",
									variants: [
										{
											title: "Existing profile",
											shape: {
												kind: "group",
												fields: [
													{
														name: "type",
														shape: { kind: "fixed", value: "existing" },
														required: true,
														help: "Reuse a saved browser profile.",
													},
													{
														name: "profileId",
														shape: { kind: "text" },
														required: true,
														help: "ID of the browser profile, from `profile.id` in an earlier scrape response.",
													},
												],
											},
										},
										{
											title: "New profile",
											shape: {
												kind: "group",
												fields: [
													{
														name: "type",
														shape: { kind: "fixed", value: "new" },
														required: true,
														help: "Sign in and save a new browser profile.",
													},
													{
														name: "identifier",
														shape: { kind: "text", long: true },
														required: true,
														help: "Username or email address for the website.",
													},
													{
														name: "password",
														shape: { kind: "text", long: true },
														required: true,
														help: "Password for the website. Used to sign in and never stored.",
													},
													{
														name: "description",
														shape: { kind: "text", long: true },
														help: "Label for the profile, shown by `GET /org/browser/profiles`.",
													},
												],
											},
										},
									],
								},
								help: "Scrape as a signed-in user with a new or saved browser profile. Requires an HTTPS URL and either pay as you go or a subscription. Can't be combined with ZDR, custom headers, `formats.bytes`, or prebuilt parsers other than `emails`, `phone-numbers`, and `links`.",
							},
							{
								name: "country",
								shape: { kind: "text", example: "US" },
								help: "Country to scrape from, as an ISO 3166-1 alpha-2 code such as `US`.",
							},
							{
								name: "headers",
								shape: { kind: "pairs" },
								help: "HTTP headers to send to the site. Skips the cache.",
							},
							{
								name: "customProxy",
								shape: {
									kind: "group",
									fields: [
										{
											name: "host",
											shape: { kind: "text" },
											required: true,
											help: "Public hostname or IPv4 address of the proxy, without protocol or port.",
										},
										{
											name: "port",
											shape: { kind: "number", min: 1, max: 65535 },
											required: true,
											help: "Port the proxy listens on, from 1 to 65535.",
										},
										{
											name: "username",
											shape: { kind: "text" },
											help: "Username for proxy authentication, if it needs one.",
										},
										{
											name: "password",
											shape: { kind: "text" },
											help: "Password for proxy authentication, if it needs one.",
										},
									],
								},
								help: "Your own HTTP proxy. The page is fetched only through it, uncached. Can't be combined with `country`, `profile`, `productParams.dedupeImages`, or prebuilt parsers other than `emails`, `phone-numbers`, and `links`.",
							},
							{
								name: "viewport",
								shape: {
									kind: "group",
									fields: [
										{
											name: "width",
											shape: {
												kind: "number",
												min: 240,
												max: 7680,
												default: 1440,
											},
											help: "Browser viewport width in pixels.",
										},
										{
											name: "height",
											shape: {
												kind: "number",
												min: 240,
												max: 4320,
												default: 900,
											},
											help: "Browser viewport height in pixels.",
										},
									],
								},
								help: "Browser window size in pixels. Defaults to 1920 × 1080. If you set only one side, `width` defaults to 1440 and `height` to 900.",
							},
							{
								name: "theme",
								shape: { kind: "choice", options: "theme" },
								help: "View the page in light or dark mode.",
							},
							{
								name: "dismissCookies",
								shape: { kind: "flag", default: true },
								help: "Accept cookie banners before actions and capture.",
							},
							{
								name: "dismissPopups",
								shape: { kind: "flag", default: false },
								help: "Close other popups before actions and capture.",
							},
							{
								name: "actions",
								shape: {
									kind: "list",
									item: {
										kind: "variants",
										variants: [
											{
												title: "Perform",
												shape: {
													kind: "group",
													fields: [
														{
															name: "type",
															shape: { kind: "fixed", value: "perform" },
															required: true,
															help: "Follow a plain-language instruction.",
														},
														{
															name: "action",
															shape: {
																kind: "text",
																long: true,
																example: "Click the product details tab",
															},
															required: true,
															help: "One browser instruction, such as clicking a button or entering text.",
														},
													],
												},
											},
											{
												title: "Scroll",
												shape: {
													kind: "group",
													fields: [
														{
															name: "type",
															shape: { kind: "fixed", value: "scroll" },
															required: true,
															help: "Scroll the page or a container.",
														},
														{
															name: "direction",
															shape: {
																kind: "choice",
																options: "direction",
																default: "down",
															},
															help: "Direction to scroll.",
														},
														{
															name: "amount",
															shape: {
																kind: "variants",
																variants: [
																	{
																		title: "Pixels",
																		shape: {
																			kind: "number",
																			min: 1,
																			max: 100000,
																		},
																	},
																	{
																		title: "Preset",
																		shape: {
																			kind: "choice",
																			options: "amount",
																		},
																	},
																],
															},
															help: "Distance per scroll step: a number of pixels, one `viewport`, or `max` to reach the end.",
														},
														{
															name: "selector",
															shape: { kind: "text", long: true },
															help: "CSS selector of the container to scroll. Omit to scroll the page.",
														},
														{
															name: "maxScrolls",
															shape: {
																kind: "number",
																min: 1,
																max: 50,
																default: 1,
															},
															help: "Maximum number of scroll steps for this action.",
														},
													],
												},
											},
											{
												title: "Wait",
												shape: {
													kind: "group",
													fields: [
														{
															name: "type",
															shape: { kind: "fixed", value: "wait" },
															required: true,
															help: "Pause for a fixed time.",
														},
														{
															name: "milliseconds",
															shape: { kind: "number", min: 0, max: 30000 },
															required: true,
															help: "How long to pause before the next action, in milliseconds.",
														},
													],
												},
											},
											{
												title: "Wait for selector",
												shape: {
													kind: "group",
													fields: [
														{
															name: "type",
															shape: { kind: "fixed", value: "waitFor" },
															required: true,
															help: "Wait for an element matching `selector`.",
														},
														{
															name: "selector",
															shape: { kind: "text", long: true },
															required: true,
															help: "CSS selector to wait for before continuing.",
														},
													],
												},
											},
										],
									},
								},
								help: "Browser steps to run, in order, before capture. Requires pay as you go or a subscription. Skips the cache.",
							},
							{
								name: "waitFor",
								shape: {
									kind: "variants",
									variants: [
										{
											title: "Milliseconds",
											shape: { kind: "number", min: 0, max: 30000 },
										},
										{
											title: "CSS selector",
											shape: { kind: "text", long: true },
										},
									],
								},
								help: "Time to wait before capture, in milliseconds, or a CSS selector to wait for. Defaults to 500 ms, or 2000 ms when `includeFrames` is `true` or the URL ends in `.xml`.",
							},
							{
								name: "settleAnimations",
								shape: { kind: "flag" },
								help: "Let CSS animations finish before capture. Defaults to `true` for screenshots.",
							},
							{
								name: "mainContentOnly",
								shape: { kind: "flag", default: false },
								help: "Keep only the main content, without navigation, headers, footers, or sidebars. Does not affect `screenshot`, `bytes`, or `product`.",
							},
							{
								name: "includeSelectors",
								shape: { kind: "list", item: { kind: "text", long: true } },
								help: "Keep only elements matching these CSS selectors.",
							},
							{
								name: "excludeSelectors",
								shape: { kind: "list", item: { kind: "text", long: true } },
								help: "Remove elements matching these CSS selectors. Overrides `includeSelectors`.",
							},
							{
								name: "includeFrames",
								shape: {
									kind: "variants",
									variants: [
										{ title: "True or false", shape: { kind: "flag" } },
										{ title: "Auto", shape: { kind: "fixed", value: "auto" } },
									],
								},
								help: "Which iframes to include in HTML and text outputs. `auto` includes the ones that hold page content and skips ads and widgets. `true` includes every iframe; `false` includes none.",
							},
							{
								name: "parsers",
								shape: {
									kind: "group",
									fields: [
										{
											name: "pdf",
											shape: {
												kind: "group",
												fields: [
													{
														name: "startPage",
														shape: { kind: "number", min: 1 },
														help: "First page to parse, starting at 1.",
													},
													{
														name: "endPage",
														shape: { kind: "number", min: 1 },
														help: "Last page to parse. Defaults to the end of the document.",
													},
													{
														name: "ocr",
														shape: {
															kind: "choice",
															options: "ocr",
															default: "off",
														},
														help: "`auto` reads scanned pages with OCR. Adds 1 credit per page read.",
													},
													{
														name: "includeNumberedPages",
														shape: { kind: "flag", default: false },
														help: "Start each PDF page with a `<!-- page N -->` marker, where `N` is the original page number. Skips the cache.",
													},
												],
											},
											help: "Page range, OCR, and page markers for PDFs.",
										},
									],
								},
								help: "Options for parsing documents such as PDFs.",
							},
						],
					},
					help: "Browser and content settings for every output.",
				},
				{
					name: "markdownParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "includeLinks",
								shape: { kind: "flag", default: true },
								help: "Keep link URLs in the Markdown (`html-conversion` only).",
							},
							{
								name: "includeImages",
								shape: { kind: "flag", default: false },
								help: "Include image references in the Markdown (`html-conversion` only).",
							},
							{
								name: "inlineImages",
								shape: {
									kind: "choice",
									options: "inlineImages",
									default: "placeholder",
								},
								help: "How to write base64 images: `placeholder` shortens them, `preserve` keeps them in full. Needs `includeImages` (`html-conversion` only).",
							},
							{
								name: "sourcePreference",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "sourcePreference" },
								},
								help: "Where to get the Markdown, in order of preference. `html-conversion` converts the page; `markdown-direct` uses Markdown the site publishes.",
							},
						],
					},
					help: "Options for the `markdown` output. Use with `formats.markdown: true`.",
					format: { name: "markdown", needsThis: false },
				},
				{
					name: "screenshotParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "area",
								shape: {
									kind: "variants",
									variants: [
										{
											title: "Viewport or full page",
											shape: { kind: "choice", options: "area" },
										},
										{
											title: "Element",
											shape: {
												kind: "group",
												fields: [
													{
														name: "selector",
														shape: { kind: "text", long: true },
														required: true,
														help: "CSS selector matching exactly one visible element.",
													},
												],
											},
										},
										{
											title: "Rectangle",
											shape: {
												kind: "group",
												fields: [
													{
														name: "x",
														shape: { kind: "number", min: 0, max: 100000 },
														required: true,
														help: "Left edge of the capture, in pixels from the document origin.",
													},
													{
														name: "y",
														shape: { kind: "number", min: 0, max: 100000 },
														required: true,
														help: "Top edge of the capture, in pixels from the document origin.",
													},
													{
														name: "width",
														shape: { kind: "number", min: 1, max: 7680 },
														required: true,
														help: "Width of the capture in pixels.",
													},
													{
														name: "height",
														shape: { kind: "number", min: 1, max: 100000 },
														required: true,
														help: "Height of the capture in pixels.",
													},
												],
											},
										},
									],
								},
								help: "What to capture: `viewport`, `fullPage`, one element, or a rectangle. Up to 40 megapixels.",
							},
							{
								name: "format",
								shape: { kind: "choice", options: "format", default: "png" },
								help: "Image format for the screenshot.",
							},
						],
					},
					help: "Options for the `screenshot` output. Use with `formats.screenshot: true`.",
					format: { name: "screenshot", needsThis: false },
				},
				{
					name: "imageParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "enrich",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "enrich" },
								},
								help: "Extra details for each image: `dimensions` adds `width` and `height`, `classification` says what it shows, and `file` adds a hosted `fileUrl`.",
							},
							{
								name: "dedupe",
								shape: { kind: "choice", options: "dedupe", default: "none" },
								help: "`visual` drops duplicate images and keeps the largest copy.",
							},
						],
					},
					help: "Options for the `images` output. Use with `formats.images: true`.",
					format: { name: "images", needsThis: false },
				},
				{
					name: "parseParams",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "CSS rules",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "custom" },
											help: "Extract fields with custom CSS rules. The default when `type` is omitted.",
										},
										{
											name: "rules",
											shape: {
												kind: "json",
												example:
													'{\n  "title": "h1",\n  "links": {\n    "selector": "a",\n    "type": "list",\n    "output": "@href"\n  }\n}',
											},
											required: true,
											help: "Output field names mapped to a CSS selector, such as `h1` or `a@href`, or a rule object. Up to 100 fields, nested up to 5 levels.",
										},
									],
								},
							},
							{
								title: "Prebuilt parser",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "prebuilt" },
											required: true,
											help: "Use a prebuilt parser instead of custom rules.",
										},
										{
											name: "parser",
											shape: { kind: "choice", options: "parser" },
											required: true,
											help: "Prebuilt parser to use. See every supported site and its output at https://docs.context.dev/scrape/prebuilt-parsers.",
										},
										{
											name: "sort",
											shape: { kind: "choice", options: "sort" },
											help: "Order of reviews for `google-maps-reviews`: `newest` (default), `oldest`, `relevant`, `highest`, or `lowest`. Only this parser accepts it.",
										},
										{
											name: "limit",
											shape: { kind: "number", min: 1, max: 1000 },
											help: "Maximum number of reviews, comments, or posts to return. Defaults to 100. Works with `google-maps-reviews` and the Reddit parsers.",
										},
										{
											name: "zip",
											shape: { kind: "text" },
											help: "Delivery ZIP or postal code that `amazon-search`, `amazon-product`, `amazon-pricing`, and `amazon-bestsellers` localize prices, availability, delivery, offers, and ads to, in the format of the URL's marketplace (for example `10001`, `M5V 2T6`, `SW1A 1AA`, or `10115`). Without it, amazon.com picks a location from the exit IP and the other marketplaces deliver to their capital (`M5V 2T6`, `EC1A 1BB`, `10115`). Only these parsers accept it.",
										},
									],
								},
							},
						],
					},
					help: "Your own CSS rules or a prebuilt parser, for the `parsed` output. Required with `formats.parse: true`.",
					format: { name: "parse", needsThis: true },
				},
				{
					name: "productParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "dedupeImages",
								shape: { kind: "flag", default: false },
								help: "Drop duplicate product images and keep the largest copy.",
							},
						],
					},
					help: "Options for the `product` output. Use with `formats.product: true`.",
					format: { name: "product", needsThis: false },
				},
				{
					name: "highlightsParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "query",
								shape: { kind: "text", long: true },
								required: true,
								help: "Question or topic to find relevant passages for.",
							},
							{
								name: "maxCharacters",
								shape: { kind: "number", min: 100, max: 20000, default: 4000 },
								help: "Maximum combined length of the returned passages, in characters.",
							},
						],
					},
					help: "Query for the `highlights` output. Required with `formats.highlights: true`.",
					format: { name: "highlights", needsThis: true },
				},
				{
					name: "jsonParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "schema",
								shape: {
									kind: "json",
									example:
										'{\n  "type": "object",\n  "properties": {\n    "name": {\n      "type": "string",\n      "description": "Product name."\n    },\n    "price": {\n      "type": "number",\n      "description": "Current price as a plain number."\n    },\n    "inStock": {\n      "type": "boolean"\n    }\n  },\n  "required": [\n    "name"\n  ],\n  "additionalProperties": false\n}',
								},
								required: true,
								help: "JSON Schema for the object you want back, not an example. Must describe a top-level object, up to 50 KB. Make fields nullable when a page may not state them.",
							},
							{
								name: "instructions",
								shape: { kind: "text", long: true },
								help: "Extra guidance, such as which facts to prefer.",
							},
						],
					},
					help: "Schema and instructions for the `json` output. Required with `formats.json: true`.",
					format: { name: "json", needsThis: true },
				},
				{
					name: "networkParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "urls",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "https://*/api/events/*/prices*"\n]',
								},
								required: true,
								help: "Full-URL patterns where `*` matches any characters.",
							},
						],
					},
					help: "URL patterns for the `network` output. Required with `formats.network: true`.",
					format: { name: "network", needsThis: true },
				},
				{
					name: "changesParams",
					shape: {
						kind: "group",
						fields: [
							{
								name: "diff",
								shape: { kind: "flag", default: false },
								help: "Also return the lines added and removed since your last scrape, as `changes.data.diff`.",
							},
							{
								name: "streamId",
								shape: { kind: "text" },
								help: "Name for a separate change history. Scrapes are compared only with others that use the same `streamId`.",
							},
							{
								name: "compareBy",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "compareBy" },
								},
								help: "What counts as a change: `content` compares the page content, `etag` compares its `ETag` header. Any one can trigger it. `etag` falls back to `content` when the page has none.",
							},
						],
					},
					help: "Options for the `changes` output. Use with `formats.changes: true`.",
					format: { name: "changes", needsThis: false },
				},
				{
					name: "maxAgeMs",
					shape: {
						kind: "number",
						min: 0,
						max: 31536000000,
						default: 259200000,
					},
					help: "Maximum age of a cached result, in milliseconds. `0` always fetches fresh. Defaults to 3 days.",
				},
				{
					name: "allowPartialFormats",
					shape: { kind: "flag", default: false },
					help: "When keyless, return requested Markdown, HTML or custom parse results and report a per-output error for screenshots, images, bytes, JSON, highlights or product data. Requires at least one supported output. Other restrictions and authenticated requests are unchanged.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time. `return-partial` requires at least 5000 ms. On `POST /web/scrape`, a single late output fails with `REQUEST_TIMEOUT` inside a 200 response either way.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"GET /org/usage": {
		method: "get",
		path: "/org/usage",
		cost: "0 credits",
		params: [],
		input: { kind: "group", fields: [] },
	},
	"GET /org/usage/history": {
		method: "get",
		path: "/org/usage/history",
		cost: "0 credits",
		params: [
			{ name: "from", in: "query" },
			{ name: "to", in: "query" },
			{ name: "interval", in: "query" },
			{ name: "group_by", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "from",
					shape: { kind: "text", example: "2026-09-01T00:00:00Z" },
					help: "Start of the range. Defaults to 24 hours before `to` for `hour`, 30 days for `day`, and 366 days for `month`.",
				},
				{
					name: "to",
					shape: { kind: "text", example: "2026-10-01T00:00:00Z" },
					help: "End of the range. Defaults to now.",
				},
				{
					name: "interval",
					shape: { kind: "choice", options: "interval", default: "day" },
					help: "Bucket size. `hour` covers up to 7 days; `day` and `month` cover up to 366 days.",
				},
				{
					name: "group_by",
					shape: { kind: "choice", options: "group_by" },
					help: "Split each bucket by endpoint path, API key, or HTTP status code.",
				},
			],
		},
	},
	"POST /webhooks/deliveries": {
		method: "post",
		path: "/webhooks/deliveries",
		cost: "0 credits",
		params: [],
		input: {
			kind: "variants",
			variants: [
				{
					title: "By Batch",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "batch" },
								required: true,
								help: "List batch webhook deliveries.",
							},
							{
								name: "batch_id",
								shape: { kind: "text" },
								help: "Filter by batch ID.",
							},
							{
								name: "status",
								shape: { kind: "choice", options: "status" },
								help: "Filter by delivery status.",
							},
							{
								name: "created_after",
								shape: { kind: "text", example: "2026-09-01T00:00:00Z" },
								help: "Only include deliveries created after this time.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "limit",
								shape: { kind: "number", min: 1, max: 100, default: 25 },
								help: "Maximum number of deliveries to return per page.",
							},
							{
								name: "cursor",
								shape: { kind: "text" },
								help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
							},
						],
					},
				},
				{
					title: "By Monitor",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "monitor" },
								required: true,
								help: "List monitor webhook deliveries.",
							},
							{
								name: "monitor_id",
								shape: { kind: "text" },
								help: "Filter by monitor ID.",
							},
							{
								name: "run_id",
								shape: { kind: "text" },
								help: "Filter by monitor run ID.",
							},
							{
								name: "status",
								shape: { kind: "choice", options: "status" },
								help: "Filter by delivery status.",
							},
							{
								name: "created_after",
								shape: { kind: "text", example: "2026-09-01T00:00:00Z" },
								help: "Only include deliveries created after this time.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "limit",
								shape: { kind: "number", min: 1, max: 100, default: 25 },
								help: "Maximum number of deliveries to return per page.",
							},
							{
								name: "cursor",
								shape: { kind: "text" },
								help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
							},
						],
					},
				},
			],
		},
	},
	"GET /webhooks/deliveries/{delivery_id}": {
		method: "get",
		path: "/webhooks/deliveries/{delivery_id}",
		cost: "0 credits",
		params: [
			{ name: "delivery_id", in: "path" },
			{ name: "tags", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "delivery_id",
					shape: { kind: "text" },
					required: true,
					help: "ID of the delivery.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
			],
		},
	},
	"GET /webhooks/deliveries/{delivery_id}/attempts": {
		method: "get",
		path: "/webhooks/deliveries/{delivery_id}/attempts",
		cost: "0 credits",
		params: [
			{ name: "delivery_id", in: "path" },
			{ name: "tags", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "delivery_id",
					shape: { kind: "text" },
					required: true,
					help: "ID of the delivery.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 25 },
					help: "Maximum number of attempts to return per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /webhooks/deliveries/{delivery_id}/retry": {
		method: "post",
		path: "/webhooks/deliveries/{delivery_id}/retry",
		cost: "0 credits",
		params: [
			{ name: "delivery_id", in: "path" },
			{ name: "Idempotency-Key", in: "header" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "delivery_id",
					shape: { kind: "text" },
					required: true,
					help: "ID of the delivery.",
				},
				{
					name: "Idempotency-Key",
					shape: { kind: "text" },
					help: "Unique key for this retry. Sending the same key again never resends the payload.",
				},
				{
					name: "force",
					shape: { kind: "flag", default: false },
					help: "Resend even if the delivery already succeeded.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
			],
		},
	},
	"POST /news/search": {
		method: "post",
		path: "/news/search",
		cost: "1 credit per 10 results",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "searchBy",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "By natural language",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "natural_language" },
											required: true,
											help: "Set to `natural_language` to search all news in plain language.",
										},
										{
											name: "query",
											shape: { kind: "text", long: true },
											required: true,
											help: "What to search for, in plain language, such as `chip export restrictions to China`.",
										},
									],
								},
							},
							{
								title: "By company",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "entity" },
											required: true,
											help: "Set to `entity` to find news about a specific company.",
										},
										{
											name: "entity",
											shape: {
												kind: "variants",
												variants: [
													{
														title: "By name",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "type",
																	shape: { kind: "fixed", value: "name" },
																	required: true,
																	help: "Set to `name` to identify the company by name.",
																},
																{
																	name: "name",
																	shape: { kind: "text" },
																	required: true,
																	help: "Company name, such as `Stripe`.",
																},
															],
														},
													},
													{
														title: "By domain",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "type",
																	shape: { kind: "fixed", value: "domain" },
																	required: true,
																	help: "Set to `domain` to identify the company by website domain.",
																},
																{
																	name: "domain",
																	shape: { kind: "text" },
																	required: true,
																	help: "Company website domain, such as `apple.com`.",
																},
															],
														},
													},
													{
														title: "By ticker",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "type",
																	shape: { kind: "fixed", value: "ticker" },
																	required: true,
																	help: "Set to `ticker` to identify a publicly traded company.",
																},
																{
																	name: "ticker",
																	shape: { kind: "text" },
																	required: true,
																	help: "Stock ticker symbol, such as `AAPL`.",
																},
																{
																	name: "exchange",
																	shape: {
																		kind: "choice",
																		options: "exchange",
																	},
																	help: "Exchange the ticker trades on. Use it when a ticker is listed on more than one.",
																},
															],
														},
													},
													{
														title: "By ISIN",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "type",
																	shape: { kind: "fixed", value: "isin" },
																	required: true,
																	help: "Set to `isin` to identify the company by its International Securities Identification Number.",
																},
																{
																	name: "isin",
																	shape: { kind: "text" },
																	required: true,
																	help: "International Securities Identification Number, such as `US0378331005`.",
																},
															],
														},
													},
												],
											},
											required: true,
											help: "Company to search for, by name, domain, ticker, or ISIN.",
										},
									],
								},
							},
						],
					},
					required: true,
					help: "Search for news about one company, or search all news in plain language.",
				},
				{
					name: "filterBy",
					shape: {
						kind: "group",
						fields: [
							{
								name: "sourceDomain",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Only return articles from these publisher domains, such as `reuters.com`.",
							},
							{
								name: "sourceCountry",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "sourceCountry" },
								},
								help: "Only return articles from publishers in these countries, as ISO 3166-1 alpha-2 codes such as `us`.",
							},
							{
								name: "articleLanguage",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "articleLanguage" },
								},
								help: "Only return articles in these languages, as ISO 639 codes such as `en`.",
							},
							{
								name: "articleType",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "articleType" },
								},
								help: "Only return these types of coverage, such as `press_release`.",
							},
							{
								name: "date",
								shape: {
									kind: "group",
									fields: [
										{
											name: "from",
											shape: { kind: "number" },
											help: "Inclusive start of the publish date range, in epoch milliseconds.",
										},
										{
											name: "to",
											shape: { kind: "number" },
											help: "Inclusive end of the publish date range, in epoch milliseconds.",
										},
									],
								},
								help: "Publish date range, in epoch milliseconds. `from` must not be later than `to`.",
							},
							{
								name: "primaryOnly",
								shape: { kind: "flag" },
								help: "For company searches, return only articles with `match.level` set to `primary`. Defaults to false.",
							},
						],
					},
					help: "Narrow results by one of `sourceDomain`, `sourceCountry`, `articleLanguage`, or `articleType`, plus an optional `date`.",
				},
				{
					name: "sortBy",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "choice", options: "type" },
								required: true,
								help: "`newest` puts the most recently published articles first; `relevance` puts the closest matches first.",
							},
						],
					},
					help: "How to order results. Company searches default to `newest`; plain-language searches always use `relevance`.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 10 },
					help: "Maximum number of articles to return per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /scholar/search": {
		method: "post",
		path: "/scholar/search",
		cost: "1 credit per 10 results",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "query",
					shape: { kind: "text", long: true },
					required: true,
					help: "Topic or question to search for. Add an `arxiv:`, `pmcid:`, `pmid:`, or `doi:` ID to search inside one paper, such as `protein folding pmid:34265844`, or send just the ID.",
				},
				{
					name: "filterBy",
					shape: {
						kind: "group",
						fields: [
							{
								name: "date",
								shape: {
									kind: "group",
									fields: [
										{
											name: "from",
											shape: { kind: "number" },
											help: "Inclusive start date, in Unix milliseconds.",
										},
										{
											name: "to",
											shape: { kind: "number" },
											help: "Inclusive end date, in Unix milliseconds.",
										},
									],
								},
								help: "Publication date range. Undated papers are excluded.",
							},
						],
					},
					help: "Filter by publication date.",
				},
				{
					name: "sort",
					shape: { kind: "choice", options: "sort2", default: "relevance" },
					help: "`relevance` puts the closest matches first. `date_desc` puts the newest first and undated papers last. Both cover the top 250 matches.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 250, default: 10 },
					help: "Maximum number of papers to return per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /web/answers": {
		method: "post",
		path: "/web/answers",
		cost: "10 or 100 credits",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "mode",
					shape: { kind: "choice", options: "mode" },
					help: "`fast` (10 credits) answers quickly, in up to 30 seconds. `ultra` (100 credits, the default) reads more sources for deeper research, in up to 50 seconds.",
				},
				{
					name: "task",
					shape: { kind: "text", long: true },
					required: true,
					help: "What to research, in plain language, up to 2000 characters. Add domains or URLs to focus the research.",
				},
				{
					name: "json_format",
					shape: { kind: "json" },
					help: 'Example of the answer you want back, not a JSON Schema. Values that can\'t be found come back as `null`. Up to 8 levels deep, 500 values, and 16,000 characters. Defaults to `{ "result": "" }`.',
				},
				{
					name: "controls",
					shape: {
						kind: "group",
						fields: [
							{
								name: "sources",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Only use these sites, sections, or pages. `example.com` covers the whole site and its subdomains, `example.com/docs` one section, and `example.com/docs/setup.html` one page.",
							},
							{
								name: "excludeSources",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Never use these sites, sections, or pages. Same format as `sources`.",
							},
						],
					},
					help: "Choose which sites the research can use.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"POST /parse": {
		method: "post",
		path: "/parse",
		cost: "From 1 credit",
		params: [
			{ name: "extension", in: "query" },
			{ name: "includeLinks", in: "query" },
			{ name: "includeImages", in: "query" },
			{ name: "shortenBase64Images", in: "query" },
			{ name: "useMainContentOnly", in: "query" },
			{ name: "ocr", in: "query" },
			{ name: "forceOcr", in: "query" },
			{ name: "describeFigures", in: "query" },
			{ name: "includeNumberedPages", in: "query" },
			{ name: "pdf", in: "query" },
			{ name: "client", in: "query" },
			{ name: "zdr", in: "query" },
			{ name: "tags", in: "query" },
		],
		file: true,
		input: {
			kind: "group",
			fields: [
				{
					name: "extension",
					shape: { kind: "choice", options: "extension" },
					help: "File type, such as `pdf`, `docx`, `xlsx`, `pptx`, `html`, `csv`, `png`, or `warc.gz`. Send it when `Content-Type` is missing or generic.",
				},
				{
					name: "includeLinks",
					shape: { kind: "flag", default: true },
					help: "Keep link URLs in the Markdown.",
				},
				{
					name: "includeImages",
					shape: { kind: "flag", default: false },
					help: "Include image references in the Markdown.",
				},
				{
					name: "shortenBase64Images",
					shape: { kind: "flag", default: true },
					help: "Shorten inline base64 image data.",
				},
				{
					name: "useMainContentOnly",
					shape: { kind: "flag", default: false },
					help: "Keep only the main content, without navigation, headers, footers, or sidebars. Works on HTML-like files.",
				},
				{
					name: "ocr",
					shape: { kind: "flag", default: false },
					help: "Read text in images and scanned PDF pages. Adds 1 credit per page read.",
				},
				{
					name: "forceOcr",
					shape: { kind: "flag", default: false },
					help: "Read every PDF page with OCR, even pages that already have text. Turns on `ocr`. Adds 1 credit per page read.",
				},
				{
					name: "describeFigures",
					shape: { kind: "flag", default: false },
					help: "Describe charts, diagrams, maps, and pictures in a PDF in words, so figures are searchable. Added after each caption as a `> **[Figure description]**` quote, without exact values. Adds 1 credit per page with a described figure.",
				},
				{
					name: "includeNumberedPages",
					shape: { kind: "flag", default: false },
					help: "Start each PDF page with a `<!-- page N -->` marker, where `N` is the original page number.",
				},
				{
					name: "pdf",
					shape: {
						kind: "group",
						fields: [
							{
								name: "start",
								shape: { kind: "number", min: 1 },
								help: "First page to parse, starting at 1.",
							},
							{
								name: "end",
								shape: { kind: "number", min: 1 },
								help: "Last page to parse. Defaults to the end of the document.",
							},
						],
					},
					help: 'PDF page range as a JSON object, such as `{"start": 2, "end": 5}`.',
				},
				{
					name: "client",
					shape: { kind: "text" },
					help: "Client identifier for usage attribution.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
			],
		},
	},
	"GET /web/urls": {
		method: "get",
		path: "/web/urls",
		cost: "From 1 credit",
		params: [
			{ name: "domain", in: "query" },
			{ name: "includeSubdomains", in: "query" },
			{ name: "maxLinks", in: "query" },
			{ name: "sitemapUrl", in: "query" },
			{ name: "urlRegex", in: "query" },
			{ name: "excludeUrlRegex", in: "query" },
			{ name: "search", in: "query" },
			{ name: "headers", in: "query" },
			{ name: "customProxy", in: "query" },
			{ name: "maxAgeMs", in: "query" },
			{ name: "timeoutOpts", in: "query" },
			{ name: "zdr", in: "query" },
			{ name: "tags", in: "query" },
			{ name: "policies", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "domain",
					shape: { kind: "text", example: "stripe.com" },
					required: true,
					help: "Domain to map, such as `stripe.com`.",
				},
				{
					name: "includeSubdomains",
					shape: { kind: "flag", default: false },
					help: "Include URLs on subdomains.",
				},
				{
					name: "maxLinks",
					shape: { kind: "number", min: 1, max: 100000, default: 10000 },
					help: "Maximum number of URLs to return.",
				},
				{
					name: "sitemapUrl",
					shape: { kind: "text" },
					help: "Use this sitemap instead of discovering one. Must be on the domain or a subdomain.",
				},
				{
					name: "urlRegex",
					shape: { kind: "text", example: "^https?://[^/]+/blog/" },
					help: "Only return URLs matching this regex. Only matches count toward `maxLinks`.",
				},
				{
					name: "excludeUrlRegex",
					shape: { kind: "text", example: "/tag/|/author/" },
					help: "Leave out URLs matching this regex, even when they match `urlRegex`.",
				},
				{
					name: "search",
					shape: {
						kind: "text",
						example: "help center and troubleshooting articles",
					},
					help: "Topic or phrase to look for. Returns matching URLs, most relevant first. Adds 1 credit.",
				},
				{
					name: "headers",
					shape: { kind: "pairs" },
					help: "HTTP headers to send to the site. Credentials such as `Cookie` or `Authorization` skip the cache.",
				},
				{
					name: "customProxy",
					shape: {
						kind: "group",
						fields: [
							{
								name: "host",
								shape: { kind: "text" },
								required: true,
								help: "Public hostname or IPv4 address of the proxy, without protocol or port.",
							},
							{
								name: "port",
								shape: { kind: "number", min: 1, max: 65535 },
								required: true,
								help: "Port the proxy listens on, from 1 to 65535.",
							},
							{
								name: "username",
								shape: { kind: "text" },
								help: "Username for proxy authentication, if it needs one.",
							},
							{
								name: "password",
								shape: { kind: "text" },
								help: "Password for proxy authentication, if it needs one.",
							},
						],
					},
					help: "Your own HTTP proxy. The site is fetched only through it, uncached.",
				},
				{
					name: "maxAgeMs",
					shape: {
						kind: "number",
						min: 0,
						max: 31536000000,
						default: 172800000,
					},
					help: "Maximum age of a cached result, in milliseconds. `0` always fetches fresh. Defaults to 2 days.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
				{
					name: "policies",
					shape: { kind: "list", item: { kind: "text" } },
					help: "Comma-separated IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"POST /web/crawl": {
		method: "post",
		path: "/web/crawl",
		cost: "1 credit per page",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "url",
					shape: { kind: "text" },
					required: true,
					help: "Start URL, including `http://` or `https://`.",
				},
				{
					name: "maxPages",
					shape: { kind: "number", min: 1, max: 500, default: 100 },
					help: "Maximum number of pages to crawl.",
				},
				{
					name: "maxDepth",
					shape: { kind: "number", min: 0 },
					help: "Maximum link depth from the start URL. `0` crawls only the start URL. Omit for no depth limit.",
				},
				{
					name: "urlRegex",
					shape: { kind: "text", example: "^https?://[^/]+/blog/" },
					help: "Only crawl URLs matching this regex.",
				},
				{
					name: "excludeUrlRegex",
					shape: { kind: "text", example: "/tag/|/author/" },
					help: "Skip URLs matching this regex, even when they match `urlRegex`. The start URL is always scraped.",
				},
				{
					name: "includeLinks",
					shape: { kind: "flag", default: true },
					help: "Keep link URLs in the Markdown (`html-conversion` only).",
				},
				{
					name: "includeImages",
					shape: { kind: "flag", default: false },
					help: "Include image references in the Markdown (`html-conversion` only).",
				},
				{
					name: "shortenBase64Images",
					shape: { kind: "flag", default: true },
					help: "Shorten inline base64 image data (`html-conversion` only).",
				},
				{
					name: "useMainContentOnly",
					shape: { kind: "flag", default: false },
					help: "Keep only the main content, without navigation, headers, footers, or sidebars.",
				},
				{
					name: "sourcePreference",
					shape: {
						kind: "list",
						item: { kind: "choice", options: "sourcePreference" },
					},
					help: "Where to get the Markdown, in order of preference. `html-conversion` converts the page; `markdown-direct` uses Markdown the site publishes.",
				},
				{
					name: "followSubdomains",
					shape: { kind: "flag", default: false },
					help: "Follow links to subdomains, such as `docs.example.com` from `example.com`.",
				},
				{
					name: "pdf",
					shape: {
						kind: "group",
						fields: [
							{
								name: "shouldParse",
								shape: { kind: "flag", default: true },
								help: "Parse PDFs. When `false`, PDFs are left out of the results and don't count as failures.",
							},
							{
								name: "start",
								shape: { kind: "number", min: 1 },
								help: "First page to parse, starting at 1.",
							},
							{
								name: "end",
								shape: { kind: "number", min: 1 },
								help: "Last page to parse. Defaults to the end of the document.",
							},
							{
								name: "ocr",
								shape: { kind: "flag", default: false },
								help: "Read scanned PDF pages with OCR. Pages that already have text are kept as is.",
							},
						],
					},
					help: "Whether to parse PDFs and which pages to read.",
				},
				{
					name: "includeFrames",
					shape: {
						kind: "variants",
						variants: [
							{ title: "True or false", shape: { kind: "flag" } },
							{ title: "Auto", shape: { kind: "fixed", value: "auto" } },
						],
					},
					help: "Which iframes to include in each page's Markdown. `auto` includes the ones that hold page content and skips ads and widgets. `true` includes every iframe; `false` includes none.",
				},
				{
					name: "includeSelectors",
					shape: { kind: "list", item: { kind: "text", long: true } },
					help: "Keep only elements matching these CSS selectors.",
				},
				{
					name: "excludeSelectors",
					shape: { kind: "list", item: { kind: "text", long: true } },
					help: "Remove elements matching these CSS selectors. Overrides `includeSelectors`.",
				},
				{
					name: "maxAgeMs",
					shape: { kind: "number", min: 0, max: 2592000000, default: 86400000 },
					help: "Maximum age of a cached result, in milliseconds. `0` always fetches fresh. Defaults to 1 day.",
				},
				{
					name: "waitForMs",
					shape: { kind: "number", min: 0, max: 30000, default: 3500 },
					help: "Time to wait after each page loads, in milliseconds. `timeoutOpts.milliseconds` must be at least 10000 ms longer, or the request fails with `TIMEOUT_TOO_SHORT_FOR_WAIT`.",
				},
				{
					name: "settleAnimations",
					shape: { kind: "flag", default: false },
					help: "Let CSS animations and transitions settle before reading each page.",
				},
				{
					name: "stopAfterMs",
					shape: { kind: "number", min: 10000, max: 110000, default: 80000 },
					help: "Time budget for the crawl, in milliseconds. When it runs out, you get the pages collected so far.",
				},
				{
					name: "country",
					shape: { kind: "choice", options: "country" },
					help: "Country to fetch from, as an ISO 3166-1 alpha-2 code.",
				},
				{
					name: "customProxy",
					shape: {
						kind: "group",
						fields: [
							{
								name: "host",
								shape: { kind: "text" },
								required: true,
								help: "Public hostname or IPv4 address of the proxy, without protocol or port.",
							},
							{
								name: "port",
								shape: { kind: "number", min: 1, max: 65535 },
								required: true,
								help: "Port the proxy listens on, from 1 to 65535.",
							},
							{
								name: "username",
								shape: { kind: "text" },
								help: "Username for proxy authentication, if it needs one.",
							},
							{
								name: "password",
								shape: { kind: "text" },
								help: "Password for proxy authentication, if it needs one.",
							},
						],
					},
					help: "Your own HTTP proxy. Every page is fetched only through it, uncached. Can't be combined with `country`.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"POST /people/enrich": {
		method: "post",
		path: "/people/enrich",
		cost: "20 credits per match",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "social_urls",
					shape: { kind: "list", item: { kind: "text" } },
					help: "Public profile URLs for the person. One is enough to identify them.",
				},
				{
					name: "name",
					shape: {
						kind: "group",
						fields: [
							{
								name: "first",
								shape: { kind: "text" },
								help: "First or given name.",
							},
							{
								name: "last",
								shape: { kind: "text" },
								help: "Last or family name.",
							},
						],
					},
					help: "Name of the person. Without an email or profile URL, send `first`, `last`, and `company`, `education`, or `location`.",
				},
				{
					name: "email",
					shape: { kind: "text" },
					help: "Work email address of the person. Free and disposable email providers return 422.",
				},
				{
					name: "company",
					shape: {
						kind: "group",
						fields: [
							{
								name: "name",
								shape: { kind: "text" },
								help: "Name of a company associated with the person.",
							},
							{
								name: "domain",
								shape: { kind: "text" },
								help: "Website domain of a company associated with the person.",
							},
						],
					},
					help: "Company associated with the person. Send a `name`, a `domain`, or both.",
				},
				{
					name: "education",
					shape: {
						kind: "list",
						item: {
							kind: "group",
							fields: [
								{
									name: "institution",
									shape: {
										kind: "group",
										fields: [
											{
												name: "name",
												shape: { kind: "text" },
												help: "Name of the school or university.",
											},
											{
												name: "domain",
												shape: { kind: "text" },
												help: "Website domain of the school or university.",
											},
										],
									},
									help: "School or university, identified by name or domain.",
								},
								{
									name: "degree",
									shape: { kind: "text" },
									help: "Degree or qualification earned.",
								},
								{
									name: "field_of_study",
									shape: { kind: "text" },
									help: "Subject or major studied.",
								},
								{
									name: "graduation_year",
									shape: { kind: "number", min: 1900, max: 2200 },
									help: "Four-digit graduation year.",
								},
							],
						},
					},
					help: "Education history to help distinguish people with similar names.",
				},
				{
					name: "location",
					shape: {
						kind: "group",
						fields: [
							{
								name: "city",
								shape: { kind: "text" },
								help: "City associated with the person.",
							},
							{
								name: "region",
								shape: { kind: "text" },
								help: "State, province, or region associated with the person.",
							},
							{
								name: "country",
								shape: { kind: "text" },
								help: "Country associated with the person.",
							},
						],
					},
					help: "Location associated with the person. Send at least one of `city`, `region`, or `country`.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
			],
		},
	},
	"POST /brand": {
		method: "post",
		path: "/brand",
		cost: "10 credits",
		params: [],
		input: {
			kind: "variants",
			variants: [
				{
					title: "By domain",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "by_domain" },
								required: true,
								help: "Set to `by_domain` to look up a brand by domain.",
							},
							{
								name: "domain",
								shape: { kind: "text" },
								required: true,
								help: "Domain of the brand, such as `stripe.com`.",
							},
							{
								name: "force_language",
								shape: { kind: "choice", options: "force_language" },
								help: "Translate the brand's `title`, `description`, and `slogan` into this language.",
							},
							{
								name: "maxSpeed",
								shape: { kind: "flag" },
								help: "Skip slower enrichment for a faster, less detailed response.",
							},
							{
								name: "maxAgeMs",
								shape: { kind: "number" },
								help: "Maximum age of cached brand data, in milliseconds. `0` always fetches fresh. Defaults to 90 days, capped at 1 year.",
							},
							{
								name: "timeoutOpts",
								shape: {
									kind: "group",
									fields: [
										{
											name: "milliseconds",
											shape: { kind: "number", min: 1000, max: 300000 },
											required: true,
											help: "Time limit in milliseconds.",
										},
										{
											name: "behavior",
											shape: {
												kind: "choice",
												options: "behavior",
												default: "fail",
											},
											help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
										},
									],
								},
								help: "How long to wait, and what to return when time runs out.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` keeps this request out of logs and traces, and its content out of usage logs. Brand data and hosted assets may still be stored. Needs ZDR on your organization, or returns 403 `ZDR_NOT_ENABLED`.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "policies",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
								},
								help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
							},
						],
					},
				},
				{
					title: "By name",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "by_name" },
								required: true,
								help: "Set to `by_name` to look up a brand by company name.",
							},
							{
								name: "name",
								shape: { kind: "text" },
								required: true,
								help: "Company name, such as `Apple Inc`.",
							},
							{
								name: "country",
								shape: { kind: "choice", options: "country2" },
								help: "Country to prefer when resolving the company name, as a lowercase ISO 3166-1 alpha-2 code such as `us`.",
							},
							{
								name: "force_language",
								shape: { kind: "choice", options: "force_language" },
								help: "Translate the brand's `title`, `description`, and `slogan` into this language.",
							},
							{
								name: "maxSpeed",
								shape: { kind: "flag" },
								help: "Skip slower enrichment for a faster, less detailed response.",
							},
							{
								name: "maxAgeMs",
								shape: { kind: "number" },
								help: "Maximum age of cached brand data, in milliseconds. `0` always fetches fresh. Defaults to 90 days, capped at 1 year.",
							},
							{
								name: "timeoutOpts",
								shape: {
									kind: "group",
									fields: [
										{
											name: "milliseconds",
											shape: { kind: "number", min: 1000, max: 300000 },
											required: true,
											help: "Time limit in milliseconds.",
										},
										{
											name: "behavior",
											shape: {
												kind: "choice",
												options: "behavior",
												default: "fail",
											},
											help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
										},
									],
								},
								help: "How long to wait, and what to return when time runs out.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` keeps this request out of logs and traces, and its content out of usage logs. Brand data and hosted assets may still be stored. Needs ZDR on your organization, or returns 403 `ZDR_NOT_ENABLED`.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "policies",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
								},
								help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
							},
						],
					},
				},
				{
					title: "By email",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "by_email" },
								required: true,
								help: "Set to `by_email` to look up a brand from a work email address.",
							},
							{
								name: "email",
								shape: { kind: "text" },
								required: true,
								help: "Work email address, such as `jane@stripe.com`. The brand is looked up from its domain.",
							},
							{
								name: "force_language",
								shape: { kind: "choice", options: "force_language" },
								help: "Translate the brand's `title`, `description`, and `slogan` into this language.",
							},
							{
								name: "maxSpeed",
								shape: { kind: "flag" },
								help: "Skip slower enrichment for a faster, less detailed response.",
							},
							{
								name: "maxAgeMs",
								shape: { kind: "number" },
								help: "Maximum age of cached brand data, in milliseconds. `0` always fetches fresh. Defaults to 90 days, capped at 1 year.",
							},
							{
								name: "timeoutOpts",
								shape: {
									kind: "group",
									fields: [
										{
											name: "milliseconds",
											shape: { kind: "number", min: 1000, max: 300000 },
											required: true,
											help: "Time limit in milliseconds.",
										},
										{
											name: "behavior",
											shape: {
												kind: "choice",
												options: "behavior",
												default: "fail",
											},
											help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
										},
									],
								},
								help: "How long to wait, and what to return when time runs out.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` keeps this request out of logs and traces, and its content out of usage logs. Brand data and hosted assets may still be stored. Needs ZDR on your organization, or returns 403 `ZDR_NOT_ENABLED`.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "policies",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
								},
								help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
							},
						],
					},
				},
				{
					title: "By ticker",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "by_ticker" },
								required: true,
								help: "Set to `by_ticker` to look up a brand by stock ticker.",
							},
							{
								name: "ticker",
								shape: { kind: "text" },
								required: true,
								help: "Stock ticker symbol, such as `AAPL`.",
							},
							{
								name: "ticker_exchange",
								shape: { kind: "choice", options: "exchange" },
								help: "Exchange the ticker trades on. Defaults to `NASDAQ`.",
							},
							{
								name: "force_language",
								shape: { kind: "choice", options: "force_language" },
								help: "Translate the brand's `title`, `description`, and `slogan` into this language.",
							},
							{
								name: "maxSpeed",
								shape: { kind: "flag" },
								help: "Skip slower enrichment for a faster, less detailed response.",
							},
							{
								name: "maxAgeMs",
								shape: { kind: "number" },
								help: "Maximum age of cached brand data, in milliseconds. `0` always fetches fresh. Defaults to 90 days, capped at 1 year.",
							},
							{
								name: "timeoutOpts",
								shape: {
									kind: "group",
									fields: [
										{
											name: "milliseconds",
											shape: { kind: "number", min: 1000, max: 300000 },
											required: true,
											help: "Time limit in milliseconds.",
										},
										{
											name: "behavior",
											shape: {
												kind: "choice",
												options: "behavior",
												default: "fail",
											},
											help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
										},
									],
								},
								help: "How long to wait, and what to return when time runs out.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` keeps this request out of logs and traces, and its content out of usage logs. Brand data and hosted assets may still be stored. Needs ZDR on your organization, or returns 403 `ZDR_NOT_ENABLED`.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "policies",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
								},
								help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
							},
						],
					},
				},
				{
					title: "By direct URL",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "by_direct_url" },
								required: true,
								help: "Set to `by_direct_url` to extract brand data from a single page.",
							},
							{
								name: "direct_url",
								shape: { kind: "text" },
								required: true,
								help: "Full `http` or `https` URL of the page to read, such as `https://stripe.com/enterprise`.",
							},
							{
								name: "timeoutOpts",
								shape: {
									kind: "group",
									fields: [
										{
											name: "milliseconds",
											shape: { kind: "number", min: 1000, max: 300000 },
											required: true,
											help: "Time limit in milliseconds.",
										},
										{
											name: "behavior",
											shape: {
												kind: "choice",
												options: "behavior",
												default: "fail",
											},
											help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
										},
									],
								},
								help: "How long to wait, and what to return when time runs out.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` keeps this request out of logs and traces, and its content out of usage logs. Brand data and hosted assets may still be stored. Needs ZDR on your organization, or returns 403 `ZDR_NOT_ENABLED`.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "policies",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
								},
								help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
							},
						],
					},
				},
				{
					title: "By transaction",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "by_transaction" },
								required: true,
								help: "Set to `by_transaction` to identify the merchant behind a transaction descriptor.",
							},
							{
								name: "transaction_info",
								shape: { kind: "text", long: true },
								required: true,
								help: "Transaction descriptor from a card or bank statement, such as `SQ *COFFEE SHOP`.",
							},
							{
								name: "country",
								shape: { kind: "choice", options: "country2" },
								help: "Country where the transaction took place, as a lowercase ISO 3166-1 alpha-2 code such as `us`.",
							},
							{
								name: "force_language",
								shape: { kind: "choice", options: "force_language" },
								help: "Translate the brand's `title`, `description`, and `slogan` into this language.",
							},
							{
								name: "maxSpeed",
								shape: { kind: "flag" },
								help: "Skip slower enrichment for a faster, less detailed response.",
							},
							{
								name: "city",
								shape: { kind: "text" },
								help: "City where the transaction took place. Brands in this city are preferred.",
							},
							{
								name: "mcc",
								shape: {
									kind: "variants",
									variants: [
										{ title: "Text", shape: { kind: "text" } },
										{ title: "Number", shape: { kind: "number" } },
									],
								},
								help: "Merchant Category Code (MCC) from the transaction. Helps identify the type of business.",
							},
							{
								name: "phone",
								shape: {
									kind: "variants",
									variants: [
										{ title: "Text", shape: { kind: "text" } },
										{ title: "Number", shape: { kind: "number" } },
									],
								},
								help: "Merchant phone number from the transaction. Helps confirm the match.",
							},
							{
								name: "high_confidence_only",
								shape: { kind: "flag" },
								help: "Run extra checks so you only get a brand that matches with high confidence.",
							},
							{
								name: "timeoutOpts",
								shape: {
									kind: "group",
									fields: [
										{
											name: "milliseconds",
											shape: { kind: "number", min: 1000, max: 300000 },
											required: true,
											help: "Time limit in milliseconds.",
										},
										{
											name: "behavior",
											shape: {
												kind: "choice",
												options: "behavior",
												default: "fail",
											},
											help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
										},
									],
								},
								help: "How long to wait, and what to return when time runs out.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` keeps this request out of logs and traces, and its content out of usage logs. Brand data and hosted assets may still be stored. Needs ZDR on your organization, or returns 403 `ZDR_NOT_ENABLED`.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "policies",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
								},
								help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
							},
						],
					},
				},
			],
		},
	},
	"GET /brand/search": {
		method: "get",
		path: "/brand/search",
		cost: "1 credit",
		params: [
			{ name: "query", in: "query" },
			{ name: "country", in: "query" },
			{ name: "language", in: "query" },
			{ name: "autocomplete", in: "query" },
			{ name: "queryBy", in: "query" },
			{ name: "typoTolerance", in: "query" },
			{ name: "tags", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "query",
					shape: { kind: "text" },
					required: true,
					help: "Text the user has typed so far, such as `stri`, `stripe`, or `stripe.com`.",
				},
				{
					name: "country",
					shape: { kind: "choice", options: "country3" },
					help: "Only return brands in this country, as an uppercase ISO 3166-1 alpha-2 code such as `US` or `GB`.",
				},
				{
					name: "language",
					shape: { kind: "choice", options: "force_language" },
					help: "Only return brands with this primary language, such as `english` or `french`.",
				},
				{
					name: "autocomplete",
					shape: { kind: "flag", default: true },
					help: "Match as the user types, so `stri` finds Stripe. Set to `false` to match whole words only.",
				},
				{
					name: "queryBy",
					shape: { kind: "list", item: { kind: "choice", options: "queryBy" } },
					help: "Fields to search: `name`, `domain`, or both, as a comma-separated list.",
				},
				{
					name: "typoTolerance",
					shape: { kind: "number", min: 0, max: 2, default: 0 },
					help: "How many typos to allow. `0` requires exact spelling.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
			],
		},
	},
	"GET /web/naics": {
		method: "get",
		path: "/web/naics",
		cost: "10 credits",
		params: [
			{ name: "input", in: "query" },
			{ name: "minResults", in: "query" },
			{ name: "maxResults", in: "query" },
			{ name: "timeoutOpts", in: "query" },
			{ name: "zdr", in: "query" },
			{ name: "tags", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "input",
					shape: { kind: "text" },
					required: true,
					help: "Domain or name of the company to classify.",
				},
				{
					name: "minResults",
					shape: { kind: "number", min: 1, max: 10, default: 1 },
					help: "Minimum number of codes to return. Defaults to 1.",
				},
				{
					name: "maxResults",
					shape: { kind: "number", min: 1, max: 10, default: 5 },
					help: "Maximum number of codes to return, from 1 to 10. Defaults to 5.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
			],
		},
	},
	"GET /web/sic": {
		method: "get",
		path: "/web/sic",
		cost: "10 credits",
		params: [
			{ name: "input", in: "query" },
			{ name: "type", in: "query" },
			{ name: "minResults", in: "query" },
			{ name: "maxResults", in: "query" },
			{ name: "timeoutOpts", in: "query" },
			{ name: "zdr", in: "query" },
			{ name: "tags", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "input",
					shape: { kind: "text" },
					required: true,
					help: "Domain or name of the company to classify.",
				},
				{
					name: "type",
					shape: { kind: "choice", options: "type2", default: "original_sic" },
					help: "SIC list to use: `original_sic` (1987) or `latest_sec` (the current SEC list).",
				},
				{
					name: "minResults",
					shape: { kind: "number", min: 1, max: 10, default: 1 },
					help: "Minimum number of codes to return. Defaults to 1.",
				},
				{
					name: "maxResults",
					shape: { kind: "number", min: 1, max: 10, default: 5 },
					help: "Maximum number of codes to return, from 1 to 10. Defaults to 5.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "choice", options: "behavior", default: "fail" },
								help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time.",
							},
						],
					},
					help: "How long to wait, and what to return when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Comma-separated labels, such as `production,team-alpha`. Filter usage and logs by them.",
				},
			],
		},
	},
	"POST /utility/prefetch": {
		method: "post",
		path: "/utility/prefetch",
		cost: "0 credits",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "type",
					shape: { kind: "choice", options: "type3" },
					required: true,
					help: "What to prefetch. `brand` covers everything `POST /brand` returns; `styleguide` covers only the styleguide.",
				},
				{
					name: "identifier",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "By domain",
								shape: {
									kind: "group",
									fields: [
										{
											name: "domain",
											shape: { kind: "text" },
											required: true,
											help: "Domain to prefetch, such as `stripe.com`.",
										},
									],
								},
							},
							{
								title: "By email",
								shape: {
									kind: "group",
									fields: [
										{
											name: "email",
											shape: { kind: "text" },
											required: true,
											help: "Work email whose domain to prefetch. Free and disposable email providers return 422.",
										},
									],
								},
							},
						],
					},
					required: true,
					help: "Domain or work email to prefetch. Provide exactly one.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "fixed", value: "fail" },
								help: "Only `fail` is supported: the request returns 408 at the deadline.",
							},
						],
					},
					help: "Time limit for the request. It fails with 408 when time runs out.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"GET /monitors": {
		method: "get",
		path: "/monitors",
		cost: "0 credits",
		params: [
			{ name: "q", in: "query" },
			{ name: "search_by", in: "query" },
			{ name: "search_type", in: "query" },
			{ name: "status", in: "query" },
			{ name: "target_type", in: "query" },
			{ name: "change_detection_type", in: "query" },
			{ name: "tags", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "q",
					shape: { kind: "text", example: "pricing" },
					help: "Text to search for in the fields listed in `search_by`.",
				},
				{
					name: "search_by",
					shape: {
						kind: "list",
						item: { kind: "choice", options: "search_by" },
						example: '[\n  "name",\n  "url"\n]',
					},
					help: "Comma-separated fields to search with `q`. Defaults to all. For search monitors, `url` matches the query.",
				},
				{
					name: "search_type",
					shape: { kind: "choice", options: "search_type" },
					help: "How `q` matches. `prefix` (default) matches the start of words and allows one typo. `exact` matches whole words.",
				},
				{
					name: "status",
					shape: { kind: "choice", options: "status2" },
					help: "Filter by monitor status.",
				},
				{
					name: "target_type",
					shape: { kind: "choice", options: "target_type" },
					help: "Filter by target type.",
				},
				{
					name: "change_detection_type",
					shape: { kind: "choice", options: "change_detection_type" },
					help: "Filter by change detection type.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pricing",\n  "competitor"\n]',
					},
					help: "Comma-separated tags. Returns monitors that have any of them.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100 },
					help: "Maximum number of monitors to return per page. Defaults to 25.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /monitors": {
		method: "post",
		path: "/monitors",
		cost: "1, 2, or 10 credits per run",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "mode",
					shape: { kind: "fixed", value: "web" },
					help: "Monitor category. Always `web`.",
				},
				{
					name: "name",
					shape: { kind: "text", example: "Acme pricing monitor" },
					required: true,
					help: "Display name for the monitor.",
				},
				{
					name: "target",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Page target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "page" },
											required: true,
											help: "Use `page` to watch one web page.",
										},
										{
											name: "url",
											shape: {
												kind: "text",
												example: "https://acme.com/pricing",
											},
											required: true,
											help: "Public HTTP(S) URL of the page to watch.",
										},
										{
											name: "instructions",
											shape: {
												kind: "text",
												long: true,
												example:
													"Report pricing or plan availability changes. Ignore counters, timestamps, testimonials, and navigation.",
											},
											help: "Describe the changes you care about, in plain language. Uses `semantic` detection.",
										},
										{
											name: "normalize_whitespace",
											shape: { kind: "flag", default: true },
											help: "Ignore edits that only change spacing.",
										},
										{
											name: "include_selectors",
											shape: {
												kind: "list",
												item: { kind: "text", long: true },
												example: '[\n  "#attraction-details"\n]',
											},
											help: "CSS selectors for the parts of the page to watch. Defaults to the main content. Changing it resets the baseline.",
										},
										{
											name: "exclude_selectors",
											shape: {
												kind: "list",
												item: { kind: "text", long: true },
												example: '[\n  ".carousel",\n  "[id^=\\"TA_\\"]"\n]',
											},
											help: "CSS selectors for the parts of the page to ignore. Changing it resets the baseline.",
										},
										{
											name: "actions",
											shape: {
												kind: "list",
												item: {
													kind: "variants",
													variants: [
														{
															title: "Wait",
															shape: {
																kind: "group",
																fields: [
																	{
																		name: "do",
																		shape: { kind: "fixed", value: "wait" },
																		required: true,
																		help: "Use `wait` to pause for a fixed duration.",
																	},
																	{
																		name: "timeMs",
																		shape: {
																			kind: "number",
																			min: 0,
																			max: 30000,
																		},
																		required: true,
																		help: "Time to pause in milliseconds before the next action.",
																	},
																],
															},
														},
														{
															title: "Perform",
															shape: {
																kind: "group",
																fields: [
																	{
																		name: "do",
																		shape: { kind: "fixed", value: "perform" },
																		required: true,
																		help: "Use `perform` for a plain-language browser instruction.",
																	},
																	{
																		name: "action",
																		shape: { kind: "text", long: true },
																		required: true,
																		help: "One browser instruction, such as clicking a button or entering text.",
																	},
																],
															},
														},
														{
															title: "Scroll",
															shape: {
																kind: "group",
																fields: [
																	{
																		name: "do",
																		shape: { kind: "fixed", value: "scroll" },
																		required: true,
																		help: "Use `scroll` to move through the page or a container.",
																	},
																	{
																		name: "direction",
																		shape: {
																			kind: "choice",
																			options: "direction2",
																		},
																		help: "Direction to scroll.",
																	},
																	{
																		name: "amount",
																		shape: {
																			kind: "variants",
																			variants: [
																				{
																					title: "Pixels",
																					shape: {
																						kind: "number",
																						min: 1,
																						max: 100000,
																					},
																				},
																				{
																					title: "Preset",
																					shape: {
																						kind: "choice",
																						options: "amount",
																					},
																				},
																			],
																		},
																		help: "Distance per scroll: pixels, one `viewport`, or `max` to reach the end.",
																	},
																	{
																		name: "container",
																		shape: { kind: "text", long: true },
																		help: "Scroll the first container matching this CSS selector. Omit to scroll the page.",
																	},
																	{
																		name: "maxScrolls",
																		shape: { kind: "number", min: 1, max: 50 },
																		help: "Maximum number of scroll steps. Stops early when the page stops changing.",
																	},
																],
															},
														},
													],
												},
											},
											help: "Browser actions to run, in order, before each check. Requires pay as you go or a subscription. Changing it resets the baseline.",
										},
									],
								},
							},
							{
								title: "Sitemap target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "sitemap" },
											required: true,
											help: "Use `sitemap` to watch a site for added or removed URLs.",
										},
										{
											name: "url",
											shape: {
												kind: "text",
												example: "https://acme.com/sitemap.xml",
											},
											required: true,
											help: "Public HTTP(S) URL of the sitemap to watch.",
										},
										{
											name: "include",
											shape: {
												kind: "list",
												item: { kind: "text" },
												example: '[\n  "/blog/*",\n  "/pricing*"\n]',
											},
											help: "Path patterns of URLs to track, such as `/blog/*`.",
										},
										{
											name: "exclude",
											shape: {
												kind: "list",
												item: { kind: "text" },
												example: '[\n  "/legal/*",\n  "/privacy"\n]',
											},
											help: "Path patterns of URLs to ignore, such as `/legal/*`.",
										},
										{
											name: "max_urls",
											shape: {
												kind: "number",
												min: 1,
												max: 10000,
												default: 5000,
											},
											help: "Maximum number of URLs to track.",
										},
									],
								},
							},
							{
								title: "Extract target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "extract" },
											required: true,
											help: "Use `extract` to watch structured data across selected pages.",
										},
										{
											name: "url",
											shape: { kind: "text", example: "https://acme.com" },
											required: true,
											help: "Public HTTP(S) URL where page discovery starts, usually the home page.",
										},
										{
											name: "schema",
											shape: {
												kind: "json",
												example:
													'{\n  "type": "object",\n  "properties": {\n    "plans": {\n      "type": "array",\n      "items": {\n        "type": "object",\n        "properties": {\n          "name": {\n            "type": "string"\n          },\n          "price": {\n            "type": "string"\n          }\n        }\n      }\n    }\n  }\n}',
											},
											help: "JSON Schema for the data to extract, up to 20,000 characters. Also guides which pages are tracked. Defaults to a `summary` and a `key_points` list.",
										},
										{
											name: "instructions",
											shape: {
												kind: "text",
												long: true,
												example:
													"Extract every pricing plan with its monthly price and included limits.",
											},
											required: true,
											help: "Describe the facts to track and the changes to report, in plain language.",
										},
										{
											name: "max_pages",
											shape: { kind: "number", min: 1, max: 50, default: 10 },
											help: "Maximum number of pages to track.",
										},
										{
											name: "max_depth",
											shape: { kind: "number", min: 0, max: 10 },
											help: "Maximum link depth from `url`. `0` tracks only the starting page.",
										},
										{
											name: "follow_subdomains",
											shape: { kind: "flag", default: false },
											help: "Also discover pages on subdomains of the site.",
										},
									],
								},
							},
							{
								title: "Search target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "search" },
											required: true,
											help: "Use `search` to watch the web for new results about a topic.",
										},
										{
											name: "query",
											shape: {
												kind: "text",
												long: true,
												example: "Acme Corp acquisition",
											},
											required: true,
											help: "Web search query to run on every check. Supports `site:`, `-site:`, and quoted phrases.",
										},
										{
											name: "instructions",
											shape: {
												kind: "text",
												long: true,
												example:
													"Alert me when Acme announces an acquisition or a new product. Ignore opinion pieces.",
											},
											help: "Describe the new results that matter, in plain language. Defaults to `query`. Can't be used with `exact` detection.",
										},
									],
								},
							},
						],
					},
					required: true,
					help: "What to watch: a page, a sitemap, data extracted from a site, or web search results.",
				},
				{
					name: "change_detection",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Exact",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "exact" },
											required: true,
											help: "Use `exact` to compare visible text, sitemap URLs, or search results.",
										},
									],
								},
							},
							{
								title: "Semantic",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "semantic" },
											required: true,
											help: "Use `semantic` to report only changes that match the target's `instructions`.",
										},
										{
											name: "confidence_threshold",
											shape: { kind: "number", min: 0, max: 1, default: 0.75 },
											help: "Minimum confidence a change needs to be reported. Raise it for fewer, more certain alerts.",
										},
									],
								},
							},
						],
					},
					help: "How changes are judged. Defaults to `semantic` for extract targets, search targets, and pages with `instructions`; otherwise `exact`. Sitemaps support only `exact`, and extract targets only `semantic`.",
				},
				{
					name: "schedule",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Interval",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "interval" },
											required: true,
											help: "Use `interval` to run on a repeating schedule.",
										},
										{
											name: "frequency",
											shape: { kind: "number", min: 1, max: 525600 },
											required: true,
											help: "Number of `unit`s between runs, such as `6` with `hours`. The total must be between 10 minutes and 1 year.",
										},
										{
											name: "unit",
											shape: { kind: "choice", options: "unit" },
											required: true,
											help: "Time unit for `frequency`.",
										},
									],
								},
							},
						],
					},
					help: "How often the monitor runs. Defaults to once a day.",
				},
				{
					name: "webhook",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Webhook",
								shape: {
									kind: "group",
									fields: [
										{
											name: "url",
											shape: {
												kind: "text",
												example: "https://example.com/webhook",
											},
											required: true,
											help: "Public HTTP(S) URL that receives events. Slack and GovSlack webhook URLs get formatted messages.",
										},
										{
											name: "events",
											shape: {
												kind: "list",
												item: { kind: "choice", options: "events" },
												example:
													'[\n  "change.detected",\n  "run.completed"\n]',
											},
											help: "Events to send. Defaults to `change.detected`. Add `run.completed` to hear about every completed run, even when nothing changed.",
										},
										{
											name: "retry",
											shape: {
												kind: "group",
												fields: [
													{
														name: "delays_seconds",
														shape: {
															kind: "list",
															item: { kind: "number", min: 1, max: 86400 },
															example: "[\n  30,\n  300,\n  3600\n]",
														},
														help: "Delay before each automatic retry, in seconds, up to 72 hours in total. `[]` turns automatic retries off.",
													},
												],
											},
											help: "Automatic retry settings. Pass `{}` for the default schedule.",
										},
									],
								},
							},
							{ title: "None", shape: { kind: "fixed", value: null } },
						],
					},
					help: "Webhook that receives monitor events. `null` when no webhook is configured.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pricing",\n  "competitor"\n]',
					},
					help: "Labels for grouping monitors. Filter monitors, changes, and credit usage by tag.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply to every run. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"GET /monitors/{monitor_id}": {
		method: "get",
		path: "/monitors/{monitor_id}",
		cost: "0 credits",
		params: [{ name: "monitor_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
			],
		},
	},
	"PATCH /monitors/{monitor_id}": {
		method: "patch",
		path: "/monitors/{monitor_id}",
		cost: "0 credits",
		params: [{ name: "monitor_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
				{
					name: "name",
					shape: { kind: "text", example: "Acme pricing monitor" },
					help: "Display name for the monitor.",
				},
				{
					name: "status",
					shape: { kind: "choice", options: "status3" },
					help: "`paused` stops scheduled runs. `active` resumes them and runs the monitor promptly.",
				},
				{
					name: "target",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Page target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "page" },
											required: true,
											help: "Use `page` to watch one web page.",
										},
										{
											name: "url",
											shape: {
												kind: "text",
												example: "https://acme.com/pricing",
											},
											required: true,
											help: "Public HTTP(S) URL of the page to watch.",
										},
										{
											name: "instructions",
											shape: {
												kind: "text",
												long: true,
												example:
													"Report pricing or plan availability changes. Ignore counters, timestamps, testimonials, and navigation.",
											},
											help: "Describe the changes you care about, in plain language. Uses `semantic` detection.",
										},
										{
											name: "normalize_whitespace",
											shape: { kind: "flag", default: true },
											help: "Ignore edits that only change spacing.",
										},
										{
											name: "include_selectors",
											shape: {
												kind: "list",
												item: { kind: "text", long: true },
												example: '[\n  "#attraction-details"\n]',
											},
											help: "CSS selectors for the parts of the page to watch. Defaults to the main content. Changing it resets the baseline.",
										},
										{
											name: "exclude_selectors",
											shape: {
												kind: "list",
												item: { kind: "text", long: true },
												example: '[\n  ".carousel",\n  "[id^=\\"TA_\\"]"\n]',
											},
											help: "CSS selectors for the parts of the page to ignore. Changing it resets the baseline.",
										},
										{
											name: "actions",
											shape: {
												kind: "list",
												item: {
													kind: "variants",
													variants: [
														{
															title: "Wait",
															shape: {
																kind: "group",
																fields: [
																	{
																		name: "do",
																		shape: { kind: "fixed", value: "wait" },
																		required: true,
																		help: "Use `wait` to pause for a fixed duration.",
																	},
																	{
																		name: "timeMs",
																		shape: {
																			kind: "number",
																			min: 0,
																			max: 30000,
																		},
																		required: true,
																		help: "Time to pause in milliseconds before the next action.",
																	},
																],
															},
														},
														{
															title: "Perform",
															shape: {
																kind: "group",
																fields: [
																	{
																		name: "do",
																		shape: { kind: "fixed", value: "perform" },
																		required: true,
																		help: "Use `perform` for a plain-language browser instruction.",
																	},
																	{
																		name: "action",
																		shape: { kind: "text", long: true },
																		required: true,
																		help: "One browser instruction, such as clicking a button or entering text.",
																	},
																],
															},
														},
														{
															title: "Scroll",
															shape: {
																kind: "group",
																fields: [
																	{
																		name: "do",
																		shape: { kind: "fixed", value: "scroll" },
																		required: true,
																		help: "Use `scroll` to move through the page or a container.",
																	},
																	{
																		name: "direction",
																		shape: {
																			kind: "choice",
																			options: "direction2",
																		},
																		help: "Direction to scroll.",
																	},
																	{
																		name: "amount",
																		shape: {
																			kind: "variants",
																			variants: [
																				{
																					title: "Pixels",
																					shape: {
																						kind: "number",
																						min: 1,
																						max: 100000,
																					},
																				},
																				{
																					title: "Preset",
																					shape: {
																						kind: "choice",
																						options: "amount",
																					},
																				},
																			],
																		},
																		help: "Distance per scroll: pixels, one `viewport`, or `max` to reach the end.",
																	},
																	{
																		name: "container",
																		shape: { kind: "text", long: true },
																		help: "Scroll the first container matching this CSS selector. Omit to scroll the page.",
																	},
																	{
																		name: "maxScrolls",
																		shape: { kind: "number", min: 1, max: 50 },
																		help: "Maximum number of scroll steps. Stops early when the page stops changing.",
																	},
																],
															},
														},
													],
												},
											},
											help: "Browser actions to run, in order, before each check. Requires pay as you go or a subscription. Changing it resets the baseline.",
										},
									],
								},
							},
							{
								title: "Sitemap target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "sitemap" },
											required: true,
											help: "Use `sitemap` to watch a site for added or removed URLs.",
										},
										{
											name: "url",
											shape: {
												kind: "text",
												example: "https://acme.com/sitemap.xml",
											},
											required: true,
											help: "Public HTTP(S) URL of the sitemap to watch.",
										},
										{
											name: "include",
											shape: {
												kind: "list",
												item: { kind: "text" },
												example: '[\n  "/blog/*",\n  "/pricing*"\n]',
											},
											help: "Path patterns of URLs to track, such as `/blog/*`.",
										},
										{
											name: "exclude",
											shape: {
												kind: "list",
												item: { kind: "text" },
												example: '[\n  "/legal/*",\n  "/privacy"\n]',
											},
											help: "Path patterns of URLs to ignore, such as `/legal/*`.",
										},
										{
											name: "max_urls",
											shape: {
												kind: "number",
												min: 1,
												max: 10000,
												default: 5000,
											},
											help: "Maximum number of URLs to track.",
										},
									],
								},
							},
							{
								title: "Extract target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "extract" },
											required: true,
											help: "Use `extract` to watch structured data across selected pages.",
										},
										{
											name: "url",
											shape: { kind: "text", example: "https://acme.com" },
											required: true,
											help: "Public HTTP(S) URL where page discovery starts, usually the home page.",
										},
										{
											name: "schema",
											shape: {
												kind: "json",
												example:
													'{\n  "type": "object",\n  "properties": {\n    "plans": {\n      "type": "array",\n      "items": {\n        "type": "object",\n        "properties": {\n          "name": {\n            "type": "string"\n          },\n          "price": {\n            "type": "string"\n          }\n        }\n      }\n    }\n  }\n}',
											},
											help: "JSON Schema for the data to extract, up to 20,000 characters. Also guides which pages are tracked. Defaults to a `summary` and a `key_points` list.",
										},
										{
											name: "instructions",
											shape: {
												kind: "text",
												long: true,
												example:
													"Extract every pricing plan with its monthly price and included limits.",
											},
											required: true,
											help: "Describe the facts to track and the changes to report, in plain language.",
										},
										{
											name: "max_pages",
											shape: { kind: "number", min: 1, max: 50, default: 10 },
											help: "Maximum number of pages to track.",
										},
										{
											name: "max_depth",
											shape: { kind: "number", min: 0, max: 10 },
											help: "Maximum link depth from `url`. `0` tracks only the starting page.",
										},
										{
											name: "follow_subdomains",
											shape: { kind: "flag", default: false },
											help: "Also discover pages on subdomains of the site.",
										},
									],
								},
							},
							{
								title: "Search target",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "search" },
											required: true,
											help: "Use `search` to watch the web for new results about a topic.",
										},
										{
											name: "query",
											shape: {
												kind: "text",
												long: true,
												example: "Acme Corp acquisition",
											},
											required: true,
											help: "Web search query to run on every check. Supports `site:`, `-site:`, and quoted phrases.",
										},
										{
											name: "instructions",
											shape: {
												kind: "text",
												long: true,
												example:
													"Alert me when Acme announces an acquisition or a new product. Ignore opinion pieces.",
											},
											help: "Describe the new results that matter, in plain language. Defaults to `query`. Can't be used with `exact` detection.",
										},
									],
								},
							},
						],
					},
					help: "What to watch: a page, a sitemap, data extracted from a site, or web search results.",
				},
				{
					name: "change_detection",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Exact",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "exact" },
											required: true,
											help: "Use `exact` to compare visible text, sitemap URLs, or search results.",
										},
									],
								},
							},
							{
								title: "Semantic",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "semantic" },
											required: true,
											help: "Use `semantic` to report only changes that match the target's `instructions`.",
										},
										{
											name: "confidence_threshold",
											shape: { kind: "number", min: 0, max: 1, default: 0.75 },
											help: "Minimum confidence a change needs to be reported. Raise it for fewer, more certain alerts.",
										},
									],
								},
							},
						],
					},
					help: "How changes are judged. Defaults to `semantic` for extract targets, search targets, and pages with `instructions`; otherwise `exact`. Sitemaps support only `exact`, and extract targets only `semantic`.",
				},
				{
					name: "schedule",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Interval",
								shape: {
									kind: "group",
									fields: [
										{
											name: "type",
											shape: { kind: "fixed", value: "interval" },
											required: true,
											help: "Use `interval` to run on a repeating schedule.",
										},
										{
											name: "frequency",
											shape: { kind: "number", min: 1, max: 525600 },
											required: true,
											help: "Number of `unit`s between runs, such as `6` with `hours`. The total must be between 10 minutes and 1 year.",
										},
										{
											name: "unit",
											shape: { kind: "choice", options: "unit" },
											required: true,
											help: "Time unit for `frequency`.",
										},
									],
								},
							},
						],
					},
					help: "How often the monitor runs. Defaults to once a day.",
				},
				{
					name: "webhook",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Webhook",
								shape: {
									kind: "group",
									fields: [
										{
											name: "url",
											shape: {
												kind: "text",
												example: "https://example.com/webhook",
											},
											required: true,
											help: "Public HTTP(S) URL that receives events. Slack and GovSlack webhook URLs get formatted messages.",
										},
										{
											name: "events",
											shape: {
												kind: "list",
												item: { kind: "choice", options: "events" },
												example:
													'[\n  "change.detected",\n  "run.completed"\n]',
											},
											help: "Events to send. Defaults to `change.detected`. Add `run.completed` to hear about every completed run, even when nothing changed.",
										},
										{
											name: "retry",
											shape: {
												kind: "group",
												fields: [
													{
														name: "delays_seconds",
														shape: {
															kind: "list",
															item: { kind: "number", min: 1, max: 86400 },
															example: "[\n  30,\n  300,\n  3600\n]",
														},
														help: "Delay before each automatic retry, in seconds, up to 72 hours in total. `[]` turns automatic retries off.",
													},
												],
											},
											help: "Automatic retry settings. Pass `{}` for the default schedule.",
										},
									],
								},
							},
							{ title: "None", shape: { kind: "fixed", value: null } },
						],
					},
					help: "Set to `null` to remove the webhook. Changing `url` generates a new secret.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pricing",\n  "competitor"\n]',
					},
					help: "Labels for grouping monitors. Filter monitors, changes, and credit usage by tag.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply to every run. Send an empty list to remove them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"DELETE /monitors/{monitor_id}": {
		method: "delete",
		path: "/monitors/{monitor_id}",
		cost: "0 credits",
		params: [{ name: "monitor_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
			],
		},
	},
	"GET /monitors/{monitor_id}/runs": {
		method: "get",
		path: "/monitors/{monitor_id}/runs",
		cost: "0 credits",
		params: [
			{ name: "monitor_id", in: "path" },
			{ name: "status", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
				{
					name: "status",
					shape: { kind: "choice", options: "status4" },
					help: "Filter by run status.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100 },
					help: "Maximum number of runs to return per page. Defaults to 25.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"GET /monitors/{monitor_id}/runs/{run_id}": {
		method: "get",
		path: "/monitors/{monitor_id}/runs/{run_id}",
		cost: "0 credits",
		params: [
			{ name: "monitor_id", in: "path" },
			{ name: "run_id", in: "path" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
				{
					name: "run_id",
					shape: { kind: "text", example: "run_123" },
					required: true,
					help: "ID of the run.",
				},
			],
		},
	},
	"GET /monitors/{monitor_id}/changes": {
		method: "get",
		path: "/monitors/{monitor_id}/changes",
		cost: "0 credits",
		params: [
			{ name: "monitor_id", in: "path" },
			{ name: "tag", in: "query" },
			{ name: "since", in: "query" },
			{ name: "until", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
				{
					name: "tag",
					shape: { kind: "text", example: "pricing" },
					help: "Return only changes that have this tag.",
				},
				{
					name: "since",
					shape: { kind: "text", example: "2026-06-01T00:00:00Z" },
					help: "Return only changes detected at or after this time.",
				},
				{
					name: "until",
					shape: { kind: "text", example: "2026-06-28T00:00:00Z" },
					help: "Return only changes detected at or before this time.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100 },
					help: "Maximum number of changes to return per page. Defaults to 25.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"GET /monitors/runs": {
		method: "get",
		path: "/monitors/runs",
		cost: "0 credits",
		params: [
			{ name: "status", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "status",
					shape: { kind: "choice", options: "status4" },
					help: "Filter by run status.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100 },
					help: "Maximum number of runs to return per page. Defaults to 25.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"GET /monitors/credit-usage": {
		method: "get",
		path: "/monitors/credit-usage",
		cost: "0 credits",
		params: [
			{ name: "tag", in: "query" },
			{ name: "since", in: "query" },
			{ name: "until", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "tag",
					shape: { kind: "text", example: "pricing" },
					help: "Only include monitors that currently have this tag. Deleted monitors are left out.",
				},
				{
					name: "since",
					shape: { kind: "text", example: "2026-06-01T00:00:00Z" },
					help: "Count only runs created at or after this time.",
				},
				{
					name: "until",
					shape: { kind: "text", example: "2026-06-28T00:00:00Z" },
					help: "Count only runs created at or before this time.",
				},
			],
		},
	},
	"GET /monitors/limits": {
		method: "get",
		path: "/monitors/limits",
		cost: "0 credits",
		params: [],
		input: { kind: "group", fields: [] },
	},
	"GET /monitors/changes": {
		method: "get",
		path: "/monitors/changes",
		cost: "0 credits",
		params: [
			{ name: "monitor_id", in: "query" },
			{ name: "target_type", in: "query" },
			{ name: "change_detection_type", in: "query" },
			{ name: "tag", in: "query" },
			{ name: "since", in: "query" },
			{ name: "until", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					help: "Return only changes from this monitor.",
				},
				{
					name: "target_type",
					shape: { kind: "choice", options: "target_type" },
					help: "Filter by target type.",
				},
				{
					name: "change_detection_type",
					shape: { kind: "choice", options: "change_detection_type" },
					help: "Filter by change detection type.",
				},
				{
					name: "tag",
					shape: { kind: "text", example: "pricing" },
					help: "Return only changes that have this tag.",
				},
				{
					name: "since",
					shape: { kind: "text", example: "2026-06-01T00:00:00Z" },
					help: "Return only changes detected at or after this time.",
				},
				{
					name: "until",
					shape: { kind: "text", example: "2026-06-28T00:00:00Z" },
					help: "Return only changes detected at or before this time.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100 },
					help: "Maximum number of changes to return per page. Defaults to 25.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"GET /monitors/changes/{change_id}": {
		method: "get",
		path: "/monitors/changes/{change_id}",
		cost: "0 credits",
		params: [{ name: "change_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "change_id",
					shape: { kind: "text", example: "chg_123" },
					required: true,
					help: "ID of the change.",
				},
			],
		},
	},
	"POST /monitors/{monitor_id}/run": {
		method: "post",
		path: "/monitors/{monitor_id}/run",
		cost: "1, 2, or 10 credits per run",
		params: [{ name: "monitor_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
			],
		},
	},
	"POST /monitors/{monitor_id}/webhook/rotate-secret": {
		method: "post",
		path: "/monitors/{monitor_id}/webhook/rotate-secret",
		cost: "0 credits",
		params: [{ name: "monitor_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "monitor_id",
					shape: { kind: "text", example: "mon_123" },
					required: true,
					help: "ID of the monitor.",
				},
			],
		},
	},
	"POST /batch/submit": {
		method: "post",
		path: "/batch/submit",
		cost: "From 1 credit per page",
		params: [{ name: "Idempotency-Key", in: "header" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "Idempotency-Key",
					shape: { kind: "text" },
					help: "Unique key for this submission. Retrying with the same key and body returns the original batch instead of a new one.",
				},
				{
					name: "input",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Scrape",
								shape: {
									kind: "group",
									fields: [
										{
											name: "mode",
											shape: { kind: "fixed", value: "scrape" },
											required: true,
											help: "Scrape the pages in `data.urls`.",
										},
										{
											name: "data",
											shape: {
												kind: "group",
												fields: [
													{
														name: "urls",
														shape: {
															kind: "list",
															item: {
																kind: "group",
																fields: [
																	{
																		name: "url",
																		shape: {
																			kind: "text",
																			example:
																				"https://example.com/products/anvil",
																		},
																		required: true,
																		help: "URL of the page.",
																	},
																	{
																		name: "itemId",
																		shape: { kind: "text", example: "sku-1" },
																		help: "Your ID for this page, returned with its result. The same URL can use different IDs.",
																	},
																	{
																		name: "meta",
																		shape: { kind: "json" },
																		help: "Custom JSON returned unchanged with this page's result.",
																	},
																],
															},
														},
														required: true,
														help: "Pages to scrape, up to 100,000.",
													},
													{
														name: "formats",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "html",
																	shape: { kind: "flag", default: false },
																	help: "Return the rendered HTML.",
																},
																{
																	name: "markdown",
																	shape: { kind: "flag", default: false },
																	help: "Return clean Markdown of the page, or a video's transcript.",
																},
																{
																	name: "screenshot",
																	shape: { kind: "flag", default: false },
																	help: "Return a screenshot of the page.",
																},
																{
																	name: "images",
																	shape: { kind: "flag", default: false },
																	help: "Return the images found on the page.",
																},
																{
																	name: "bytes",
																	shape: { kind: "flag", default: false },
																	help: "Return the original file or response body, untouched.",
																},
																{
																	name: "parse",
																	shape: { kind: "flag", default: false },
																	help: "Return fields extracted with your CSS rules or a prebuilt parser, as `parsed`.",
																},
																{
																	name: "product",
																	shape: { kind: "flag", default: false },
																	help: "Return product details such as name, price, and availability.",
																},
																{
																	name: "highlights",
																	shape: { kind: "flag", default: false },
																	help: "Return Markdown excerpts relevant to `highlightsParams.query`.",
																},
																{
																	name: "json",
																	shape: { kind: "flag", default: false },
																	help: "Return structured data that matches your own schema (`jsonParams.schema`).",
																},
																{
																	name: "network",
																	shape: { kind: "flag", default: false },
																	help: "Return the API responses a page loads, such as the JSON behind prices, from URLs matching `networkParams.urls`. Raise `sharedParams.waitFor` for late data. Adds 1 credit and skips the cache.",
																},
																{
																	name: "changes",
																	shape: { kind: "flag", default: false },
																	help: "Report whether the page changed since your last scrape. Always reads the live page, so `maxAgeMs` is ignored. Not available with ZDR.",
																},
															],
														},
														required: true,
														help: "Outputs to return. Turn on as many as you need in one request.",
													},
													{
														name: "sharedParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "profile",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "Existing profile",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "type",
																							shape: {
																								kind: "fixed",
																								value: "existing",
																							},
																							required: true,
																							help: "Reuse a saved browser profile.",
																						},
																						{
																							name: "profileId",
																							shape: { kind: "text" },
																							required: true,
																							help: "ID of the browser profile, from `profile.id` in an earlier scrape response.",
																						},
																					],
																				},
																			},
																			{
																				title: "New profile",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "type",
																							shape: {
																								kind: "fixed",
																								value: "new",
																							},
																							required: true,
																							help: "Sign in and save a new browser profile.",
																						},
																						{
																							name: "identifier",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							required: true,
																							help: "Username or email address for the website.",
																						},
																						{
																							name: "password",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							required: true,
																							help: "Password for the website. Used to sign in and never stored.",
																						},
																						{
																							name: "description",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							help: "Label for the profile, shown by `GET /org/browser/profiles`.",
																						},
																					],
																				},
																			},
																		],
																	},
																	help: "Scrape as a signed-in user with a new or saved browser profile. Requires an HTTPS URL and either pay as you go or a subscription. Can't be combined with ZDR, custom headers, `formats.bytes`, or prebuilt parsers other than `emails`, `phone-numbers`, and `links`.",
																},
																{
																	name: "country",
																	shape: { kind: "text", example: "US" },
																	help: "Country to scrape from, as an ISO 3166-1 alpha-2 code such as `US`.",
																},
																{
																	name: "headers",
																	shape: { kind: "pairs" },
																	help: "HTTP headers to send to the site. Skips the cache.",
																},
																{
																	name: "customProxy",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "host",
																				shape: { kind: "text" },
																				required: true,
																				help: "Public hostname or IPv4 address of the proxy, without protocol or port.",
																			},
																			{
																				name: "port",
																				shape: {
																					kind: "number",
																					min: 1,
																					max: 65535,
																				},
																				required: true,
																				help: "Port the proxy listens on, from 1 to 65535.",
																			},
																			{
																				name: "username",
																				shape: { kind: "text" },
																				help: "Username for proxy authentication, if it needs one.",
																			},
																			{
																				name: "password",
																				shape: { kind: "text" },
																				help: "Password for proxy authentication, if it needs one.",
																			},
																		],
																	},
																	help: "Your own HTTP proxy. The page is fetched only through it, uncached. Can't be combined with `country`, `profile`, `productParams.dedupeImages`, or prebuilt parsers other than `emails`, `phone-numbers`, and `links`.",
																},
																{
																	name: "viewport",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "width",
																				shape: {
																					kind: "number",
																					min: 240,
																					max: 7680,
																					default: 1440,
																				},
																				help: "Browser viewport width in pixels.",
																			},
																			{
																				name: "height",
																				shape: {
																					kind: "number",
																					min: 240,
																					max: 4320,
																					default: 900,
																				},
																				help: "Browser viewport height in pixels.",
																			},
																		],
																	},
																	help: "Browser window size in pixels. Defaults to 1920 × 1080. If you set only one side, `width` defaults to 1440 and `height` to 900.",
																},
																{
																	name: "theme",
																	shape: { kind: "choice", options: "theme" },
																	help: "View the page in light or dark mode.",
																},
																{
																	name: "dismissCookies",
																	shape: { kind: "flag", default: true },
																	help: "Accept cookie banners before actions and capture.",
																},
																{
																	name: "dismissPopups",
																	shape: { kind: "flag", default: false },
																	help: "Close other popups before actions and capture.",
																},
																{
																	name: "actions",
																	shape: {
																		kind: "list",
																		item: {
																			kind: "variants",
																			variants: [
																				{
																					title: "Perform",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "perform",
																								},
																								required: true,
																								help: "Follow a plain-language instruction.",
																							},
																							{
																								name: "action",
																								shape: {
																									kind: "text",
																									long: true,
																									example:
																										"Click the product details tab",
																								},
																								required: true,
																								help: "One browser instruction, such as clicking a button or entering text.",
																							},
																						],
																					},
																				},
																				{
																					title: "Scroll",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "scroll",
																								},
																								required: true,
																								help: "Scroll the page or a container.",
																							},
																							{
																								name: "direction",
																								shape: {
																									kind: "choice",
																									options: "direction",
																									default: "down",
																								},
																								help: "Direction to scroll.",
																							},
																							{
																								name: "amount",
																								shape: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Pixels",
																											shape: {
																												kind: "number",
																												min: 1,
																												max: 100000,
																											},
																										},
																										{
																											title: "Preset",
																											shape: {
																												kind: "choice",
																												options: "amount",
																											},
																										},
																									],
																								},
																								help: "Distance per scroll step: a number of pixels, one `viewport`, or `max` to reach the end.",
																							},
																							{
																								name: "selector",
																								shape: {
																									kind: "text",
																									long: true,
																								},
																								help: "CSS selector of the container to scroll. Omit to scroll the page.",
																							},
																							{
																								name: "maxScrolls",
																								shape: {
																									kind: "number",
																									min: 1,
																									max: 50,
																									default: 1,
																								},
																								help: "Maximum number of scroll steps for this action.",
																							},
																						],
																					},
																				},
																				{
																					title: "Wait",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "wait",
																								},
																								required: true,
																								help: "Pause for a fixed time.",
																							},
																							{
																								name: "milliseconds",
																								shape: {
																									kind: "number",
																									min: 0,
																									max: 30000,
																								},
																								required: true,
																								help: "How long to pause before the next action, in milliseconds.",
																							},
																						],
																					},
																				},
																				{
																					title: "Wait for selector",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "waitFor",
																								},
																								required: true,
																								help: "Wait for an element matching `selector`.",
																							},
																							{
																								name: "selector",
																								shape: {
																									kind: "text",
																									long: true,
																								},
																								required: true,
																								help: "CSS selector to wait for before continuing.",
																							},
																						],
																					},
																				},
																			],
																		},
																	},
																	help: "Browser steps to run, in order, before capture. Requires pay as you go or a subscription. Skips the cache.",
																},
																{
																	name: "waitFor",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "Milliseconds",
																				shape: {
																					kind: "number",
																					min: 0,
																					max: 30000,
																				},
																			},
																			{
																				title: "CSS selector",
																				shape: { kind: "text", long: true },
																			},
																		],
																	},
																	help: "Time to wait before capture, in milliseconds, or a CSS selector to wait for. Defaults to 500 ms, or 2000 ms when `includeFrames` is `true` or the URL ends in `.xml`.",
																},
																{
																	name: "settleAnimations",
																	shape: { kind: "flag" },
																	help: "Let CSS animations finish before capture. Defaults to `true` for screenshots.",
																},
																{
																	name: "mainContentOnly",
																	shape: { kind: "flag", default: false },
																	help: "Keep only the main content, without navigation, headers, footers, or sidebars. Does not affect `screenshot`, `bytes`, or `product`.",
																},
																{
																	name: "includeSelectors",
																	shape: {
																		kind: "list",
																		item: { kind: "text", long: true },
																	},
																	help: "Keep only elements matching these CSS selectors.",
																},
																{
																	name: "excludeSelectors",
																	shape: {
																		kind: "list",
																		item: { kind: "text", long: true },
																	},
																	help: "Remove elements matching these CSS selectors. Overrides `includeSelectors`.",
																},
																{
																	name: "includeFrames",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "True or false",
																				shape: { kind: "flag" },
																			},
																			{
																				title: "Auto",
																				shape: { kind: "fixed", value: "auto" },
																			},
																		],
																	},
																	help: "Which iframes to include in HTML and text outputs. `auto` includes the ones that hold page content and skips ads and widgets. `true` includes every iframe; `false` includes none.",
																},
																{
																	name: "parsers",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "pdf",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "startPage",
																							shape: { kind: "number", min: 1 },
																							help: "First page to parse, starting at 1.",
																						},
																						{
																							name: "endPage",
																							shape: { kind: "number", min: 1 },
																							help: "Last page to parse. Defaults to the end of the document.",
																						},
																						{
																							name: "ocr",
																							shape: {
																								kind: "choice",
																								options: "ocr",
																								default: "off",
																							},
																							help: "`auto` reads scanned pages with OCR. Adds 1 credit per page read.",
																						},
																						{
																							name: "includeNumberedPages",
																							shape: {
																								kind: "flag",
																								default: false,
																							},
																							help: "Start each PDF page with a `<!-- page N -->` marker, where `N` is the original page number. Skips the cache.",
																						},
																					],
																				},
																				help: "Page range, OCR, and page markers for PDFs.",
																			},
																		],
																	},
																	help: "Options for parsing documents such as PDFs.",
																},
															],
														},
														help: "Browser and content settings for every output.",
													},
													{
														name: "markdownParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "includeLinks",
																	shape: { kind: "flag", default: true },
																	help: "Keep link URLs in the Markdown (`html-conversion` only).",
																},
																{
																	name: "includeImages",
																	shape: { kind: "flag", default: false },
																	help: "Include image references in the Markdown (`html-conversion` only).",
																},
																{
																	name: "inlineImages",
																	shape: {
																		kind: "choice",
																		options: "inlineImages",
																		default: "placeholder",
																	},
																	help: "How to write base64 images: `placeholder` shortens them, `preserve` keeps them in full. Needs `includeImages` (`html-conversion` only).",
																},
																{
																	name: "sourcePreference",
																	shape: {
																		kind: "list",
																		item: {
																			kind: "choice",
																			options: "sourcePreference",
																		},
																	},
																	help: "Where to get the Markdown, in order of preference. `html-conversion` converts the page; `markdown-direct` uses Markdown the site publishes.",
																},
															],
														},
														help: "Options for the `markdown` output. Use with `formats.markdown: true`.",
														format: { name: "markdown", needsThis: false },
													},
													{
														name: "screenshotParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "area",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "Viewport or full page",
																				shape: {
																					kind: "choice",
																					options: "area",
																				},
																			},
																			{
																				title: "Element",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "selector",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							required: true,
																							help: "CSS selector matching exactly one visible element.",
																						},
																					],
																				},
																			},
																			{
																				title: "Rectangle",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "x",
																							shape: {
																								kind: "number",
																								min: 0,
																								max: 100000,
																							},
																							required: true,
																							help: "Left edge of the capture, in pixels from the document origin.",
																						},
																						{
																							name: "y",
																							shape: {
																								kind: "number",
																								min: 0,
																								max: 100000,
																							},
																							required: true,
																							help: "Top edge of the capture, in pixels from the document origin.",
																						},
																						{
																							name: "width",
																							shape: {
																								kind: "number",
																								min: 1,
																								max: 7680,
																							},
																							required: true,
																							help: "Width of the capture in pixels.",
																						},
																						{
																							name: "height",
																							shape: {
																								kind: "number",
																								min: 1,
																								max: 100000,
																							},
																							required: true,
																							help: "Height of the capture in pixels.",
																						},
																					],
																				},
																			},
																		],
																	},
																	help: "What to capture: `viewport`, `fullPage`, one element, or a rectangle. Up to 40 megapixels.",
																},
																{
																	name: "format",
																	shape: {
																		kind: "choice",
																		options: "format",
																		default: "png",
																	},
																	help: "Image format for the screenshot.",
																},
															],
														},
														help: "Options for the `screenshot` output. Use with `formats.screenshot: true`.",
														format: { name: "screenshot", needsThis: false },
													},
													{
														name: "imageParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "enrich",
																	shape: {
																		kind: "list",
																		item: { kind: "choice", options: "enrich" },
																	},
																	help: "Extra details for each image: `dimensions` adds `width` and `height`, `classification` says what it shows, and `file` adds a hosted `fileUrl`.",
																},
																{
																	name: "dedupe",
																	shape: {
																		kind: "choice",
																		options: "dedupe",
																		default: "none",
																	},
																	help: "`visual` drops duplicate images and keeps the largest copy.",
																},
															],
														},
														help: "Options for the `images` output. Use with `formats.images: true`.",
														format: { name: "images", needsThis: false },
													},
													{
														name: "parseParams",
														shape: {
															kind: "variants",
															variants: [
																{
																	title: "CSS rules",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "type",
																				shape: {
																					kind: "fixed",
																					value: "custom",
																				},
																				help: "Extract fields with custom CSS rules. The default when `type` is omitted.",
																			},
																			{
																				name: "rules",
																				shape: {
																					kind: "json",
																					example:
																						'{\n  "title": "h1",\n  "links": {\n    "selector": "a",\n    "type": "list",\n    "output": "@href"\n  }\n}',
																				},
																				required: true,
																				help: "Output field names mapped to a CSS selector, such as `h1` or `a@href`, or a rule object. Up to 100 fields, nested up to 5 levels.",
																			},
																		],
																	},
																},
																{
																	title: "Prebuilt parser",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "type",
																				shape: {
																					kind: "fixed",
																					value: "prebuilt",
																				},
																				required: true,
																				help: "Use a prebuilt parser instead of custom rules.",
																			},
																			{
																				name: "parser",
																				shape: {
																					kind: "choice",
																					options: "parser",
																				},
																				required: true,
																				help: "Prebuilt parser to use. See every supported site and its output at https://docs.context.dev/scrape/prebuilt-parsers.",
																			},
																			{
																				name: "sort",
																				shape: {
																					kind: "choice",
																					options: "sort",
																				},
																				help: "Order of reviews for `google-maps-reviews`: `newest` (default), `oldest`, `relevant`, `highest`, or `lowest`. Only this parser accepts it.",
																			},
																			{
																				name: "limit",
																				shape: {
																					kind: "number",
																					min: 1,
																					max: 1000,
																				},
																				help: "Maximum number of reviews, comments, or posts to return. Defaults to 100. Works with `google-maps-reviews` and the Reddit parsers.",
																			},
																			{
																				name: "zip",
																				shape: { kind: "text" },
																				help: "Delivery ZIP or postal code that `amazon-search`, `amazon-product`, `amazon-pricing`, and `amazon-bestsellers` localize prices, availability, delivery, offers, and ads to, in the format of the URL's marketplace (for example `10001`, `M5V 2T6`, `SW1A 1AA`, or `10115`). Without it, amazon.com picks a location from the exit IP and the other marketplaces deliver to their capital (`M5V 2T6`, `EC1A 1BB`, `10115`). Only these parsers accept it.",
																			},
																		],
																	},
																},
															],
														},
														help: "Your own CSS rules or a prebuilt parser, for the `parsed` output. Required with `formats.parse: true`.",
														format: { name: "parse", needsThis: true },
													},
													{
														name: "productParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "dedupeImages",
																	shape: { kind: "flag", default: false },
																	help: "Drop duplicate product images and keep the largest copy.",
																},
															],
														},
														help: "Options for the `product` output. Use with `formats.product: true`.",
														format: { name: "product", needsThis: false },
													},
													{
														name: "highlightsParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "query",
																	shape: { kind: "text", long: true },
																	required: true,
																	help: "Question or topic to find relevant passages for.",
																},
																{
																	name: "maxCharacters",
																	shape: {
																		kind: "number",
																		min: 100,
																		max: 20000,
																		default: 4000,
																	},
																	help: "Maximum combined length of the returned passages, in characters.",
																},
															],
														},
														help: "Query for the `highlights` output. Required with `formats.highlights: true`.",
														format: { name: "highlights", needsThis: true },
													},
													{
														name: "jsonParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "schema",
																	shape: {
																		kind: "json",
																		example:
																			'{\n  "type": "object",\n  "properties": {\n    "name": {\n      "type": "string",\n      "description": "Product name."\n    },\n    "price": {\n      "type": "number",\n      "description": "Current price as a plain number."\n    },\n    "inStock": {\n      "type": "boolean"\n    }\n  },\n  "required": [\n    "name"\n  ],\n  "additionalProperties": false\n}',
																	},
																	required: true,
																	help: "JSON Schema for the object you want back, not an example. Must describe a top-level object, up to 50 KB. Make fields nullable when a page may not state them.",
																},
																{
																	name: "instructions",
																	shape: { kind: "text", long: true },
																	help: "Extra guidance, such as which facts to prefer.",
																},
															],
														},
														help: "Schema and instructions for the `json` output. Required with `formats.json: true`.",
														format: { name: "json", needsThis: true },
													},
													{
														name: "networkParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "urls",
																	shape: {
																		kind: "list",
																		item: { kind: "text" },
																		example:
																			'[\n  "https://*/api/events/*/prices*"\n]',
																	},
																	required: true,
																	help: "Full-URL patterns where `*` matches any characters.",
																},
															],
														},
														help: "URL patterns for the `network` output. Required with `formats.network: true`.",
														format: { name: "network", needsThis: true },
													},
													{
														name: "changesParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "diff",
																	shape: { kind: "flag", default: false },
																	help: "Also return the lines added and removed since your last scrape, as `changes.data.diff`.",
																},
																{
																	name: "streamId",
																	shape: { kind: "text" },
																	help: "Name for a separate change history. Scrapes are compared only with others that use the same `streamId`.",
																},
																{
																	name: "compareBy",
																	shape: {
																		kind: "list",
																		item: {
																			kind: "choice",
																			options: "compareBy",
																		},
																	},
																	help: "What counts as a change: `content` compares the page content, `etag` compares its `ETag` header. Any one can trigger it. `etag` falls back to `content` when the page has none.",
																},
															],
														},
														help: "Options for the `changes` output. Use with `formats.changes: true`.",
														format: { name: "changes", needsThis: false },
													},
													{
														name: "maxAgeMs",
														shape: {
															kind: "number",
															min: 0,
															max: 31536000000,
															default: 259200000,
														},
														help: "Maximum age of a cached result, in milliseconds. `0` always fetches fresh. Defaults to 3 days.",
													},
													{
														name: "timeoutOpts",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "milliseconds",
																	shape: {
																		kind: "number",
																		min: 1,
																		max: 300000,
																	},
																	required: true,
																	help: "Time limit in milliseconds.",
																},
																{
																	name: "behavior",
																	shape: {
																		kind: "choice",
																		options: "behavior",
																		default: "fail",
																	},
																	help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time. `return-partial` requires at least 5000 ms. On `POST /web/scrape`, a single late output fails with `REQUEST_TIMEOUT` inside a 200 response either way.",
																},
															],
														},
														help: "Time limit for each page, with the same behavior and defaults as in `POST /web/scrape`.",
													},
													{
														name: "zdr",
														shape: { kind: "fixed", value: "disabled" },
														help: "Not available for batches, because batches store their results. `enabled` returns `ZDR_NOT_SUPPORTED`.",
													},
													{
														name: "tags",
														shape: {
															kind: "list",
															item: { kind: "text" },
															example: '[\n  "production",\n  "team-alpha"\n]',
														},
														help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
													},
												],
											},
											required: true,
											help: "URLs to scrape, with the formats and options to apply to each page.",
										},
									],
								},
							},
							{
								title: "Crawl",
								shape: {
									kind: "group",
									fields: [
										{
											name: "mode",
											shape: { kind: "fixed", value: "crawl" },
											required: true,
											help: "Discover and scrape pages from `data.source`.",
										},
										{
											name: "data",
											shape: {
												kind: "group",
												fields: [
													{
														name: "source",
														shape: {
															kind: "variants",
															variants: [
																{
																	title: "Start URL",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "type",
																				shape: {
																					kind: "fixed",
																					value: "start_url",
																				},
																				required: true,
																				help: "Follow links from one URL.",
																			},
																			{
																				name: "url",
																				shape: {
																					kind: "text",
																					example: "https://example.com/docs",
																				},
																				required: true,
																				help: "Page where crawling begins. A URL without a scheme is treated as `https://`.",
																			},
																			{
																				name: "controls",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "maxUrls",
																							shape: {
																								kind: "number",
																								min: 1,
																								max: 100000,
																								default: 100,
																							},
																							help: "Maximum number of pages to fetch, up to 100,000. Credits are reserved for this many pages, and unused ones are refunded.",
																						},
																						{
																							name: "maxDepth",
																							shape: {
																								kind: "number",
																								min: 0,
																								max: 50,
																							},
																							help: "Maximum link depth, where the start page is depth `0`. No limit when omitted.",
																						},
																						{
																							name: "followSubdomains",
																							shape: {
																								kind: "flag",
																								default: false,
																							},
																							help: "Follow links to subdomains.",
																						},
																						{
																							name: "follow",
																							shape: {
																								kind: "list",
																								item: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Regex",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "regex",
																														},
																														required: true,
																														help: "Match pages by URL pattern.",
																													},
																													{
																														name: "pattern",
																														shape: {
																															kind: "text",
																															example:
																																"/products/",
																														},
																														required: true,
																														help: "Regular expression matched against the page URL.",
																													},
																												],
																											},
																										},
																										{
																											title: "Pagination",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value:
																																"pagination",
																														},
																														required: true,
																														help: "Match the further pages of a paginated list.",
																													},
																												],
																											},
																										},
																										{
																											title: "Product",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "product",
																														},
																														required: true,
																														help: "Match product detail pages.",
																													},
																												],
																											},
																										},
																									],
																								},
																								example:
																									'[\n  {\n    "kind": "pagination"\n  }\n]',
																							},
																							help: "Links to follow from each page. Follows all links when omitted.",
																						},
																						{
																							name: "scrape",
																							shape: {
																								kind: "list",
																								item: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Regex",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "regex",
																														},
																														required: true,
																														help: "Match pages by URL pattern.",
																													},
																													{
																														name: "pattern",
																														shape: {
																															kind: "text",
																															example:
																																"/products/",
																														},
																														required: true,
																														help: "Regular expression matched against the page URL.",
																													},
																												],
																											},
																										},
																										{
																											title: "Product",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "product",
																														},
																														required: true,
																														help: "Match product detail pages.",
																													},
																												],
																											},
																										},
																									],
																								},
																								example:
																									'[\n  {\n    "kind": "product"\n  }\n]',
																							},
																							help: "Pages to return in the results. Returns every page when omitted.",
																						},
																						{
																							name: "exclude",
																							shape: {
																								kind: "list",
																								item: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Regex",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "regex",
																														},
																														required: true,
																														help: "Match pages by URL pattern.",
																													},
																													{
																														name: "pattern",
																														shape: {
																															kind: "text",
																															example:
																																"/products/",
																														},
																														required: true,
																														help: "Regular expression matched against the page URL.",
																													},
																												],
																											},
																										},
																										{
																											title: "Product",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "product",
																														},
																														required: true,
																														help: "Match product detail pages.",
																													},
																												],
																											},
																										},
																									],
																								},
																								example:
																									'[\n  {\n    "kind": "regex",\n    "pattern": "/tag/|/author/"\n  }\n]',
																							},
																							help: "Pages to skip entirely, even when they match `follow` or `scrape`.",
																						},
																						{
																							name: "languages",
																							shape: {
																								kind: "variants",
																								variants: [
																									{
																										title: "Same as start page",
																										shape: {
																											kind: "fixed",
																											value:
																												"same_as_start_url",
																										},
																									},
																									{
																										title: "Language codes",
																										shape: {
																											kind: "list",
																											item: {
																												kind: "choice",
																												options:
																													"articleLanguage",
																											},
																										},
																									},
																								],
																							},
																							help: "Only follow pages in these languages, or `same_as_start_url` to match the start page. Follows all when omitted.",
																						},
																					],
																				},
																				help: "Limits and filters for page discovery.",
																			},
																		],
																	},
																},
																{
																	title: "Sitemap",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "type",
																				shape: {
																					kind: "fixed",
																					value: "sitemap",
																				},
																				required: true,
																				help: "Scrape the URLs in the domain's sitemap.",
																			},
																			{
																				name: "domain",
																				shape: {
																					kind: "text",
																					example: "example.com",
																				},
																				required: true,
																				help: "Domain whose sitemap lists the pages to scrape. A full URL is reduced to its domain.",
																			},
																			{
																				name: "controls",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "maxUrls",
																							shape: {
																								kind: "number",
																								min: 1,
																								max: 100000,
																								default: 100,
																							},
																							help: "Maximum number of pages to fetch, up to 100,000. Credits are reserved for this many pages, and unused ones are refunded.",
																						},
																						{
																							name: "scrape",
																							shape: {
																								kind: "list",
																								item: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Regex",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "regex",
																														},
																														required: true,
																														help: "Match pages by URL pattern.",
																													},
																													{
																														name: "pattern",
																														shape: {
																															kind: "text",
																															example:
																																"/products/",
																														},
																														required: true,
																														help: "Regular expression matched against the page URL.",
																													},
																												],
																											},
																										},
																										{
																											title: "Product",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "product",
																														},
																														required: true,
																														help: "Match product detail pages.",
																													},
																												],
																											},
																										},
																									],
																								},
																								example:
																									'[\n  {\n    "kind": "product"\n  }\n]',
																							},
																							help: "Sitemap pages to return in the results. Returns every listed page when omitted.",
																						},
																						{
																							name: "exclude",
																							shape: {
																								kind: "list",
																								item: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Regex",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "regex",
																														},
																														required: true,
																														help: "Match pages by URL pattern.",
																													},
																													{
																														name: "pattern",
																														shape: {
																															kind: "text",
																															example:
																																"/products/",
																														},
																														required: true,
																														help: "Regular expression matched against the page URL.",
																													},
																												],
																											},
																										},
																										{
																											title: "Product",
																											shape: {
																												kind: "group",
																												fields: [
																													{
																														name: "kind",
																														shape: {
																															kind: "fixed",
																															value: "product",
																														},
																														required: true,
																														help: "Match product detail pages.",
																													},
																												],
																											},
																										},
																									],
																								},
																								example:
																									'[\n  {\n    "kind": "regex",\n    "pattern": "/tag/|/author/"\n  }\n]',
																							},
																							help: "Sitemap pages to skip, even when they match `scrape`.",
																						},
																						{
																							name: "excludePaths",
																							shape: {
																								kind: "list",
																								item: { kind: "text" },
																								example: "[]",
																							},
																							help: "Skip sitemap URLs that contain these path fragments, on top of `scrape` and `exclude`. `[]` keeps every URL.",
																						},
																					],
																				},
																				help: "Limits and filters for the sitemap URLs.",
																			},
																		],
																	},
																},
															],
														},
														required: true,
														help: "How to find pages to crawl.",
													},
													{
														name: "formats",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "html",
																	shape: { kind: "flag", default: false },
																	help: "Return the rendered HTML.",
																},
																{
																	name: "markdown",
																	shape: { kind: "flag", default: false },
																	help: "Return clean Markdown of the page, or a video's transcript.",
																},
																{
																	name: "screenshot",
																	shape: { kind: "flag", default: false },
																	help: "Return a screenshot of the page.",
																},
																{
																	name: "images",
																	shape: { kind: "flag", default: false },
																	help: "Return the images found on the page.",
																},
																{
																	name: "bytes",
																	shape: { kind: "flag", default: false },
																	help: "Return the original file or response body, untouched.",
																},
																{
																	name: "parse",
																	shape: { kind: "flag", default: false },
																	help: "Return fields extracted with your CSS rules or a prebuilt parser, as `parsed`.",
																},
																{
																	name: "product",
																	shape: { kind: "flag", default: false },
																	help: "Return product details such as name, price, and availability.",
																},
																{
																	name: "highlights",
																	shape: { kind: "flag", default: false },
																	help: "Return Markdown excerpts relevant to `highlightsParams.query`.",
																},
																{
																	name: "json",
																	shape: { kind: "flag", default: false },
																	help: "Return structured data that matches your own schema (`jsonParams.schema`).",
																},
																{
																	name: "network",
																	shape: { kind: "flag", default: false },
																	help: "Return the API responses a page loads, such as the JSON behind prices, from URLs matching `networkParams.urls`. Raise `sharedParams.waitFor` for late data. Adds 1 credit and skips the cache.",
																},
																{
																	name: "changes",
																	shape: { kind: "flag", default: false },
																	help: "Report whether the page changed since your last scrape. Always reads the live page, so `maxAgeMs` is ignored. Not available with ZDR.",
																},
															],
														},
														required: true,
														help: "Outputs to return. Turn on as many as you need in one request.",
													},
													{
														name: "sharedParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "profile",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "Existing profile",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "type",
																							shape: {
																								kind: "fixed",
																								value: "existing",
																							},
																							required: true,
																							help: "Reuse a saved browser profile.",
																						},
																						{
																							name: "profileId",
																							shape: { kind: "text" },
																							required: true,
																							help: "ID of the browser profile, from `profile.id` in an earlier scrape response.",
																						},
																					],
																				},
																			},
																			{
																				title: "New profile",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "type",
																							shape: {
																								kind: "fixed",
																								value: "new",
																							},
																							required: true,
																							help: "Sign in and save a new browser profile.",
																						},
																						{
																							name: "identifier",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							required: true,
																							help: "Username or email address for the website.",
																						},
																						{
																							name: "password",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							required: true,
																							help: "Password for the website. Used to sign in and never stored.",
																						},
																						{
																							name: "description",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							help: "Label for the profile, shown by `GET /org/browser/profiles`.",
																						},
																					],
																				},
																			},
																		],
																	},
																	help: "Scrape as a signed-in user with a new or saved browser profile. Requires an HTTPS URL and either pay as you go or a subscription. Can't be combined with ZDR, custom headers, `formats.bytes`, or prebuilt parsers other than `emails`, `phone-numbers`, and `links`.",
																},
																{
																	name: "country",
																	shape: { kind: "text", example: "US" },
																	help: "Country to scrape from, as an ISO 3166-1 alpha-2 code such as `US`.",
																},
																{
																	name: "headers",
																	shape: { kind: "pairs" },
																	help: "HTTP headers to send to the site. Skips the cache.",
																},
																{
																	name: "customProxy",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "host",
																				shape: { kind: "text" },
																				required: true,
																				help: "Public hostname or IPv4 address of the proxy, without protocol or port.",
																			},
																			{
																				name: "port",
																				shape: {
																					kind: "number",
																					min: 1,
																					max: 65535,
																				},
																				required: true,
																				help: "Port the proxy listens on, from 1 to 65535.",
																			},
																			{
																				name: "username",
																				shape: { kind: "text" },
																				help: "Username for proxy authentication, if it needs one.",
																			},
																			{
																				name: "password",
																				shape: { kind: "text" },
																				help: "Password for proxy authentication, if it needs one.",
																			},
																		],
																	},
																	help: "Your own HTTP proxy. The page is fetched only through it, uncached. Can't be combined with `country`, `profile`, `productParams.dedupeImages`, or prebuilt parsers other than `emails`, `phone-numbers`, and `links`.",
																},
																{
																	name: "viewport",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "width",
																				shape: {
																					kind: "number",
																					min: 240,
																					max: 7680,
																					default: 1440,
																				},
																				help: "Browser viewport width in pixels.",
																			},
																			{
																				name: "height",
																				shape: {
																					kind: "number",
																					min: 240,
																					max: 4320,
																					default: 900,
																				},
																				help: "Browser viewport height in pixels.",
																			},
																		],
																	},
																	help: "Browser window size in pixels. Defaults to 1920 × 1080. If you set only one side, `width` defaults to 1440 and `height` to 900.",
																},
																{
																	name: "theme",
																	shape: { kind: "choice", options: "theme" },
																	help: "View the page in light or dark mode.",
																},
																{
																	name: "dismissCookies",
																	shape: { kind: "flag", default: true },
																	help: "Accept cookie banners before actions and capture.",
																},
																{
																	name: "dismissPopups",
																	shape: { kind: "flag", default: false },
																	help: "Close other popups before actions and capture.",
																},
																{
																	name: "actions",
																	shape: {
																		kind: "list",
																		item: {
																			kind: "variants",
																			variants: [
																				{
																					title: "Perform",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "perform",
																								},
																								required: true,
																								help: "Follow a plain-language instruction.",
																							},
																							{
																								name: "action",
																								shape: {
																									kind: "text",
																									long: true,
																									example:
																										"Click the product details tab",
																								},
																								required: true,
																								help: "One browser instruction, such as clicking a button or entering text.",
																							},
																						],
																					},
																				},
																				{
																					title: "Scroll",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "scroll",
																								},
																								required: true,
																								help: "Scroll the page or a container.",
																							},
																							{
																								name: "direction",
																								shape: {
																									kind: "choice",
																									options: "direction",
																									default: "down",
																								},
																								help: "Direction to scroll.",
																							},
																							{
																								name: "amount",
																								shape: {
																									kind: "variants",
																									variants: [
																										{
																											title: "Pixels",
																											shape: {
																												kind: "number",
																												min: 1,
																												max: 100000,
																											},
																										},
																										{
																											title: "Preset",
																											shape: {
																												kind: "choice",
																												options: "amount",
																											},
																										},
																									],
																								},
																								help: "Distance per scroll step: a number of pixels, one `viewport`, or `max` to reach the end.",
																							},
																							{
																								name: "selector",
																								shape: {
																									kind: "text",
																									long: true,
																								},
																								help: "CSS selector of the container to scroll. Omit to scroll the page.",
																							},
																							{
																								name: "maxScrolls",
																								shape: {
																									kind: "number",
																									min: 1,
																									max: 50,
																									default: 1,
																								},
																								help: "Maximum number of scroll steps for this action.",
																							},
																						],
																					},
																				},
																				{
																					title: "Wait",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "wait",
																								},
																								required: true,
																								help: "Pause for a fixed time.",
																							},
																							{
																								name: "milliseconds",
																								shape: {
																									kind: "number",
																									min: 0,
																									max: 30000,
																								},
																								required: true,
																								help: "How long to pause before the next action, in milliseconds.",
																							},
																						],
																					},
																				},
																				{
																					title: "Wait for selector",
																					shape: {
																						kind: "group",
																						fields: [
																							{
																								name: "type",
																								shape: {
																									kind: "fixed",
																									value: "waitFor",
																								},
																								required: true,
																								help: "Wait for an element matching `selector`.",
																							},
																							{
																								name: "selector",
																								shape: {
																									kind: "text",
																									long: true,
																								},
																								required: true,
																								help: "CSS selector to wait for before continuing.",
																							},
																						],
																					},
																				},
																			],
																		},
																	},
																	help: "Browser steps to run, in order, before capture. Requires pay as you go or a subscription. Skips the cache.",
																},
																{
																	name: "waitFor",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "Milliseconds",
																				shape: {
																					kind: "number",
																					min: 0,
																					max: 30000,
																				},
																			},
																			{
																				title: "CSS selector",
																				shape: { kind: "text", long: true },
																			},
																		],
																	},
																	help: "Time to wait before capture, in milliseconds, or a CSS selector to wait for. Defaults to 500 ms, or 2000 ms when `includeFrames` is `true` or the URL ends in `.xml`.",
																},
																{
																	name: "settleAnimations",
																	shape: { kind: "flag" },
																	help: "Let CSS animations finish before capture. Defaults to `true` for screenshots.",
																},
																{
																	name: "mainContentOnly",
																	shape: { kind: "flag", default: false },
																	help: "Keep only the main content, without navigation, headers, footers, or sidebars. Does not affect `screenshot`, `bytes`, or `product`.",
																},
																{
																	name: "includeSelectors",
																	shape: {
																		kind: "list",
																		item: { kind: "text", long: true },
																	},
																	help: "Keep only elements matching these CSS selectors.",
																},
																{
																	name: "excludeSelectors",
																	shape: {
																		kind: "list",
																		item: { kind: "text", long: true },
																	},
																	help: "Remove elements matching these CSS selectors. Overrides `includeSelectors`.",
																},
																{
																	name: "includeFrames",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "True or false",
																				shape: { kind: "flag" },
																			},
																			{
																				title: "Auto",
																				shape: { kind: "fixed", value: "auto" },
																			},
																		],
																	},
																	help: "Which iframes to include in HTML and text outputs. `auto` includes the ones that hold page content and skips ads and widgets. `true` includes every iframe; `false` includes none.",
																},
																{
																	name: "parsers",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "pdf",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "startPage",
																							shape: { kind: "number", min: 1 },
																							help: "First page to parse, starting at 1.",
																						},
																						{
																							name: "endPage",
																							shape: { kind: "number", min: 1 },
																							help: "Last page to parse. Defaults to the end of the document.",
																						},
																						{
																							name: "ocr",
																							shape: {
																								kind: "choice",
																								options: "ocr",
																								default: "off",
																							},
																							help: "`auto` reads scanned pages with OCR. Adds 1 credit per page read.",
																						},
																						{
																							name: "includeNumberedPages",
																							shape: {
																								kind: "flag",
																								default: false,
																							},
																							help: "Start each PDF page with a `<!-- page N -->` marker, where `N` is the original page number. Skips the cache.",
																						},
																					],
																				},
																				help: "Page range, OCR, and page markers for PDFs.",
																			},
																		],
																	},
																	help: "Options for parsing documents such as PDFs.",
																},
															],
														},
														help: "Browser and content settings for every output.",
													},
													{
														name: "markdownParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "includeLinks",
																	shape: { kind: "flag", default: true },
																	help: "Keep link URLs in the Markdown (`html-conversion` only).",
																},
																{
																	name: "includeImages",
																	shape: { kind: "flag", default: false },
																	help: "Include image references in the Markdown (`html-conversion` only).",
																},
																{
																	name: "inlineImages",
																	shape: {
																		kind: "choice",
																		options: "inlineImages",
																		default: "placeholder",
																	},
																	help: "How to write base64 images: `placeholder` shortens them, `preserve` keeps them in full. Needs `includeImages` (`html-conversion` only).",
																},
																{
																	name: "sourcePreference",
																	shape: {
																		kind: "list",
																		item: {
																			kind: "choice",
																			options: "sourcePreference",
																		},
																	},
																	help: "Where to get the Markdown, in order of preference. `html-conversion` converts the page; `markdown-direct` uses Markdown the site publishes.",
																},
															],
														},
														help: "Options for the `markdown` output. Use with `formats.markdown: true`.",
														format: { name: "markdown", needsThis: false },
													},
													{
														name: "screenshotParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "area",
																	shape: {
																		kind: "variants",
																		variants: [
																			{
																				title: "Viewport or full page",
																				shape: {
																					kind: "choice",
																					options: "area",
																				},
																			},
																			{
																				title: "Element",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "selector",
																							shape: {
																								kind: "text",
																								long: true,
																							},
																							required: true,
																							help: "CSS selector matching exactly one visible element.",
																						},
																					],
																				},
																			},
																			{
																				title: "Rectangle",
																				shape: {
																					kind: "group",
																					fields: [
																						{
																							name: "x",
																							shape: {
																								kind: "number",
																								min: 0,
																								max: 100000,
																							},
																							required: true,
																							help: "Left edge of the capture, in pixels from the document origin.",
																						},
																						{
																							name: "y",
																							shape: {
																								kind: "number",
																								min: 0,
																								max: 100000,
																							},
																							required: true,
																							help: "Top edge of the capture, in pixels from the document origin.",
																						},
																						{
																							name: "width",
																							shape: {
																								kind: "number",
																								min: 1,
																								max: 7680,
																							},
																							required: true,
																							help: "Width of the capture in pixels.",
																						},
																						{
																							name: "height",
																							shape: {
																								kind: "number",
																								min: 1,
																								max: 100000,
																							},
																							required: true,
																							help: "Height of the capture in pixels.",
																						},
																					],
																				},
																			},
																		],
																	},
																	help: "What to capture: `viewport`, `fullPage`, one element, or a rectangle. Up to 40 megapixels.",
																},
																{
																	name: "format",
																	shape: {
																		kind: "choice",
																		options: "format",
																		default: "png",
																	},
																	help: "Image format for the screenshot.",
																},
															],
														},
														help: "Options for the `screenshot` output. Use with `formats.screenshot: true`.",
														format: { name: "screenshot", needsThis: false },
													},
													{
														name: "imageParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "enrich",
																	shape: {
																		kind: "list",
																		item: { kind: "choice", options: "enrich" },
																	},
																	help: "Extra details for each image: `dimensions` adds `width` and `height`, `classification` says what it shows, and `file` adds a hosted `fileUrl`.",
																},
																{
																	name: "dedupe",
																	shape: {
																		kind: "choice",
																		options: "dedupe",
																		default: "none",
																	},
																	help: "`visual` drops duplicate images and keeps the largest copy.",
																},
															],
														},
														help: "Options for the `images` output. Use with `formats.images: true`.",
														format: { name: "images", needsThis: false },
													},
													{
														name: "parseParams",
														shape: {
															kind: "variants",
															variants: [
																{
																	title: "CSS rules",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "type",
																				shape: {
																					kind: "fixed",
																					value: "custom",
																				},
																				help: "Extract fields with custom CSS rules. The default when `type` is omitted.",
																			},
																			{
																				name: "rules",
																				shape: {
																					kind: "json",
																					example:
																						'{\n  "title": "h1",\n  "links": {\n    "selector": "a",\n    "type": "list",\n    "output": "@href"\n  }\n}',
																				},
																				required: true,
																				help: "Output field names mapped to a CSS selector, such as `h1` or `a@href`, or a rule object. Up to 100 fields, nested up to 5 levels.",
																			},
																		],
																	},
																},
																{
																	title: "Prebuilt parser",
																	shape: {
																		kind: "group",
																		fields: [
																			{
																				name: "type",
																				shape: {
																					kind: "fixed",
																					value: "prebuilt",
																				},
																				required: true,
																				help: "Use a prebuilt parser instead of custom rules.",
																			},
																			{
																				name: "parser",
																				shape: {
																					kind: "choice",
																					options: "parser",
																				},
																				required: true,
																				help: "Prebuilt parser to use. See every supported site and its output at https://docs.context.dev/scrape/prebuilt-parsers.",
																			},
																			{
																				name: "sort",
																				shape: {
																					kind: "choice",
																					options: "sort",
																				},
																				help: "Order of reviews for `google-maps-reviews`: `newest` (default), `oldest`, `relevant`, `highest`, or `lowest`. Only this parser accepts it.",
																			},
																			{
																				name: "limit",
																				shape: {
																					kind: "number",
																					min: 1,
																					max: 1000,
																				},
																				help: "Maximum number of reviews, comments, or posts to return. Defaults to 100. Works with `google-maps-reviews` and the Reddit parsers.",
																			},
																			{
																				name: "zip",
																				shape: { kind: "text" },
																				help: "Delivery ZIP or postal code that `amazon-search`, `amazon-product`, `amazon-pricing`, and `amazon-bestsellers` localize prices, availability, delivery, offers, and ads to, in the format of the URL's marketplace (for example `10001`, `M5V 2T6`, `SW1A 1AA`, or `10115`). Without it, amazon.com picks a location from the exit IP and the other marketplaces deliver to their capital (`M5V 2T6`, `EC1A 1BB`, `10115`). Only these parsers accept it.",
																			},
																		],
																	},
																},
															],
														},
														help: "Your own CSS rules or a prebuilt parser, for the `parsed` output. Required with `formats.parse: true`.",
														format: { name: "parse", needsThis: true },
													},
													{
														name: "productParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "dedupeImages",
																	shape: { kind: "flag", default: false },
																	help: "Drop duplicate product images and keep the largest copy.",
																},
															],
														},
														help: "Options for the `product` output. Use with `formats.product: true`.",
														format: { name: "product", needsThis: false },
													},
													{
														name: "highlightsParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "query",
																	shape: { kind: "text", long: true },
																	required: true,
																	help: "Question or topic to find relevant passages for.",
																},
																{
																	name: "maxCharacters",
																	shape: {
																		kind: "number",
																		min: 100,
																		max: 20000,
																		default: 4000,
																	},
																	help: "Maximum combined length of the returned passages, in characters.",
																},
															],
														},
														help: "Query for the `highlights` output. Required with `formats.highlights: true`.",
														format: { name: "highlights", needsThis: true },
													},
													{
														name: "jsonParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "schema",
																	shape: {
																		kind: "json",
																		example:
																			'{\n  "type": "object",\n  "properties": {\n    "name": {\n      "type": "string",\n      "description": "Product name."\n    },\n    "price": {\n      "type": "number",\n      "description": "Current price as a plain number."\n    },\n    "inStock": {\n      "type": "boolean"\n    }\n  },\n  "required": [\n    "name"\n  ],\n  "additionalProperties": false\n}',
																	},
																	required: true,
																	help: "JSON Schema for the object you want back, not an example. Must describe a top-level object, up to 50 KB. Make fields nullable when a page may not state them.",
																},
																{
																	name: "instructions",
																	shape: { kind: "text", long: true },
																	help: "Extra guidance, such as which facts to prefer.",
																},
															],
														},
														help: "Schema and instructions for the `json` output. Required with `formats.json: true`.",
														format: { name: "json", needsThis: true },
													},
													{
														name: "networkParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "urls",
																	shape: {
																		kind: "list",
																		item: { kind: "text" },
																		example:
																			'[\n  "https://*/api/events/*/prices*"\n]',
																	},
																	required: true,
																	help: "Full-URL patterns where `*` matches any characters.",
																},
															],
														},
														help: "URL patterns for the `network` output. Required with `formats.network: true`.",
														format: { name: "network", needsThis: true },
													},
													{
														name: "changesParams",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "diff",
																	shape: { kind: "flag", default: false },
																	help: "Also return the lines added and removed since your last scrape, as `changes.data.diff`.",
																},
																{
																	name: "streamId",
																	shape: { kind: "text" },
																	help: "Name for a separate change history. Scrapes are compared only with others that use the same `streamId`.",
																},
																{
																	name: "compareBy",
																	shape: {
																		kind: "list",
																		item: {
																			kind: "choice",
																			options: "compareBy",
																		},
																	},
																	help: "What counts as a change: `content` compares the page content, `etag` compares its `ETag` header. Any one can trigger it. `etag` falls back to `content` when the page has none.",
																},
															],
														},
														help: "Options for the `changes` output. Use with `formats.changes: true`.",
														format: { name: "changes", needsThis: false },
													},
													{
														name: "maxAgeMs",
														shape: {
															kind: "number",
															min: 0,
															max: 31536000000,
															default: 259200000,
														},
														help: "Maximum age of a cached result, in milliseconds. `0` always fetches fresh. Defaults to 3 days.",
													},
													{
														name: "timeoutOpts",
														shape: {
															kind: "group",
															fields: [
																{
																	name: "milliseconds",
																	shape: {
																		kind: "number",
																		min: 1,
																		max: 300000,
																	},
																	required: true,
																	help: "Time limit in milliseconds.",
																},
																{
																	name: "behavior",
																	shape: {
																		kind: "choice",
																		options: "behavior",
																		default: "fail",
																	},
																	help: "`fail` returns 408 at the deadline. `return-partial` returns whatever finished in time. `return-partial` requires at least 5000 ms. On `POST /web/scrape`, a single late output fails with `REQUEST_TIMEOUT` inside a 200 response either way.",
																},
															],
														},
														help: "Time limit for each page, with the same behavior and defaults as in `POST /web/scrape`.",
													},
													{
														name: "zdr",
														shape: { kind: "fixed", value: "disabled" },
														help: "Not available for batches, because batches store their results. `enabled` returns `ZDR_NOT_SUPPORTED`.",
													},
													{
														name: "tags",
														shape: {
															kind: "list",
															item: { kind: "text" },
															example: '[\n  "production",\n  "team-alpha"\n]',
														},
														help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
													},
												],
											},
											required: true,
											help: "Where to find pages, with the formats and options to apply to each page.",
										},
									],
								},
							},
						],
					},
					required: true,
					help: "What to scrape: a list of URLs (`scrape`) or a site crawl (`crawl`).",
				},
				{
					name: "webhook",
					shape: {
						kind: "group",
						fields: [
							{
								name: "url",
								shape: { kind: "text" },
								required: true,
								help: "Public HTTP or HTTPS URL that receives the `batch.completed`, `batch.failed`, or `batch.cancelled` event.",
							},
							{
								name: "retry",
								shape: {
									kind: "group",
									fields: [
										{
											name: "delays_seconds",
											shape: {
												kind: "list",
												item: { kind: "number", min: 1, max: 86400 },
												example: "[\n  30,\n  300,\n  3600\n]",
											},
											help: "Delay before each automatic retry, in seconds, up to 72 hours in total. `[]` turns automatic retries off.",
										},
									],
								},
								help: "Automatic retry settings. Pass `{}` for the default schedule.",
							},
						],
					},
					help: "Webhook to notify when the batch finishes. Pass `retry: {}` for automatic retries, or omit `retry` for a single attempt.",
				},
				{
					name: "storage",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "s3" },
								required: true,
								help: "Destination service for batch result files.",
							},
							{
								name: "url",
								shape: { kind: "text", example: "s3://my-bucket/context-dev/" },
								required: true,
								help: "S3 bucket and optional prefix. Each gzipped NDJSON file is written under the batch ID, for example `s3://my-bucket/context-dev/batch_9f2c8a/part-0.ndjson.gz`.",
							},
						],
					},
					help: "Amazon S3 destination for batch results. Allow the Context.dev delivery role to use `s3:PutObject` on the prefix only when `aws:PrincipalTag/organization_id` equals your Context.dev organization ID. Results remain available from `GET /batch/{batch_id}/results` even if an upload fails.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "docs",\n  "competitor"\n]',
					},
					help: "Tags to store on the batch. Filter `GET /batch/list` by them later.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply to every page. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
			],
		},
	},
	"PUT /batch/storage": {
		method: "put",
		path: "/batch/storage",
		cost: "0 credits",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "type",
					shape: { kind: "fixed", value: "s3" },
					required: true,
					help: "Destination service for batch result files.",
				},
				{
					name: "url",
					shape: { kind: "text", example: "s3://my-bucket/context-dev/" },
					required: true,
					help: "S3 bucket and optional prefix. Each gzipped NDJSON file is written under the batch ID, for example `s3://my-bucket/context-dev/batch_9f2c8a/part-0.ndjson.gz`.",
				},
			],
		},
	},
	"DELETE /batch/storage": {
		method: "delete",
		path: "/batch/storage",
		cost: "0 credits",
		params: [],
		input: { kind: "group", fields: [] },
	},
	"GET /batch/list": {
		method: "get",
		path: "/batch/list",
		cost: "0 credits",
		params: [
			{ name: "status", in: "query" },
			{ name: "q", in: "query" },
			{ name: "search_type", in: "query" },
			{ name: "tags", in: "query" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "status",
					shape: { kind: "choice", options: "status5" },
					help: "Filter by batch status.",
				},
				{
					name: "q",
					shape: { kind: "text", example: "batch_1a2b" },
					help: "Text to search for in batch IDs, start URLs, sitemap domains, and tags.",
				},
				{
					name: "search_type",
					shape: { kind: "choice", options: "search_type" },
					help: "How `q` matches. `prefix` (default) matches the start of a term, for search as you type. `exact` matches whole terms.",
				},
				{
					name: "tags",
					shape: {
						kind: "variants",
						variants: [
							{ title: "Comma-separated", shape: { kind: "text" } },
							{
								title: "List",
								shape: { kind: "list", item: { kind: "text" } },
							},
						],
					},
					help: "Comma-separated tags. Returns batches that have any of them.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 25 },
					help: "Maximum number of batches to return per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"GET /batch/{batch_id}": {
		method: "get",
		path: "/batch/{batch_id}",
		cost: "0 credits",
		params: [{ name: "batch_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "batch_id",
					shape: { kind: "text", example: "batch_9f2c8a" },
					required: true,
					help: "ID of the batch.",
				},
			],
		},
	},
	"DELETE /batch/{batch_id}": {
		method: "delete",
		path: "/batch/{batch_id}",
		cost: "0 credits",
		params: [{ name: "batch_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "batch_id",
					shape: { kind: "text", example: "batch_9f2c8a" },
					required: true,
					help: "ID of the batch.",
				},
			],
		},
	},
	"GET /batch/{batch_id}/results": {
		method: "get",
		path: "/batch/{batch_id}/results",
		cost: "0 credits",
		params: [
			{ name: "batch_id", in: "path" },
			{ name: "limit", in: "query" },
			{ name: "cursor", in: "query" },
		],
		input: {
			kind: "group",
			fields: [
				{
					name: "batch_id",
					shape: { kind: "text", example: "batch_9f2c8a" },
					required: true,
					help: "ID of the batch.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 25 },
					help: "Maximum number of results to return per page. Pages can hold fewer to stay under about 8 MB, so rely on `next_cursor`.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "Cursor from the previous page's `next_cursor`. Omit for the first page.",
				},
			],
		},
	},
	"POST /batch/{batch_id}/cancel": {
		method: "post",
		path: "/batch/{batch_id}/cancel",
		cost: "0 credits",
		params: [{ name: "batch_id", in: "path" }],
		input: {
			kind: "group",
			fields: [
				{
					name: "batch_id",
					shape: { kind: "text", example: "batch_9f2c8a" },
					required: true,
					help: "ID of the batch.",
				},
			],
		},
	},
	"POST /company/search": {
		method: "post",
		path: "/company/search",
		cost: "2 credits. Ultra: 10 credits",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "query",
					shape: {
						kind: "text",
						long: true,
						example: "Solar startups in California that raised a Series B",
					},
					required: true,
					help: "Describe the companies you want, in plain language. Up to 500 characters in `fast` mode and 5000 in `ultra` mode.",
				},
				{
					name: "mode",
					shape: { kind: "choice", options: "mode", default: "fast" },
					help: "`fast` (2 credits) returns in about 2 seconds. `ultra` (10 credits) checks every company against each part of your query and can take up to 20 seconds, so set your client timeout to match.",
				},
				{
					name: "filters",
					shape: {
						kind: "group",
						fields: [
							{
								name: "countries",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Only return companies headquartered in these countries, as ISO 3166-1 alpha-2 codes such as `US`.",
							},
							{
								name: "employees_min",
								shape: { kind: "number", min: 0 },
								help: "Minimum headcount. Companies whose range overlaps it still match.",
							},
							{
								name: "employees_max",
								shape: { kind: "number", min: 0 },
								help: "Maximum headcount. Companies whose range overlaps it still match.",
							},
						],
					},
					help: "Filters every result must match.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "`next_cursor` from the previous page. Keep the same `query`, `mode`, and `filters`.",
				},
			],
		},
	},
	"POST /people/search": {
		method: "post",
		path: "/people/search",
		cost: "10 credits. Ultra: 50 credits",
		params: [],
		input: {
			kind: "variants",
			variants: [
				{
					title: "Semantic",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "semantic" },
								help: "Search from a plain-language description.",
							},
							{
								name: "query",
								shape: {
									kind: "text",
									long: true,
									example: "VPs of sales at solar companies in California",
								},
								required: true,
								help: "Describe the people you want, in plain language. Up to 500 characters in `fast` mode and 5000 in `ultra` mode.",
							},
							{
								name: "mode",
								shape: { kind: "choice", options: "mode", default: "fast" },
								help: "`fast` (10 credits) matches role, location, and background. `ultra` (50 credits) checks every person against each part of your query and adds a `match` score. It can take up to 30 seconds, so set your client timeout to match.",
							},
							{
								name: "filters",
								shape: {
									kind: "group",
									fields: [
										{
											name: "countries",
											shape: { kind: "list", item: { kind: "text" } },
											help: "Only return people who live in these countries, as ISO 3166-1 alpha-2 codes such as `US`.",
										},
										{
											name: "years_of_experience_min",
											shape: { kind: "number", min: 0 },
											help: "Minimum years of professional experience.",
										},
										{
											name: "years_of_experience_max",
											shape: { kind: "number", min: 0 },
											help: "Maximum years of professional experience.",
										},
									],
								},
								help: "Filters every result must match.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "cursor",
								shape: { kind: "text" },
								help: "`next_cursor` from the previous page. Keep the same `query`, `mode`, and `filters`.",
							},
						],
					},
				},
				{
					title: "Explicit",
					shape: {
						kind: "group",
						fields: [
							{
								name: "type",
								shape: { kind: "fixed", value: "explicit" },
								required: true,
								help: "Search with exact filters. Every result matches all of them.",
							},
							{
								name: "titles",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Current job titles. A title matches when it contains every word of an entry, so `vp sales` matches `VP of Sales, EMEA`.",
							},
							{
								name: "seniorities",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "seniorities" },
								},
								help: "Seniority levels of the current role.",
							},
							{
								name: "functions",
								shape: {
									kind: "list",
									item: { kind: "choice", options: "functions" },
								},
								help: "Job functions of the current role.",
							},
							{
								name: "skills",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Skills listed on the profile; any one matches.",
							},
							{
								name: "countries",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Countries people live in, as ISO 3166-1 alpha-2 codes such as `US`.",
							},
							{
								name: "regions",
								shape: { kind: "list", item: { kind: "text" } },
								help: "States or provinces people live in, by full name, such as `California`.",
							},
							{
								name: "cities",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Cities people live in.",
							},
							{
								name: "years_of_experience_min",
								shape: { kind: "number", min: 0 },
								help: "Minimum years of professional experience.",
							},
							{
								name: "years_of_experience_max",
								shape: { kind: "number", min: 0 },
								help: "Maximum years of professional experience.",
							},
							{
								name: "company_domains",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Website domains of current employers to include, such as `stripe.com`.",
							},
							{
								name: "excluded_company_domains",
								shape: { kind: "list", item: { kind: "text" } },
								help: "Website domains of current employers to exclude.",
							},
							{
								name: "zdr",
								shape: { kind: "choice", options: "zdr" },
								help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
							},
							{
								name: "tags",
								shape: {
									kind: "list",
									item: { kind: "text" },
									example: '[\n  "production",\n  "team-alpha"\n]',
								},
								help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
							},
							{
								name: "cursor",
								shape: { kind: "text" },
								help: "`next_cursor` from the previous page. Keep the same filters.",
							},
						],
					},
				},
			],
		},
	},
	"POST /search": {
		method: "post",
		path: "/search",
		cost: "From 1 credit",
		params: [],
		input: {
			kind: "group",
			fields: [
				{
					name: "query",
					shape: { kind: "text", long: true },
					required: true,
					help: "What to search for, in plain language. Up to 500 characters, or 5000 in `ultra` mode.",
				},
				{
					name: "index",
					shape: {
						kind: "variants",
						variants: [
							{
								title: "Web",
								shape: {
									kind: "group",
									fields: [
										{
											name: "id",
											shape: { kind: "fixed", value: "web" },
											required: true,
											help: "The entire internet: pages, articles, papers, and docs. 1 credit per 10 results.",
										},
										{
											name: "includeDomains",
											shape: { kind: "list", item: { kind: "text" } },
											help: "Only return results from these domains, such as `arxiv.org`.",
										},
										{
											name: "excludeDomains",
											shape: { kind: "list", item: { kind: "text" } },
											help: "Leave out results from these domains, such as `pinterest.com`.",
										},
										{
											name: "date",
											shape: {
												kind: "group",
												fields: [
													{
														name: "from",
														shape: {
															kind: "variants",
															variants: [
																{ title: "Date", shape: { kind: "text" } },
																{
																	title: "Date and time",
																	shape: { kind: "text" },
																},
															],
														},
														help: "Earliest publish date, such as `2026-11-01`. Accepts an ISO 8601 date or date-time.",
													},
													{
														name: "to",
														shape: {
															kind: "variants",
															variants: [
																{ title: "Date", shape: { kind: "text" } },
																{
																	title: "Date and time",
																	shape: { kind: "text" },
																},
															],
														},
														help: "Latest publish date, such as `2026-11-30`. A date alone includes that whole day (UTC).",
													},
												],
											},
											help: "Publish date range. Pages with no known publish date are left out.",
										},
										{
											name: "languages",
											shape: {
												kind: "list",
												item: { kind: "choice", options: "articleLanguage" },
											},
											help: "Only return results in these languages, as codes such as `en` or `de`.",
										},
										{
											name: "highlights",
											shape: {
												kind: "group",
												fields: [
													{
														name: "maxCharacters",
														shape: {
															kind: "number",
															min: 100,
															max: 20000,
															default: 4000,
														},
														help: "Maximum combined length of the passages per result, in characters.",
													},
												],
											},
											help: "Also return the passages that best match your query. Send `{}` for the defaults. Adds 1 credit per 10 results.",
										},
									],
								},
							},
							{
								title: "News",
								shape: {
									kind: "group",
									fields: [
										{
											name: "id",
											shape: { kind: "fixed", value: "news" },
											required: true,
											help: "News articles from publishers worldwide. 1 credit per 10 results.",
										},
										{
											name: "includeDomains",
											shape: { kind: "list", item: { kind: "text" } },
											help: "Only return articles from these publisher domains (up to 3), such as `reuters.com`.",
										},
										{
											name: "countries",
											shape: {
												kind: "list",
												item: { kind: "choice", options: "sourceCountry" },
											},
											help: "Only return articles from publishers in these countries (up to 3), as ISO 3166-1 alpha-2 codes such as `us`.",
										},
										{
											name: "languages",
											shape: {
												kind: "list",
												item: { kind: "choice", options: "articleLanguage" },
											},
											help: "Only return articles in these languages (up to 3), as codes such as `en`.",
										},
										{
											name: "types",
											shape: {
												kind: "list",
												item: { kind: "choice", options: "articleType" },
											},
											help: "Only return these types of coverage (up to 3), such as `press_release`.",
										},
										{
											name: "date",
											shape: {
												kind: "group",
												fields: [
													{
														name: "from",
														shape: {
															kind: "variants",
															variants: [
																{ title: "Date", shape: { kind: "text" } },
																{
																	title: "Date and time",
																	shape: { kind: "text" },
																},
															],
														},
														help: "Earliest publish date, such as `2026-11-01`. Accepts an ISO 8601 date or date-time.",
													},
													{
														name: "to",
														shape: {
															kind: "variants",
															variants: [
																{ title: "Date", shape: { kind: "text" } },
																{
																	title: "Date and time",
																	shape: { kind: "text" },
																},
															],
														},
														help: "Latest publish date, such as `2026-11-30`. A date alone includes that whole day (UTC).",
													},
												],
											},
											help: "Publish date range.",
										},
										{
											name: "highlights",
											shape: {
												kind: "group",
												fields: [
													{
														name: "maxCharacters",
														shape: {
															kind: "number",
															min: 100,
															max: 20000,
															default: 4000,
														},
														help: "Maximum combined length of the passages per result, in characters.",
													},
												],
											},
											help: "Also return the passages that best match your query. Send `{}` for the defaults. Adds 1 credit per 10 results.",
										},
									],
								},
							},
							{
								title: "Scholar",
								shape: {
									kind: "group",
									fields: [
										{
											name: "id",
											shape: { kind: "fixed", value: "scholar" },
											required: true,
											help: "Full-text research papers from arXiv and Europe PMC. 1 credit per 10 results.",
										},
										{
											name: "date",
											shape: {
												kind: "group",
												fields: [
													{
														name: "from",
														shape: {
															kind: "variants",
															variants: [
																{ title: "Date", shape: { kind: "text" } },
																{
																	title: "Date and time",
																	shape: { kind: "text" },
																},
															],
														},
														help: "Earliest publish date, such as `2026-11-01`. Accepts an ISO 8601 date or date-time.",
													},
													{
														name: "to",
														shape: {
															kind: "variants",
															variants: [
																{ title: "Date", shape: { kind: "text" } },
																{
																	title: "Date and time",
																	shape: { kind: "text" },
																},
															],
														},
														help: "Latest publish date, such as `2026-11-30`. A date alone includes that whole day (UTC).",
													},
												],
											},
											help: "Publication date range. Undated papers are left out.",
										},
										{
											name: "sort",
											shape: {
												kind: "choice",
												options: "sort2",
												default: "relevance",
											},
											help: "`relevance` puts the closest matches first. `date_desc` puts the newest first and undated papers last. Both cover the top 250 matches.",
										},
									],
								},
							},
							{
								title: "People",
								shape: {
									kind: "group",
									fields: [
										{
											name: "id",
											shape: { kind: "fixed", value: "people" },
											required: true,
											help: "1 billion professional profiles. 10 credits per 10 results, or 50 in `ultra` mode.",
										},
										{
											name: "mode",
											shape: {
												kind: "choice",
												options: "mode",
												default: "fast",
											},
											help: "`fast` matches role, location, and background in seconds. `ultra` checks every person against each part of your query and adds a `match` score; it can take up to 30 seconds.",
										},
									],
								},
							},
							{
								title: "Companies",
								shape: {
									kind: "group",
									fields: [
										{
											name: "id",
											shape: { kind: "fixed", value: "companies" },
											required: true,
											help: "100 million company profiles. 2 credits per 10 results, or 10 in `ultra` mode.",
										},
										{
											name: "mode",
											shape: {
												kind: "choice",
												options: "mode",
												default: "fast",
											},
											help: "`fast` returns in about 2 seconds. `ultra` checks every company against each part of your query; it can take up to 20 seconds.",
										},
									],
								},
							},
						],
					},
					help: "What to search: `web`, `news`, `scholar`, `people`, or `companies`, each with its own filters. Defaults to `web`.",
				},
				{
					name: "timeoutOpts",
					shape: {
						kind: "group",
						fields: [
							{
								name: "milliseconds",
								shape: { kind: "number", min: 1000, max: 300000 },
								required: true,
								help: "Time limit in milliseconds.",
							},
							{
								name: "behavior",
								shape: { kind: "fixed", value: "fail" },
								help: "Only `fail` is supported: the request returns 408 at the deadline.",
							},
						],
					},
					help: "Time limit for the request. It fails with 408 when time runs out.",
				},
				{
					name: "zdr",
					shape: { kind: "choice", options: "zdr", default: "disabled" },
					help: "`enabled` turns on zero data retention. Returns 403 `ZDR_NOT_ENABLED` unless your organization has ZDR.",
				},
				{
					name: "tags",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "production",\n  "team-alpha"\n]',
					},
					help: "Labels for this request. Filter usage and logs by them in the dashboard or with `GET /org/logs`.",
				},
				{
					name: "policies",
					shape: {
						kind: "list",
						item: { kind: "text" },
						example: '[\n  "pol_3f9c2a7e5b8d4c1f9a6e0b2d7c4f8a1e"\n]',
					},
					help: "IDs of access policies to apply. A URL must pass all of them. Access policies must be enabled for your organization.",
				},
				{
					name: "limit",
					shape: { kind: "number", min: 1, max: 100, default: 10 },
					help: "Results per page.",
				},
				{
					name: "cursor",
					shape: { kind: "text" },
					help: "`next_cursor` from the previous page. Keep the same `query`, `index`, and `limit`. Not available on `web`, which returns every result in one page.",
				},
			],
		},
	},
};
