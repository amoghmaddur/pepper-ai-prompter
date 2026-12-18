// Regression tests for the reader fixes made after the first evaluation run (reports from commit 3f19cd7).
// Each one comes from a case in data/eval/cases.json that the reader got wrong; data/eval/heldout.json is
// never used to choose a fix.
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../../pepper-extension/lib/core.js");
const ctx = C.buildContext({});
const read = (t, o) => C.readInput(t, ctx, { target: "chat", ...(o || {}) });
const asks = (t) => read(t).missing.filter(m => m.need).map(m => m.text);

test("a keyword never matches as the start of another word (c51: photo / photosynthesis)", () => {
  assert.notEqual(read("can you explain how photosynthesis works for my biology class").domain, "image");
  assert.equal(read("spicy chicken recipes").domain, "cooking", "common endings still match");
  assert.equal(read("short stories for kids").domain, "writing", "y -> ies still matches");
});

test("ambiguous words no longer decide the topic (c37 better, c46 app, c51 class)", () => {
  assert.equal(read("tips to sleep better").domain, "health");
  assert.notEqual(read("write a tweet announcing our app launch").domain, "code");
  assert.equal(read("which is better for a beginner, a road bike or a hybrid").domain, "compare", "a real comparison still is one");
  assert.equal(read("is a kindle better than an ipad for reading").domain, "compare");
});

test("art media, unit conversions, gifts and recommendations are recognised (c21, c34, c42, c48)", () => {
  assert.equal(read("a cat astronaut floating in space, watercolor style").domain, "image");
  assert.equal(read("convert 5 miles to km").domain, "math");
  assert.equal(read("what should i get my dad for his 60th birthday").domain, "ideas");
  assert.equal(read("what are some good books on stoicism").domain, "ideas");
});

test("a meal plan is planned as days of meals, keeping the days (c31)", () => {
  const r = C.improveLocally("give me a 7 day meal plan for weight loss vegetarian", ctx, { target: "chat" });
  assert.equal(r.domain, "cooking");
  assert.match(r.prompt, /7 day meal plan/);
  assert.match(r.prompt, /day-by-day plan for 7 days/);
  assert.doesNotMatch(r.prompt, /authentic recipe/);
});

test("a request that ends in a question is a question (c08, c10)", () => {
  assert.equal(read("i have a headache and fever since 2 days what should i do").kind, "question");
  assert.equal(read("iphone 15 vs pixel 8 which is better for photos").kind, "question");
  assert.equal(read("write an email to my landlord").kind, "task");
});

test("Pepper asks only for what only you have (c05, c22, c33, c38, c49)", () => {
  assert.deepEqual(asks("how do i center a div"), [], "a how-to needs no code from you");
  assert.deepEqual(asks("write a function in javascript that removes duplicates from an array"), []);
  assert.deepEqual(asks("how to make my website load faster"), []);
  assert.deepEqual(asks("debug my python script it keeps crashing"), ["my code or the exact error message"], "fixing your code still needs it");
  assert.deepEqual(asks("prepare me for a product manager interview at google"), [], "the role is named");
  assert.deepEqual(asks("prepare me for an interview"), ["the role I'm interviewing for"]);
  assert.deepEqual(asks("write a speech for my sister's wedding"), ["the names, and a story or two only I know"]);
});

test("the spelling fixer never changes a word's first letter (c10, s07: iphone is not phone)", () => {
  assert.equal(C.improveLocally("iphone 15 price", ctx, { target: "search" }).prompt, "iphone 15 price");
  assert.equal(C.improveLocally("chiken curry recipie", ctx, { target: "search" }).prompt, "chicken curry recipe", "ordinary typos are still fixed");
});
