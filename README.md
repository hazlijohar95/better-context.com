# better-context.com

pnpm monorepo.

| Path               | What                                | Stack                                                                             | Dev URL               |
| ------------------ | ----------------------------------- | --------------------------------------------------------------------------------- | --------------------- |
| `apps/web`         | Marketing site (better-context.com) | TanStack Start, Tailwind v4, Cloudflare Workers                                   | http://localhost:3100 |
| `apps/app`         | Product app                         | TanStack Start, Kumo (`@cloudflare/kumo`), Convex client, Cloudflare Workers      | http://localhost:3101 |
| `packages/backend` | Backend                             | Convex; OpenAI, Anthropic, DeepSeek and context.dev clients in `convex/lib/ai.ts` | http://127.0.0.1:3210 |

## Setup

Node 26 (`.nvmrc`), pnpm 10.

```sh
pnpm install
pnpm --filter @better-context/backend exec convex init
# then set the three variables under "Google sign-in"
pnpm dev          # Convex + web + app together
```

`convex init` creates a local Convex deployment with no account and writes
`packages/backend/.env.local`. The site and the app read `CONVEX_URL` from there.
To use a cloud Convex project instead: `pnpm --filter @better-context/backend exec convex login`, then `convex dev` again.

### Google sign-in

The app uses [Convex Auth](https://docs.convex.dev/auth/convex-auth) v2 with Google. Convex refuses
to push the backend until these are set on the deployment:

```sh
cd packages/backend
pnpm exec convex env set SITE_URL http://localhost:3101   # production: https://app.better-context.com
pnpm exec convex env set AUTH_GOOGLE_CLIENT_ID ...
pnpm exec convex env set AUTH_GOOGLE_CLIENT_SECRET ...
```

The ID and secret come from an OAuth client of type "Web application" in the
[Google Cloud console](https://console.cloud.google.com/auth/clients). Its authorized redirect URI is
`<CONVEX_SITE_URL>/oauth/google/callback`: `http://127.0.0.1:3211/oauth/google/callback` for the local
deployment, `https://<deployment>.convex.site/oauth/google/callback` in the cloud. Use a separate client
for production. While the consent screen is in "Testing", only the test users listed under
[Audience](https://console.cloud.google.com/auth/audience) can sign in.

The sign-in screen only hides the app. Every Convex function that touches user data must
call `getAuthUserId(ctx)` itself, as `users.current` does.

### Provider keys

Keys live in the Convex deployment, never in the browser or the Workers:

```sh
cd packages/backend
pnpm exec convex env set OPENAI_API_KEY ...
pnpm exec convex env set ANTHROPIC_API_KEY ...
pnpm exec convex env set DEEPSEEK_API_KEY ...
pnpm exec convex env set CONTEXT_DEV_API_KEY ...
pnpm exec convex run providers:check   # verifies each key with a read-only call
```

## Commands

| Command                                            | Does                                                                              |
| -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `pnpm dev` / `dev:web` / `dev:app` / `dev:backend` | Dev servers                                                                       |
| `pnpm build`                                       | Production builds (`.cloudflare/output`)                                          |
| `pnpm typecheck`                                   | `tsc` in every package                                                            |
| `pnpm check` / `pnpm format`                       | Biome lint + format                                                               |
| `pnpm --filter @better-context/web run deploy`     | `cf deploy` (same for `app`; `run` is needed because `pnpm deploy` is a built-in) |

Cloudflare is configured with `cf` (`cloudflare.config.ts` per app), not Wrangler.
Production builds of `web` and `app` need `VITE_CONVEX_URL` set to the Convex production URL,
e.g. in each app's `.env.production`. Without it the waitlist form on the site fails.
Set the Google sign-in variables on the production deployment (`convex env set --prod`), then
deploy the backend first: `pnpm --filter @better-context/backend run deploy`.
