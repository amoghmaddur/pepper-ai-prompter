/* Tests run against the shipped background.js in a fake Chrome (see fake-chrome.js).
   Storage calls have random delays, so these exercise real interleavings. */
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../../pepper-extension/lib/core.js");
const { loadBackground, makeChrome } = require("./fake-chrome.js");

const rec = (site, extra = {}) => ({ id: C.uuid(), prompt: "hello there", site, ts: new Date().toISOString(), assisted: false, rating: null, ...extra });
async function freshBg(consent) {
  const bg = loadBackground();
  await bg.install({ reason: "install" });
  if (consent) await bg.send({ type: "STORE", op: { op: "objPatch", key: "pepper_consent", patch: consent } }, bg.fromExt);
  return bg;
}

test("C11 fresh install: learning off on all five, default memory inactive, schema 2, setup not done, onboarding opened", async () => {
  const bg = await freshBg();
  const d = bg.storage._raw();
  assert.deepEqual(d.pepper_consent, C.defaultConsent());
  assert.ok(d.pepper_memories.every(m => m.active === false));
  assert.equal(d.pepper_schema, 2);
  assert.equal(d.pepper_profile.completed, false);
  assert.equal(d.pepper_settings.floating, null, "where Pepper floats is the user's choice in onboarding");
  assert.deepEqual(d.pepper_pocket, []);
  assert.deepEqual(bg.created, ["chrome-extension://pepper-test-id/onboarding.html"]);
});

test("N5/C11 fresh install: 3 sends on each of 2 sites leave history empty", async () => {
  const bg = await freshBg();
  for (const host of ["chatgpt.com", "claude.ai"]) for (let i = 0; i < 3; i++) {
    const r = await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec(host) } }, bg.fromPage(host));
    assert.equal(r.error, "NO_CONSENT");
  }
  assert.deepEqual(bg.storage._raw().pepper_history, []);
});

test("C11 learning on for one site records only there", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("claude.ai") } }, bg.fromPage("claude.ai"));
  await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("chatgpt.com") } }, bg.fromPage("chatgpt.com"));
  assert.deepEqual(bg.storage._raw().pepper_history.map(r => r.site), ["claude.ai"]);
});

test("C1/N5 global switch off: nothing recorded even with learning on", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  await bg.send({ type: "STORE", op: { op: "objPatch", key: "pepper_settings", patch: { enabled: false } } }, bg.fromExt);
  const r = await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("claude.ai") } }, bg.fromPage("claude.ai"));
  assert.equal(r.error, "NO_CONSENT");
  assert.equal(bg.storage._raw().pepper_history.length, 0);
});

test("Writer check: a tab can't file a record under another site's name", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  const r = await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("claude.ai") } }, bg.fromPage("chatgpt.com"));
  assert.equal(r.error, "NO_CONSENT");
});

test("Content scripts are limited to a whitelist of writes", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  const page = bg.fromPage("claude.ai");
  for (const op of [
    { op: "listSet", key: "pepper_history", items: [] },
    { op: "objPatch", key: "pepper_settings", patch: { enabled: true } },
    { op: "objPatch", key: "pepper_consent", patch: { chatgpt: { learning: true } } },
    { op: "listRemove", key: "pepper_memories", id: "default-1" },
    { op: "set", key: "pepper_profile", value: {} },
    { op: "listPatch", key: "pepper_history", id: "x", patch: { site: "chatgpt.com" } }
  ]) {
    const r = await bg.send({ type: "STORE", op }, page);
    assert.equal(r.ok, false, JSON.stringify(op));
  }
  const r = await bg.send({ type: "WIPE" }, page);
  assert.equal(r, "NO_RESPONSE");
});

test("C3 a message from another extension gets no response", async () => {
  const bg = await freshBg();
  const r = await bg.send({ type: "LLM", system: "s", user: "u" }, { id: "some-other-extension", url: "chrome-extension://other/x.html" });
  assert.equal(r, "NO_RESPONSE");
  assert.equal(bg.fetchCalls.length, 0);
});

test("C4 two tabs sending within 200 ms both keep their records (40 concurrent writes)", async () => {
  const bg = await freshBg({ chatgpt: { learning: true }, claude: { learning: true } });
  const sends = [];
  for (let i = 0; i < 20; i++) {
    sends.push(bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("chatgpt.com", { id: "a" + i }) } }, bg.fromPage("chatgpt.com")));
    sends.push(bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("claude.ai", { id: "b" + i }) } }, bg.fromPage("claude.ai")));
  }
  const t0 = Date.now(); await Promise.all(sends);
  const ids = bg.storage._raw().pepper_history.map(r => r.id);
  assert.equal(ids.length, 40, `kept ${ids.length} of 40 in ${Date.now() - t0} ms`);
  assert.equal(new Set(ids).size, 40);
});

test("C4 control: the same race WITHOUT the queue loses records (proves the test can fail)", async () => {
  const { chrome } = makeChrome();
  const local = chrome.storage.local; await local.set({ h: [] });
  const naive = async (item) => { const cur = (await local.get("h")).h; await local.set({ h: [item, ...cur] }); };
  await Promise.all(Array.from({ length: 40 }, (_, i) => naive({ id: i })));
  assert.ok((await local.get("h")).h.length < 40);
});

test("C4 no stored record contains _done", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("claude.ai", { _done: true }) } }, bg.fromPage("claude.ai"));
  assert.ok(!JSON.stringify(bg.storage._raw().pepper_history).includes("_done"));
});

test("C4 update from v0.2: records kept, enhanced → assisted, onboarding opened with #update", async () => {
  const bg = loadBackground();
  bg.storage._seed({ pepper_settings: { enabled: true, provider: "none" },
    pepper_history: [{ id: 1, prompt: "p", enhanced: "p", site: "chatgpt.com", ts: new Date().toISOString(), rating: 5, _done: true }] });
  await bg.install({ reason: "update", previousVersion: "0.2.0" });
  const d = bg.storage._raw();
  assert.equal(d.pepper_history.length, 1);
  assert.equal(d.pepper_history[0].assisted, true);
  assert.equal(d.pepper_history[0].id, "1");
  assert.deepEqual(bg.created, ["chrome-extension://pepper-test-id/onboarding.html#update"]);
});

test("M7 learning recomputes in the writer after a rating, and ignores sites with learning off", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  const page = bg.fromPage("claude.ai");
  const ids = [];
  for (const [lens, rating] of [["role", 5], ["role", 5], ["auto", 2], ["auto", 3], ["clarify", 4]]) {
    const item = rec("claude.ai", { assisted: true, lens, projectType: "Research" });
    await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item } }, page);
    await bg.send({ type: "STORE", op: { op: "listPatch", key: "pepper_history", id: item.id, patch: { rating } } }, page);
    ids.push(item.id);
  }
  assert.equal(bg.storage._raw().pepper_learning.types.Research.lens, "role");
  // revoking consent removes that site's ratings from learning
  await bg.send({ type: "STORE", op: { op: "objPatch", key: "pepper_consent", patch: { claude: { learning: false } } } }, bg.fromExt);
  assert.equal(bg.storage._raw().pepper_learning.types.Research.lens, "auto");
  // reset
  await bg.send({ type: "STORE", op: { op: "objPatch", key: "pepper_consent", patch: { claude: { learning: true } } } }, bg.fromExt);
  await bg.send({ type: "LEARNING_RESET", projectType: "Research" }, bg.fromExt);
  const L = bg.storage._raw().pepper_learning.types.Research;
  assert.equal(L.lens, "auto"); assert.ok(L.resetAt);
  assert.equal(bg.storage._raw().pepper_history.length, 5, "history kept");
});

const inWorker = (bg, code) => require("vm").runInContext(code, bg.sandbox);
const ONDEVICE = (answer, seen) => ({
  availability: async () => "available",
  create: async (o) => ({ prompt: async (u) => { if (seen) seen.push({ system: o.initialPrompts[0].content, user: u }); return answer; }, destroy() {} })
});
const freeOK = (text) => async () => ({ ok: true, status: 200, json: async () => ({ model: "gpt-oss-20b", choices: [{ message: { content: text } }] }) });

test("N8 no API keys: the only host the worker calls is the free AI, with no key or auth header, and the key message is gone", async () => {
  const bg = await freshBg();
  bg.sandbox.__fetchImpl = freeOK("OK");
  const r = await bg.send({ type: "LLM", system: "s", user: "u", maxTokens: 10 }, bg.fromPage("chatgpt.com"));
  assert.equal(r.ok, true);
  assert.deepEqual(bg.fetchCalls.map(c => new URL(c.url).host), ["text.pollinations.ai"]);
  assert.deepEqual(Object.keys(bg.fetchCalls[0].init.headers).map(h => h.toLowerCase()), ["content-type"], "no x-api-key, authorization or x-goog-api-key header");
  assert.equal(await bg.send({ type: "SET_KEY", provider: "anthropic", apiKey: "sk-x-123456" }, bg.fromExt), "NO_RESPONSE", "there is no message that stores a key");
  assert.ok(!JSON.stringify(await bg.storage.get(null)).includes("sk-x-123456"));
  assert.deepEqual(bg.vault(), {});
});

test("M8 an AI is on out of the box: Automatic uses the free AI (private, never file text); 'none' makes no call; HTTP errors surface", async () => {
  const bg = await freshBg();
  assert.equal(bg.storage._raw().pepper_settings.provider, "auto", "Automatic by default, nothing to set up");
  bg.sandbox.__fetchImpl = freeOK("Better prompt");
  const user = 'Rough prompt\n<file name="resume.txt">\nSECRET RESUME TEXT\n</file>';
  const r = await bg.send({ type: "LLM", system: "s", user }, bg.fromExt);
  assert.deepEqual([r.ok, r.text, r.model], [true, "Better prompt", "the free AI"]);
  assert.match(bg.fetchCalls[0].url, /^https:\/\/text\.pollinations\.ai\/openai$/);
  const body = JSON.parse(bg.fetchCalls[0].init.body);
  assert.equal(body.private, true, "kept out of the service's public feed");
  assert.ok(!JSON.stringify(body).includes("SECRET RESUME TEXT"), "file text is never sent to the free AI");
  assert.match(body.messages[1].content, /<file name="resume.txt">\(file text isn't shared with the free AI\)<\/file>/);
  // its limit is one answer every 45 seconds: the next ask doesn't call it, and Pepper's own writer takes over
  bg.fetchCalls.length = 0;
  const again = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([again.ok, again.busy, bg.fetchCalls.length], [false, true, 0]);
  await bg.send({ type: "SET_PROVIDER", provider: "none" }, bg.fromExt);
  assert.equal((await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt)).error, "NO_AI");
  assert.equal(bg.fetchCalls.length, 0, "no AI chosen: no network call at all");
  await bg.send({ type: "SET_PROVIDER", provider: "chrome" }, bg.fromExt);
  assert.equal((await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt)).error, "NO_AI", "Chrome's AI only: no fallback to the free AI");
  assert.equal(bg.fetchCalls.length, 0);
  await bg.send({ type: "SET_PROVIDER", provider: "auto" }, bg.fromExt);
  inWorker(bg, "freeUntil = 0");
  bg.sandbox.__fetchImpl = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "bad request" } }) });
  const e = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([e.ok, e.error, e.status, e.via], [false, "bad request", 400, "free"]);
  // A refusal that isn't about load (on 2026-12-17 the service refused every request with 400): the free AI is
  // left alone for ten minutes instead of being asked again on every rewrite.
  bg.fetchCalls.length = 0;
  const later = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([later.ok, later.down, later.busy, bg.fetchCalls.length], [false, true, false, 0]);
  inWorker(bg, "freeDownUntil = Date.now() - 1");
  bg.sandbox.__fetchImpl = freeOK("Back again");
  const back = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([back.ok, back.text, bg.fetchCalls.length], [true, "Back again", 1], "after the pause it is tried again");
});

test("The free AI connector keeps EMPTY apart from ERROR: an empty answer is a retryable miss, a refusal carries the service's status and message", async () => {
  const bg = await freshBg();
  // EMPTY: HTTP 200 with no text in it. Not an answer, and not a refusal either: Pepper writes the prompt itself
  // and the free AI is asked again later.
  bg.sandbox.__fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "  " } }] }) });
  const empty = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([empty.ok, empty.error, empty.busy, !!empty.down, empty.via], [false, "The free AI sent back an empty answer.", true, false, "free"]);
  // ERROR: a refusal (on 2026-12-17, HTTP 400 "Invalid model or alias"). The service's own status and message come
  // back, and the free AI is marked down rather than asked again on every rewrite.
  inWorker(bg, "freeUntil = 0");
  bg.sandbox.__fetchImpl = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "Invalid model or alias" } }) });
  const refused = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([refused.ok, refused.error, refused.status, refused.down, refused.busy], [false, "Invalid model or alias", 400, true, false]);
  // A server error with no message is still an error, with its status, and is retryable.
  inWorker(bg, "freeDownUntil = 0; freeUntil = 0");
  bg.sandbox.__fetchImpl = async () => ({ ok: false, status: 502, json: async () => { throw new Error("not JSON"); } });
  const bad = await bg.send({ type: "LLM", system: "s", user: "u" }, bg.fromExt);
  assert.deepEqual([bad.ok, bad.error, bad.status, bad.busy, !!bad.down], [false, "HTTP 502", 502, true, false]);
});

test("Chrome's on-device AI comes first when this computer has it, and the free AI isn't called", async () => {
  const bg = await freshBg();
  const seen = [];
  bg.sandbox.LanguageModel = ONDEVICE("Local prompt", seen);
  const r = await bg.send({ type: "LLM", system: "sys", user: "my request" }, bg.fromExt);
  assert.deepEqual([r.ok, r.text, r.model, r.via], [true, "Local prompt", "Chrome's built-in AI", "chrome"]);
  assert.deepEqual(seen, [{ system: "sys", user: "my request" }]);
  assert.equal(bg.fetchCalls.length, 0, "nothing left the computer");
  assert.equal((await bg.send({ type: "AI_STATUS" }, bg.fromExt)).engine, "builtin");
});

test("Updating moves 'no AI' to Automatic once, moves an old keyed AI to Automatic, and leaves Chrome's AI alone", async () => {
  for (const [before, after] of [["none", "auto"], ["gemini", "auto"], ["anthropic", "auto"], ["openai", "auto"], ["chrome", "chrome"]]) {
    const bg = loadBackground();
    bg.storage._seed({ pepper_schema: 2, pepper_settings: { enabled: true, provider: before, hasKey: before !== "none", keyHint: "\u20261234", model: "m" }, pepper_profile: { answers: { name: "Maya", q3: "student", q1: ["ChatGPT"], q2: ["Writing"], focus: "morning" }, completed: true }, pepper_history: [] });
    await bg.install({ reason: "update", previousVersion: "0.6.0" });
    await bg.settle();
    const st = bg.storage._raw().pepper_settings;
    assert.equal(st.provider, after, before);
    for (const k of ["apiKey", "hasKey", "keyHint", "model"]) assert.ok(!(k in st), `${before}: ${k} is gone`);
  }
});

test("No key is ever kept: one left by an old version is deleted from storage and the vault, on update and on every start", async () => {
  const bg = loadBackground();
  bg.storage._seed({ pepper_schema: 2, pepper_settings: { enabled: true, provider: "gemini", apiKey: "AIza-old-key-1234" }, pepper_profile: { answers: { name: "Maya", q1: ["ChatGPT"], q2: ["Writing"], focus: "morning" }, completed: true }, pepper_history: [] });
  await bg.install({ reason: "update", previousVersion: "0.6.0" });
  await bg.settle();
  assert.ok(!JSON.stringify(await bg.storage.get(null)).includes("AIza-old-key"), "gone from chrome.storage");
  assert.equal(bg.vault().apiKey, undefined, "never moved into the vault");
  // a key an old version left in the vault itself is deleted the next time the browser starts
  await inWorker(bg, 'Vault.set("apiKey", "sk-left-in-vault-1234").then(() => Vault.set("keyProvider", "openai"))');
  assert.equal(bg.vault().apiKey, "sk-left-in-vault-1234");
  await Promise.all(bg.listeners.startup.map(f => f()));
  await bg.settle();
  assert.deepEqual([bg.vault().apiKey, bg.vault().keyProvider], [undefined, undefined]);
  // and a settings write can't add one
  await bg.send({ type: "STORE", op: { op: "objPatch", key: "pepper_settings", patch: { apiKey: "sk-smuggled", hasKey: true, provider: "openai" } } }, bg.fromExt);
  const st = (await bg.storage.get("pepper_settings")).pepper_settings;
  assert.ok(!JSON.stringify(st).includes("sk-smuggled"));
  assert.deepEqual([st.provider, "hasKey" in st], ["auto", false], "an unknown AI becomes Automatic");
  const src = require("fs").readFileSync(require("path").join(__dirname, "../../pepper-extension/dashboard.js"), "utf8");
  assert.match(src, /delete s\.pepper_settings;/, "settings aren't exported");
});

test("The privacy gate: text that looks like a key, password or card number, in either message, never goes to the free AI; Chrome's AI may still read it", async () => {
  const bg = await freshBg();
  bg.sandbox.__fetchImpl = freeOK("should not be used");
  const key = ["sk", "proj", "A1b2C3d4E5f6G7h8I9j0K1l2"].join("-"); // built at run time: no key-shaped string in the repo
  for (const [user, what] of [[`fix this: OPENAI=${key}`, "an API key or token"], ["my password is hunter22, make it a poem", "a password"], ["card 4111 1111 1111 1111 exp 12/29", "a card number"]]) {
    inWorker(bg, "freeUntil = 0");
    const r = await bg.send({ type: "LLM", system: "s", user }, bg.fromExt);
    assert.deepEqual([r.ok, r.error, r.secret, r.via], [false, "SECRET", what, "free"], user);
  }
  // the system message carries the preferences you typed (tone, style, what to avoid), so it is checked too
  inWorker(bg, "freeUntil = 0");
  const pref = await bg.send({ type: "LLM", system: "Avoid: my password is hunter22", user: "write a poem" }, bg.fromExt);
  assert.deepEqual([pref.ok, pref.error, pref.secret], [false, "SECRET", "a password"], "a secret in the system message");
  assert.equal(bg.fetchCalls.length, 0, "nothing was sent to the free AI");
  // a question about passwords is fine
  const ok = await bg.send({ type: "LLM", system: "s", user: "How do I make a strong password?" }, bg.fromExt);
  assert.equal(ok.ok, true); assert.equal(bg.fetchCalls.length, 1);
  // on-device AI may still read it: it never leaves the computer
  bg.sandbox.LanguageModel = ONDEVICE("Local answer");
  const local = await bg.send({ type: "LLM", system: "s", user: "my password is hunter22" }, bg.fromExt);
  assert.deepEqual([local.ok, local.via], [true, "chrome"]);
});

test("localOnly (finding facts in the history) never reaches the free AI", async () => {
  const bg = await freshBg();
  bg.sandbox.__fetchImpl = freeOK("facts");
  const r = await bg.send({ type: "LLM", system: "s", user: "history", localOnly: true }, bg.fromExt);
  assert.deepEqual([r.ok, r.error, bg.fetchCalls.length], [false, "NO_AI", 0]);
  bg.sandbox.LanguageModel = ONDEVICE("- likes curry");
  const l = await bg.send({ type: "LLM", system: "s", user: "history", localOnly: true }, bg.fromExt);
  assert.deepEqual([l.ok, l.text, bg.fetchCalls.length], [true, "- likes curry", 0]);
});

test("WIPE from an extension page clears everything and restores safe defaults", async () => {
  const bg = await freshBg({ claude: { learning: true } });
  await bg.send({ type: "STORE", op: { op: "listAdd", key: "pepper_history", item: rec("claude.ai") } }, bg.fromPage("claude.ai"));
  await bg.send({ type: "WIPE" }, bg.fromExt);
  const d = bg.storage._raw();
  assert.deepEqual(d.pepper_history, []); assert.deepEqual(d.pepper_consent, C.defaultConsent());
  assert.equal(d.pepper_settings.provider, "auto"); assert.ok(!("hasKey" in d.pepper_settings));
});
