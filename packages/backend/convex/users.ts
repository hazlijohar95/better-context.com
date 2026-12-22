import {
	type GoogleProfile,
	vGoogleProfile,
} from "@convex-dev/auth/methods/google/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { emailWorks } from "./lib/email";
import { fail, userMutation } from "./lib/functions";
import { parseLink } from "./lib/input";

const method = v.object({
	name: v.literal("google"),
	profile: vGoogleProfile,
});

const profileFields = ({ name, email, picture }: GoogleProfile) => ({
	name,
	email,
	picture,
});

/** Called by Convex Auth the first time it sees a Google account. */
export const createUser = internalMutation({
	args: { method },
	returns: v.id("users"),
	handler: (ctx, args) =>
		ctx.db.insert("users", profileFields(args.method.profile)),
});

/**
 * Called by Convex Auth on every sign-in. The auth component doesn't store the
 * profile, so this keeps our copy in step with the Google account.
 */
export const onSignIn = internalMutation({
	args: { method, userId: v.id("users") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.patch(
			"users",
			args.userId,
			profileFields(args.method.profile),
		);
		return null;
	},
});

/** The signed-in user, or null when signed out. */
export const current = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		const user = userId && (await ctx.db.get("users", userId));
		if (!user) return null;
		const { noEmail, noLabHistory, ...rest } = user;
		/** Whether we write when a quote is gone. Null while email isn't set up. */
		const emails = emailWorks() ? !noEmail : null;
		return { ...rest, emails, labHistory: !noLabHistory };
	},
});

/** The tour was finished or closed, on any device. */
export const endTour = userMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		await ctx.db.patch("users", ctx.userId, { toured: true });
		return null;
	},
});

/** What Context.dev takes in one search. */
const MAX_SITES = 100;
/** One it would refuse, such as "a..com", would fail every search. */
const SITE =
	/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+(xn--[a-z0-9-]*[a-z0-9]|[a-z]{2,})$/;

/** Trusts a site, blocks it, or with null does neither again. */
export const setSite = userMutation({
	args: {
		/** Its address, or that of any page on it. */
		site: v.string(),
		as: v.union(v.literal("trusted"), v.literal("blocked"), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const link = parseLink(args.site.trim());
		if (link.kind !== "link" || !SITE.test(link.host)) {
			return fail("refused", "Type a site’s address, such as who.int.");
		}
		const user = await ctx.db.get("users", ctx.userId);
		const others = (sites: string[] = []) =>
			sites.filter((site) => site !== link.host);
		const lists = {
			trusted: others(user?.trusted),
			blocked: others(user?.blocked),
		};
		if (args.as) {
			if (lists[args.as].length >= MAX_SITES) {
				fail("refused", `A list can have up to ${MAX_SITES} sites.`);
			}
			lists[args.as].push(link.host);
		}
		await ctx.db.patch("users", ctx.userId, lists);
		return null;
	},
});

/** `getAuthUserId` for actions, which have no database of their own. */
export const currentId = internalQuery({
	args: {},
	returns: v.union(v.id("users"), v.null()),
	handler: (ctx) => getAuthUserId(ctx),
});

/**
 * Lets someone see and pay referrers and use all of Labs, or stops them. Run by hand:
 * `convex run users:setOwner '{"userId":"…","owner":true}'`
 */
export const setOwner = internalMutation({
	args: { userId: v.id("users"), owner: v.boolean() },
	returns: v.null(),
	handler: async (ctx, { userId, owner }) => {
		await ctx.db.patch("users", userId, { owner: owner || undefined });
		return null;
	},
});
