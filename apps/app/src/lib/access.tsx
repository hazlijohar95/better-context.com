import { api } from "@better-context/backend/api";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { createContext, useContext, useState } from "react";
import { attempt } from "./act";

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
