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
import type * as audit from "../audit.js";
import type * as auth from "../auth.js";
import type * as billing from "../billing.js";
import type * as brand from "../brand.js";
import type * as checks from "../checks.js";
import type * as clips from "../clips.js";
import type * as commissions from "../commissions.js";
import type * as crons from "../crons.js";
import type * as cuts from "../cuts.js";
import type * as events from "../events.js";
import type * as http from "../http.js";
import type * as labRuns from "../labRuns.js";
import type * as labs from "../labs.js";
import type * as lib_ai from "../lib/ai.js";
import type * as lib_around from "../lib/around.js";
import type * as lib_check from "../lib/check.js";
import type * as lib_cite from "../lib/cite.js";
import type * as lib_clip from "../lib/clip.js";
import type * as lib_commission from "../lib/commission.js";
import type * as lib_cuts from "../lib/cuts.js";
import type * as lib_draft from "../lib/draft.js";
import type * as lib_email from "../lib/email.js";
import type * as lib_example from "../lib/example.js";
import type * as lib_finish from "../lib/finish.js";
import type * as lib_fixes from "../lib/fixes.js";
import type * as lib_free from "../lib/free.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_hash from "../lib/hash.js";
import type * as lib_input from "../lib/input.js";
import type * as lib_labs_answer from "../lib/labs/answer.js";
import type * as lib_labs_history from "../lib/labs/history.js";
import type * as lib_labs_made from "../lib/labs/made.js";
import type * as lib_labs_most from "../lib/labs/most.js";
import type * as lib_labs_pages from "../lib/labs/pages.js";
import type * as lib_labs_request from "../lib/labs/request.js";
import type * as lib_labs_spec from "../lib/labs/spec.js";
import type * as lib_library from "../lib/library.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_locate from "../lib/locate.js";
import type * as lib_newer from "../lib/newer.js";
import type * as lib_pageText from "../lib/pageText.js";
import type * as lib_plan from "../lib/plan.js";
import type * as lib_post from "../lib/post.js";
import type * as lib_scenes from "../lib/scenes.js";
import type * as lib_verdict from "../lib/verdict.js";
import type * as lib_views from "../lib/views.js";
import type * as lib_web from "../lib/web.js";
import type * as logos from "../logos.js";
import type * as newer from "../newer.js";
import type * as notices from "../notices.js";
import type * as owner from "../owner.js";
import type * as payouts from "../payouts.js";
import type * as problems from "../problems.js";
import type * as quotes from "../quotes.js";
import type * as recheck from "../recheck.js";
import type * as referrals from "../referrals.js";
import type * as scripts from "../scripts.js";
import type * as sources from "../sources.js";
import type * as trash from "../trash.js";
import type * as users from "../users.js";
import type * as work from "../work.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  audit: typeof audit;
  auth: typeof auth;
  billing: typeof billing;
  brand: typeof brand;
  checks: typeof checks;
  clips: typeof clips;
  commissions: typeof commissions;
  crons: typeof crons;
  cuts: typeof cuts;
  events: typeof events;
  http: typeof http;
  labRuns: typeof labRuns;
  labs: typeof labs;
  "lib/ai": typeof lib_ai;
  "lib/around": typeof lib_around;
  "lib/check": typeof lib_check;
  "lib/cite": typeof lib_cite;
  "lib/clip": typeof lib_clip;
  "lib/commission": typeof lib_commission;
  "lib/cuts": typeof lib_cuts;
  "lib/draft": typeof lib_draft;
  "lib/email": typeof lib_email;
  "lib/example": typeof lib_example;
  "lib/finish": typeof lib_finish;
  "lib/fixes": typeof lib_fixes;
  "lib/free": typeof lib_free;
  "lib/functions": typeof lib_functions;
  "lib/hash": typeof lib_hash;
  "lib/input": typeof lib_input;
  "lib/labs/answer": typeof lib_labs_answer;
  "lib/labs/history": typeof lib_labs_history;
  "lib/labs/made": typeof lib_labs_made;
  "lib/labs/most": typeof lib_labs_most;
  "lib/labs/pages": typeof lib_labs_pages;
  "lib/labs/request": typeof lib_labs_request;
  "lib/labs/spec": typeof lib_labs_spec;
  "lib/library": typeof lib_library;
  "lib/limits": typeof lib_limits;
  "lib/locate": typeof lib_locate;
  "lib/newer": typeof lib_newer;
  "lib/pageText": typeof lib_pageText;
  "lib/plan": typeof lib_plan;
  "lib/post": typeof lib_post;
  "lib/scenes": typeof lib_scenes;
  "lib/verdict": typeof lib_verdict;
  "lib/views": typeof lib_views;
  "lib/web": typeof lib_web;
  logos: typeof logos;
  newer: typeof newer;
  notices: typeof notices;
  owner: typeof owner;
  payouts: typeof payouts;
  problems: typeof problems;
  quotes: typeof quotes;
  recheck: typeof recheck;
  referrals: typeof referrals;
  scripts: typeof scripts;
  sources: typeof sources;
  trash: typeof trash;
  users: typeof users;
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
  background: import("@convex-dev/workpool/_generated/component.js").ComponentApi<"background">;
};
