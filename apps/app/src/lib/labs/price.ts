import { ENDPOINTS } from "@better-context/backend/lib/labs/endpoints.gen";
import { forCustomers, isOpen } from "@better-context/backend/lib/labs/most";
import type { LabPage } from "@better-context/backend/lib/labs/pages";
import type { Endpoint } from "@better-context/backend/lib/labs/spec";

/** What a page asks for and costs, or null when it isn't for them. */
export function endpointFor(page: LabPage, owner: boolean): Endpoint | null {
	const whole = ENDPOINTS[page.endpoint];
	if (!whole || !(owner || isOpen(page.endpoint))) return null;
	const input = page.form ?? whole.input;
	return {
		...whole,
		input: owner ? input : forCustomers(input),
		cost: page.cost ?? whole.cost,
	};
}

export const isFree = (endpoint: Endpoint) => endpoint.cost === "0 credits";

/** What a request costs, in Context.dev's words. */
export const priceOf = (endpoint: Endpoint | null) =>
	endpoint && !isFree(endpoint) ? endpoint.cost : "Free";
