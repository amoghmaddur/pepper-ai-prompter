#!/usr/bin/env node
// Runs one test file against the prompt engine as it was at an earlier commit, to show that a regression
// test fails on the code before its fix and passes after it. Changes no file in the repository.
//
//   node scripts/against.js <commit> <test-file>
//   node scripts/against.js 8d0a524 pepper-tests/unit/reader.test.js   (the reader before the fixes in 99eb811)
"use strict";
const cp = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");

const [commit, testFile] = process.argv.slice(2);
if (!commit || !testFile) { console.error("usage: node scripts/against.js <commit> <test-file>"); process.exit(2); }
const ROOT = path.resolve(__dirname, "..");
const target = path.join(ROOT, "pepper-extension", "lib", "core.js");
const old = cp.execFileSync("git", ["show", `${commit}:pepper-extension/lib/core.js`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pepper-against-"));
const oldFile = path.join(dir, "core.js");
const hook = path.join(dir, "hook.js");
fs.writeFileSync(oldFile, old);
// Any require() that resolves to the current engine gets the older one instead.
fs.writeFileSync(hook, `const M = require("module"), orig = M._resolveFilename, want = ${JSON.stringify(target.toLowerCase())};
M._resolveFilename = function (...a) { const r = orig.apply(this, a); return r.toLowerCase() === want ? ${JSON.stringify(oldFile)} : r; };\n`);

console.log(`Engine: pepper-extension/lib/core.js as it was at commit ${commit}. Test: ${testFile}\n`);
const r = cp.spawnSync(process.execPath, ["--require", hook, path.resolve(ROOT, testFile)], { cwd: ROOT, stdio: "inherit" });
fs.rmSync(dir, { recursive: true, force: true });
process.exit(r.status === null ? 1 : r.status);
