# Evals

Runs claims with known verdicts through the product's own steps
(`convex/lib/check.ts`) and compares setups on accuracy, quotes, time and cost.

```sh
pnpm eval                                    # every model in convex/lib/ai.ts
pnpm eval --setups deepseek-flash            # some of them, separated by commas
pnpm eval --setups deepseek-flash:low:6000   # effort, and characters read per page
pnpm eval --only coffee,kodak                # some of the claims
pnpm eval --fresh                            # search and read the pages again
```

It calls the providers and **spends credits**. It needs `ANTHROPIC_API_KEY`,
`OPENAI_API_KEY`, `DEEPSEEK_API_KEY` and `CONTEXT_DEV_API_KEY` in the environment.

- `claims.ts`: the claims. The prompts were tuned on the first 14, so the last 10
  say more about real drafts. Each proof is copied from its page, never
  written from memory.
- `.cache/pages`: the text each claim was judged on. Kept out of git, because it
  is other people's writing and this repository is public.
- `.cache/results`: every answer in full.

`pnpm eval:drafts` measures the step before: whether every claim in a whole draft
is found. It needs only `ANTHROPIC_API_KEY`, and runs each draft three times
(`--times`), because a model doesn't answer the same way twice. **missed** is the
one to watch: a line that isn't found is never checked, and nobody is told. The
drafts in `full-drafts.ts` are invented.

Reading the tables:

- **proofs**: how many of the known proofs were on a page we read. 0 is not a
  failure by itself, because other pages may say the same.
- **wrongly supported**: the worst mistake, a wrong claim passed as fine.
- **bad reasons** and **bad rewrites**: answers with something false or still
  misleading in them, flagged by both graders, with those flagged by either in
  brackets. The graders are also being compared, so read what they flagged.
- **misquoted**: quotes that weren't on their page. The product drops them.
- **First look**: claims are also judged by the passages the search came back
  with. If that differs from the full answer the app says it is **unsure**, so
  count how many of those had a wrong verdict: a doubt about a right one costs the
  writer time. **settled** means the pages it quotes have its words. Set
  `QUICK_CHECKS=on` only if the row for "on" is as right as the one for "off", has
  no more wrongly supported claims, and is faster.
- **$ per 100 claims**: judging only, at list price. 100 claims is a customer's
  monthly allowance.
