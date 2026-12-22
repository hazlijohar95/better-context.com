import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import {
	customAction,
	customCtx,
	customMutation,
	customQuery,
} from "convex-helpers/server/customFunctions";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import {
	type ActionCtx,
	action,
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "../_generated/server";
import { PRICE } from "./plan";

// The only builders for public functions that touch user data. `userId` comes
// from the session, never from an argument.

export type FailureCode = "signed_out" | "unpaid" | "not_found" | "refused";

/** Stops with a message written for the person using the app. */
export function fail(code: FailureCode, message: string): never {
	throw new ConvexError({ code, message });
}

function signedIn(userId: Id<"users"> | null): { userId: Id<"users"> } {
	return userId === null
		? fail("signed_out", "Sign in to continue.")
		: { userId };
}

export type Access = {
	/** `ended` can still read and export; `none` never subscribed. */
	state: "active" | "ended" | "none";
	/** Stripe is retrying a failed payment. */
	paymentFailed: boolean;
	/** When a cancelled subscription stops, in ms. */
	endsAt: number | null;
};

const PAYING = ["active", "trialing", "past_due"];

export async function accessOf(
	ctx: Pick<QueryCtx, "runQuery">,
	userId: Id<"users">,
): Promise<Access> {
	const subscriptions = await ctx.runQuery(
		components.stripe.public.listSubscriptionsByUserId,
		{ userId, limit: 10 },
	);
	const current = subscriptions.find((s) => PAYING.includes(s.status));
	if (!current) {
		// A first payment that never went through is not a past subscription.
		const ended = subscriptions.some((s) => !s.status.startsWith("incomplete"));
		return {
			state: ended ? "ended" : "none",
			paymentFailed: false,
			endsAt: null,
		};
	}
	const endsAt =
		current.cancelAt ??
		(current.cancelAtPeriodEnd ? current.currentPeriodEnd : null);
	return {
		state: "active",
		paymentFailed: current.status === "past_due",
		endsAt: endsAt === null ? null : endsAt * 1000,
	};
}

export async function requirePaid(
	ctx: Pick<QueryCtx, "runQuery">,
	userId: Id<"users">,
): Promise<void> {
	const { state } = await accessOf(ctx, userId);
	if (state !== "active") {
		fail("unpaid", `Subscribe to save and check. It’s ${PRICE}.`);
	}
}

export const userQuery = customQuery(
	query,
	customCtx(async (ctx: QueryCtx) => signedIn(await getAuthUserId(ctx))),
);
export const userMutation = customMutation(
	mutation,
	customCtx(async (ctx: MutationCtx) => signedIn(await getAuthUserId(ctx))),
);
export const userAction = customAction(
	action,
	customCtx(async (ctx: ActionCtx): Promise<{ userId: Id<"users"> }> => {
		const userId: Id<"users"> | null = await ctx.runQuery(
			internal.users.currentId,
		);
		return signedIn(userId);
	}),
);

/** For anything that saves, reads a page or runs a check. */
export const paidMutation = customMutation(
	mutation,
	customCtx(async (ctx: MutationCtx) => {
		const { userId } = signedIn(await getAuthUserId(ctx));
		await requirePaid(ctx, userId);
		return { userId };
	}),
);

async function ownerOnly(ctx: QueryCtx): Promise<{ userId: Id<"users"> }> {
	const { userId } = signedIn(await getAuthUserId(ctx));
	const user = await ctx.db.get("users", userId);
	// Looks like a page that doesn't exist, because for them it doesn't.
	if (!user?.owner) fail("not_found", "That isn’t here.");
	return { userId };
}

/** For whoever runs Better Context. */
export const ownerQuery = customQuery(query, customCtx(ownerOnly));
export const ownerMutation = customMutation(mutation, customCtx(ownerOnly));

/** The document, if it is the caller's. Someone else's looks like a missing one. */
export function mine<D extends { userId: Id<"users"> }>(
	ctx: { userId: Id<"users"> },
	doc: D | null,
): D {
	if (doc === null || doc.userId !== ctx.userId) {
		return fail("not_found", "That isn’t here any more.");
	}
	return doc;
}
