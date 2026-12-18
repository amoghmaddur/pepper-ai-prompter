#!/usr/bin/env node
// Records real answers from the free AI Pepper ships with (text.pollinations.ai, no key), so the live
// numbers in the report can be recomputed later without a model or the internet.
//
//   node scripts/record-live.js [--cases c01,c02,...] [--gap 50]
//   node scripts/record-live.js --probe      one tiny request: is the free AI answering at all?
//   node scripts/record-live.js --show c01   offline: prints exactly what each of the three conditions sends for one case
//
// NEEDS THE INTERNET. Three ways of asking for the same rewrite, for each case:
//   pepper-0.7    Pepper's current instructions (who the user is is never sent)
//   pepper-0.5.2  Pepper's instructions from v0.5.2 (data/baseline), which sent the profile
//   plain         a bare "improve this prompt" instruction, the baseline anyone could write
// The endpoint allows one answer every 45 seconds per address, so calls are spaced --gap seconds apart.
// Everything sent and received is written after every call to data/recorded/live-<date>.partial.json. At the end it
// becomes live-<date>.json if at least one answer came back, or failed-<date>.json if none did, so a run where
// the service refused everything can never be read as live results. It starts with one probe and stops at once
// if the service refuses it.
// No key is read or sent. claude -p and Ollama aren't wired in: neither was installed where this was built,
// and an untried path would be worse than none.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const C = require(path.join(ROOT, "pepper-extension/lib/core.js"));
const B = require(path.join(ROOT, "data/baseline/core-v0.5.2.js"));

const ENDPOINT = "https://text.pollinations.ai/openai";
const MODEL = "openai-fast";
const DEFAULT_CASES = ["c01", "c02", "c03", "c04", "c05", "c09", "c13", "c14", "c19", "c24"];
const PLAIN_SYSTEM = "Improve this prompt so it gets a better answer from an AI assistant. Reply with only the improved prompt.";

const arg = (name, dflt) => { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : dflt; };
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, file))).digest("hex");
const wait = (ms) => new Promise(r => setTimeout(r, ms));

/** The exact system and user messages each condition sends for one case. Also used by scripts/eval.js. */
function payloads(raw, profile) {
  const state = { profile: { answers: profile.answers }, memories: profile.memories.map((text, i) => ({ id: "m" + i, text, active: true })) };
  const ctx = C.buildContext(state), ctx52 = B.buildContext(state);
  const opts = { target: "chat", site: "ChatGPT", unclear: "guess", inChat: false, conversation: "", page: null };
  const local = C.improveLocally(raw, ctx, { lens: "auto", inChat: false, target: "chat", unclear: "guess" });
  const local52 = B.improveLocally(raw, ctx52, { lens: "auto", inChat: false });
  return {
    "pepper-0.7": { system: C.buildSystemPrompt(ctx, "auto", opts), user: C.buildUserMessage(raw, ctx, { ...opts, reading: local.reading }) },
    "pepper-0.5.2": { system: B.buildSystemPrompt(ctx52, "auto", { site: "ChatGPT", inChat: false }), user: B.buildUserMessage(raw, ctx52, { site: "ChatGPT", draft: local52.prompt }) },
    "plain": { system: PLAIN_SYSTEM, user: raw }
  };
}

async function ask(system, user) {
  const t0 = Date.now();
  try {
    const res = await fetch(ENDPOINT, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, private: true, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
    const body = await res.json().catch(() => null);
    const text = body && body.choices && body.choices[0] && body.choices[0].message ? String(body.choices[0].message.content || "") : "";
    return { status: res.status, text, error: text ? "" : JSON.stringify(body).slice(0, 300), ms: Date.now() - t0 };
  } catch (e) { return { status: 0, text: "", error: String(e && e.message || e).slice(0, 300), ms: Date.now() - t0 }; }
}

async function probe() {
  const r = await ask("Reply with one word.", "Say OK.");
  console.log(`${ENDPOINT} (${MODEL}): HTTP ${r.status} in ${r.ms} ms${r.text ? ", answered: " + r.text.slice(0, 40) : ", " + r.error.slice(0, 200)}`);
  return r;
}

async function main() {
  const show = arg("show");
  if (show) {
    const c = JSON.parse(fs.readFileSync(path.join(ROOT, "data/eval/cases.json"), "utf8")).chat.find(x => x.id === show);
    if (!c) { console.error("no chat case " + show + " in data/eval/cases.json"); process.exit(2); }
    const P = payloads(c.raw, JSON.parse(fs.readFileSync(path.join(ROOT, "data/eval/profile.json"), "utf8")));
    console.log(`Case ${c.id}: ${c.raw}\nWhat each condition sends to ${ENDPOINT} (model ${MODEL}). Nothing is sent now.`);
    for (const [name, m] of Object.entries(P)) console.log(`\n=== ${name}: system message\n${m.system}\n=== ${name}: user message\n${m.user}`);
    return;
  }
  if (process.argv.includes("--probe")) { const r = await probe(); process.exit(r.text ? 0 : 1); }
  const first = await probe();
  if (!first.text) {
    console.error("The free AI isn't answering, so nothing was recorded. Try again later with npm run record -- --probe.");
    process.exit(1);
  }
  const cases = JSON.parse(fs.readFileSync(path.join(ROOT, "data/eval/cases.json"), "utf8")).chat;
  const profile = JSON.parse(fs.readFileSync(path.join(ROOT, "data/eval/profile.json"), "utf8"));
  const ids = String(arg("cases", DEFAULT_CASES.join(","))).split(",");
  const gap = Math.max(46, Number(arg("gap", 50))) * 1000;
  const started = new Date().toISOString();
  const stem = path.join(ROOT, "data/recorded", `${"%s"}-${started.slice(0, 10)}`);
  const file = stem.replace("%s", "live") + ".partial.json";
  const rec = { about: "Real answers from the free AI, recorded by scripts/record-live.js. scripts/eval.js recomputes the live numbers from this file.",
    started, finished: null, endpoint: ENDPOINT, model: MODEL, gap_seconds: gap / 1000,
    code: { "pepper-extension/lib/core.js": sha("pepper-extension/lib/core.js"), "data/baseline/core-v0.5.2.js": sha("data/baseline/core-v0.5.2.js"), "data/eval/profile.json": sha("data/eval/profile.json") },
    calls: [] };
  const save = () => fs.writeFileSync(file, JSON.stringify(rec, null, 1) + "\n");
  let firstCall = false; // the probe above already used this 45-second slot
  for (const id of ids) {
    const c = cases.find(x => x.id === id);
    if (!c) { console.error("no case " + id); continue; }
    const P = payloads(c.raw, profile);
    for (const condition of Object.keys(P)) {
      let r;
      for (let attempt = 1; attempt <= 3; attempt++) {
        if (!firstCall) await wait(gap);
        firstCall = false;
        r = await ask(P[condition].system, P[condition].user);
        if (r.text || (r.status !== 402 && r.status !== 429 && r.status !== 0 && r.status < 500)) break;
        console.log(`  ${id} ${condition}: ${r.status} ${r.error.slice(0, 80)} (try ${attempt})`);
      }
      rec.calls.push({ id, raw: c.raw, condition, at: new Date().toISOString(), status: r.status, ms: r.ms, system: P[condition].system, user: P[condition].user, reply: r.text, error: r.error });
      save();
      console.log(`${id} ${condition}: ${r.status} in ${r.ms} ms, ${r.text.length} chars`);
    }
  }
  rec.finished = new Date().toISOString();
  save();
  const answered = rec.calls.filter(c => c.reply).length;
  const final = stem.replace("%s", answered ? "live" : "failed") + ".json";
  fs.renameSync(file, final);
  console.log(`${answered} of ${rec.calls.length} calls answered; wrote ${path.relative(ROOT, final)}`);
  if (!answered) process.exit(1);
}

if (require.main === module) main();
module.exports = { payloads, PLAIN_SYSTEM, DEFAULT_CASES };
