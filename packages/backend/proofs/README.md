# Proofs

[Dafny](https://dafny.org) checks these files against their specifications with a
theorem prover: for every possible input, not for examples.

```sh
pnpm --filter @better-context/backend prove   # needs Dafny 4.11 on the PATH
```

| File         | Proves                                                                                         | Mirrors                                      |
| ------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `locate.dfy` | A span `locate` returns reads as the words asked for, and if the words are there it finds them | `convex/lib/locate.ts`                       |
| `check.dfy`  | No verdict without a located quote behind it                                                   | `convex/lib/verdict.ts`, `convex/checks.ts`  |
|              | A quote's words are always its stored page's words                                             | `convex/quotes.ts`, `recheck.ts`, `trash.ts` |
|              | A late or repeated result changes nothing                                                      | `convex/checks.ts`                           |
|              | A clip keeps every caveat and adds no words                                                    | `convex/lib/clip.ts`, `convex/lib/scenes.ts` |
|              | No paid work starts without a paying subscription, except one free check of 15 claims          | `convex/lib/functions.ts`, `lib/free.ts`     |

What they don't cover: the proofs are about these models, which were written to
match the TypeScript by reading it. Nothing checks the two against each other, so
change them together. They also take for granted that Convex runs each mutation as
one transaction and that JavaScript's `indexOf` does what it documents, and they
say nothing about whether the model judged a claim well.
