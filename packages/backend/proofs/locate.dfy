// Proves the algorithm in convex/lib/locate.ts. Run: see README.md here.
//
//   Sound:    a span that `Locate` returns reads as the words that were asked for.
//   Complete: if any part of the text reads as those words, `Locate` finds one.
//
// "Reads as" is `Reading`: the characters left after overlooking gap width, quote
// mark style and invisible characters. Checked with --unicode-char:false, where a
// `char` is one UTF-16 unit, as in JavaScript.

const GAP: char := ' '

datatype Kind = Gap | Invisible | Shown(c: char)

predicate IsSpace(c: char) {
  c in "\t\n\r \u000b\u000c\u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff" ||
  '\u2000' <= c <= '\u200a'
}

/** `fold` in locate.ts. */
opaque function KindOf(c: char): (k: Kind)
  ensures k.Shown? ==> k.c != GAP
{
  if IsSpace(c) then Gap
  else if c in "\u00ad\u200b\u200c\u200d\u2060" then Invisible
  else if c in "\u2018\u2019\u201a\u201b\u2032" then Shown('\'')
  else if c in "\u201c\u201d\u201e\u201f\u2033" then Shown('"')
  else Shown(c)
}

/** What a text folds to, starting after a gap or not. */
function Folded(t: string, afterGap: bool): string {
  if t == "" then ""
  else match KindOf(t[0])
    case Invisible => Folded(t[1..], afterGap)
    case Gap => (if afterGap then "" else [GAP]) + Folded(t[1..], true)
    case Shown(c) => [c] + Folded(t[1..], false)
}

/** Whether the text so far ends in a gap. */
function After(t: string, afterGap: bool): bool {
  if t == "" then afterGap
  else match KindOf(t[0])
    case Invisible => After(t[1..], afterGap)
    case Gap => After(t[1..], true)
    case Shown(_) => After(t[1..], false)
}

function TrimEnd(s: string): string {
  if s != "" && s[|s| - 1] == GAP then TrimEnd(s[..|s| - 1]) else s
}

/** How a person reads it. Two texts with the same reading are the same words. */
function Reading(t: string): string { TrimEnd(Folded(t, true)) }

lemma Split(a: string, b: string, g: bool)
  ensures Folded(a + b, g) == Folded(a, g) + Folded(b, After(a, g))
  ensures After(a + b, g) == After(b, After(a, g))
{
  if a == "" {
    assert a + b == b;
  } else {
    assert (a + b)[1..] == a[1..] + b;
  }
}

/** Whether we start after a gap changes at most one gap at the front. */
lemma StartingState(t: string, g: bool)
  ensures Folded(t, g) == Folded(t, true) || Folded(t, g) == [GAP] + Folded(t, true)
{}

lemma FirstIsShown(t: string)
  ensures Folded(t, true) != "" ==> Folded(t, true)[0] != GAP
{}

lemma TrimIsPrefix(s: string)
  ensures TrimEnd(s) <= s
  ensures TrimEnd(s) != "" ==> TrimEnd(s)[|TrimEnd(s)| - 1] != GAP
{}

lemma TrimKeeps(s: string)
  requires s != "" ==> s[|s| - 1] != GAP
  ensures TrimEnd(s) == s
{}

/** `folded` and `at` as the loop in `foldAll` builds them. */
ghost predicate Traced(t: string, folded: string, at: seq<nat>) {
  && |at| == |folded|
  && (forall k :: 0 <= k < |at| ==> at[k] < |t|)
  && (forall j, k :: 0 <= j < k < |at| ==> at[j] < at[k])
  && (forall k {:trigger at[k]} :: 0 <= k < |at| ==>
        && Folded(t[..at[k]], true) == folded[..k]
        && Folded(t[..at[k] + 1], true) == folded[..k + 1])
}

method FoldAll(t: string) returns (folded: string, at: seq<nat>)
  ensures folded == Folded(t, true)
  ensures Traced(t, folded, at)
{
  folded, at := "", [];
  var afterGap := true;
  var i := 0;
  while i < |t|
    invariant 0 <= i <= |t|
    invariant folded == Folded(t[..i], true)
    invariant afterGap == After(t[..i], true)
    invariant forall k :: 0 <= k < |at| ==> at[k] < i
    invariant Traced(t, folded, at)
  {
    assert t[..i + 1] == t[..i] + [t[i]];
    Split(t[..i], [t[i]], true);
    assert [t[i]][1..] == "";
    var kind := KindOf(t[i]);
    if kind.Invisible? || (kind.Gap? && afterGap) {
      // `continue` in the original.
    } else {
      var kept := if kind.Gap? then GAP else kind.c;
      var before := folded;
      folded := folded + [kept];
      at := at + [i];
      afterGap := kind.Gap?;
      assert forall k :: 0 <= k <= |before| ==> folded[..k] == before[..k];
      assert folded[..|before|] == before;
      assert folded[..|before| + 1] == folded;
    }
    i := i + 1;
  }
  assert t[..|t|] == t;
}

predicate IsAt(s: string, needle: string, k: int) {
  0 <= k <= |s| - |needle| && s[k..k + |needle|] == needle
}

/** What JavaScript's `indexOf` promises. */
method IndexOf(s: string, needle: string) returns (index: int)
  requires needle != ""
  ensures index == -1 || IsAt(s, needle, index)
  ensures index == -1 ==> forall k :: !IsAt(s, needle, k)
{
  index := 0;
  while index <= |s| - |needle|
    invariant 0 <= index
    invariant forall k :: k < index ==> !IsAt(s, needle, k)
  {
    if IsAt(s, needle, index) { return; }
    index := index + 1;
  }
  return -1;
}

datatype Option<T> = None | Some(value: T)
datatype Span = Span(start: nat, end: nat)

method Locate(text: string, words: string) returns (found: Option<Span>)
  ensures found.Some? ==>
    && found.value.start < found.value.end <= |text|
    && Reading(text[found.value.start..found.value.end]) == Reading(words) != ""
  ensures found.None? ==>
    Reading(words) == "" ||
    forall s, e :: 0 <= s <= e <= |text| ==> Reading(text[s..e]) != Reading(words)
{
  var folded, at := FoldAll(text);
  var foldedWords, _ := FoldAll(words);
  var needle := TrimEnd(foldedWords);
  TrimIsPrefix(foldedWords);
  FirstIsShown(words);
  if needle == "" { return None; }
  assert needle[0] == foldedWords[0] != GAP;

  var index := IndexOf(folded, needle);
  if index == -1 {
    forall s, e | 0 <= s <= e <= |text| ensures Reading(text[s..e]) != needle {
      if Reading(text[s..e]) == needle {
        var k := AppearsInFolded(text, s, e, needle);
        assert IsAt(folded, needle, k);
      }
    }
    return None;
  }
  var start, last := at[index], at[index + |needle| - 1];
  SpanReadsAsNeedle(text, folded, at, index, needle);
  return Some(Span(start, last + 1));
}

lemma SpanReadsAsNeedle(t: string, folded: string, at: seq<nat>, index: nat, needle: string)
  requires Traced(t, folded, at)
  requires needle != "" && index + |needle| <= |folded|
  requires folded[index..index + |needle|] == needle
  requires needle[0] != GAP && needle[|needle| - 1] != GAP
  ensures at[index] < at[index + |needle| - 1] + 1 <= |t|
  ensures Reading(t[at[index]..at[index + |needle| - 1] + 1]) == needle
{
  var start, end := at[index], at[index + |needle| - 1] + 1;
  if |needle| > 1 { assert at[index] < at[index + |needle| - 1]; }
  var before, part := t[..start], t[start..end];
  var g := After(before, true);
  assert t[..end] == before + part;
  Split(before, part, true);
  assert folded[..index + |needle|] == folded[..index] + needle;
  assert Folded(part, g) == needle;
  StartingState(part, g);
  // It can't be the case with a gap in front: the needle doesn't start with one.
  assert Folded(part, true) == needle;
  TrimKeeps(needle);
}

lemma AppearsInFolded(t: string, s: nat, e: nat, needle: string) returns (k: nat)
  requires s <= e <= |t|
  requires needle == Reading(t[s..e])
  ensures k + |needle| <= |Folded(t, true)|
  ensures Folded(t, true)[k..k + |needle|] == needle
{
  var a, b, c := t[..s], t[s..e], t[e..];
  assert t == a + (b + c);
  Split(a, b + c, true);
  var g := After(a, true);
  Split(b, c, g);
  StartingState(b, g);
  TrimIsPrefix(Folded(b, true));
  k := |Folded(a, true)| + if Folded(b, g) == Folded(b, true) then 0 else 1;
  var rest := Folded(c, After(b, g));
  assert Folded(t, true) == Folded(a, true) + (Folded(b, g) + rest);
  assert Folded(t, true)[k..k + |Folded(b, true)|] == Folded(b, true);
}
