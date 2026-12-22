import type { Endpoint } from "@better-context/backend/lib/labs/spec";

export const isFree = (endpoint: Endpoint) => endpoint.cost === "0 credits";

/** What a request costs, in Context.dev's words. */
export const priceOf = (endpoint: Endpoint | undefined) =>
	endpoint && !isFree(endpoint) ? endpoint.cost : "Free";
