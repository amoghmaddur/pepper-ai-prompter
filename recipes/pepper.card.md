# Pepper: card for a person running or reviewing it

Contract version 1, 2026-12-17. This card and the AI instructions file, [pepper.recipe.md](pepper.recipe.md), describe the same contract and change in the same commit.

## Purpose

Pepper is a Chrome extension. It turns a rough message to an AI chat (ChatGPT, Claude, Gemini, Perplexity, Copilot), or a rough search, into a clear one. It works out what you meant, adds what the AI needs to answer it well, and puts the result back in the box. You still press send.

This repository holds the extension and the harness that checks the claims I make about it.

## What it can and can't verify

What the harness can check, offline, from records in this repository:
- whether Pepper reads the topic and the kind of request correctly on labelled cases, including held-out cases that no fix was tuned on;
- whether it asks you only for things only you have;
- whether chosen words survive the rewrite (66 hand-picked terms, so it can miss a word changed elsewhere: it missed the spelling fixer turning "print" into "point", which an independent review found);
- whether who-you-are details reach the rewrite or the AI request, compared with v0.5.2 and v0.6.0;
- whether the privacy check catches credential shapes, and how often it false-alarms;
- whether the made-up-claim check catches claims you never typed, and how often it false-alarms;
- the live numbers, recomputed from a saved recording.

What it can't check:
- **Whether a rewrite gets you a better answer.** That needs people rating real answers. The repository has no such data, and no number here claims it.
- **What any real user typed.** The cases were written for this harness, so the accuracy numbers describe these cases, not real traffic.
- **Whether the free AI behaves the same tomorrow.** It is a third-party service. Its only anonymous model was refusing every request on 2026-12-17 (see Failure modes).
- **Chrome's on-device AI.** It isn't reachable from Node, so its answers are not in the recording.
- **Claims that don't match the made-up-claim check's sentence shapes,** such as "my 5 years of experience" or "for me, a graduate student". `npm run break` shows both getting through.
- **Secrets written in shapes the privacy check doesn't know,** such as a key with spaces in it or a password with no digit. `npm run break` shows three such misses.

## Dependencies

- Node.js 22 or newer. The harness and the unit tests need nothing else: no install, no model, no key, no internet.
- Git, for the history scan in the ethics gate.
- The browser tests only: `npm install --prefix pepper-tests`, then Chromium (Playwright's, or set `PEPPER_CHROME` to a Chromium binary).
- The live recording only: internet access to `text.pollinations.ai`. It needs no key.

## Commands

Run every command from the repository root.

```
npm run doctor -- --pre   # the ethics gate alone: privacy and honesty. Nothing should run if this fails.
npm test                  # the extension's unit tests and the harness's own tests. Offline.
npm run eval              # gate, then every number, then the plausibility audit; writes reports/ and the README results only if
                          # the audit passes, and a RUN_LOG.md entry either way. Offline.
npm run doctor            # gate, then recomputes the latest report, checks its plausibility audit passed and the README matches it,
                          # then checks both sets of regression tests (the reader's; spelling and blank input) fail on the engine
                          # before their fixes and pass on this one. Logs to RUN_LOG.md, noting uncommitted changes.
npm run break             # deliberate break attempts on the checks and the reader; prints what happened, changes nothing.
node scripts/against.js 8d0a524 pepper-tests/unit/reader.test.js
                          # one test file against the engine as it was at an earlier commit (here, before the reader fixes):
                          # all seven tests fail there. Changes no file.
node scripts/against.js ac66e44 pepper-tests/unit/realwords.test.js
                          # the same for the spelling and blank-input fixes: all seven tests fail on the engine before them.
npm run verify            # the gate, the unit tests, the evaluation and the doctor, in order, stopping at the first failure.
                          # It doesn't run break, against.js, the browser tests or the recording.
node scripts/realwords.js <en_US.dic> <en_US.aff>
                          # rebuilds the list of real words the spelling fixer leaves alone, from the hunspell en_US
                          # dictionary (SCOWL; MiKTeX and LibreOffice install one). Rewrites that list in core.js.
npm run test:browser      # end-to-end tests in a real Chromium with the extension loaded. Needs the Playwright install.
npm run record            # real answers from the free AI, saved to data/recorded/. Needs the internet; about 25 minutes.
npm run record -- --show c01
                          # offline: exactly what each set of instructions sends to the AI for case c01. Sends nothing.
```

## What it produces

- `reports/eval-latest.md`: the readable report. It has the gate output, the plausibility audit, every result, and every case Pepper got wrong.
- `reports/eval-latest.json`: the same numbers, plus the sha256 of each input file. `npm run doctor` uses these to spot a stale or edited report.
- `output/eval-<time>.json`: a copy per run. It is gitignored.
- `README.md`: the results block, rewritten by `npm run eval` and checked by `npm run doctor`.
- `RUN_LOG.md`: one entry per run, appended, never edited.
- `data/recorded/live-<date>.json`: everything sent to and received from the free AI, written by `npm run record`. A run where no answer came back is saved as `failed-<date>.json` instead.
- `data/recorded/outage-2026-12-18.json`: the refusals from 2026-12-17. It is not written by a script in this repository: a one-off command combined a failed recording with two probe runs (see `ATTESTATION.md`).

## Failure modes

1. **Drift.** The code changes but the report doesn't. Each report stores the sha256 of `core.js`, both baselines, the case files and the recording. When any of them changes, `npm run doctor` fails until `npm run eval` runs again. The README results block is checked the same way. Tests can drift too: a test loosened until it passes on broken code tests nothing, so `npm run doctor` checks that both sets of regression tests still fail on the engine before their fixes. The check is per test, not per assertion. The real-words list can drift from the engine's word lists; rerun `scripts/realwords.js` when they change.
2. **Contract violation.** Pepper changes a word you typed into a different word: before the fix, "how do i print a list" became "How do I point a list". The real-words list now stops that for every word in the dictionary, and `realwords.test.js` covers it. Or a rewrite says something about you that you never typed. For example, "I'm a graduate student" in a cover-letter prompt. Pepper never sends your profile to the AI. Even so, an AI can make a claim like that up. The made-up-claim check takes such sentences out and shows them as assumptions. It only knows certain sentence shapes. The harness measures what it catches and what it misses, with known-answer cases of both kinds.
3. **The free AI goes away or changes.** The free AI is a third-party service, and it can change or stop without notice. On 2026-12-17, its only anonymous model refused every request, whatever model name was sent. Pepper falls back to its own writer and says so ("The free AI didn't answer, so I wrote it myself"); the browser tests check that path. The live recording can't be made while the service refuses.
4. **Label error and shared assumptions.** The case labels and the reader were both drafted with the same tool, Claude Code, under my direction. A blind spot in how it reads requests could show up in both, and the accuracy would look better than it is. Arguable cases are marked, and the report also gives the accuracy with them left out. The held-out set was written before any fix, and the v0.5.2 reader is scored on the same cases. A second person labelling the cases independently would catch more than this does; agreement between labellers is not measured.
5. **Tuning to the test.** Fixing the reader on the same cases that measure it inflates the number. Fixes are made only for errors seen in `cases.json`. `heldout.json` is never used to choose a fix; it shows whether a fix carries over.
6. **Privacy false alarm or miss.** The privacy check can stop an ordinary request (false alarm) or let a real secret through (miss). Both rates are measured on known cases. A miss on a shape the check doesn't know about is possible and is not measured.
