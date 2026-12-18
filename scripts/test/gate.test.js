// The privacy gate's own known answers: it must catch credential shapes (built here at run time, so the
// repository never holds one) and must not flag ordinary text or the made-up test addresses.
const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../lib/gate");

const x = (n, ch) => ch.repeat(n);
test("credentialsIn catches each credential shape", () => {
  const cases = [
    ["Anthropic key", "sk-" + "ant-" + "api03-" + x(30, "a")],
    ["OpenAI-style key", "sk-" + "proj-" + x(30, "B")],
    ["AWS access key id", "AKIA" + "ABCDEFGH" + "12345678"],
    ["GitHub token", "gh" + "p_" + x(36, "c")],
    ["Slack token", "xo" + "xb-" + "1234-" + x(12, "d")],
    ["Google API key", "AI" + "za" + x(35, "e")],
    ["private key block", "-----BEGIN " + "RSA PRIVATE KEY-----"],
    ["JWT", "ey" + "J" + x(12, "f") + ".ey" + "J" + x(12, "g") + "." + x(12, "h")],
    ["key assignment", "MY_SERVICE" + "_API_KEY=" + x(16, "k")]
  ];
  for (const [name, s] of cases) assert.ok(G.credentialsIn("value: " + s).includes(name), name);
});

test("credentialsIn leaves ordinary text alone", () => {
  for (const s of ["sk-learn is a library", "ask-me-anything", "AKIA is not enough", "-----BEGIN PUBLIC KEY-----", "ANTHROPIC" + "_API_KEY is never read", "eyJ alone", "token economy ideas"])
    assert.deepEqual(G.credentialsIn(s), [], s);
});

test("personalEmails: made-up fixtures pass, any other address is flagged", () => {
  assert.deepEqual(G.personalEmails("maya@example.com, m@x.io, noreply@anthropic.com, 1234+bot@users.noreply.github.com"), []);
  const someone = ["some", "one"].join("") + "@" + "university.edu";
  assert.deepEqual(G.personalEmails("contact " + someone), [someone]);
});

test("untracedPercents: a percentage must come from a report, unless its line says it is an input", () => {
  const report = "Topic read correctly | 96.9% (62/64) | held-out 83.3%";
  assert.deepEqual(G.untracedPercents("The topic reader was right on 96.9% of the main cases.", report), []);
  assert.deepEqual(G.untracedPercents("Held-out accuracy was 83.3%.\nOverall it is 99.1% accurate.", report), [{ line: 2, value: "99.1%" }]);
  assert.deepEqual(G.untracedPercents("Confidence and reason: 95%, picked before the run.", report), []);
  assert.deepEqual(G.untracedPercents("Will it be right at least 85% of the time?", report), []);
  assert.deepEqual(G.untracedPercents("v1.96.9% is not a match, and 6.9% is not 96.9%", report), [{ line: 1, value: "6.9%" }]);
});

test("untracedPercents: only a fenced block labelled deliberate-break may quote an invented number", () => {
  const report = "Topic 96.9%";
  const doc = ["```deliberate-break", "FAIL ... PITCH.md:3 97.5%", "```", "```text", "Topic 97.5%", "```", "Also 97.5% here."].join("\n");
  assert.deepEqual(G.untracedPercents(doc, report), [{ line: 5, value: "97.5%" }, { line: 7, value: "97.5%" }]);
});
