import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { CLAIMS, LAB_CREDITS } from "@better-context/backend/lib/plan";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { createContext, useContext, useState } from "react";
import { attempt } from "./act";
import { useCameBack, useOffline } from "./connection";

export type Access = FunctionReturnType<typeof api.billing.access>;

const AccessContext = createContext<Access>({
	state: "none",
	paymentFailed: false,
	endsAt: null,
	free: null,
	claims: null,
	labs: null,
});
export const AccessProvider = AccessContext.Provider;
export const useAccess = () => useContext(AccessContext);

/** What the subscription still covers, or null without one. */
export function useClaimsLeft(): Access["claims"] {
	const { claims } = useAccess();
	// The server only answers again when something changes, and time passing isn't that.
	return claims?.fullAt && claims.fullAt <= Date.now()
		? { left: CLAIMS, fullAt: null }
		: claims;
}

/** The same for credits in Labs. */
export function useLabCredits(): Access["labs"] {
	const { labs } = useAccess();
	return labs?.fullAt && labs.fullAt <= Date.now()
		? { left: LAB_CREDITS, fullAt: null }
		: labs;
}

/** Set around the example, where nothing is saved and nothing can be checked. */
const ExampleContext = createContext(false);
export const ExampleProvider = ExampleContext.Provider;
export const useIsExample = () => useContext(ExampleContext);

/** Whether the user can save and check. The server decides again on every call. */
export function useCanWork(): boolean {
	return useAccess().state === "active";
}

/** Whether a new draft can be started: with a plan, or while the first is free. */
export function useCanStart(): boolean {
	const { free } = useAccess();
	return useCanWork() || free?.scriptId === null;
}

export const NEEDS_PLAN = "Subscribe to save and check";
const EXAMPLE = "This is an example. You can do this in a draft of yours";
const OFFLINE = "You’re offline. Reading pages and checking need a connection";

/**
 * Why nothing can be read or checked right now, or null when it can. Give it to
 * a disabled button as its `title`, so the button can say it.
 */
export function useBlocked(): string | null {
	const canWork = useCanWork();
	const offline = useOffline();
	if (useIsExample()) return EXAMPLE;
	if (!canWork) return NEEDS_PLAN;
	return offline ? OFFLINE : null;
}

/** The same for checking a draft, or a new one. The first is free. */
export function useCheckBlocked(scriptId?: Id<"scripts">): string | null {
	const { free } = useAccess();
	const blocked = useBlocked();
	const offline = useOffline();
	if (blocked !== NEEDS_PLAN || !free) return blocked;
	const covered =
		free.scriptId === null || (free.scriptId === scriptId && free.left > 0);
	if (!covered) return "Your free check is used. Subscribe to go on";
	return offline ? OFFLINE : null;
}

/** Sends the user to a Stripe page. `opening` stays true while the browser leaves. */
export function useStripe(page: "checkout" | "portal") {
	const [opening, setOpening] = useState(false);
	const checkout = useAction(api.billing.checkout);
	const portal = useAction(api.billing.portal);
	useCameBack(() => setOpening(false));
	const open = async () => {
		setOpening(true);
		const url = await attempt(
			page === "checkout" ? "Checkout didn’t open" : "Billing didn’t open",
			page === "checkout" ? checkout() : portal(),
		);
		if (url) window.location.assign(url);
		else setOpening(false);
	};
	return { open, opening };
}
