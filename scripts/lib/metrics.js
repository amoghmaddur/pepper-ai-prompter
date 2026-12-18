// Small metric functions used by scripts/eval.js and scripts/record-live.js. No dependencies.
// Each one is checked against hand-worked answers in scripts/test/metrics.test.js.
"use strict";

/** n / d, or null when there is nothing to divide by (shown as "n/a", never as 0). */
function rate(n, d) { return d ? n / d : null; }
/** 0.8571 -> "85.7%". */
function pct(x) { return x === null || x === undefined || Number.isNaN(x) ? "n/a" : (Math.round(x * 1000) / 10).toFixed(1) + "%"; }
const asList = (label) => Array.isArray(label) ? label : [label];
/** A label may list more than one acceptable answer (arguable cases). */
function accepts(label, got) { return asList(label).includes(got); }

/**
 * Per-label precision and recall. rows: [{ expected: label | [labels], got }].
 * A right answer is a true positive for that label. A wrong answer is a false positive for what was
 * given and a false negative for the first expected label.
 */
function perLabel(rows) {
  const t = {};
  const at = (k) => (t[k] = t[k] || { tp: 0, fp: 0, fn: 0 });
  for (const r of rows) {
    if (accepts(r.expected, r.got)) at(r.got).tp++;
    else { at(r.got).fp++; at(asList(r.expected)[0]).fn++; }
  }
  const out = {};
  for (const k of Object.keys(t).sort()) {
    const { tp, fp, fn } = t[k];
    out[k] = { tp, fp, fn, precision: rate(tp, tp + fp), recall: rate(tp, tp + fn) };
  }
  return out;
}

/** Confusion counts for a yes/no decision. rows: [{ expected: bool, got: bool }]. */
function binary(rows) {
  const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const r of rows) {
    if (r.expected && r.got) c.tp++; else if (!r.expected && r.got) c.fp++; else if (r.expected && !r.got) c.fn++; else c.tn++;
  }
  return { ...c, precision: rate(c.tp, c.tp + c.fp), recall: rate(c.tp, c.tp + c.fn), falseAlarmRate: rate(c.fp, c.fp + c.tn) };
}

const words = (s) => String(s || "").toLowerCase().match(/[a-z0-9']+/g) || [];
function wordCount(s) { return words(s).length; }
/** The set of three-word runs in a text. */
function trigrams(s) {
  const w = words(s), out = new Set();
  for (let i = 0; i + 2 < w.length; i++) out.add(w[i] + " " + w[i + 1] + " " + w[i + 2]);
  return out;
}
function jaccard(a, b) {
  if (!a.size && !b.size) return 0;
  let both = 0;
  for (const x of a) if (b.has(x)) both++;
  return both / (a.size + b.size - both);
}
/** Mean Jaccard similarity of word trigrams over every pair of texts: 0 = nothing shared, 1 = identical. */
function meanPairwiseJaccard(texts) {
  const sets = texts.map(trigrams);
  let sum = 0, n = 0;
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) { sum += jaccard(sets[i], sets[j]); n++; }
  return rate(sum, n);
}
/** Share of texts that open with the most common first three words. */
function sharedOpening(texts) {
  const counts = new Map();
  for (const t of texts) { const k = words(t).slice(0, 3).join(" "); counts.set(k, (counts.get(k) || 0) + 1); }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return { share: rate(top ? top[1] : 0, texts.length), opening: top ? top[0] : "" };
}
/** Share of each text's trigrams that also appear in more than `over` of all the texts (boilerplate). */
function boilerplateShare(texts, over) {
  const sets = texts.map(trigrams);
  const seen = new Map();
  for (const s of sets) for (const g of s) seen.set(g, (seen.get(g) || 0) + 1);
  const limit = (over === undefined ? 0.3 : over) * texts.length;
  let common = 0, all = 0;
  for (const s of sets) for (const g of s) { all++; if (seen.get(g) > limit) common++; }
  return rate(common, all);
}
/** Which of `terms` appear in `text` (case is ignored). */
function found(text, terms) {
  const t = String(text || "").toLowerCase();
  return (terms || []).filter(x => t.includes(String(x).toLowerCase()));
}
function mean(nums) { return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null; }

module.exports = { rate, pct, accepts, perLabel, binary, words, wordCount, trigrams, jaccard, meanPairwiseJaccard, sharedOpening, boilerplateShare, found, mean };
