// Proves the rules that decide what the product may say. Run: see README.md here.
//
//   1. A verdict other than "no source" always has a located quote behind it
//      (convex/lib/verdict.ts `settle`, convex/checks.ts `judged`).
//   2. A quote's words are always the stored page's words, through saving,
//      checking, re-reading, removing and emptying the trash
//      (convex/quotes.ts, recheck.ts, trash.ts).
//   3. A result that arrives late or twice changes nothing.
//   4. A clip shows a scene for the caveat of every quote in it, and shows
//      quotes only in their own words (convex/lib/clip.ts `clipOf`, scenes.ts `scenesOf`).
//   5. Nothing that costs money starts without a paying subscription
//      (convex/lib/functions.ts `accessOf`, `paidMutation`).

datatype Verdict = Supported | NeedsContext | Contradicted | NoSource
datatype Role = Supports | Limits | Contradicts
datatype Option<T> = None | Some(value: T)

// 1. Verdicts

function Settle(proposed: Verdict, located: seq<Role>): Verdict {
  match proposed
  case Supported => if Supports in located then Supported else NoSource
  case Contradicted => if Contradicts in located then Contradicted else NoSource
  case NeedsContext => if |located| > 0 then NeedsContext else NoSource
  case NoSource => NoSource
}

predicate Backed(verdict: Verdict, roles: seq<Role>) {
  match verdict
  case Supported => Supports in roles
  case Contradicted => Contradicts in roles
  case NeedsContext => |roles| > 0
  case NoSource => true
}

lemma SettledIsBacked(proposed: Verdict, located: seq<Role>)
  ensures Backed(Settle(proposed, located), located)
  // It only ever lowers a verdict, and leaves a backed one alone.
  ensures Settle(proposed, located) in {proposed, NoSource}
  ensures Backed(proposed, located) ==> Settle(proposed, located) == proposed
{}

// 2 and 3. The stored data

type Id = nat
datatype Snapshot = Snapshot(source: Id, text: string)
datatype Quote = Quote(source: Id, snapshot: Id, start: nat, end: nat, text: string)
datatype Claim = Claim(answer: Option<Verdict>, failed: bool, evidence: seq<(Role, Id)>)
datatype Finding = Finding(snapshot: Id, start: nat, end: nat, role: Role)

datatype Db = Db(snapshots: map<Id, Snapshot>, quotes: map<Id, Quote>, claims: map<Id, Claim>) {
  ghost predicate WordsAreThePages() {
    forall q <- quotes ::
      var quote := quotes[q];
      && quote.snapshot in snapshots
      && snapshots[quote.snapshot].source == quote.source
      && quote.start < quote.end <= |snapshots[quote.snapshot].text|
      && quote.text == snapshots[quote.snapshot].text[quote.start..quote.end]
  }
  ghost predicate EvidenceExists() {
    forall c <- claims, e <- claims[c].evidence :: e.1 in quotes
  }
  ghost predicate AnswersAreBacked() {
    forall c <- claims :: claims[c].answer.Some? ==>
      Backed(claims[c].answer.value, Roles(claims[c].evidence))
  }
  ghost predicate Valid() {
    WordsAreThePages() && EvidenceExists() && AnswersAreBacked()
  }
}

function Roles(evidence: seq<(Role, Id)>): seq<Role> {
  seq(|evidence|, i requires 0 <= i < |evidence| => evidence[i].0)
}

function FindingRoles(findings: seq<Finding>): seq<Role> {
  seq(|findings|, i requires 0 <= i < |findings| => findings[i].role)
}

/** Reading a page, for the Library, a check or a weekly re-read. */
method AddSnapshot(db: Db, source: Id, text: string) returns (after: Db, id: Id)
  requires db.Valid()
  ensures after.Valid() && id !in db.snapshots
  ensures after == db.(snapshots := db.snapshots[id := Snapshot(source, text)])
{
  id := Fresh(db.snapshots.Keys);
  after := db.(snapshots := db.snapshots[id := Snapshot(source, text)]);
}

/** `quoteAt`: the only place a quote is written. */
method QuoteAt(db: Db, snapshot: Id, start: nat, end: nat) returns (after: Db, id: Id)
  requires db.Valid()
  requires snapshot in db.snapshots
  requires start < end <= |db.snapshots[snapshot].text|
  ensures after.Valid() && id in after.quotes
  ensures after.quotes[id].text == db.snapshots[snapshot].text[start..end]
  ensures after.snapshots == db.snapshots && after.claims == db.claims
  ensures forall q <- db.quotes :: q in after.quotes && after.quotes[q] == db.quotes[q]
{
  if q :| (q in db.quotes && db.quotes[q].snapshot == snapshot
      && db.quotes[q].start == start && db.quotes[q].end == end) {
    return db, q;
  }
  var page := db.snapshots[snapshot];
  id := Fresh(db.quotes.Keys);
  after := db.(quotes := db.quotes[id := Quote(page.source, snapshot, start, end, page.text[start..end])]);
}

/** `judged`: writes a claim's answer with its evidence, in one transaction. */
method Judged(db: Db, claim: Id, proposed: Verdict, findings: seq<Finding>) returns (after: Db)
  requires db.Valid()
  requires forall f <- findings ::
    f.snapshot in db.snapshots && f.start < f.end <= |db.snapshots[f.snapshot].text|
  ensures after.Valid()
  // Late: a newer check removed the claim. Twice: it has its answer already.
  ensures claim !in db.claims || db.claims[claim].answer.Some? || db.claims[claim].failed
    ==> after == db
  ensures claim in db.claims && db.claims[claim].answer.Some? ==>
    claim in after.claims && after.claims[claim].answer == db.claims[claim].answer
{
  if claim !in db.claims || db.claims[claim].answer.Some? || db.claims[claim].failed {
    return db;
  }
  after := db;
  var evidence: seq<(Role, Id)> := [];
  for i := 0 to |findings|
    invariant after.Valid()
    invariant after.snapshots == db.snapshots && after.claims == db.claims
    invariant |evidence| == i
    invariant forall k :: 0 <= k < i ==> evidence[k].0 == findings[k].role && evidence[k].1 in after.quotes
  {
    var quote;
    after, quote := QuoteAt(after, findings[i].snapshot, findings[i].start, findings[i].end);
    evidence := evidence + [(findings[i].role, quote)];
  }
  var roles := FindingRoles(findings);
  assert Roles(evidence) == roles;
  SettledIsBacked(proposed, roles);
  after := after.(claims := after.claims[claim := Claim(Some(Settle(proposed, roles)), false, evidence)]);
}

/** A newer check, or deleting the script. */
method ForgetClaim(db: Db, claim: Id) returns (after: Db)
  requires db.Valid()
  ensures after.Valid() && claim !in after.claims
{
  after := db.(claims := db.claims - {claim});
}

ghost predicate InUse(db: Db, quote: Id) {
  exists c, i :: c in db.claims && 0 <= i < |db.claims[c].evidence| && db.claims[c].evidence[i].1 == quote
}

/** `purgeQuote`: thirty days after removal, unless a verdict rests on it. */
ghost function PurgeQuote(db: Db, quote: Id): Db {
  if InUse(db, quote) then db else db.(quotes := db.quotes - {quote})
}

lemma PurgeQuoteIsSafe(db: Db, quote: Id)
  requires db.Valid()
  ensures PurgeQuote(db, quote).Valid()
{
  var after := PurgeQuote(db, quote);
  forall c, e | c in after.claims && e in after.claims[c].evidence ensures e.1 in after.quotes {
    var i :| 0 <= i < |db.claims[c].evidence| && db.claims[c].evidence[i] == e;
    if e.1 == quote { assert InUse(db, quote); }
  }
}

/** `purgeSource`: page copies go only once none of their quotes are left. */
ghost function PurgeSnapshots(db: Db, source: Id): Db {
  if exists q <- db.quotes :: db.quotes[q].source == source then db
  else db.(snapshots := map s <- db.snapshots | db.snapshots[s].source != source :: db.snapshots[s])
}

lemma PurgeSnapshotsIsSafe(db: Db, source: Id)
  requires db.Valid()
  ensures PurgeSnapshots(db, source).Valid()
{}

method Fresh(used: set<nat>) returns (id: nat)
  ensures id !in used
{
  ghost var bound := Largest(used);
  id := 0;
  while id in used
    invariant id <= bound + 1
    decreases bound + 1 - id
  { id := id + 1; }
}

ghost function Largest(used: set<nat>): (max: nat)
  ensures forall n <- used :: n <= max
{
  if used == {} then 0 else
    var n :| n in used;
    var rest := Largest(used - {n});
    assert forall m <- used :: m == n || m in used - {n};
    if n > rest then n else rest
}

// 4. Clips

datatype Cite = Cite(text: string, caveat: Option<string>)
datatype Scene = QuoteScene(text: string) | CaveatScene(text: string)

/** `scenesOf(clipOf(quotes))`. A caveat several quotes share is shown once, after the last. */
function ScenesFor(quotes: seq<Cite>): seq<Scene> {
  if quotes == [] then [] else
    var quote, rest := quotes[0], quotes[1..];
    var later := exists q <- rest :: q.caveat == quote.caveat;
    (if quote.caveat.None? || later then [QuoteScene(quote.text)]
     else [QuoteScene(quote.text), CaveatScene(quote.caveat.value)])
    + ScenesFor(rest)
}

lemma CaveatsStay(quotes: seq<Cite>)
  ensures forall q <- quotes :: QuoteScene(q.text) in ScenesFor(quotes)
  ensures forall q <- quotes :: q.caveat.Some? ==> CaveatScene(q.caveat.value) in ScenesFor(quotes)
{
  if quotes != [] {
    CaveatsStay(quotes[1..]);
    assert forall q <- quotes :: q == quotes[0] || q in quotes[1..];
  }
}

lemma NothingInvented(quotes: seq<Cite>)
  ensures forall s <- ScenesFor(quotes) ::
    if s.QuoteScene? then exists q <- quotes :: q.text == s.text
    else exists q <- quotes :: q.caveat == Some(s.text)
{
  if quotes != [] {
    NothingInvented(quotes[1..]);
    assert quotes[0] in quotes;
    assert forall q <- quotes[1..] :: q in quotes;
  }
}

// 5. Paying

datatype Status = Active | Trialing | PastDue | Canceled | Unpaid | Paused | Incomplete | IncompleteExpired
datatype Access = Open | Ended | Never

predicate Paying(s: Status) { s in {Active, Trialing, PastDue} }

/** `accessOf`, for the user's subscriptions as Stripe last reported them. */
function AccessOf(subscriptions: seq<Status>): Access {
  if exists s <- subscriptions :: Paying(s) then Open
  else if exists s <- subscriptions :: s !in {Incomplete, IncompleteExpired} then Ended
  else Never
}

/** Work that costs money, as `paidMutation` starts it. */
method StartPaidWork(subscriptions: seq<Status>, queue: seq<Id>, job: Id) returns (after: seq<Id>)
  ensures after != queue ==> exists s <- subscriptions :: Paying(s)
  ensures subscriptions == [] ==> after == queue
{
  if AccessOf(subscriptions) != Open { return queue; }
  return queue + [job];
}

/** The one check someone gets before they ever subscribe, and what it has used. */
datatype Free = Unused | For(draft: Id, used: nat)
const FreeClaims: nat := 15
predicate Fair(free: Free) { free.For? ==> free.used <= FreeClaims }

/** `requireCheck`: whether a check of this draft may start. */
method RequireCheck(subscriptions: seq<Status>, free: Free, draft: Id) returns (ok: bool, after: Free)
  requires Fair(free)
  ensures Fair(after)
  ensures ok ==> (AccessOf(subscriptions) == Open
    || (AccessOf(subscriptions) == Never && after.For? && after.draft == draft && after.used < FreeClaims))
  // It belongs to the first draft and never moves to another.
  ensures free.For? ==> after == free
{
  if AccessOf(subscriptions) == Open { return true, free; }
  if AccessOf(subscriptions) == Ended { return false, free; }
  match free
  case Unused => return true, For(draft, 0);
  case For(d, used) => return d == draft && used < FreeClaims, free;
}

/** `takeClaim`, for someone who never subscribed. */
function TakeClaim(free: Free): (bool, Free)
{
  if free.For? && free.used < FreeClaims then (true, For(free.draft, free.used + 1)) else (false, free)
}

function TakeMany(free: Free, times: nat): Free
  decreases times
{
  if times == 0 then free else TakeMany(TakeClaim(free).1, times - 1)
}

lemma FreeStaysSmall(free: Free, times: nat)
  requires Fair(free)
  ensures Fair(TakeMany(free, times))
  decreases times
{
  if times > 0 { FreeStaysSmall(TakeClaim(free).1, times - 1); }
}
