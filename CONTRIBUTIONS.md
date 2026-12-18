# Contributions

Who did what on Pepper, in the course template's seven fields. In short, the idea, the direction, the verification and the oversight are mine, and Claude Code was the tool I directed. Every commit names the model in a Co-Authored-By trailer.

Starting sources and licences: Pepper started from my own idea, with no starter code or template (commit `740d61e`, 2026-10-07). The project is MIT-licensed (LICENSE). Third-party pieces:
- Playwright (Apache-2.0) is a development dependency of the browser tests only (pepper-tests/package.json). It never ships in the extension.
- Pollinations (text.pollinations.ai) is a free AI service with no key. The extension may call it at run time, and nothing of it is bundled.
- Chrome's built-in on-device model (the LanguageModel API) is used when the browser provides it.
- The course's Frictional audit (github.com/nikbearbrown/frictional) is run by a GitHub workflow as a checker. It is not part of the repository.
- The playground page loads Source Sans 3, Source Serif 4 and JetBrains Mono from Google Fonts (SIL Open Font License).
- The hunspell en_US dictionary from SCOWL (copyright Kevin Atkinson, permissive licence) was used by scripts/realwords.js to build the list of real words the spelling fixer leaves alone. The dictionary is not in the repository; the list in core.js names its source.

What I personally attempted or built:
- The idea: a tool that turns my own vague prompts into clear ones, in place, with as few clicks as possible.
- The requirements, version by version, from using Pepper myself:
  - an AI working on every prompt;
  - fewer clicks, and no setup question about how deep and long Pepper should go, which came too early;
  - my job and degree kept out of prompts that had nothing to do with them;
  - no API keys at all.
- The direction of every working session with Claude Code: what to build, what to test, and what counted as done.
- The confidence for each prediction, given before any harness existed.
- The bar for the evaluation: verify, verify again, and fabricate nothing.
- The oversight. I stayed skeptical of what the tool reported, checked results before accepting them, and decided what shipped and what was cut.
- The signature on ATTESTATION.md.

What Claude contributed, and the model identifier: Claude Code, running Claude Opus 5.5 (model id claude-opus-5-5), used as a directed tool across every version. Under my direction it:
- drafted the extension's code and its unit and browser tests;
- drafted the harness (scripts/), the case files (data/eval/), the AI instructions file and the card (recipes/), first drafts of these documents, the case study and the pull request's description;
- proposed the four prediction questions and their thresholds (including the 85% bar), which I gave confidences to;
- ran the tests, the evaluation, the break attempts and the audit, and reported what failed, including its own mistakes:
  - two misses in its first claim check;
  - a browser-test wait that could never fail;
  - a plausibility check that failed on text values, and two that could never fail;
  - a working copy of RUN_LOG.md it reverted by mistake and restored from a copy, losing one passing gate entry;
  - an `eval.js --print` option that computed the numbers with no gate and no log, used for the first computation before the held-out set existed;
  - a spelling fixer that turned real words into others ("print" into "point");
  - a held-out regression (h04) it described as "still" missed, and a claim that the recorder had saved the outage record when a one-off command had assembled it;
- at my request to verify everything twice, ran an independent review: a separate, read-only agent that checked the repository against the course rubric without seeing its conclusions. That review found the last three mistakes above and the overclaims corrected after it;
- proposed the safeguards that meet the bar above: the held-out set, the ethics gate, the doctor, and the handling of the free AI's outage.

What was accepted, changed, or rejected:

My own calls, from my use of Pepper and my instructions:
- Every prompt gets worked on, in place, in one click (0.5).
- The setup question about depth and length came out.
- Who I am stays out of prompts (0.6), after I saw my degree and "software engineer" in prompts about other things.
- No API keys anywhere (0.7). The keyed OpenAI, Anthropic and Gemini settings were removed, and keys that older versions stored are deleted.
- Nothing is fabricated: no live result was recorded or estimated while the free AI refused requests, so the fourth prediction stays "not tested".

Proposed by Claude Code and kept in this version:
- The keyless chain: Chrome's on-device AI, then the free Pollinations service, then Pepper's own writer. It departs from the course's `claude -p` or Ollama route, because a browser extension can't run a command-line program and Ollama couldn't be tested on my machine. The README's decisions section says so.
- The check that takes made-up claims about the user out of an AI's rewrite (0.7).
- The held-out set, with fixes chosen only from the main cases. The reader's held-out misses (lasagna, sourdough, MacBook) stay unfixed so that number stays honest.
- The ethics gate before every evaluation, the doctor after it, and the percentage check that ties every figure in the docs to a script-written report.
- The break-attempt misses recorded as limits, not fixed on the same day they were found.
- The doctor's check that the reader's regression tests fail on the engine before their fixes (scripts/against.js), and the unit test that keeps the free AI connector's empty answers apart from its refusals.
- After the review: the real-words list built from a dictionary (scripts/realwords.js), refusing a blank request, the privacy check reading the system message too, the same before-and-after check for the new tests, and removing `--print`.

Turned down along the way:
- Telling the AI "use only the profile facts that matter" as the safeguard. 0.5.2 showed it doesn't hold.
- A server of my own for the AI calls, which would put people's prompts on a machine I control.
- Auto-send. A rewrite can misread you, so you see it before it goes.

Other people: No other person contributed code or documents. The Frictional audit, the course's own tool, was used as a checker.

What I can explain, and what remains unclear: I can explain how Pepper reads a request before writing, why nothing about who you are is sent, what each check catches and misses, and where every number in the README comes from and how to reproduce it. Still unclear:
- whether a small on-device model would read topics better than the keyword reader;
- whether the free AI's refusals are temporary;
- how Pepper holds up on the real AI sites after their next redesign;
- whether clearer prompts get real people better answers, which nothing here measures.

Evidence links and commit references: commit `740d61e` (v0.3), commit `da1a93a` (v0.4), commit `88870a9` (v0.5), commit `dcbb7e2` (v0.5.2), commit `e6f1701` (v0.6), commit `44a3e0c` (predictions), commit `903d7ef` (v0.7.0), commit `8d0a524` (harness and held-out set), commit `3f19cd7` (first run), commit `99eb811` (reader fixes), commit `e766831` (second run), commit `f7716af` (fixes from the review), commit `e280449` (third run). The process is in FRICTIONAL.md, the checks in VERIFICATION.md and HONEST_RUN.md, and every run in RUN_LOG.md.
