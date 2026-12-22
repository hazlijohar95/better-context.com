import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

const CANONICAL_HOST = "better-context.com";

export default createServerEntry({
	async fetch(request, opts) {
		const url = new URL(request.url);
		// One canonical address: send www to the bare domain, path and query kept.
		if (url.hostname === `www.${CANONICAL_HOST}`) {
			url.hostname = CANONICAL_HOST;
			return Response.redirect(url.toString(), 301);
		}
		return handler.fetch(request, opts);
	},
});
