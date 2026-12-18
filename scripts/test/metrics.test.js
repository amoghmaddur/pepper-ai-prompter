// Hand-worked answers for the metric functions, so a number in a report can't come from a broken formula.
const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../lib/metrics");

test("rate and pct: nothing to divide by is n/a, never 0", () => {
  assert.equal(M.rate(3, 4), 0.75);
  assert.equal(M.rate(0, 0), null);
  assert.equal(M.pct(null), "n/a");
  assert.equal(M.pct(0.8571), "85.7%");
  assert.equal(M.pct(1), "100.0%");
});

test("perLabel: two labels, worked by hand", () => {
  // a,a right; b right; one a given as b (fp for b, fn for a); one arguable [b,a] given as a (right).
  const rows = [{ expected: "a", got: "a" }, { expected: "a", got: "a" }, { expected: "b", got: "b" }, { expected: "a", got: "b" }, { expected: ["b", "a"], got: "a" }];
  const p = M.perLabel(rows);
  assert.deepEqual(p.a, { tp: 3, fp: 0, fn: 1, precision: 1, recall: 0.75 });
  assert.deepEqual(p.b, { tp: 1, fp: 1, fn: 0, precision: 0.5, recall: 1 });
});

test("binary: precision, recall and false-alarm rate", () => {
  const rows = [{ expected: true, got: true }, { expected: true, got: false }, { expected: false, got: true }, { expected: false, got: false }, { expected: false, got: false }];
  const b = M.binary(rows);
  assert.deepEqual([b.tp, b.fp, b.fn, b.tn], [1, 1, 1, 2]);
  assert.equal(b.precision, 0.5); assert.equal(b.recall, 0.5); assert.equal(b.falseAlarmRate, 1 / 3);
});

test("trigrams and jaccard", () => {
  assert.deepEqual([...M.trigrams("A b c d")], ["a b c", "b c d"]);
  assert.equal(M.jaccard(M.trigrams("a b c d"), M.trigrams("b c d e")), 1 / 3); // shared {b c d} of {a b c, b c d, c d e}
  assert.equal(M.jaccard(new Set(), new Set()), 0);
});

test("meanPairwiseJaccard: identical texts are 1, unrelated are 0", () => {
  assert.equal(M.meanPairwiseJaccard(["one two three", "one two three"]), 1);
  assert.equal(M.meanPairwiseJaccard(["one two three", "four five six"]), 0);
  assert.equal(M.meanPairwiseJaccard(["x"]), null);
});

test("sharedOpening and boilerplateShare", () => {
  const texts = ["You are an expert cook. Make soup.", "You are an expert pilot. Fly.", "Plan my trip to Goa."];
  assert.deepEqual(M.sharedOpening(texts), { share: 2 / 3, opening: "you are an" });
  // trigrams: t1 {you are an, are an expert, an expert cook, expert cook make, cook make soup} (5)
  //           t2 {you are an, are an expert, an expert pilot, expert pilot fly} (4); t3 {plan my trip, my trip to, trip to goa} (3)
  // seen in more than 0.5*3 = 1.5 texts: "you are an", "are an expert" -> 2 in t1 + 2 in t2 = 4 of 12
  assert.equal(M.boilerplateShare(texts, 0.5), 4 / 12);
});

test("found and wordCount", () => {
  assert.deepEqual(M.found("Plan a trip to GOA for 3 days", ["goa", "3", "budget"]), ["goa", "3"]);
  assert.equal(M.wordCount("I'm cooking for 4."), 4); // i'm, cooking, for, 4
});
