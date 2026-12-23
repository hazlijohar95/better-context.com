import type { Endpoint } from "@better-context/backend/lib/labs/spec";

export const isFree = (endpoint: Endpoint) => endpoint.cost === "0 credits";

/** What a request costs, in Context.dev's words. */
export const priceOf = (endpoint: Endpoint | undefined) =>
	endpoint && !isFree(endpoint) ? endpoint.cost : "Free";

/** The least it costs, short enough for a tile. Its own page says the rest. */
export function leastOf(endpoint: Endpoint | undefined): string {
	const price = priceOf(endpoint);
	const least = /\d+/.exec(price)?.[0];
	if (!least) return price;
	const short = `${least} credit${least === "1" ? "" : "s"}`;
	return price === short ? short : `From ${short}`;
}
