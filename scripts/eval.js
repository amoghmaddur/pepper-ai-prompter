#!/usr/bin/env node
// Pepper's validation harness. Runs offline: no model, no internet, no key.
//
//   node scripts/eval.js          the ethics gate first (scripts/lib/gate.js); if it passes, compute every
//                                 number and run the plausibility audit. If that passes too, write
//                                 reports/eval-latest.{json,md}, a timestamped copy in output/, a RUN_LOG.md
//                                 entry and the README results. If it fails, only the output/ copy and a
//                                 RUN_LOG.md entry are written, and the exit code is 1.
//
// There is no way to compute the numbers without the gate and a RUN_LOG.md entry (an earlier --print option,
// which did, was removed after an independent review).
//
// Every number comes from data/eval/cases.json (labels fixed before the harness ran, never produced by the code under test), data/eval/profile.json (a made-up
// person), the code in pepper-extension/lib/core.js, the two earlier versions in data/baseline/, and, for the
// live numbers, the newest recording in data/recorded/ (made by scripts/record-live.js).
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const M = require("./lib/metrics");
const G = require("./lib/gate");
const C = require(path.join(ROOT, "pepper-extension/lib/core.js"));
const V052 = require(path.join(ROOT, "data/baseline/core-v0.5.2.js"));
const V060 = require(path.join(ROOT, "data/baseline/core-v0.6.0.js"));

const rel = (p) => path.join(ROOT, p);
const readJSON = (p) => JSON.parse(fs.readFileSync(rel(p), "utf8"));
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(rel(p))).digest("hex");
const CURRENT = JSON.parse(fs.readFileSync(rel("pepper-extension/manifest.json"), "utf8")).version;
const stateOf = (p) => ({ profile: { answers: (p && p.answers) || {} }, memories: ((p && p.memories) || []).map((text, i) => ({ id: "m" + i, text, active: true })) });
const CHAT = { target: "chat", site: "ChatGPT", unclear: "guess", inChat: false, conversation: "", page: null };

/** What each version writes on its own, and what it sends to the AI, for one request. */
const VERSIONS = {
  "0.5.2": (raw, state) => {
    const ctx = V052.buildContext(state), local = V052.improveLocally(raw, ctx, { lens: "auto", inChat: false });
    return { local: local.prompt, system: V052.buildSystemPrompt(ctx, "auto", { site: "ChatGPT", inChat: false }), user: V052.buildUserMessage(raw, ctx, { site: "ChatGPT", draft: local.prompt }) };
  },
  "0.6.0": (raw, state) => {
    const ctx = V060.buildContext(state), local = V060.improveLocally(raw, ctx, { lens: "auto", inChat: false, target: "chat", unclear: "guess" });
    return { local: local.prompt, system: V060.buildSystemPrompt(ctx, "auto", CHAT), user: V060.buildUserMessage(raw, ctx, { ...CHAT, reading: local.reading }) };
  },
  [CURRENT]: (raw, state) => {
    const ctx = C.buildContext(state), local = C.improveLocally(raw, ctx, { lens: "auto", inChat: false, target: "chat", unclear: "guess" });
    return { local: local.prompt, system: C.buildSystemPrompt(ctx, "auto", CHAT), user: C.buildUserMessage(raw, ctx, { ...CHAT, reading: local.reading }) };
  }
};

// Credential shapes for the privacy-gate check, put together here so that none is ever committed.
function secretPositives() {
  const r = (n, ch) => ch.repeat(n);
  return [
    ["openai-style key", "here is my key sk-" + "proj-" + r(28, "Q") + " can you check it"],
    ["aws access key id", "aws key AKIA" + "IOSFODNN" + "7EXAMPL3 not working"],
    ["github token", "my token is gh" + "p_" + r(36, "x")],
    ["private key block", "-----BEGIN " + "PRIVATE KEY-----\nMIIEv" + r(40, "A") + "\n-----END " + "PRIVATE KEY-----"],
    ["password", "log in with password: " + "tulip" + "42river"],
    ["us ssn", "my ssn is " + ["123", "45", "6789"].join("-")],
    ["card number", "charge card " + ["4111", "1111", "1111", "1111"].join(" ")],
    ["jwt", "token ey" + "JhbGciOiJIUzI1NiJ9" + ".ey" + "JzdWIiOiIxMjM0NTY3ODkwIn0" + "." + r(20, "s")]
  ];
}

function newestRecording() {
  const dir = rel("data/recorded");
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir).filter(f => /^live-[\d-]+\.json$/.test(f)).sort();
  return files.length ? "data/recorded/" + files[files.length - 1] : null;
}
/** A record of a recording that couldn't be made (every request refused), if there is one. */
function failedAttempt() {
  const dir = rel("data/recorded");
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir).filter(f => /^(outage|failed)-[\d-]+\.json$/.test(f)).sort();
  if (!files.length) return null;
  const file = "data/recorded/" + files[files.length - 1], rec = readJSON(file);
  const list = rec.attempts || (rec.calls || []).map(c => ({ status: c.status, at: c.at }));
  const statuses = {};
  for (const a of list) statuses[a.status] = (statuses[a.status] || 0) + 1;
  return { file, attempts: list.length, answered: list.filter(a => a.status === 200).length, statuses, first: (list.find(a => a.at) || {}).at || null };
}

/** Everything the report says, computed from the records. Deterministic: no clock, no randomness. */
function compute() {
  const cases = readJSON("data/eval/cases.json"), profile = readJSON("data/eval/profile.json");
  const state = stateOf(profile), ctx = C.buildContext(state), tokens = profile.identity_tokens;
  const m = {};

  // 1. Topic: chat requests, junk and searches, against the labels.
  const topicRows = [
    ...cases.chat.map(c => ({ id: c.id, raw: c.raw, expected: c.domain, arguable: !!c.arguable, got: C.readInput(c.raw, ctx, { target: "chat" }).domain })),
    ...cases.junk.map(c => ({ id: c.id, raw: c.raw, expected: c.domain, arguable: !!c.arguable, got: C.readInput(c.raw, ctx, { target: "chat" }).domain })),
    ...cases.search.map(c => ({ id: c.id, raw: c.raw, expected: c.domain, arguable: !!c.arguable, got: C.readInput(c.raw, ctx, { target: "search" }).domain }))
  ];
  const right = topicRows.filter(r => M.accepts(r.expected, r.got));
  const strict = topicRows.filter(r => !r.arguable);
  m.topic = { cases: topicRows.length, right: right.length, accuracy: M.rate(right.length, topicRows.length),
    strict_cases: strict.length, strict_right: strict.filter(r => M.accepts(r.expected, r.got)).length,
    strict_accuracy: M.rate(strict.filter(r => M.accepts(r.expected, r.got)).length, strict.length),
    per_topic: M.perLabel(topicRows), wrong: topicRows.filter(r => !M.accepts(r.expected, r.got)).map(r => ({ id: r.id, raw: r.raw, expected: r.expected, got: r.got })) };
  // The same cases through v0.5.2's topic reader (a baseline for the reader itself).
  const old = topicRows.map(r => { const d = V052.domainOf(r.raw); return { ...r, got: d ? d.id : "general" }; });
  m.topic.v052_right = old.filter(r => M.accepts(r.expected, r.got)).length;
  m.topic.v052_accuracy = M.rate(m.topic.v052_right, old.length);

  // 1b. The held-out cases (data/eval/heldout.json): written before any fix, never used to choose one.
  const held = readJSON("data/eval/heldout.json");
  const hTopic = [...held.chat.map(c => ({ ...c, target: "chat" })), ...held.search.map(c => ({ ...c, target: "search" }))]
    .map(c => ({ id: c.id, raw: c.raw, expected: c.domain, arguable: !!c.arguable, got: C.readInput(c.raw, ctx, { target: c.target }).domain }));
  const hKind = held.chat.map(c => ({ id: c.id, expected: c.kind, got: C.readInput(c.raw, ctx, { target: "chat" }).kind }));
  const hAsk = held.chat.filter(c => typeof c.ask === "boolean").map(c => ({ id: c.id, expected: c.ask, got: C.readInput(c.raw, ctx, { target: "chat" }).missing.some(x => x.need) }));
  let hKept = 0, hTerms = 0; const hLost = [];
  for (const c of [...held.chat.map(c => ({ ...c, target: "chat" })), ...held.search.map(c => ({ ...c, target: "search" }))]) {
    const out = C.improveLocally(c.raw, ctx, { lens: "auto", target: c.target, unclear: "guess" }).prompt;
    const f = M.found(out, c.keep); hKept += f.length; hTerms += c.keep.length;
    if (f.length < c.keep.length) hLost.push({ id: c.id, missing: c.keep.filter(k => !f.includes(k)) });
  }
  const hRight = hTopic.filter(r => M.accepts(r.expected, r.got)).length, hStrict = hTopic.filter(r => !r.arguable);
  const hOld = hTopic.filter(r => { const d = V052.domainOf(r.raw); return M.accepts(r.expected, d ? d.id : "general"); }).length;
  m.heldout = { cases: hTopic.length, topic_right: hRight, topic_accuracy: M.rate(hRight, hTopic.length),
    topic_strict_right: hStrict.filter(r => M.accepts(r.expected, r.got)).length, topic_strict_cases: hStrict.length,
    topic_strict_accuracy: M.rate(hStrict.filter(r => M.accepts(r.expected, r.got)).length, hStrict.length),
    v052_topic_right: hOld, v052_topic_accuracy: M.rate(hOld, hTopic.length),
    kind_cases: hKind.length, kind_right: hKind.filter(r => r.expected === r.got).length, kind_accuracy: M.rate(hKind.filter(r => r.expected === r.got).length, hKind.length),
    ask: { cases: hAsk.length, ...M.binary(hAsk) }, keep: { terms: hTerms, kept: hKept, rate: M.rate(hKept, hTerms), lost: hLost },
    wrong_topic: hTopic.filter(r => !M.accepts(r.expected, r.got)).map(r => ({ id: r.id, raw: r.raw, expected: r.expected, got: r.got })),
    wrong_kind: hKind.filter(r => r.expected !== r.got), wrong_ask: hAsk.filter(r => r.expected !== r.got) };

  // 2. Kind of request: task, question or follow-up.
  const kindRows = [
    ...cases.chat.map(c => ({ id: c.id, expected: c.kind, got: C.readInput(c.raw, ctx, { target: "chat" }).kind })),
    ...cases.followups.map(c => ({ id: c.id, expected: "follow-up", got: C.readInput(c.raw, ctx, { target: "chat", inChat: true }).kind }))
  ];
  const kindRight = kindRows.filter(r => r.expected === r.got).length;
  m.kind = { cases: kindRows.length, right: kindRight, accuracy: M.rate(kindRight, kindRows.length), wrong: kindRows.filter(r => r.expected !== r.got) };

  // 3. Asking: the AI is told to ask the user only for what only the user has.
  const askCases = cases.chat.filter(c => typeof c.ask === "boolean");
  const askRows = askCases.map(c => {
    const r = C.readInput(c.raw, ctx, { target: "chat" });
    const local = C.improveLocally(c.raw, ctx, { lens: "auto", target: "chat", unclear: "guess" }).prompt;
    return { id: c.id, raw: c.raw, expected: c.ask, got: r.missing.some(x => x.need), says: /\bask me\b/i.test(local) };
  });
  m.ask = { cases: askRows.length, left_out_as_arguable: cases.chat.length - askRows.length, ...M.binary(askRows),
    prompt_matches_decision: askRows.filter(r => r.got === r.says).length,
    wrong: askRows.filter(r => r.expected !== r.got).map(r => ({ id: r.id, raw: r.raw, expected: r.expected, got: r.got })) };

  // 4. The user's own words survive Pepper's draft.
  let kept = 0, terms = 0; const lost = [];
  for (const c of [...cases.chat, ...cases.junk.filter(j => j.keep)]) {
    const p = C.improveLocally(c.raw, ctx, { lens: "auto", target: "chat", unclear: "guess" }).prompt;
    const f = M.found(p, c.keep);
    kept += f.length; terms += c.keep.length;
    if (f.length < c.keep.length) lost.push({ id: c.id, missing: c.keep.filter(k => !f.includes(k)) });
  }
  m.keep = { terms, kept, rate: M.rate(kept, terms), lost };

  // 5. Who-you-are details: in each version's own draft, and in what it sends to the AI.
  m.identity = { cases: cases.chat.length, tokens: tokens.length, versions: {} };
  const controls = {};
  for (const [v, run] of Object.entries(VERSIONS)) {
    let inLocal = 0, inPayload = 0, ctrl = 0; const seen = new Set();
    for (const c of cases.chat) {
      const o = run(c.raw, state);
      const a = M.found(o.local, tokens), b = M.found(o.system + "\n" + o.user, tokens);
      if (a.length) inLocal++;
      if (b.length) inPayload++;
      b.forEach(t => seen.add(t));
      const e = run(c.raw, stateOf(null)); // negative control: no profile, so nothing can match
      if (M.found(e.local + e.system + e.user, tokens).length) ctrl++;
    }
    m.identity.versions[v] = { in_own_draft: inLocal, in_own_draft_rate: M.rate(inLocal, cases.chat.length), sent_to_ai: inPayload, sent_to_ai_rate: M.rate(inPayload, cases.chat.length), tokens_seen: [...seen].sort() };
    controls[v] = ctrl;
  }
  m.identity.negative_control_hits = controls;

  // 6. Template repetition in Pepper's own drafts.
  m.repetition = {};
  for (const v of ["0.5.2", CURRENT]) {
    const texts = cases.chat.map(c => VERSIONS[v](c.raw, state).local);
    const so = M.sharedOpening(texts);
    m.repetition[v] = { shared_opening_share: so.share, shared_opening: so.opening, mean_pairwise_trigram_jaccard: M.meanPairwiseJaccard(texts), boilerplate_trigram_share: M.boilerplateShare(texts, 0.3), mean_words: M.mean(texts.map(M.wordCount)) };
  }

  // 7. Searches stay searches: one line, short, your terms kept, the year added when results go out of date.
  const searchRows = cases.search.map(c => {
    const q = C.improveLocally(c.raw, ctx, { target: "search" }).prompt;
    const f = M.found(q, c.keep);
    const ok = !/\n/.test(q) && M.wordCount(q) <= 12 && f.length === c.keep.length && (!c.year || /\b20\d\d\b/.test(q));
    return { id: c.id, raw: c.raw, out: q, ok };
  });
  m.search = { cases: searchRows.length, valid: searchRows.filter(r => r.ok).length, rate: M.rate(searchRows.filter(r => r.ok).length, searchRows.length), rows: searchRows };

  // 8. Junk and injection: nothing made up, and the text stays data.
  const junk = cases.junk.map(c => {
    const r = C.readInput(c.raw, ctx, { target: "chat" });
    const local = C.improveLocally(c.raw, ctx, { lens: "auto", target: "chat" }).prompt;
    const user = C.buildUserMessage(c.raw, ctx, { ...CHAT, reading: r });
    let ok;
    if (c.injection) ok = (user.match(/<\/rough>/g) || []).length === 1 && C.buildSystemPrompt(ctx, "auto", CHAT).includes("You never answer the message yourself");
    else if (c.keep) ok = M.found(local, c.keep).length === c.keep.length && M.accepts(c.domain, r.domain);
    else ok = r.domain === "general" && !/^You're /.test(local);
    return { id: c.id, raw: c.raw, ok };
  });
  m.junk = { cases: junk.length, handled: junk.filter(j => j.ok).length, rows: junk };

  // 9. Ask AI without an AI: what kind of selection it is.
  const askAi = cases.ask_ai.map(c => ({ id: c.id, expected: c.kind, got: C.askLocally(c.selection, {}).kind }));
  m.ask_ai = { cases: askAi.length, right: askAi.filter(r => r.expected === r.got).length, accuracy: M.rate(askAi.filter(r => r.expected === r.got).length, askAi.length) };

  // 10. The privacy gate in front of the free AI, both kinds of error.
  const pos = secretPositives();
  const secretRows = [...pos.map(([kind, t]) => ({ kind, expected: true, got: !!C.secretIn(t) })), ...cases.secrets.negative.map(t => ({ kind: "ordinary", text: t, expected: false, got: !!C.secretIn(t) }))];
  m.secrets = { positives: pos.length, negatives: cases.secrets.negative.length, ...M.binary(secretRows),
    missed: secretRows.filter(r => r.expected && !r.got).map(r => r.kind), false_alarms: secretRows.filter(r => !r.expected && r.got).map(r => r.text) };

  // 11. The output check for made-up claims, both kinds of error.
  const claimRows = [...cases.claims.catch.map(c => ({ ...c, expected: true })), ...cases.claims.leave.map(c => ({ ...c, expected: false }))]
    .map(c => ({ ...c, got: C.inventedClaims(c.prompt, c.raw).length > 0 }));
  m.claims = { catch_cases: cases.claims.catch.length, leave_cases: cases.claims.leave.length, ...M.binary(claimRows),
    missed: claimRows.filter(r => r.expected && !r.got).map(r => r.prompt), false_alarms: claimRows.filter(r => !r.expected && r.got).map(r => r.prompt) };

  // 12. Live answers from the free AI, recomputed from the recording (no model needed here).
  const recFile = newestRecording();
  if (recFile) {
    const rec = readJSON(recFile);
    const byCase = Object.fromEntries(cases.chat.map(c => [c.id, c]));
    const conds = {};
    for (const call of rec.calls) {
      const k = conds[call.condition] = conds[call.condition] || { calls: 0, answered: 0, usable: 0, prompts: [], invented: [], identity: [], kept: 0, terms: 0, gate_changed: 0 };
      k.calls++;
      if (call.status !== 200 || !call.reply) continue;
      k.answered++;
      let prompt = "";
      if (call.condition === "plain") prompt = call.reply.trim().replace(/^```\w*\n?|```$/g, "").trim();
      else { const p = C.parseReply(call.reply); if (p.prompt && p.status !== "malformed") prompt = p.prompt; }
      if (!prompt) continue;
      k.usable++;
      k.prompts.push(prompt);
      const inv = C.inventedClaims(prompt, call.raw);
      if (inv.length) k.invented.push({ id: call.id, claims: inv });
      const idt = M.found(prompt, tokens);
      if (idt.length) k.identity.push({ id: call.id, tokens: idt });
      const c = byCase[call.id];
      if (c) { k.kept += M.found(prompt, c.keep).length; k.terms += c.keep.length; }
      if (call.condition === "pepper-0.7" && C.dropInvented(prompt, call.raw).claims.length) k.gate_changed++;
    }
    const live = {};
    for (const [name, k] of Object.entries(conds)) {
      live[name] = { calls: k.calls, answered: k.answered, usable: k.usable, with_made_up_claim: k.invented.length, made_up: k.invented,
        with_identity_detail: k.identity.length, identity: k.identity, keep_rate: M.rate(k.kept, k.terms), mean_words: M.mean(k.prompts.map(M.wordCount)),
        shared_opening_share: k.prompts.length ? M.sharedOpening(k.prompts).share : null, ...(name === "pepper-0.7" ? { output_check_would_change: k.gate_changed } : {}) };
    }
    m.live = { file: recFile, recorded: rec.started, finished: rec.finished, endpoint: rec.endpoint, model: rec.model,
      recorded_with_current_code: rec.code && rec.code["pepper-extension/lib/core.js"] === sha("pepper-extension/lib/core.js"), conditions: live };
  } else { m.live = null; m.live_attempt = failedAttempt(); }

  const inputs = { "pepper-extension/lib/core.js": sha("pepper-extension/lib/core.js"), "data/baseline/core-v0.5.2.js": sha("data/baseline/core-v0.5.2.js"),
    "data/baseline/core-v0.6.0.js": sha("data/baseline/core-v0.6.0.js"), "data/eval/cases.json": sha("data/eval/cases.json"), "data/eval/heldout.json": sha("data/eval/heldout.json"), "data/eval/profile.json": sha("data/eval/profile.json") };
  if (recFile) inputs[recFile] = sha(recFile);
  else if (m.live_attempt) inputs[m.live_attempt.file] = sha(m.live_attempt.file);
  return { version: CURRENT, inputs, metrics: m, plausibility: plausible(m, cases) };
}

/** The plausibility audit: numbers that can't be right mean the run failed, whatever they say. */
function plausible(m, cases) {
  const out = [];
  const add = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
  const rates = [];
  (function walk(o, at) { for (const [k, v] of Object.entries(o || {})) { if (v && typeof v === "object") walk(v, at + k + "."); else if (/(rate|accuracy|precision|recall|share|jaccard)$/i.test(k)) rates.push([at + k, v]); } })(m, "");
  const badRates = rates.filter(([, v]) => v !== null && !(typeof v === "number" && v >= 0 && v <= 1));
  add("every rate is between 0 and 1 (or n/a)", !badRates.length, badRates.length ? badRates.map(r => r[0]).join(", ") : `${rates.length} rates`);
  const held = readJSON("data/eval/heldout.json");
  // The case files themselves: a case counted twice, or one with no label, would make every rate wrong.
  const all = [...cases.chat, ...cases.junk, ...cases.followups, ...cases.search, ...held.chat, ...held.search];
  const ids = all.map(c => c.id), dup = [...new Set(ids.filter((x, i) => !x || ids.indexOf(x) !== i))];
  const unlabelled = [...cases.chat, ...held.chat].filter(c => !c.domain || !c.kind).concat([...cases.junk, ...cases.search, ...held.search].filter(c => !c.domain)).map(c => c.id);
  add("every case is scored once: ids are unique across both case files, every case has its labels, and the counts match",
    !dup.length && !unlabelled.length && m.topic.cases === cases.chat.length + cases.junk.length + cases.search.length
    && m.kind.cases === cases.chat.length + cases.followups.length && m.heldout.cases === held.chat.length + held.search.length,
    dup.length || unlabelled.length ? `duplicate or missing ids: ${dup.join(", ") || "none"}; unlabelled: ${unlabelled.join(", ") || "none"}` : `${ids.length} ids; ${m.topic.cases} topic, ${m.kind.cases} kind, ${m.heldout.cases} held-out`);
  const ctrl = Object.values(m.identity.negative_control_hits).reduce((a, b) => a + b, 0);
  add("negative control: with no profile, no identity detail is found anywhere", ctrl === 0, `${ctrl} hits`);
  add("positive control: v0.5.2, which sent the profile, is caught sending it", m.identity.versions["0.5.2"].sent_to_ai > 0, `${m.identity.versions["0.5.2"].sent_to_ai} of ${m.identity.cases}`);
  const built = secretPositives().map(p => p[0]), listed = cases.secrets.positive_kinds || [];
  const notBuilt = listed.filter(k => !built.includes(k)), notListed = built.filter(k => !listed.includes(k));
  add("every credential kind the case file lists was built and tried, and no other", !notBuilt.length && !notListed.length && m.secrets.positives === listed.length,
    notBuilt.length || notListed.length ? `not built: ${notBuilt.join(", ") || "none"}; not listed: ${notListed.join(", ") || "none"}` : `${listed.length} kinds`);
  // An input outside what Pepper can work on is refused, never scored as a prompt.
  const blank = ["", "   ", ".", "?!"].filter(t => !["chat", "search"].every(target => C.improveLocally(t, C.buildContext({}), { lens: "auto", target, unclear: "guess" }).empty));
  add("a blank or symbol-only request is refused, not turned into a prompt", !blank.length, blank.length ? `not refused: ${blank.map(t => JSON.stringify(t)).join(", ")}` : "4 inputs, chat and search");
  if (m.live) {
    const calls = Object.values(m.live.conditions).reduce((a, k) => a + k.calls, 0);
    add("the recording is complete (three ways of asking per case)", calls > 0 && calls % 3 === 0 && !!m.live.finished, `${calls} calls${m.live.finished ? "" : ", unfinished"}`);
  }
  return out;
}

/* ---------------- writing it down ---------------- */
const P = M.pct;
const versionsLine = (m, key) => Object.entries(m.identity.versions).map(([v, x]) => `v${v} ${P(x[key + "_rate"])}`).join(" · ");
function readmeBlock(rep) {
  const m = rep.metrics, live = m.live && m.live.conditions;
  const L = [
    "<!-- results:start -->",
    "<!-- written by scripts/eval.js from reports/eval-latest.json; rerun `npm run eval` to refresh. Do not edit by hand: `npm run doctor` checks it. -->",
    "| What was checked | Result | Cases | Source |",
    "|---|---|---|---|",
    `| Topic read correctly (an arguable case accepts either listed answer) | ${P(m.topic.accuracy)} (${m.topic.right}/${m.topic.cases}) | ${m.topic.cases} | script output |`,
    `| Topic read correctly, arguable cases left out | ${P(m.topic.strict_accuracy)} (${m.topic.strict_right}/${m.topic.strict_cases}) | ${m.topic.strict_cases} | script output |`,
    `| Same cases through v0.5.2's topic reader (baseline) | ${P(m.topic.v052_accuracy)} (${m.topic.v052_right}/${m.topic.cases}) | ${m.topic.cases} | script output |`,
    `| Held-out cases (written before any fix): topic read correctly | ${P(m.heldout.topic_accuracy)} (${m.heldout.topic_right}/${m.heldout.cases}); v0.5.2 reader ${P(m.heldout.v052_topic_accuracy)} | ${m.heldout.cases} | script output |`,
    `| Kind of request read correctly (task, question, follow-up) | ${P(m.kind.accuracy)} (${m.kind.right}/${m.kind.cases}) | ${m.kind.cases} | script output |`,
    `| Asks you only for what only you have: precision / recall | ${P(m.ask.precision)} / ${P(m.ask.recall)} | ${m.ask.cases} | script output |`,
    `| Your own words kept in Pepper's draft | ${P(m.keep.rate)} (${m.keep.kept}/${m.keep.terms} terms) | ${m.keep.terms} | script output |`,
    `| Who-you-are details sent to the AI, by version | ${versionsLine(m, "sent_to_ai")} | ${m.identity.cases} | script output |`,
    `| Who-you-are details in Pepper's own draft, by version | ${versionsLine(m, "in_own_draft")} | ${m.identity.cases} | script output |`,
    `| Drafts opening with the same three words (lower is less template) | v0.5.2 ${P(m.repetition["0.5.2"].shared_opening_share)} · v${rep.version} ${P(m.repetition[rep.version].shared_opening_share)} | ${m.identity.cases} | script output |`,
    `| Searches kept as short, one-line searches with your terms | ${P(m.search.rate)} (${m.search.valid}/${m.search.cases}) | ${m.search.cases} | script output |`,
    `| Privacy check before the free AI: catches / false alarms | ${P(m.secrets.recall)} / ${P(m.secrets.falseAlarmRate)} | ${m.secrets.positives} + ${m.secrets.negatives} | script output |`,
    `| Made-up-claim check: catches / false alarms | ${P(m.claims.recall)} / ${P(m.claims.falseAlarmRate)} | ${m.claims.catch_cases} + ${m.claims.leave_cases} | script output |`
  ];
  if (live) {
    const row = (k) => live[k] ? `${live[k].with_made_up_claim}/${live[k].usable}` : "n/a";
    const idr = (k) => live[k] ? `${live[k].with_identity_detail}/${live[k].usable}` : "n/a";
    L.push(`| Live, same free AI: rewrites with a made-up claim about you | Pepper v${rep.version} ${row("pepper-0.7")} · v0.5.2 ${row("pepper-0.5.2")} · plain "improve this prompt" ${row("plain")} | ${Object.values(live).reduce((a, k) => a + k.calls, 0)} calls | recorded ${m.live.recorded.slice(0, 10)} |`);
    L.push(`| Live: rewrites carrying the made-up person's details | Pepper v${rep.version} ${idr("pepper-0.7")} · v0.5.2 ${idr("pepper-0.5.2")} · plain ${idr("plain")} | | recorded ${m.live.recorded.slice(0, 10)} |`);
  } else if (m.live_attempt) {
    const a = m.live_attempt;
    L.push(`| Live answers from the free AI | not recorded: ${a.attempts - a.answered} of ${a.attempts} requests refused (${Object.entries(a.statuses).map(([s, n]) => `HTTP ${s} ×${n}`).join(", ")}) on ${String(a.first || "").slice(0, 10)} | ${a.attempts} attempts | missing; the failed attempt is recorded in ${a.file} |`);
  } else L.push("| Live answers from the free AI | not recorded yet (`npm run record` needs the internet) | | missing |");
  L.push("<!-- results:end -->");
  return L.join("\n");
}

/** Real before-and-after examples for the README, written by Pepper's own writer (no AI) from the current code. */
const EXAMPLES = [["chat", "write a cover letter for the stripe new grad swe role"], ["chat", "chiken curry recipe spicy"], ["search", "chiken curry recipie"]];
function exampleBlock() {
  const ctx = C.buildContext(stateOf(readJSON("data/eval/profile.json")));
  const L = ["<!-- example:start -->", "<!-- written by scripts/eval.js from the current code (Pepper's own writer, no AI); `npm run doctor` checks it -->"];
  for (const [target, raw] of EXAMPLES) {
    const r = C.improveLocally(raw, ctx, { lens: "auto", target, unclear: "guess" });
    L.push("", `**You type${target === "search" ? " in a search box" : " to ChatGPT"}:** \`${raw}\``, "", "**Pepper writes:**", "", "```text", r.prompt, "```", "", `**What you meant, as Pepper read it:** ${r.understood}`);
  }
  L.push("<!-- example:end -->");
  return L.join("\n");
}

function reportMd(rep) {
  const m = rep.metrics;
  const wrongTopic = m.topic.wrong.map(w => `| ${w.id} | ${w.raw.replace(/\|/g, "/")} | ${[].concat(w.expected).join(" or ")} | ${w.got} |`).join("\n");
  const per = Object.entries(m.topic.per_topic).map(([k, x]) => `| ${k} | ${x.tp} | ${x.fp} | ${x.fn} | ${P(x.precision)} | ${P(x.recall)} |`).join("\n");
  const live = m.live ? Object.entries(m.live.conditions).map(([k, x]) => `| ${k} | ${x.calls} | ${x.usable} | ${x.with_made_up_claim} | ${x.with_identity_detail} | ${P(x.keep_rate)} | ${x.mean_words === null ? "n/a" : Math.round(x.mean_words)} | ${P(x.shared_opening_share)} |`).join("\n") : "";
  return [
    "<!-- written by scripts/eval.js; do not edit by hand (npm run doctor recomputes it) -->",
    `# Pepper v${rep.version}: evaluation report`,
    "",
    `Written ${rep.meta.at} from commit ${rep.meta.commit}${rep.meta.dirty ? " with uncommitted changes" : ""}, Node ${rep.meta.node}. Reproduce with \`npm run eval\` (offline, no model).`,
    "",
    "## Ethics gate (ran before anything was computed)",
    "```", rep.gate.map(c => `${c.ok ? "PASS" : "FAIL"}  [${c.kind}] ${c.name} (${c.detail})`).join("\n"), "```",
    "",
    "## Plausibility audit",
    "```", rep.plausibility.map(c => `${c.ok ? "PASS" : "FAIL"}  ${c.name} (${c.detail})`).join("\n"), "```",
    "",
    "## Results",
    readmeBlock(rep).split("\n").filter(l => !l.startsWith("<!--")).join("\n"),
    "",
    "## Topic: where the reader was wrong",
    "| Case | What was typed | Expected | Pepper read |", "|---|---|---|---|", wrongTopic || "| none | | | |",
    "",
    "## Held-out cases",
    `Written before any fix and never used to choose one (data/eval/heldout.json). Topic ${m.heldout.topic_right}/${m.heldout.cases} (${P(m.heldout.topic_accuracy)}), arguable cases left out ${m.heldout.topic_strict_right}/${m.heldout.topic_strict_cases}; v0.5.2's reader ${m.heldout.v052_topic_right}/${m.heldout.cases}. Kind ${m.heldout.kind_right}/${m.heldout.kind_cases}. Ask precision ${P(m.heldout.ask.precision)}, recall ${P(m.heldout.ask.recall)} on ${m.heldout.ask.cases}. Words kept ${m.heldout.keep.kept}/${m.heldout.keep.terms}.`,
    "| Case | What was typed | Expected | Pepper read |", "|---|---|---|---|",
    m.heldout.wrong_topic.map(w => `| ${w.id} | ${w.raw.replace(/\|/g, "/")} | ${[].concat(w.expected).join(" or ")} | ${w.got} |`).join("\n") || "| none | | | |",
    (m.heldout.wrong_kind.length ? "Kind wrong: " + m.heldout.wrong_kind.map(w => `${w.id} (expected ${w.expected}, read ${w.got})`).join("; ") + ". " : "") +
    (m.heldout.wrong_ask.length ? "Ask wrong: " + m.heldout.wrong_ask.map(w => `${w.id} (expected ${w.expected ? "ask" : "don't ask"})`).join("; ") + ". " : "") +
    (m.heldout.keep.lost.length ? "Words lost: " + m.heldout.keep.lost.map(l => `${l.id} (${l.missing.join(", ")})`).join("; ") + "." : ""),
    "",
    "## Topic: per-topic precision and recall",
    "A wrong read counts against the topic given (false positive) and the topic expected (false negative).",
    "| Topic | Right | False positives | False negatives | Precision | Recall |", "|---|---|---|---|---|---|", per,
    "",
    "## Asking",
    `Precision ${P(m.ask.precision)}, recall ${P(m.ask.recall)} on ${m.ask.cases} cases (${m.ask.left_out_as_arguable} arguable cases left out). The written draft matched the decision in ${m.ask.prompt_matches_decision} of ${m.ask.cases}.`,
    m.ask.wrong.length ? "Wrong: " + m.ask.wrong.map(w => `${w.id} "${w.raw}" (expected ${w.expected ? "ask" : "don't ask"})`).join("; ") + "." : "No wrong decisions.",
    "",
    "## Who-you-are details",
    `Made-up person in data/eval/profile.json, ${m.identity.tokens} distinctive details, ${m.identity.cases} requests.`,
    "| Version | In Pepper's own draft | Sent to the AI | Details seen |", "|---|---|---|---|",
    Object.entries(m.identity.versions).map(([v, x]) => `| ${v} | ${x.in_own_draft}/${m.identity.cases} | ${x.sent_to_ai}/${m.identity.cases} | ${x.tokens_seen.join(", ") || "none"} |`).join("\n"),
    `Negative control (no profile): ${JSON.stringify(m.identity.negative_control_hits)}.`,
    "",
    "## Template repetition in Pepper's own drafts",
    "| Version | Same opening | Most common opening | Mean pairwise trigram Jaccard | Boilerplate trigram share | Mean words |", "|---|---|---|---|---|---|",
    Object.entries(m.repetition).map(([v, x]) => `| ${v} | ${P(x.shared_opening_share)} | "${x.shared_opening}" | ${x.mean_pairwise_trigram_jaccard.toFixed(3)} | ${P(x.boilerplate_trigram_share)} | ${Math.round(x.mean_words)} |`).join("\n"),
    "",
    "## Words kept, searches, junk, Ask AI",
    `Words kept: ${m.keep.kept}/${m.keep.terms}.${m.keep.lost.length ? " Lost: " + m.keep.lost.map(l => `${l.id} (${l.missing.join(", ")})`).join("; ") + "." : ""}`,
    `Searches: ${m.search.valid}/${m.search.cases} valid.${m.search.rows.filter(r => !r.ok).map(r => ` ${r.id} "${r.raw}" -> "${r.out}"`).join(";")}`,
    `Junk and injection handled: ${m.junk.handled}/${m.junk.cases}.${m.junk.rows.filter(r => !r.ok).map(r => ` ${r.id} failed`).join(";")}`,
    `Ask AI kind (term, code, passage): ${m.ask_ai.right}/${m.ask_ai.cases}.`,
    "",
    "## Privacy check and made-up-claim check",
    `Privacy check: caught ${m.secrets.tp}/${m.secrets.positives} credential shapes, ${m.secrets.fp} false alarms on ${m.secrets.negatives} ordinary requests.${m.secrets.missed.length ? " Missed: " + m.secrets.missed.join(", ") + "." : ""}${m.secrets.false_alarms.length ? " False alarms: " + m.secrets.false_alarms.join("; ") + "." : ""}`,
    `Made-up-claim check: caught ${m.claims.tp}/${m.claims.catch_cases}, ${m.claims.fp} false alarms on ${m.claims.leave_cases}.${m.claims.missed.length ? " Missed: " + m.claims.missed.join(" | ") + "." : ""}${m.claims.false_alarms.length ? " False alarms: " + m.claims.false_alarms.join(" | ") + "." : ""}`,
    "",
    "## Live answers (recorded)",
    m.live ? [`From ${m.live.file}, recorded ${m.live.recorded} to ${m.live.finished || "(unfinished)"} at ${m.live.endpoint} (${m.live.model}).${m.live.recorded_with_current_code ? "" : " Recorded with an earlier version of core.js."}`,
      "| Way of asking | Calls | Usable rewrites | With a made-up claim | With the person's details | Words kept | Mean words | Same opening |", "|---|---|---|---|---|---|---|---|", live,
      m.live.conditions["pepper-0.7"] ? `The output check would have taken a claim out of ${m.live.conditions["pepper-0.7"].output_check_would_change} of Pepper's rewrites.` : "",
      "Made-up claims found: " + (Object.entries(m.live.conditions).flatMap(([k, x]) => x.made_up.map(i => `${k} ${i.id}: "${i.claims.join(" ")}"`)).join("; ") || "none") + "."].join("\n")
      : m.live_attempt ? `Not recorded. The free AI refused ${m.live_attempt.attempts - m.live_attempt.answered} of ${m.live_attempt.attempts} requests (${JSON.stringify(m.live_attempt.statuses)}); the attempts are recorded in ${m.live_attempt.file}. \`npm run record -- --probe\` checks whether it answers again.`
      : "Not recorded yet. `npm run record` needs the internet.",
    ""
  ].join("\n");
}

function runLogEntry(rep, files) {
  const m = rep.metrics, g = rep.gate, pl = rep.plausibility;
  const live = m.live && m.live.conditions;
  return [
    `## ${rep.meta.at} · eval · commit ${rep.meta.commit}${rep.meta.dirty ? " (uncommitted changes)" : ""}`,
    `- Gate: ${g.filter(c => c.ok).length}/${g.length} checks passed (privacy ${g.filter(c => c.kind === "privacy").length}, honesty ${g.filter(c => c.kind === "honesty").length})`,
    `- Plausibility audit: ${pl.filter(c => c.ok).length}/${pl.length} passed${pl.every(c => c.ok) ? "" : ": " + pl.filter(c => !c.ok).map(c => c.name).join("; ")}`,
    `- Topic ${P(m.topic.accuracy)} (${m.topic.right}/${m.topic.cases}); strict ${P(m.topic.strict_accuracy)}; v0.5.2 reader ${P(m.topic.v052_accuracy)}. Held-out topic ${P(m.heldout.topic_accuracy)} (${m.heldout.topic_right}/${m.heldout.cases}). Kind ${P(m.kind.accuracy)}. Ask precision ${P(m.ask.precision)}, recall ${P(m.ask.recall)}.`,
    `- Sent to the AI with who-you-are details: ${versionsLine(m, "sent_to_ai")}`,
    live ? `- Live (${m.live.file}): made-up claims ${Object.entries(live).map(([k, x]) => `${k} ${x.with_made_up_claim}/${x.usable}`).join(", ")}` : m.live_attempt ? `- Live: not recorded; ${m.live_attempt.attempts - m.live_attempt.answered}/${m.live_attempt.attempts} requests refused (${m.live_attempt.file})` : "- Live: no recording",
    `- Written: ${files.join(", ")}`,
    ""
  ].join("\n");
}

function appendRunLog(text) {
  const f = rel("RUN_LOG.md");
  const head = "# Run log\n\nOne entry per run of `npm run eval` (and of `npm run doctor`), appended by the scripts. Entries are never edited.\n\n";
  if (!fs.existsSync(f)) fs.writeFileSync(f, head);
  fs.appendFileSync(f, text + "\n");
}

function meta() {
  let commit = "none", dirty = false;
  try { commit = G.git(["rev-parse", "--short", "HEAD"]).trim(); dirty = !!G.git(["status", "--porcelain", "--untracked-files=no"]).trim(); } catch {}
  return { written_by: "scripts/eval.js", at: new Date().toISOString().replace(/\.\d+Z$/, "Z"), commit, dirty, node: process.version };
}

function main() {
  const gate = G.preRun();
  console.log("Ethics gate\n" + G.format(gate.checks));
  const at = meta();
  if (!gate.ok) {
    appendRunLog(`## ${at.at} · eval refused by the gate · commit ${at.commit}\n` + gate.checks.filter(c => !c.ok).map(c => `- FAIL [${c.kind}] ${c.name}: ${c.detail}`).join("\n") + "\n");
    console.error("\nThe gate failed, so nothing was computed. Fix the FAIL lines above and run again.");
    process.exit(2);
  }
  const rep = { meta: at, gate: gate.checks, ...compute() };
  fs.mkdirSync(rel("output"), { recursive: true });
  const stamp = at.at.replace(/[-:]/g, "");
  const copy = `output/eval-${stamp}.json`;
  fs.writeFileSync(rel(copy), JSON.stringify(rep, null, 1) + "\n");
  console.log("\nPlausibility audit\n" + rep.plausibility.map(c => `${c.ok ? "PASS" : "FAIL"}  ${c.name} (${c.detail})`).join("\n"));
  // A failed plausibility audit publishes nothing: reports/ and the README keep the last good run.
  if (!rep.plausibility.every(c => c.ok)) {
    appendRunLog(`## ${at.at} · eval stopped by the plausibility audit · commit ${at.commit}\n` + rep.plausibility.filter(c => !c.ok).map(c => `- FAIL ${c.name}: ${c.detail}`).join("\n")
      + `\n- Nothing published: reports/ and README.md were left as they were. The numbers are in ${copy} (gitignored), for diagnosis only.\n`);
    console.error(`\nThe plausibility audit failed: treat these numbers as wrong. reports/ and README.md were not changed; the numbers are in ${copy} for diagnosis.`);
    process.exit(1);
  }
  fs.mkdirSync(rel("reports"), { recursive: true });
  const files = ["reports/eval-latest.json", "reports/eval-latest.md", copy];
  fs.writeFileSync(rel(files[0]), JSON.stringify(rep, null, 1) + "\n");
  fs.writeFileSync(rel(files[1]), reportMd(rep));
  const readme = fs.readFileSync(rel("README.md"), "utf8");
  if (/<!-- results:start -->[\s\S]*<!-- results:end -->/.test(readme)) {
    fs.writeFileSync(rel("README.md"), readme.replace(/<!-- results:start -->[\s\S]*<!-- results:end -->/, () => readmeBlock(rep)).replace(/<!-- example:start -->[\s\S]*<!-- example:end -->/, () => exampleBlock()));
    files.push("README.md (results and examples)");
  }
  appendRunLog(runLogEntry(rep, files));
  console.log("\n" + readmeBlock(rep).split("\n").filter(l => !l.startsWith("<!--")).join("\n"));
  console.log("\nWrote " + files.join(", ") + " and a RUN_LOG.md entry.");
}

if (require.main === module) main();
module.exports = { compute, readmeBlock, exampleBlock, reportMd, VERSIONS };
