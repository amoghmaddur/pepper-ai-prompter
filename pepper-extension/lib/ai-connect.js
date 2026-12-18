/* Pepper · choosing an AI on the setup and dashboard pages. No API keys: Chrome's on-device AI,
   the free AI (Automatic), or none. */
(function (root) {
  "use strict";
  const A = root.PepperAssist, L = root.PepperLocalAI;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function fillSelect(sel, current) {
    sel.innerHTML = A.PROVIDERS.map(p => `<option value="${p.id}">${esc(p.label)}</option>`).join("");
    sel.value = A.PROVIDERS.some(p => p.id === current) ? current : "auto";
  }
  /** The choice to start on: what's saved, else Automatic. */
  async function suggested(current) {
    return A.PROVIDERS.some(p => p.id === current) ? current : "auto";
  }
  /** Saves the choice and tests it. For Chrome's AI this starts the one-time download, so call it from a click. */
  async function connect(provider, say) {
    if (provider === "chrome") {
      say("", "Getting Chrome's built-in AI ready…");
      const r = await L.enable(f => say("", `Downloading Chrome's on-device AI… ${Math.round(f * 100)}%`));
      if (!r.ok) {
        say("bad", r.status === "unavailable" ? "This browser doesn't have Chrome's built-in AI (it needs a recent Chrome on a capable computer). Automatic still works: it uses the free AI." : "Chrome couldn't start its AI: " + (r.error || r.status));
        return false;
      }
    }
    await chrome.runtime.sendMessage({ type: "SET_PROVIDER", provider });
    if (provider === "none") { say("", "No AI for now. Connect one any time in Pepper's settings."); return true; }
    say("", "Testing…");
    const t = await chrome.runtime.sendMessage({ type: "LLM", system: "Reply with the single word OK.", user: "ping", maxTokens: 16 });
    if (t && t.ok) { say("ok", `Connected to ${t.model}.`); return true; }
    say("bad", t && t.error === "NO_AI" ? "Saved, but no AI answered on this computer yet." : "Saved, but the AI returned: " + ((t && t.error) || "no reply"));
    return false;
  }
  root.PepperAIConnect = { fillSelect, suggested, connect };
})(typeof globalThis !== "undefined" ? globalThis : this);
