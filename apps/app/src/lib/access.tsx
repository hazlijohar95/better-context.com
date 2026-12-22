import { api } from "@better-context/backend/api";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { createContext, useContext, useState } from "react";
import { attempt } from "./act";
import { useOffline } from "./connection";

export type Access = FunctionReturnType<typeof api.billing.access>;

const AccessContext = createContext<Access>({
	state: "none",
	paymentFailed: false,
	endsAt: null,
});
export const AccessProvider = AccessContext.Provider;

/** Whether the user can save and check. The server decides again on every call. */
export function useCanWork(): boolean {
	return useContext(AccessContext).state === "active";
}

export const NEEDS_PLAN = "Subscribe again to save and check";

/**
 * Why nothing can be read or checked right now, or null when it can. Give it to
 * a disabled button as its `title`, so the button can say it.
 */
export function useBlocked(): string | null {
	const canWork = useCanWork();
	const offline = useOffline();
	if (!canWork) return NEEDS_PLAN;
	return offline
		? "You’re offline. Reading pages and checking need a connection"
		: null;
}

/** Sends the user to a Stripe page. `opening` stays true while the browser leaves. */
export function useStripe(page: "checkout" | "portal") {
	const [opening, setOpening] = useState(false);
	const checkout = useAction(api.billing.checkout);
	const portal = useAction(api.billing.portal);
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
