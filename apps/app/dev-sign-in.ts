import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadEnv, type Plugin } from "vite";
import { z } from "zod";

const PATH = "/__dev/sign-in";
const PROFILE = {
	id: "local-dev",
	email: "dev@localhost",
	emailVerified: true,
	name: "Local Dev",
};
const METHOD = { name: "google", profile: PROFILE };
/** Convex Auth's defaults. */
const LIFETIMES = {
	accessTokenTtlSeconds: 60,
	refreshInactivityTimeoutSeconds: 30 * 24 * 60 * 60,
	sessionMaxLifetimeSeconds: 30 * 24 * 60 * 60,
};

const UserIds = z.array(z.string());
const Tokens = z.object({ accessToken: z.string(), refreshToken: z.string() });

/**
 * Opening /__dev/sign-in signs you in as a test user, for browsers Google won't
 * sign in to, such as a design tool's preview.
 *
 * It exists only in the dev server and adds nothing to the backend: it uses the
 * Convex CLI's admin access to this machine's own deployment, and refuses to
 * run against any other.
 */
export function devSignIn(backendDir: string): Plugin {
	const run = promisify(execFile);
	const convex = async (...args: string[]): Promise<unknown> => {
		const { stdout } = await run("pnpm", ["exec", "convex", "run", ...args], {
			cwd: backendDir,
		});
		return JSON.parse(stdout);
	};

	async function signIn() {
		const [found] = UserIds.parse(
			await convex(
				"--inline-query",
				`(await ctx.db.query("users").collect()).filter((user) => user.email === ${JSON.stringify(PROFILE.email)}).map((user) => user._id)`,
			),
		);
		const userId =
			found ??
			z
				.string()
				.parse(
					await convex("users:createUser", JSON.stringify({ method: METHOD })),
				);
		return Tokens.parse(
			await convex(
				"--component",
				"auth",
				"public:_internal_dangerous_signIn",
				JSON.stringify({
					claims: { method: METHOD.name, profile: PROFILE },
					componentPath: "authGoogle",
					userId,
					...LIFETIMES,
				}),
			),
		);
	}

	return {
		name: "dev-sign-in",
		apply: "serve",
		configureServer(server) {
			server.middlewares.use(PATH, async (_request, response) => {
				const env = loadEnv(server.config.mode, backendDir, "CONVEX_");
				const url = env.CONVEX_URL ?? "";
				const local =
					/^(local|anonymous):/.test(env.CONVEX_DEPLOYMENT ?? "") &&
					/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) &&
					!env.CONVEX_DEPLOY_KEY;
				if (!local) {
					response.statusCode = 403;
					response.end("Only for a local Convex deployment.");
					return;
				}
				try {
					const { accessToken, refreshToken } = await signIn();
					// The keys Convex Auth's client reads.
					const suffix = url.replace(/[^a-zA-Z0-9]/g, "");
					const session = {
						[`__convexAuthJWT_${suffix}`]: accessToken,
						[`__convexAuthRefreshToken_${suffix}`]: refreshToken,
					};
					response.setHeader("content-type", "text/html");
					response.setHeader("cache-control", "no-store");
					response.end(
						`<!doctype html><script>Object.assign(localStorage, ${JSON.stringify(session)}); location.replace("/");</script>`,
					);
				} catch (error) {
					server.config.logger.error(`Dev sign-in failed: ${String(error)}`);
					response.statusCode = 500;
					response.end("Dev sign-in failed. Is `pnpm dev:backend` running?");
				}
			});
		},
	};
}
