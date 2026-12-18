#!/usr/bin/env node
// The audit you can run any time: the ethics gate (privacy, honesty), then a recompute of the latest report.
//
//   node scripts/doctor.js          gate + report recompute + README results check; logs to RUN_LOG.md
//   node scripts/doctor.js --pre    the gate only (what scripts/eval.js runs before computing)
//
// Exit code 0 only when every check passes. Offline: no model, no internet, no key.
"use strict";
const fs = require("fs"), path = require("path");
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
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const block = (readme.match(/<!-- results:start -->[\s\S]*<!-- results:end -->/) || [""])[0];
  add("the README results block is exactly what the report says", block === E.readmeBlock(saved), block ? (block === E.readmeBlock(saved) ? "matches reports/eval-latest.json" : "differs from reports/eval-latest.json") : "no results block");
  const ex = (readme.match(/<!-- example:start -->[\s\S]*<!-- example:end -->/) || [""])[0];
  add("the README examples are what the current code writes", ex === E.exampleBlock(), ex ? (ex === E.exampleBlock() ? "regenerated and identical" : "differ from the current code: run npm run eval") : "no example block");
  return out;
}

function main() {
  const pre = process.argv.includes("--pre");
  const gate = G.preRun();
  const checks = pre ? gate.checks : [...gate.checks, ...postRun()];
  console.log(G.format(checks));
  const ok = checks.every(c => c.ok);
  const at = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  let commit = "none";
  try { commit = G.git(["rev-parse", "--short", "HEAD"]).trim(); } catch {}
  const log = path.join(ROOT, "RUN_LOG.md");
  if (fs.existsSync(log)) {
    fs.appendFileSync(log, `## ${at} · doctor${pre ? " --pre" : ""} · commit ${commit}\n- ${ok ? "PASS" : "FAIL"}: ${checks.filter(c => c.ok).length}/${checks.length} checks passed${ok ? "" : ". Failed: " + checks.filter(c => !c.ok).map(c => c.name).join("; ")}\n\n`);
  }
  console.log(ok ? `\nAll ${checks.length} checks passed.` : `\n${checks.filter(c => !c.ok).length} check(s) failed.`);
  process.exit(ok ? 0 : 1);
}

main();
