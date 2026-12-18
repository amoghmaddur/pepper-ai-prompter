/* No API keys anywhere: the course rule, checked on the code itself, plus the privacy gate that keeps
   secret-looking text away from the free AI. Key-shaped test strings are built at run time, so the
   repository never contains one. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const C = require("../../pepper-extension/lib/core.js");

const REPO = path.resolve(__dirname, "../..");
const EXT = path.join(REPO, "pepper-extension");
function filesUnder(dir, keep) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...filesUnder(p, keep));
    else if (keep(e.name)) out.push(p);
  }
  return out;
}
const rel = (p) => path.relative(REPO, p).split(path.sep).join("/");

test("No key code in the extension: no auth headers, no model-provider hosts, no environment variables", () => {
  const banned = [/x-api-key/i, /x-goog-api-key/i, /["']authorization["']\s*:/i, /\bBearer\s/, /api\.anthropic\.com/, /api\.openai\.com/,
    /generativelanguage\.googleapis\.com/, /ANTHROPIC_API_KEY|OPENAI_API_KEY|GEMINI_API_KEY/, /process\.env/];
  const hits = [];
  for (const f of filesUnder(EXT, n => /\.(js|html|json)$/.test(n))) {
    const src = fs.readFileSync(f, "utf8");
    for (const re of banned) if (re.test(src)) hits.push(`${rel(f)}: ${re}`);
  }
  assert.deepEqual(hits, []);
});

test("The only address the extension fetches is the free AI", () => {
  const hosts = new Set();
  for (const f of filesUnder(EXT, n => n.endsWith(".js"))) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/fetch\(\s*[`"'](https?:\/\/[^/`"']+)/g)) hosts.add(new URL(m[1]).host);
  }
  assert.deepEqual([...hosts], ["text.pollinations.ai"]);
});

test("No script in the repository reads ANTHROPIC_API_KEY (or any *_API_KEY)", () => {
  const code = filesUnder(REPO, n => /\.(js|mjs|cjs|py|sh)$/.test(n));
  assert.ok(code.length > 20, "found the code files");
  // This file names the rule in its test above; every other file must not mention it at all.
  const hits = code.filter(f => f !== __filename && /[A-Z]+_API_KEY\b/.test(fs.readFileSync(f, "utf8"))).map(rel);
  assert.deepEqual(hits, []);
});

test("Privacy gate: finds what looks like a key, token, password, card or ID number", () => {
  const k = (...parts) => parts.join("");
  const cases = [
    [k("-----BEGIN ", "RSA PRIVATE KEY-----\nMIIE"), "a private key"],
    [k("use ", "sk-", "proj-", "A1b2C3d4E5f6G7h8I9j0K1"), "an API key or token"],
    [k("AIza", "Sy", "B".repeat(33)), "an API key or token"],
    [k("AKIA", "ABCDEFGHIJKLMNOP"), "an API key or token"],
    [k("ghp_", "a".repeat(36)), "an API key or token"],
    [k("eyJhbGciOiJIUzI1", ".", "eyJzdWIiOiIxMjM0", ".", "SflKxwRJSMeKKF2Q"), "an API key or token"],
    ["my password is hunter22", "a password"],
    ["password: Spring2025!", "a password"],
    ["my ssn is 123-45-6789", "an ID number"],
    ["card 4111 1111 1111 1111", "a card number"],
    ["4242-4242-4242-4242", "a card number"]
  ];
  for (const [text, what] of cases) assert.equal(C.secretIn(text), what, text);
});

test("Privacy gate: leaves ordinary requests alone (questions about passwords, phone numbers, years, order numbers)", () => {
  for (const text of ["How do I make a strong password?", "What is a good password: something long", "call me at 617-555-0134",
    "order 1234567890123", "the year 2025 had 365 days", "skip the intro", "my secret is that I love cats",
    "explain the sk-learn library", "chicken curry recipe indian spicy full", "1111 1111 1111 1111"])
    assert.equal(C.secretIn(text), "", text);
});
