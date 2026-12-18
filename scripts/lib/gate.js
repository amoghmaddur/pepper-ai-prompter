// The ethics gate. It runs before every evaluation (scripts/eval.js) and on its own (scripts/doctor.js).
// Privacy: no credentials, private files or personal email addresses in the repository or its history,
// and .gitignore keeps private data and run output out. Honesty: the docs don't misstate the version, carry
// no placeholders, the AI-instructions file and the human card are a matched pair, every command they name
// exists, every report was written by a script, and every percentage in the docs traces to a report the
// eval script wrote or to the run log, unless its line says it is an input (a confidence, a bar, a threshold).
// If any check fails, the evaluation does not run.
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "../..");

const git = (args) => cp.execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 512 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
function isText(rel) {
  try { const b = fs.readFileSync(path.join(ROOT, rel)); return !b.subarray(0, 8000).includes(0); } catch { return false; }
}
function tracked() { return git(["ls-files", "-z"]).split("\0").filter(Boolean); }

// Shapes of real credentials. Written so that this file does not match itself.
const CRED = [
  ["Anthropic key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["OpenAI-style key", /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}/],
  ["AWS access key id", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/],
  ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{10,}/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["JWT", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["key assignment", /\b[A-Z][A-Z0-9_]*_(?:API_KEY|SECRET|TOKEN)\s*[=:]\s*["']?[A-Za-z0-9_-]{12,}/]
];
function credentialsIn(text) { return CRED.filter(([, re]) => re.test(text)).map(([name]) => name); }

// Email addresses allowed in the repository: made-up test fixtures and no-reply addresses.
const OK_EMAIL = new Set(["noreply@anthropic.com", "git@github.com", "m@x.io", "me@teh.io", "attacker@x.io", "you@mail.com"]);
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
function personalEmails(text) {
  return [...new Set((text.match(EMAIL_RE) || []).filter(e => {
    const low = e.toLowerCase();
    return !OK_EMAIL.has(low) && !/@example\.(com|org|net)$/.test(low) && !/@users\.noreply\.github\.com$/.test(low);
  }))];
}
const PRIVATE_NAME = /(^|\/)\.env($|\.)|\.pem$|\.key$|(^|\/)id_(rsa|ed25519)|credentials[^/]*\.json$|\.p12$|(^|\/)secrets?\.(json|ya?ml)$|\.jsonl$|transcript/i;

function check(name, ok, detail, kind) { return { name, kind, ok: !!ok, detail: detail || "" }; }

/* ---------------- privacy ---------------- */
function privacy() {
  const out = [];
  const files = tracked();
  const texts = files.filter(isText);
  const credHits = [], emailHits = [];
  for (const f of texts) {
    const t = read(f);
    const c = credentialsIn(t); if (c.length) credHits.push(`${f}: ${c.join(", ")}`);
    const e = personalEmails(t); if (e.length) emailHits.push(`${f}: ${e.length} address${e.length > 1 ? "es" : ""}`);
  }
  out.push(check("no credentials in tracked files", !credHits.length, credHits.length ? credHits.join("; ") : `${texts.length} text files scanned`, "privacy"));
  out.push(check("no personal email addresses in tracked files", !emailHits.length, emailHits.length ? emailHits.join("; ") : "only made-up fixtures and no-reply addresses", "privacy"));
  // Every line ever added, on every branch.
  let added = 0; const histHits = new Set();
  const log = git(["log", "--all", "-p", "--no-color", "--no-ext-diff", "-U0", "--format=commit %h"]);
  let commit = "";
  for (const line of log.split("\n")) {
    if (line.startsWith("commit ")) { commit = line.slice(7); continue; }
    if (!line.startsWith("+") || line.startsWith("+++")) continue;
    added++;
    for (const c of credentialsIn(line)) histHits.add(`${commit}: ${c}`);
  }
  out.push(check("no credentials anywhere in git history", !histHits.size, histHits.size ? [...histHits].join("; ") : `${added} added lines scanned across all commits`, "privacy"));
  const privTracked = files.filter(f => PRIVATE_NAME.test(f) || /^output\//.test(f) || /^data\/private\//.test(f));
  out.push(check("no private files tracked (.env, keys, transcripts, output/, data/private/)", !privTracked.length, privTracked.join(", ") || "none", "privacy"));
  const gi = exists(".gitignore") ? read(".gitignore").split(/\r?\n/).map(x => x.trim()) : [];
  const need = ["node_modules/", "output/", "data/private/", ".env*"];
  const missing = need.filter(x => !gi.includes(x));
  out.push(check(".gitignore keeps private data and run output out", !missing.length, missing.length ? "missing: " + missing.join(", ") : need.join(", "), "privacy"));
  const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"]).split("\0").filter(Boolean);
  const risky = untracked.filter(f => PRIVATE_NAME.test(f) || (isText(f) && (credentialsIn(read(f)).length || personalEmails(read(f)).length)));
  out.push(check("git status: nothing private waiting to be committed", !risky.length, risky.length ? risky.join(", ") : `${untracked.length} untracked file${untracked.length === 1 ? "" : "s"}, none private`, "privacy"));
  return out;
}

/* ---------------- honesty ---------------- */
// A percentage in a document must be one a script wrote (any committed version of reports/eval-latest.md,
// or RUN_LOG.md), unless its line labels it as an input: a confidence, a bar or threshold, a requirement.
// The one other exception is a fenced block labelled deliberate-break, where a record of a break attempt
// quotes the number it invented on purpose (HONEST_RUN.md).
const PCT = /(?<![\w.])\d{1,3}(?:\.\d+)?%/g;
const INPUT_LINE = /confiden|\bsure\b|\bbar\b|at least|threshold|\bneeds?\b|≥|≤|your-input|my input|picked before/i;
function untracedPercents(docText, sourceText) {
  const known = new Set(sourceText.match(PCT) || []), out = [];
  let fence = null; // null outside a fenced block, else whether the block is a deliberate-break record
  docText.split("\n").forEach((line, i) => {
    const f = line.match(/^\s*(```|~~~)\s*([\w-]*)/);
    if (f) { fence = fence === null ? f[2] === "deliberate-break" : null; return; }
    if (fence === true || INPUT_LINE.test(line)) return;
    for (const p of line.match(PCT) || []) if (!known.has(p)) out.push({ line: i + 1, value: p });
  });
  return out;
}
const SKIP_DOC = /^(CHANGELOG\.md|RUN_LOG\.md|reports\/|recipes\/|docs\/archive\/|pepper-extension\/|pepper-tests\/|dist\/)|node_modules/;
function metricSources() {
  let text = ["reports/eval-latest.md", "RUN_LOG.md"].filter(exists).map(read).join("\n");
  try {
    for (const h of git(["log", "--all", "--format=%h", "--", "reports/eval-latest.md"]).split("\n").filter(Boolean))
      text += "\n" + git(["show", `${h}:reports/eval-latest.md`]);
  } catch { /* no history yet */ }
  return text;
}
const RECIPE = "recipes/pepper.recipe.md", CARD = "recipes/pepper.card.md";
const RECIPE_SECTIONS = ["Executive summary", "Required reads", "Phase gates", "Primary stored tools", "Workflow", "Output contract", "Verification checks", "Logging rules", "Stop conditions"];
const CARD_SECTIONS = ["Purpose", "What it can and can't verify", "Dependencies", "Commands", "What it produces", "Failure modes"];
const DOCS = () => tracked().concat(git(["ls-files", "--others", "--exclude-standard", "-z"]).split("\0").filter(Boolean))
  .filter(f => /\.md$/i.test(f) && !/^docs\/archive\//.test(f) && !/node_modules/.test(f));
const headings = (t) => (t.match(/^#{1,6} .+$/gm) || []).map(h => h.replace(/^#+\s*/, "").trim().toLowerCase());

function honesty() {
  const out = [];
  const version = JSON.parse(read("pepper-extension/manifest.json")).version;
  const readme = exists("README.md") ? read("README.md") : "";
  const changelog = exists("CHANGELOG.md") ? read("CHANGELOG.md") : "";
  const vOk = readme.split("\n").slice(0, 40).join("\n").includes(version) && new RegExp(`^#+\\s*(v|Pepper\\s+)?${version.replace(/\./g, "\\.")}\\b`, "m").test(changelog);
  out.push(check("version matches across manifest, README and CHANGELOG", vOk, `manifest ${version}`, "honesty"));

  const ph = [];
  for (const f of DOCS()) {
    const t = read(f);
    // "ℹ todo 0" is the Node test runner's summary line in pasted output, not a placeholder.
    t.split("\n").forEach((line, i) => { if (/\b(TODO|TBD|FIXME)\b|lorem ipsum|XX%|\[placeholder\]|<placeholder>/i.test(line) && !/^\s*ℹ todo \d+\s*$/.test(line)) ph.push(`${f}:${i + 1}`); });
  }
  out.push(check("no placeholders in the docs", !ph.length, ph.join(", ") || "none", "honesty"));

  let pair = exists(RECIPE) && exists(CARD), pairDetail = pair ? "" : "recipe or card missing";
  if (pair) {
    const rh = headings(read(RECIPE)), ch = headings(read(CARD));
    const rMiss = RECIPE_SECTIONS.filter(s => !rh.some(h => h.includes(s.toLowerCase())));
    const cMiss = CARD_SECTIONS.filter(s => !ch.some(h => h.includes(s.toLowerCase())));
    const fm = (read(CARD).split(/^#+\s*Failure modes.*$/im)[1] || "").split(/^#+\s/m)[0];
    const modes = (fm.match(/^\s*(?:\d+\.|-)\s+\*\*/gm) || []).length;
    const named = /drift/i.test(fm) && /contract/i.test(fm);
    const lastR = git(["log", "-1", "--format=%H", "--", RECIPE]).trim(), lastC = git(["log", "-1", "--format=%H", "--", CARD]).trim();
    const dirty = git(["status", "--porcelain", "--", RECIPE, CARD]).split("\n").filter(Boolean).map(l => l.slice(3));
    const sameCommit = dirty.length === 0 ? lastR === lastC : dirty.length === 2;
    pair = !rMiss.length && !cMiss.length && modes >= 4 && named && sameCommit;
    pairDetail = [rMiss.length && "recipe missing: " + rMiss.join(", "), cMiss.length && "card missing: " + cMiss.join(", "), modes < 4 && `${modes} failure modes (need 4)`,
      !named && "failure modes must include drift and contract violation", !sameCommit && "recipe and card were not changed in the same commit"].filter(Boolean).join("; ")
      || `9 recipe sections, ${modes} failure modes, changed together`;
  }
  out.push(check("AI-instructions file and human card are a matched pair", pair, pairDetail, "honesty"));

  const scripts = exists("package.json") ? Object.keys(JSON.parse(read("package.json")).scripts || {}) : [];
  const named = [];
  for (const f of ["README.md", RECIPE, CARD].filter(exists)) {
    const t = read(f);
    for (const m of t.matchAll(/npm run ([a-z:-]+)/g)) if (!scripts.includes(m[1])) named.push(`${f}: npm run ${m[1]}`);
    for (const m of t.matchAll(/\bscripts\/([\w/.-]+\.js)\b/g)) if (!exists("scripts/" + m[1])) named.push(`${f}: scripts/${m[1]}`);
  }
  out.push(check("every command the docs name exists", !named.length, named.join(", ") || "npm scripts and script files all present", "honesty"));

  const rep = fs.existsSync(path.join(ROOT, "reports")) ? fs.readdirSync(path.join(ROOT, "reports")).filter(f => /\.md$/.test(f)) : [];
  const unscripted = rep.filter(f => { const m = read("reports/" + f).match(/^<!-- written by (scripts\/[\w/.-]+\.js)/); return !m || !exists(m[1]); });
  out.push(check("every report was written by a script", !unscripted.length, unscripted.join(", ") || `${rep.length} report${rep.length === 1 ? "" : "s"}`, "honesty"));

  out.push(check("README results come from the eval script", /<!-- results:start -->[\s\S]*<!-- results:end -->/.test(readme), "the block between the results markers is written by scripts/eval.js", "honesty"));

  const cases = JSON.parse(read("data/eval/cases.json")), held = JSON.parse(read("data/eval/heldout.json"));
  const ids = [...cases.chat, ...cases.junk, ...cases.followups, ...cases.search, ...cases.ask_ai, ...held.chat, ...held.search].map(c => c.id);
  const bad = [...cases.chat, ...held.chat].filter(c => !c.kind || !c.domain || !Array.isArray(c.keep) || ![true, false, null].includes(c.ask)).map(c => c.id);
  const labelsOk = !bad.length && new Set(ids).size === ids.length;
  out.push(check("every known-answer case is labelled, ids unique", labelsOk, bad.length ? "unlabelled: " + bad.join(", ") : `${ids.length} cases`, "honesty"));

  const sources = metricSources(), docs = DOCS().filter(f => !SKIP_DOC.test(f)).concat(["demo/index.html", "demo/case-study.html"].filter(exists));
  const untraced = [];
  let seen = 0;
  for (const f of docs) {
    const t = read(f); seen += (t.match(PCT) || []).length;
    for (const u of untracedPercents(t, sources)) untraced.push(`${f}:${u.line} ${u.value}`);
  }
  out.push(check("every percentage in the docs traces to a script-written report or the run log", !untraced.length,
    untraced.length ? "not found in any report or RUN_LOG.md, and not labelled as an input: " + untraced.join(", ") : `${seen} percentages in ${docs.length} docs`, "honesty"));
  return out;
}

/** Runs both halves. Returns { ok, checks }. */
function preRun() {
  const checks = [...privacy(), ...honesty()];
  return { ok: checks.every(c => c.ok), checks };
}
function format(checks) {
  return checks.map(c => `${c.ok ? "PASS" : "FAIL"}  [${c.kind}] ${c.name}${c.detail ? " (" + c.detail + ")" : ""}`).join("\n");
}

module.exports = { preRun, privacy, honesty, format, credentialsIn, personalEmails, untracedPercents, ROOT, git };
