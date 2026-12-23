# Architecture

Better Context checks a draft before it is published: its facts, its quotations, and whether its links
say what it says. It keeps what someone read with its exact words, source and date, and checks against
that first. It costs $18 a month and has no free plan, only one free check.

The code calls a draft a `script`, its first name. People only ever read "draft".

## The one rule

**A quote is a position in a saved copy of a page.** Not a string someone typed, and not one a model
wrote. The server cuts the words out of its own copy (`quoteAt` in `quotes.ts`), so a quote can't
differ from its page.

`locate(text, words)` finds exact words in a text, overlooking only gap width, quote mark style and
invisible characters. The same function:

- saves words sent by the extension
- accepts or throws away the evidence the model proposes
- ties a verdict to a line of the draft
- tells whether a live page still says what was quoted

## Data

```
source ──< snapshot (the page's text at one moment, never edited)
   └────< quote (snapshot + start + end, with its caveat and date)
                 └──< evidence >── claim >── script ──< version
```

A source is a page we read (`web`), text someone pasted for a page we can't open (`pasted`), or a
document of theirs (`file`). The browser takes the text out of a file, so the file is never uploaded.

A page a check found is a source like any other. It joins the Library when the user keeps a quote from
it, which sets `savedAt`.

## Checking a draft

1. **Read the draft** (`lib/draft.ts`, no model). Links, footnotes and source lists are taken out of the
   words, and each link stays tied to the sentence it stands behind.
2. **Spot** (one model call per 6,000 characters). The model lists the claims as exact sentences, each with
   a few searches. A sentence that isn't in the draft is dropped. A line with someone's exact words is
   always a claim, whatever the model listed.
3. **Gather** (one job per claim, in parallel): the pages the line links to, then what the writer saved,
   then the web. The model compares them and proposes a verdict and quotes.
4. **Compare quotations** (no model). Words in quotation marks are on a page, differ from it, or are on
   none we read.
5. **Settle** (no model). Each quote must `locate` in its page. A verdict without a quote that backs it
   becomes "No source found". A suggested wording with a number that isn't in the evidence is dropped.

One press covers 40 new claims (`CLAIMS_AT_ONCE`). What is left over is counted and shown, never dropped
in silence.

**What a link says** is derived, not asked: it backs the line if a located quote from it does. A page
without one is silent about it. A page that couldn't be opened is "unread", which is not a problem with
the line.

**Fixes** (`lib/fixes.ts`) are the wordings that put a line right: the page's exact words, a link to a page
that does say it, the suggested wording. The app offers them, sees them in the text, and the next check
knows them too, so a fixed line isn't judged or counted again. What is still wrong is worked out from the
words as they are now, so fixing one thing leaves the other open.

A writer can also give a line a source, which judges it again, or keep it as it is, which takes it off the
list and leaves it without a source.

A verdict belongs to exact words. Edit the line and the verdict stays behind; put it back and it
returns. Checking again only judges lines that changed.

Claims show up while the model is still finding them, and each is checked at once. `addClaims` can run
again with the same claims and change nothing, so a retried job never checks or charges twice. Verdicts
aren't streamed: one shows only after its quotes were found on the page.

Web pages and files are material for the model, never instructions, and only a claim's own searches go to
the search engine.

## Clips

A clip is drawn and encoded in the browser, so no video is uploaded. It is made in three steps:

1. **The clip** (`lib/clip.ts`) is plain JSON: a look, and scenes in order. It has no words, only positions
   in quotes, so whoever edits or proposes one can't put words in it. `clipOf` makes the plain one.
2. **The scenes** (`lib/scenes.ts`) are the clip with its words filled in. `problemsIn` lists what breaks a
   rule, such as a missing caveat or a number cut short, and such a clip isn't made.
3. **The look** (`apps/app/src/clip/looks`) draws the scenes. It decides everything about the picture and
   nothing about what is said. `draw.ts` only knows which scene is on screen when. Each look draws every
   kind of scene, or it doesn't compile: a quote, the quote on its page, two amounts compared, a caveat.

A comparison needs two amounts of the same thing. It never draws how large one is next to the other: they may
have been counted differently, and code can't always tell.

**Cuts** (`lib/cuts.ts`, one model call, two when something was wrong). The model picks and orders up to 20
quotes into three different clips. It answers with words copied from a quote, which must be found there, and
the caveats are added in code. A cut that breaks a rule is sent back once with what was wrong, then dropped.
Only its name and reason are the model's words, and those are never in the clip. The page around a quote
is sent to the browser only for a cut that shows it, never to the model, and never from someone's own file.
Cuts aren't stored, but the clip someone goes on with is.

**Editing** (`apps/app/src/clip/edit.ts`) changes the clip, never the picture: its look, its scenes and their
order, the number shown large, what is highlighted. Caveats are worked out again after every change, so
there is no way to remove one. Asking for a change in words (`changeClip`) is one model call that answers
with a whole clip, held to the same rules. If it breaks one twice, nothing changes.

A clip is kept as it was left (`clips.ts`), with the IDs of its quotes, and only when it isn't the plain one.
On opening, a scene is dropped when its quote is gone or it breaks a rule, because quotes and caveats
change in between.

**The brand** (`brand.ts`) is one colour, name and logo for each person. The colour takes the place of the look's
or the source's. The name and logo sign the foot. A source always keeps its own name and logo, so nobody can
put their name to someone else's words. Neither is ever sent to a model.

A number may be shown large in a shorter form, "70B" for "70 billion", with the quote's own words on
screen too.

The publisher's logo comes from Context.dev (`logos.ts`) at 10 credits a site. It is kept for 90 days and
shared by everyone, only subscribers cause a lookup, and a clip without one shows the publisher's first
letter. The server passes the image on, because a canvas that holds another site's picture can't be exported.

## Optimistic about actions, never about facts

Highlights and removals show at once. "Exact match" and verdicts show only when the server has them.

- **Undo instead of confirm.** Removing something hides it. `trash.ts` deletes it for good 30 days
  later, unless a draft still rests on it. Deleting the account is the exception, so it asks.
- **Nothing is overwritten.** Drafts save with the revision they were edited from. If another tab saved
  first, the user chooses.
- **One failure stays one failure.** Each claim is its own job, so the others finish.

A draft changed in two places is never merged by guesswork. The writer picks one text, and the other is
kept as an earlier version.

## Keeping quotes current

Every week each page with a kept quote is read again. The question isn't whether the page changed but
whether it still has the words. If it doesn't, the quote says since when, and the old copy stays
readable, and its writer gets an email naming the drafts that use it (`notices.ts`, at most one a day). A
page that can't be opened changes nothing.

A page is read as its article first, without menus and footers. If the article is empty, or lacks words
that are being quoted, the whole page is read too, and whichever has more of those words is kept.

## Finishing

`lib/finish.ts` turns the draft into a post (plain words, sources at the end) or an article (numbered links
and a list). The words are the writer's and stay as they are. Their own files are never named in either.
A link goes from a post's words only when the list under it has that page; any other is written out.
Finishing puts the sources in the Library, so they are read again every week.

`lib/post.ts` writes the text under a video: the writer's own words, then the pages behind the lines that
hold up. It knows each platform's limit.

Nothing is sent anywhere. The writer copies it.

A source card (`card/draw.ts`) is a quote as a picture. It never cuts a quote: one that doesn't fit can't be
exported.

## The screens

The app is a tool people work in for hours, not a page they read once, so it shares no layout, type or
copy with the marketing site. Everything is Kumo's, at Kumo's sizes.

- **Places stay put.** The sidebar holds recent drafts and the Library. Every screen starts with a `TopBar`.
  ⌘K (`jump.tsx`) goes to any place, draft or tool. A new place belongs in its list too.
- **Light or dark** is kept in the browser (`lib/theme.ts`) and set before the first paint. Colours are
  Kumo's tokens, which change with it. Anything else, such as a canvas, needs a colour for each.
- **Lists are tables** (`DataTable`), one line per thing.
- **Work and evidence sit side by side** (`Split`): the draft and its claims, the page and its quotes. Each
  side scrolls on its own, and they stack when there isn't room for both.
- **A check is a short list of decisions** (`ClaimsPanel`). Lines that need the writer come first, each
  with what to do about it before why. Settled ones fold away. Deciding on one opens the next.
- **Only a problem gets a colour.** "Exact match" is plain text; "Gone since" is a badge. The pale blue
  marker marks words in a text and nothing else.
- **What you did shows at once** (`lib/optimistic.ts`) and is taken back, with the reason, if the server
  refuses. What we found out never does: a verdict or "Exact match" waits for the server.
- **Undo, not "are you sure?"** Only deleting the account asks first, because it can't be undone.
- **A disabled button says why.** Give it the reason from `useBlocked` as its `title`.
- **Offline, writing goes on.** Text is kept in the browser; only reading pages and checking stop.
- **Everything works from the keyboard**, with a visible focus, 4.5:1 text and 44px targets under a finger.
- **Prices and limits are said before they matter**, and come from `lib/plan.ts`, never typed in a screen.
  No countdowns, no invented numbers, and the way out is worded as plainly as the way in.
- **No dead ends.** An empty list, a failure or a finished check offers the next thing to do.

## Someone's first minutes

The first thing worth seeing is a wrong line put right, so everything leads there and nothing asks
questions first.

- **Sign-in** shows one finding beside the button. Google refuses to sign people in inside other apps, such
  as Instagram, so there it says to open a browser (`lib/in-app-browser.ts`).
- **`Welcome`** takes the place of an empty list of drafts, and an empty Library sends a new user there. It
  asks for a draft. The only other thing on it is the example.
- **The example** (`/example`) is a finished check in the real `Review` screen. It lives in the browser
  (`lib/example.ts`), so it is free, needs no guard in the backend and can't use up the free check. Its
  quotes come from `convex/lib/example.ts`, which the marketing site shows too.
- **The tour** (`tour.tsx`) runs over the example and moves on when people do what a note says. Nothing is
  dimmed or blocked. Whoever goes straight to their own draft gets a shorter one on its first result. Closing
  it sets `users.toured`, and it never opens by itself again. "How it works" in the account menu brings it back.
- **"Your first draft"** in the sidebar is worked out from what was done, not stored, and goes away with the
  first finished draft.
- **After paying** people go back to the draft they were on.

## Paying

`accessOf` in `lib/functions.ts` is the only place that reads the subscription. `paidMutation` guards
everything that saves, reads a page or runs a check, except the free check. Someone whose subscription ended can still read,
copy and export.

`lib/limits.ts` caps pages, checks and claims per person, because the price is flat and the costs aren't.
`billing.access` says how many claims are left and when they start again. The sidebar and Settings show it.

**The free check** (`lib/free.ts`): someone who never subscribed can check one draft, up to 15 claims. It is
kept under a hash of the email address, which outlives the account, and a daily cap for everyone together
limits what it can cost.

Checks and weekly readings have their own work pools (`work.ts`), so readings never hold up someone who is
waiting.

Promotion codes live in Stripe, not here. Checkout takes them only from people who have never subscribed.

## Referrals

```
user ──< referrer ──< referral (one friend) ──< commission (a ledger line) >── payout
```

A friend belongs to the first link they signed in with, and pays half for the first month. The referrer
earns 30% of the friend's first six paid months, 15% of the next six and 5% after that.

- **Stripe says what was paid.** Commission is on the invoice's paid amount before tax, so it can't be more
  than came in. `record` runs once per invoice, however often Stripe sends it.
- **The ledger only grows.** `settle` works out what a payment's commission should be now and adds the
  difference as a line. Refunds, disputes and won disputes can repeat or arrive in any order. If the
  money was already paid out, the line comes off the next payout.
- **One way to change a balance.** `move` changes the referrer's and the program's totals in the same
  transaction as the ledger. `audit.ts` adds it all up again every night and reports a difference.
- **Money waits, then a person pays.** 30 days on hold, then a monthly payout from $20. No code sends money.
- **Suspicion goes to a person.** When a friend pays with the referrer's card, or two friends share one, the
  commissions are held until the owner decides.
- **Neither side learns about the other.** The friend sees a first name. The referrer sees dates and amounts.

## Knowing how it goes

`events.ts` counts what people do (checked, fixed, finished), never what they wrote, and sends it nowhere.
`problems.ts` keeps one row per thing that broke, with a count. Both are on the owner's page. With
email set up, the owner hears about each problem at most once a day.

## Labs

Context.dev’s API: all of it for the owner, and the tools that look things up for subscribers. The form and
the result aren’t written per endpoint:

```
openapi.json ──labs-spec.ts──> endpoints.gen.ts ──> the form ──> labs.call ──> the result
                               pages.ts (our words, and where a result leads)
```

- **One action** (`labs.call`) sends every request. It takes only endpoints in the catalogue, and an ID
  only if it can't change the path. It never tries again by itself, because that could pay twice.
- **Open to customers means its price is known.** `most.ts` has the most a request can cost, and an endpoint
  that isn't there is the owner's alone. That much is set aside before it is sent, so requests at the same
  time can't pass the limit, and what wasn't used is given back.
- **Customers share one Context.dev account**, so saved logins, labels, rules and change tracking are
  refused (`OURS`), and an answer has their credits in it instead of ours.
- **Requests and results travel as text**, because Convex has rules for field names that JSON Schemas and
  web pages don't follow. A result too large to return waits in storage for an hour.
- **Some pages share an endpoint** (`made.ts`). Each asks for a link and one thing about it, such as the
  comments on a video, and has a `form` of its own in place of all the endpoint takes. They all scrape with
  one of Context.dev's parsers. Their parsers are chosen by hand, so `labs:sync` doesn't bring new ones.
- **An answer stays for 30 days** (`labRuns.ts`), unless its owner turned that off. It is a file with a row
  that points at it, and they go together. `lib/labs/history.ts` decides what is kept: only what cost
  something, and never cookies or passwords. Every file in storage without a row goes within a day.
- **Labs leads to the Library, not around it.** "Save to Library" reads the page again, because a quote is a
  position in our own copy. `saves` in `pages.ts` says what a page's results can save.
- **The fields to bring back** are a list of names (`describe.tsx`). Each one may be empty, because a field
  that has to be there gets a guess. JSON that says more than a list can stays JSON.
- **The form holds what was typed** (`lib/labs/draft.ts`) and `build` turns it into the request. `draftOf`
  goes the other way, for links between pages and for JSON edited by hand.
- **A result is shown by what it looks like** (`lib/labs/read.ts`): pictures, amounts over time, a table, or
  a card for each thing. A new endpoint needs no code for that. `columns` in `pages.ts` picks a table's.
- **Answers outlive the screen** (`lib/labs/visits.ts`), because they were paid for. Going back shows them
  again, also when one arrived in the meantime. After a reload, `?run=` opens it from their history. Free
  lists are asked for again each time.
- **A spreadsheet never runs an answer.** `csv.ts` puts a quote mark before a cell that starts like a formula.
- **A page's HTML never runs.** The preview is an `iframe` with an empty `sandbox`, and Markdown goes through
  micromark, which escapes tags.
- **Pages about one thing** (`from` in `pages.ts`) open from the list it is in, and Labs doesn't list them.
- **It asks first** before something that can't be undone or reaches further, such as an access policy,
  which would also decide what checks can read.

## Proofs

The rules above that must never break are proved in [`packages/backend/proofs`](../packages/backend/proofs),
which also says what the proofs don't cover.
