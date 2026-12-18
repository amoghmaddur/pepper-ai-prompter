#!/usr/bin/env node
// The audit you can run any time: the ethics gate (privacy, honesty), then a recompute of the latest report.
//
//   node scripts/doctor.js          gate + report recompute + README results check + the regression checks below;
//                                   logs to RUN_LOG.md, and says so when the files checked had uncommitted changes
//   node scripts/doctor.js --pre    the gate only (what scripts/eval.js runs before computing)
//
// Exit code 0 only when every check passes. Offline: no model, no internet, no key.
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path");
const G = require("./lib/gate");
const ROOT = G.ROOT;

function postRun() {
  const out = [];
  const add = (name, ok, detail) => out.push({ name, kind: "honesty", ok: !!ok, detail });
  const file = path.join(ROOT, "reports/eval-latest.json");
  if (!fs.existsSync(file)) { add("the latest report matches a fresh recompute", false, "no reports/eval-latest.json yet: run npm run eval"); return out; }
  const E = require("./eval");
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  const now = E.compute();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const changed = Object.keys(now.inputs).filter(k => saved.inputs[k] !== now.inputs[k]).concat(Object.keys(saved.inputs).filter(k => !(k in now.inputs)));
  add("the report was computed from the files as they are now", !changed.length, changed.length ? "changed since the report: " + changed.join(", ") + " (run npm run eval)" : Object.keys(now.inputs).length + " input files, sha256 match");
  add("every number in the report matches a fresh recompute", same(saved.metrics, now.metrics) && same(saved.plausibility, now.plausibility), same(saved.metrics, now.metrics) ? "identical" : "differs: the report was edited or is stale");
  const implausible = (saved.plausibility || []).filter(c => !c.ok).map(c => c.name);
  add("the report's plausibility audit passed", Array.isArray(saved.plausibility) && saved.plausibility.length && !implausible.length, implausible.length ? "failed: " + implausible.join("; ") + " (treat the numbers as wrong)" : (saved.plausibility || []).length + " of " + (saved.plausibility || []).length + " checks passed");
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const block = (readme.match(/<!-- results:start -->[\s\S]*<!-- results:end -->/) || [""])[0];
  add("the README results block is exactly what the report says", block === E.readmeBlock(saved), block ? (block === E.readmeBlock(saved) ? "matches reports/eval-latest.json" : "differs from reports/eval-latest.json") : "no results block");
  const ex = (readme.match(/<!-- example:start -->[\s\S]*<!-- example:end -->/) || [""])[0];
  add("the README examples are what the current code writes", ex === E.exampleBlock(), ex ? (ex === E.exampleBlock() ? "regenerated and identical" : "differ from the current code: run npm run eval") : "no example block");
  for (const r of REGRESSIONS) out.push(regression(r));
  return out;
}

// A test that passes on the code it was written to catch tests nothing. Each set of regression tests must fail on
// the engine as it was before its fix and pass on the engine as it is now; scripts/against.js swaps in the older
// engine. The check is per test: every test in the file must fail before the fix.
const REGRESSIONS = [
  // written with the reader fixes in commit 99eb811, from the errors the first run found on the main cases
  { before: "8d0a524", file: "pepper-tests/unit/reader.test.js", what: "the reader's regression tests" },
  // written with the spelling and blank-input fixes, from errors an independent review found after the second run
  { before: "ac66e44", file: "pepper-tests/unit/realwords.test.js", what: "the spelling and blank-input regression tests" }
];
function regression({ before: commit, file, what }) {
  const name = `${what} fail on the engine before their fixes (commit ${commit}) and pass on this one`;
  try { G.git(["cat-file", "-e", commit + "^{commit}"]); }
  catch { return { name, kind: "honesty", ok: false, detail: `commit ${commit} is not in this clone: fetch the full history` }; }
  const run = (args) => {
    const r = cp.spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8" });
    const count = (k) => Number(((r.stdout || "").match(new RegExp(`^(?:ℹ|#) ${k} (\\d+)`, "m")) || [])[1] || 0);
    return { status: r.status, tests: count("tests"), fail: count("fail") };
  };
  const before = run([path.join(__dirname, "against.js"), commit, file]);
  const now = run([path.join(ROOT, file)]);
  const ok = before.status !== 0 && before.tests > 0 && before.fail === before.tests && now.status === 0 && now.tests > 0 && now.fail === 0;
  return { name, kind: "honesty", ok, detail: `${before.fail} of ${before.tests} fail before the fixes; ${now.tests - now.fail} of ${now.tests} pass now` };
}

function main() {
  const pre = process.argv.includes("--pre");
  const gate = G.preRun();
  const checks = pre ? gate.checks : [...gate.checks, ...postRun()];
  console.log(G.format(checks));
  const ok = checks.every(c => c.ok);
  const at = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  let commit = "none", dirty = false;
  try {
    commit = G.git(["rev-parse", "--short", "HEAD"]).trim();
    // This log is the one file every run changes, so it doesn't count; anything else uncommitted is named in the entry.
    dirty = G.git(["status", "--porcelain", "--untracked-files=no"]).split(/\r?\n/).filter(l => l.trim() && !/\bRUN_LOG\.md$/.test(l)).length > 0;
  } catch {}
  const log = path.join(ROOT, "RUN_LOG.md");
  if (fs.existsSync(log)) {
    fs.appendFileSync(log, `## ${at} · doctor${pre ? " --pre" : ""} · commit ${commit}${dirty ? " (with uncommitted changes)" : ""}\n- ${ok ? "PASS" : "FAIL"}: ${checks.filter(c => c.ok).length}/${checks.length} checks passed${ok ? "" : ". Failed: " + checks.filter(c => !c.ok).map(c => c.name).join("; ")}\n\n`);
  }
  console.log(ok ? `\nAll ${checks.length} checks passed.` : `\n${checks.filter(c => !c.ok).length} check(s) failed.`);
  process.exit(ok ? 0 : 1);
}

main();
