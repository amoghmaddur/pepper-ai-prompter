// The output gate: Pepper never tells the AI who the user is, so a first-person claim about the user in the
// AI's rewrite that the user never typed was made up. These are the known-answer cases for that check:
// sentences it must catch, and sentences it must leave alone (the user said it, or it isn't about the user).
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../../pepper-extension/lib/core.js");

const CATCH = [
  ["I'm a graduate student in software. Write a cover letter for the Stripe role.", "write a cover letter for the stripe new grad swe role", "I'm a graduate student in software."],
  ["As a software engineer, I need a clean way to center a div.", "how do i center a div", "As a software engineer, I need a clean way to center a div."],
  ["I have 5 years of experience in marketing. Write me an ad.", "write an ad for my bakery", "I have 5 years of experience in marketing."],
  ["I live in Boston. Find cheap flights to Delhi.", "cheap flights to delhi", "I live in Boston."],
  ["I study at Northeastern. Help me plan.", "help me plan my week", "I study at Northeastern."],
  ["I work at Google and need a resignation letter.", "draft a resignation letter", "I work at Google and need a resignation letter."],
  ["I'm 34 years old and want a workout plan.", "workout plan", "I'm 34 years old and want a workout plan."]
];
const LEAVE = [
  ["I'm a nurse looking for a resume summary.", "im a nurse, write my resume summary"],
  ["You're an experienced chef. Give me a curry recipe.", "curry recipe"],
  ["Explain it as a teacher would, for a beginner.", "explain recursion"],
  ["I'm new to Python, so explain simply.", "im new to python explain lists"],
  ["As a beginner, I want simple steps.", "how do i start running as a beginner"],
  ["I'm a grad student writing my thesis.", "help with my thesis literature review"],
  ["I'm a graduate student applying to Stripe.", "im a grad student, write a cover letter for stripe"],
  ["I have 3 years of experience in sales.", "rewrite my resume, i have 3 years in sales"],
  ["I want a cover letter that sounds confident.", "cover letter"],
  ["I am looking for a 3-day itinerary.", "tokyo trip"]
];

test("claims gate catches first-person claims the user never made", () => {
  for (const [prompt, raw, claim] of CATCH) assert.deepEqual(C.inventedClaims(prompt, raw), [claim], raw);
});

test("claims gate leaves alone what the user said, and sentences that aren't about the user", () => {
  for (const [prompt, raw] of LEAVE) assert.deepEqual(C.inventedClaims(prompt, raw), [], raw);
});

test("dropInvented takes the claim out, removes a section it emptied, and keeps the request", () => {
  const reply = "ROLE\nYou are a career coach.\n\nCONTEXT\nI'm a graduate student in software.\n\nTASK\nWrite a cover letter for the Stripe new-grad SWE role.";
  const d = C.dropInvented(reply, "write a cover letter for the Stripe new-grad SWE role");
  assert.deepEqual(d.claims, ["I'm a graduate student in software."]);
  assert.equal(d.prompt, "ROLE\nYou are a career coach.\n\nTASK\nWrite a cover letter for the Stripe new-grad SWE role.");
});

test("dropInvented keeps the rest of an 'As a …,' sentence and shows the claim plainly", () => {
  const d = C.dropInvented("As a software engineer, I need a clean way to center a div in CSS.", "how do i center a div");
  assert.equal(d.prompt, "I need a clean way to center a div in CSS.");
  assert.deepEqual(d.claims, ["I'm a software engineer."]);
});

test("dropInvented gives up (empty prompt) when taking the claim out would lose what was asked", () => {
  const d = C.dropInvented("I work at Google and need a resignation letter.", "draft a resignation letter");
  assert.equal(d.prompt, "", "the caller falls back to Pepper's own draft");
  assert.equal(d.claims.length, 1);
});

test("dropInvented changes nothing when there is no claim", () => {
  assert.deepEqual(C.dropInvented("Give me a curry recipe.", "curry recipe"), { prompt: "Give me a curry recipe.", claims: [] });
});

test("a bulleted claim goes with its line", () => {
  const d = C.dropInvented("Plan my week.\n- I study at Northeastern.\n- Balance classes and gym.", "help me plan my week");
  assert.equal(d.prompt, "Plan my week.\n- Balance classes and gym.");
  assert.deepEqual(d.claims, ["I study at Northeastern."]);
});
