#!/usr/bin/env node
// Builds the list of real English words that Pepper's spelling fixer must leave alone, and writes it into
// pepper-extension/lib/core.js between the real-words markers.
//
//   node scripts/realwords.js <en_US.dic> <en_US.aff>
//
// Give it the hunspell en_US dictionary built from SCOWL (http://wordlist.aspell.net). MiKTeX, LibreOffice and most
// Linux distributions install a copy. The script expands every word with the dictionary's own affix rules, empties
// the current list, asks the engine's spelling fixer which of those real words it would change, keeps the shortest
// list that protects all of them, and checks that afterwards no word in the dictionary is changed.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const CORE = path.join(ROOT, "pepper-extension/lib/core.js");
const [dicPath, affPath] = process.argv.slice(2);
if (!dicPath || !affPath) { console.error("Usage: node scripts/realwords.js <en_US.dic> <en_US.aff>"); process.exit(2); }

// Affix rules: "SFX D 0 ed [^ey]" means: for flag D, strip nothing, add "ed", when the word ends in a letter other than e or y.
const rules = {};
for (const line of fs.readFileSync(affPath, "utf8").split(/\r?\n/)) {
  const f = line.trim().split(/\s+/);
  if ((f[0] !== "SFX" && f[0] !== "PFX") || f.length < 5) continue;
  const strip = f[2] === "0" ? "" : f[2], add = (f[3] === "0" ? "" : f[3]).split("/")[0];
  const cond = new RegExp(f[0] === "SFX" ? `${f[4] === "." ? "" : f[4]}$` : `^${f[4] === "." ? "" : f[4]}`);
  (rules[f[1]] = rules[f[1]] || []).push({ type: f[0], strip, add, cond });
}
const words = new Set();
for (const line of fs.readFileSync(dicPath, "utf8").split(/\r?\n/).slice(1)) {
  const [word, flags = ""] = line.trim().split("/");
  if (!word) continue;
  const forms = [word];
  for (const flag of flags) for (const r of rules[flag] || []) {
    if (!r.cond.test(word)) continue;
    if (r.type === "SFX" && word.endsWith(r.strip)) forms.push(word.slice(0, word.length - r.strip.length) + r.add);
    if (r.type === "PFX" && word.startsWith(r.strip)) forms.push(r.add + word.slice(r.strip.length));
  }
  for (const w of forms) { const lw = w.toLowerCase(); if (/^[a-z]{4,}$/.test(lw)) words.add(lw); }
}

const C = require(CORE);
const changed = (w) => { const fixes = []; C.cleanText(w, new Set(), fixes); return fixes.length > 0; };
C.REAL_WORDS.clear();
let list = [...words].filter(changed);
const total = list.length;
// Shorthand ("info" -> "information") is meant; a real word changed even when listed is shorthand, so it stays out.
list.forEach(w => C.REAL_WORDS.add(w));
const shorthand = new Set(list.filter(changed));
list = list.filter(w => !shorthand.has(w));
// The fixer also leaves a word alone when its stem is listed, so "prints" needs only "print".
const set = new Set(list);
const stems = (w) => [w.replace(/(es|s)$/, ""), w.replace(/ed$/, ""), w.replace(/ed$/, "e"), w.replace(/ing$/, ""), w.replace(/ing$/, "e"), w.replace(/(ly|er|ers)$/, "")];
// Shortest first, so a word is dropped only when a stem that is itself kept covers it.
const kept = new Set();
for (const w of [...set].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))) if (!stems(w).some(x => x !== w && kept.has(x))) kept.add(w);
list = [...kept].sort();
C.REAL_WORDS.clear(); list.forEach(w => C.REAL_WORDS.add(w));
const leftover = [...words].filter(w => changed(w) && !shorthand.has(w));
if (leftover.length) { console.error(`Still changed after listing: ${leftover.slice(0, 20).join(", ")}`); process.exit(1); }

const lines = [];
for (let i = 0, line = ""; i <= list.length; i++) {
  if (i === list.length || (line + " " + list[i]).length > 140) { lines.push(line.trim()); line = ""; }
  if (i < list.length) line += " " + list[i];
}
const block = "  // real-words:start\n  const REAL_WORDS = new Set((\n" + lines.filter(Boolean).map((l, i, a) => `    "${l}${i < a.length - 1 ? " " : ""}"`).join(" +\n") + "\n  ).split(\" \").filter(Boolean));\n  // real-words:end";
const src = fs.readFileSync(CORE, "utf8");
if (!/ {2}\/\/ real-words:start[\s\S]*?\/\/ real-words:end/.test(src)) { console.error("The real-words markers are missing from core.js."); process.exit(1); }
fs.writeFileSync(CORE, src.replace(/ {2}\/\/ real-words:start[\s\S]*?\/\/ real-words:end/, () => block));
console.log(`${words.size} dictionary words; the fixer would have changed ${total}; ${list.length} listed, ${shorthand.size} left to shorthand on purpose (${[...shorthand].join(", ")}), the rest covered by their stems.`);
