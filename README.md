# better-context.com

pnpm monorepo.

| Path               | What                                | Stack                                                                            | Dev URL               |
| ------------------ | ----------------------------------- | -------------------------------------------------------------------------------- | --------------------- |
| `apps/web`         | Marketing site (better-context.com) | TanStack Start, Tailwind v4, Cloudflare Workers                                  | http://localhost:3100 |
| `apps/app`         | Product app                         | TanStack Start, Kumo (`@cloudflare/kumo`), Convex client, Cloudflare Workers     | http://localhost:3101 |
| `apps/extension`   | Chrome extension                    | Manifest V3, no build                                                            |                       |
| `packages/brand`   | Colours, fonts, logo and icons      | Tailwind tokens, React. [Rules](packages/brand/README.md)                        |                       |
| `packages/backend` | Backend                             | Convex; Claude checks claims, context.dev reads and searches pages, Stripe bills | http://127.0.0.1:3210 |

How it fits together, and why: [docs/architecture.md](docs/architecture.md).

## Setup

Node 26 (`.nvmrc`), pnpm 10.

```sh
pnpm install
pnpm --filter @better-context/backend exec convex init
# then set the variables under "Google sign-in", "Claude and context.dev" and "Stripe"
pnpm dev          # Convex + web + app together
```

`convex init` creates a local Convex deployment with no account and writes
`packages/backend/.env.local`. The app reads `CONVEX_URL` from there.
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

The sign-in screen only hides the app. Every public Convex function that touches user data is built
with `userQuery`, `userMutation`, `userAction` or `paidMutation` from `convex/lib/functions.ts`, which
take the user from the session.

### Claude and context.dev

Keys live in the Convex deployment, never in the browser or the Workers:

```sh
cd packages/backend
pnpm exec convex env set ANTHROPIC_API_KEY ...
pnpm exec convex env set ANTHROPIC_WORKSPACE_ID wrkspc_...   # only if the key isn't limited to one workspace
pnpm exec convex env set CONTEXT_DEV_API_KEY ...
```

A claim that rests only on the web is judged twice: a first look at the passages the search came back
with, and the full pages. When the two disagree, the app says it isn't sure. Setting `QUICK_CHECKS` to
`on` lets the first look answer by itself when the pages it quotes have its words, which skips the
second. Run [`pnpm eval`](packages/backend/evals) after changing either: its last table compares both.

Draft checks use Claude. `ask` in `convex/lib/ai.ts` can also ask an OpenAI or DeepSeek model, which
needs `OPENAI_API_KEY` or `DEEPSEEK_API_KEY` set the same way. Before a check sends anyone's draft to
either, name them on the privacy page.

### Email

Optional, through [Cloudflare Email Service](https://developers.cloudflare.com/email-service/). Without
it nothing is sent, and the app doesn't offer it. With it, people hear when a page no longer says what
they quoted, and the owner hears once a day about each thing that broke. The sender's domain must be
set up there first (`cf email-sending subdomains create`):

```sh
cd packages/backend
pnpm exec convex env set CLOUDFLARE_ACCOUNT_ID ...
pnpm exec convex env set CLOUDFLARE_EMAIL_TOKEN ...   # an account token with only "Email Sending Write"
```

### Stripe

There is one plan, $18 a month, and no free one. One draft can be checked before paying
(`convex/lib/free.ts`). For local work use a Stripe
[sandbox](https://docs.stripe.com/sandboxes), never live keys:

```sh
stripe prices create --currency usd --unit-amount 1800 -d "recurring[interval]=month" \
  -d "product_data[name]=Better Context"      # prints the price ID
cd packages/backend
pnpm exec convex env set STRIPE_PRICE_ID price_...
pnpm exec convex env set STRIPE_SECRET_KEY rk_test_...
stripe listen --all-snapshot --forward-to http://127.0.0.1:3211/stripe/webhook   # prints the webhook secret
pnpm exec convex env set STRIPE_WEBHOOK_SECRET whsec_...
```

`STRIPE_SECRET_KEY` should be a restricted key that can write Customers, Checkout Sessions, Customer
portal and Subscriptions, and read Invoices and Charges. In production, add a webhook endpoint at
`https://<deployment>.convex.site/stripe/webhook` for these events:

`checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`, `customer.created`, `customer.updated`, `customer.deleted`,
`customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
`invoice.created`, `invoice.finalized`, `invoice.paid`, `invoice.payment_failed`,
`payment_intent.succeeded`, `charge.refunded`, `refund.failed`, `charge.dispute.created`,
`charge.dispute.funds_withdrawn`, `charge.dispute.funds_reinstated`,
`radar.early_fraud_warning.created`

Checkout takes promotion codes from people who have never subscribed. A coupon says what the discount
is; each code you hand out points at a coupon. For a first month at $1:

```sh
stripe coupons create -d id=first-month-1-usd -d "name=First month for \$1" -d amount_off=1700 \
  -d currency=usd -d duration=once -d "applies_to[products][0]=prod_..."
stripe promotion_codes create -d "promotion[type]=coupon" -d "promotion[coupon]=first-month-1-usd" \
  -d code=YOURCODE -d max_redemptions=50
```

Turn on the [customer portal](https://dashboard.stripe.com/settings/billing/portal) with cancelling and
changing cards. Disputes and fraud warnings show on the owner's page and are emailed to them.

### Referrals

Someone who comes through a referral link pays half for the first month. Checkout applies this coupon, so
it has to exist before the backend is deployed:

```sh
stripe coupons create -d id=referral-half-first-month -d "name=Half off your first month" \
  -d percent_off=50 -d duration=once -d "applies_to[products][0]=prod_..."
cd packages/backend
pnpm exec convex env set STRIPE_REFERRAL_COUPON_ID referral-half-first-month
```

The rates, the hold and the smallest payout are in `convex/lib/commission.ts`. If the price or the coupon
changes, change `PRICE` and `FIRST_MONTH` there too: they are what the pages say.

To see and pay referrers, make yourself the owner. Your user ID is in the `users` table:

```sh
pnpm exec convex data users
pnpm exec convex run users:setOwner '{"userId":"...","owner":true}'
```

"Use, problems and payouts" then appears in your account menu. Payouts are prepared on the 1st of each month. **Nothing
sends money by itself**: pay each one from PayPal, then mark it paid. Two things need attention when they appear
in the Convex logs: `Referral balance mismatch` (don't pay until it is explained) and `Referral commission
skipped` (a payment that wasn't in US dollars).

### Labs

`/labs` has the Context.dev API as forms with their results. It runs on `CONTEXT_DEV_API_KEY` and spends
its credits.

- **Subscribers** get the tools in `lib/labs/most.ts`, up to `LAB_CREDITS` (`lib/plan.ts`) every 30 days.
- **The owner** (see `users:setOwner` above) gets every endpoint, without a limit. Logs, monitors and
  batches belong to our whole Context.dev account, so customers never see them.
- **Answers are kept** for `LAB_DAYS` in the history of whoever asked, unless they turn that off in Settings.
- **Tools for one kind of link**, such as TikTok or reviews, are in `lib/labs/made.ts`. They use
  [Context.dev's parsers](https://docs.context.dev/scrape/prebuilt-parsers), which `labs:sync` doesn't update.

When Context.dev changes its API, read its OpenAPI file again:

```sh
pnpm --filter @better-context/backend labs:sync
pnpm --filter @better-context/backend test   # names endpoints that have no page yet
```

### Extension

Open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick `apps/extension`. It
opens the address in `homepage_url` in its `manifest.json`; use `http://localhost:3101/` to try it locally.

## Commands

| Command                                             | Does                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm dev` / `dev:web` / `dev:app` / `dev:backend`  | Dev servers                                                                                      |
| `pnpm build`                                        | Production builds (`.cloudflare/output`)                                                         |
| `pnpm typecheck`                                    | `tsc` in every package                                                                           |
| `pnpm check` / `pnpm format`                        | Biome lint + format                                                                              |
| `pnpm --filter @better-context/backend test`        | Tests, in memory, no deployment needed                                                           |
| `pnpm --filter @better-context/app test`            | Tests of the rules about a draft’s words                                                         |
| `pnpm --filter @better-context/backend eval:drafts` | How many claims a check misses in whole drafts. Spends credits ([evals](packages/backend/evals)) |
| `pnpm --filter @better-context/backend prove`       | Checks the [proofs](packages/backend/proofs) (needs Dafny)                                       |
| `pnpm --filter @better-context/web run deploy`      | `cf deploy` (same for `app`; `run` is needed because `pnpm deploy` is a built-in)                |

Cloudflare is configured with `cf` (`cloudflare.config.ts` per app), not Wrangler.
Production builds of `app` need `VITE_CONVEX_URL` set to the Convex production URL, e.g. in its
`.env.production`.
Set all the variables above on the production deployment (`convex env set --prod`), then
deploy the backend first: `pnpm --filter @better-context/backend run deploy`.

After the first deploy with `snapshots.library`, run `convex run --prod sources:shelveAll` once, so checks
can find what was in Libraries before it.

Pull requests run `.github/workflows/ci.yml`: lint, types, tests and builds.
