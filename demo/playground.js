/* Pepper Playground (v0.7). Every reading, rewrite and check on this page comes from PepperCore
   (pepper-extension/lib/core.js), the same code the extension runs. This file holds only the examples
   and the page's UI. No AI is called and nothing leaves the page. */
(function () {
  "use strict";
  const C = window.PepperCore;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ctx = C.buildContext({}); // no profile: Pepper writes from what you want, not who you are

  const EXAMPLES = [
    { raw: "chiken curry recipe spicy", target: "chat", k: "Spelling" },
    { raw: "write a cover letter for the stripe new grad swe role", target: "chat", k: "Asks you" },
    { raw: "how do i center a div", target: "chat", k: "Question" },
    { raw: "write a speech for my sister's wedding", target: "chat", k: "Asks you" },
    { raw: "plan a 3 day trip to tokyo on a budget", target: "chat", k: "Assumes" },
    { raw: "chiken curry recipie", target: "search", k: "Search" },
    { raw: "best laptop for college", target: "search", k: "Search" }
  ];
  const KIND = { task: "A task", question: "A question", "follow-up": "A follow-up", search: "A search" };
  let target = "chat";

  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1800);
  }

  function setTarget(t) {
    target = t;
    for (const b of $("target").querySelectorAll("button")) b.setAttribute("aria-checked", String(b.dataset.t === t));
    render();
  }

  function render() {
    const raw = $("raw").value.trim();
    if (!raw) {
      $("out").textContent = "Type something on the left."; $("understood").textContent = ""; $("reading").innerHTML = ""; $("why").innerHTML = "";
      $("wc").textContent = "0"; $("kind").textContent = ""; return;
    }
    const o = C.improveLocally(raw, ctx, { lens: "auto", target, unclear: "guess" });
    if (o.empty) {
      $("out").textContent = "Type a request in words: there's nothing to improve yet."; $("understood").textContent = ""; $("reading").innerHTML = ""; $("why").innerHTML = "";
      $("wc").textContent = "0"; $("kind").textContent = ""; return;
    }
    const r = o.reading;
    $("out").textContent = o.prompt;
    $("understood").textContent = o.understood || "";
    $("wc").textContent = String(C.words(o.prompt));
    $("kind").textContent = (KIND[r.kind] || r.kind) + (r.domain && r.domain !== "general" ? " · " + r.domain : "");
    const asks = r.missing.filter(x => x.need).map(x => x.text), guesses = r.missing.filter(x => !x.need).map(x => x.text);
    const rows = [
      ["Kind", KIND[r.kind] || r.kind],
      ["Topic", r.domain === "general" ? "general (no topic it knows)" : r.domain],
      r.expert && ["Best answered by", r.expert],
      r.fixes.length && ["Spelling fixed", r.fixes.join(", ")],
      asks.length && ["Only you have", asks.join("; ") + " (the AI is told to ask you)"],
      guesses.length && ["Small gaps", guesses.join("; ") + " (the AI may assume, and says so)"]
    ].filter(Boolean);
    $("reading").innerHTML = rows.map(([k, v]) => `<span class="ln"><b>${esc(k)}:</b> ${esc(v)}</span>`).join("");
    $("why").innerHTML = (o.why || []).map(w => `<span class="ln">· ${esc(w)}</span>`).join("") || '<span class="ln">Nothing needed changing.</span>';
  }

  function renderClaims() {
    const raw = $("cRaw").value, ai = $("cAi").value;
    const d = C.dropInvented(ai, raw);
    const v = $("cVerdict");
    if (!d.claims.length) {
      v.className = "verdict sp"; v.innerHTML = "<i>✓</i> No claim about you that you didn't make.";
      $("cOut").textContent = ai;
    } else if (d.prompt) {
      v.className = "verdict sp warn"; v.innerHTML = `<i>!</i> Taken out, shown as an assumption: ${d.claims.map(esc).join(" · ")}`;
      $("cOut").textContent = d.prompt;
    } else {
      v.className = "verdict sp warn"; v.innerHTML = "<i>!</i> Taking the claim out would lose part of your request, so Pepper uses its own draft instead.";
      $("cOut").textContent = C.improveLocally(raw, ctx, { lens: "auto", target: "chat", unclear: "guess" }).prompt;
    }
  }

  // Example secrets are put together here, so this file holds no key-shaped string.
  const SECRETS = [
    ["A password", "my password is " + ["hunter", "2", "hunter"].join("") + ", can you check if it's strong"],
    ["A card number", "charge it to " + ["4111", "1111", "1111", "1111"].join(" ")],
    ["An API key", "why does my key " + ["sk", "-", "proj", "-"].join("") + "Q".repeat(28) + " fail"],
    ["Ordinary text", "plan a 3 day trip to tokyo on a budget"]
  ];
  function renderSecret() {
    const what = C.secretIn($("sIn").value), v = $("sVerdict");
    if (what) { v.className = "verdict sp warn"; v.innerHTML = `<i>!</i> Looks like ${esc(what)}. Pepper sends nothing to the free AI and writes the prompt itself.`; }
    else { v.className = "verdict sp"; v.innerHTML = "<i>✓</i> Nothing that looks like a secret. This could go to the free AI."; }
  }

  // Wire up.
  $("sugs").innerHTML = EXAMPLES.map((e, i) => `<button class="sug" type="button" data-i="${i}"><span class="k">${esc(e.k)}</span><span>${esc(e.raw)}</span></button>`).join("");
  $("sugs").addEventListener("click", (ev) => {
    const b = ev.target.closest(".sug"); if (!b) return;
    const e = EXAMPLES[+b.dataset.i]; $("raw").value = e.raw; setTarget(e.target);
  });
  $("target").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) setTarget(b.dataset.t); });
  $("raw").addEventListener("input", render);
  $("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("out").textContent); toast("Copied"); } catch { toast("Couldn't copy: select the text instead"); }
  });

  $("cRaw").value = "write a cover letter for the stripe new grad swe role";
  $("cAi").value = "I'm a graduate student in software. Write a cover letter for Stripe's new grad software engineering role. Open with why Stripe, then match two of my strongest experiences to the job's requirements. Keep it under 350 words.";
  $("cRaw").addEventListener("input", renderClaims);
  $("cAi").addEventListener("input", renderClaims);

  $("sEx").innerHTML = SECRETS.map(([k], i) => `<button class="chip" type="button" data-i="${i}">${esc(k)}</button>`).join("");
  $("sEx").addEventListener("click", (ev) => { const b = ev.target.closest(".chip"); if (b) { $("sIn").value = SECRETS[+b.dataset.i][1]; renderSecret(); } });
  $("sIn").value = SECRETS[0][1];
  $("sIn").addEventListener("input", renderSecret);

  $("raw").value = EXAMPLES[0].raw;
  render(); renderClaims(); renderSecret();
})();
