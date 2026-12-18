// Regression tests for two errors found by an independent review after the second evaluation run (commit ac66e44):
// the spelling fixer turned real words into other words ("print" into "point"), and a blank request came back as
// the prompt ".". Each test fails on the engine at ac66e44 and passes on this one:
//   node scripts/against.js ac66e44 pepper-tests/unit/realwords.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../../pepper-extension/lib/core.js");
const ctx = C.buildContext({});
const chat = (t) => C.improveLocally(t, ctx, { lens: "auto", target: "chat", unclear: "guess" });
const search = (t) => C.improveLocally(t, ctx, { target: "search" });

test("a real word is never 'fixed' into another one: print stays print, in a chat prompt", () => {
  const r = chat("how do i print a list in python");
  assert.deepEqual(r.reading.fixes, []);
  assert.match(r.prompt, /\bprint a list\b/);
});

test("shirt and sheet stay shirt and sheet (they were turned into short and sweet)", () => {
  const r = chat("buy a white shirt and a bed sheet");
  assert.deepEqual(r.reading.fixes, []);
  assert.match(r.prompt, /\bshirt\b/); assert.match(r.prompt, /\bsheet\b/);
});

test("a search keeps its real words: how to print double sided", () => {
  assert.equal(search("how to print double sided").prompt, "how to print double sided");
});

test("plane and the plural of a word Pepper knows (articles) are left alone", () => {
  assert.deepEqual(chat("book a plane ticket and summarize these articles").reading.fixes, []);
});

test("a blank request is refused, not turned into a prompt", () => {
  for (const t of ["", "   ", "\n\t "]) {
    const r = chat(t);
    assert.deepEqual([r.prompt, r.empty], ["", true], JSON.stringify(t));
  }
});

test("a request with no letters or digits is refused too", () => {
  for (const t of [".", "?!", "..."]) assert.deepEqual([chat(t).prompt, chat(t).empty], ["", true], JSON.stringify(t));
});

test("a blank search is refused", () => {
  assert.deepEqual([search("  ").prompt, search("  ").empty], ["", true]);
});
