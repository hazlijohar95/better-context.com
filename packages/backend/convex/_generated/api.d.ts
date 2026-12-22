/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account from "../account.js";
import type * as auth from "../auth.js";
import type * as billing from "../billing.js";
import type * as checks from "../checks.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as lib_ai from "../lib/ai.js";
import type * as lib_cite from "../lib/cite.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_input from "../lib/input.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_locate from "../lib/locate.js";
import type * as lib_pageText from "../lib/pageText.js";
import type * as lib_plan from "../lib/plan.js";
import type * as lib_verdict from "../lib/verdict.js";
import type * as lib_views from "../lib/views.js";
import type * as lib_web from "../lib/web.js";
import type * as quotes from "../quotes.js";
import type * as recheck from "../recheck.js";
import type * as scripts from "../scripts.js";
import type * as sources from "../sources.js";
import type * as trash from "../trash.js";
import type * as users from "../users.js";
import type * as waitlist from "../waitlist.js";
import type * as work from "../work.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  auth: typeof auth;
  billing: typeof billing;
  checks: typeof checks;
  crons: typeof crons;
  http: typeof http;
  "lib/ai": typeof lib_ai;
  "lib/cite": typeof lib_cite;
  "lib/functions": typeof lib_functions;
  "lib/input": typeof lib_input;
  "lib/limits": typeof lib_limits;
  "lib/locate": typeof lib_locate;
  "lib/pageText": typeof lib_pageText;
  "lib/plan": typeof lib_plan;
  "lib/verdict": typeof lib_verdict;
  "lib/views": typeof lib_views;
  "lib/web": typeof lib_web;
  quotes: typeof quotes;
  recheck: typeof recheck;
  scripts: typeof scripts;
  sources: typeof sources;
  trash: typeof trash;
  users: typeof users;
  waitlist: typeof waitlist;
  work: typeof work;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
  stripe: import("@convex-dev/stripe/_generated/component.js").ComponentApi<"stripe">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  workpool: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"workpool">;
};
