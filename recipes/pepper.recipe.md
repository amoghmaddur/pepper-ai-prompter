# Pepper: instructions for an AI agent working on this repository

Contract version 1, 2026-12-17. This file and its human card, [pepper.card.md](pepper.card.md), describe the same contract and change in the same commit. `npm run doctor` fails if they don't.

## Executive summary

Pepper is a Chrome extension (`pepper-extension/`). It rewrites what a person types to an AI chat, or into a site's search box, into a clearer request. It never adds facts about the person and never presses send. This repository also holds the harness that measures Pepper (`scripts/`, `data/eval/`, `reports/`).

When you are asked to change Pepper, your job is to keep every measured claim true:
- run the ethics gate, the tests and the evaluation, in that order;
- log every run;
- never write a number that no script produced.

You never certify your own work. A person reviews it and signs `ATTESTATION.md`.

## Required reads

Read these before changing anything:

1. `README.md`: what Pepper is, how to run it, how it was validated, and why it was built this way.
2. `pepper-extension/lib/core.js`: the prompt engine. It contains `readInput`, `improveLocally`, `buildSystemPrompt`, `buildUserMessage` and `parseReply`, plus the two gates, `secretIn` and `inventedClaims`/`dropInvented`.
3. `pepper-extension/background.js`: the only module with network access. `callLLM` chooses between Chrome's on-device AI, the free AI and no AI.
4. `data/eval/cases.json` and `data/eval/heldout.json`: the known-answer cases and how they are labelled.
5. `ATTESTATION.md`: the boundary table, which says what kind of thing each number is.
6. The last ten entries of `RUN_LOG.md`: what ran before you, and what happened.

## Phase gates

Do not start a phase until the one before it has passed.

| Phase | Command | Passes when | If it fails |
|---|---|---|---|
| 0. Ethics gate | `npm run doctor -- --pre` | Every privacy and honesty check passes. | Stop and fix the FAIL lines. Nothing else may run; `scripts/eval.js` refuses on its own. |
| 1. Unit tests | `npm test` | All tests pass. | Stop. Fix the code. If the test itself is wrong, explain why in `FRICTIONAL.md` before you change it. |
| 2. Evaluation | `npm run eval` | The gate passes and the plausibility audit passes. | Treat every number as wrong until you find the cause. Copy nothing into documents. |
| 3. Report check | `npm run doctor` | The report and the README results match a fresh recompute. | Run `npm run eval` again. Never edit a number by hand. |
| 4. Browser tests, when the UI changed | `npm run test:browser` | All tests pass in a real Chromium. | Stop and fix. Never loosen a wait or an assertion to make a test pass. |
| 5. Live recording, optional, needs the internet | `npm run record` | The recording finishes with three answers per case. | Keep the previous recording. Write the failure and its error into `FRICTIONAL.md`. |

## Primary stored tools

- `scripts/lib/gate.js` is the ethics gate.
  - Privacy: credentials in tracked files and in all of git history, personal email addresses, private file types, `.gitignore` and `git status`.
  - Honesty: version consistency, placeholders, this file and its card being a matched pair, every named command existing, every report having been written by a script, the README results block and the case labels.
- `scripts/eval.js` computes every number from the records and runs the plausibility audit. It writes `reports/eval-latest.json`, `reports/eval-latest.md`, `output/eval-<time>.json`, the README results block and a `RUN_LOG.md` entry.
- `scripts/doctor.js` runs the gate, then recomputes the latest report and compares it.
- `scripts/record-live.js` records real answers from the free AI into `data/recorded/`.
- `scripts/lib/metrics.js` holds the metric functions. Hand-worked answers in `scripts/test/metrics.test.js` check them.
- `pepper-tests/` holds the extension's tests: unit tests (`node --test`) and browser tests (Playwright).

## Workflow

1. Read the required reads and the last `RUN_LOG.md` entries.
2. Run phases 0 and 1. If either fails, stop and report.
3. Make the change, and keep it small. If it changes what Pepper writes or sends, first add a known-answer case to `data/eval/cases.json`. Never change `data/eval/heldout.json` to fit a fix.
4. Run phases 1 to 3, and phase 4 if the UI changed.
5. Add a dated entry to `FRICTIONAL.md` with five things:
   - what was tried;
   - what happened;
   - what was decided;
   - what the person did;
   - what you did.
6. If the change touches the contract (files, commands, outputs or checks), update this file and the card in the same commit.
7. Hand off with:
   - the commands you ran and their results;
   - what is still unverified.

   Never call something verified when no check covers it.

## Output contract

Pepper writes, for a chat:
- the rewritten prompt, which Pepper never sends: the person presses send;
- one line on what it understood;
- up to three lines on why it changed what it did;
- assumptions the person can add or drop.

For a search box, Pepper writes one short line.

What Pepper never does:
- It never adds who the person is (job, studies, employer, location, age) unless they typed it. If the AI writes a claim like that, `dropInvented` takes it out and shows it as an assumption.
- It never sends text that looks like a credential, password, ID number or card number to the free AI (`secretIn`).
- It never sends file text to the free AI.

The harness writes:
- `reports/eval-latest.json`: every number, plus the sha256 of every input;
- `reports/eval-latest.md`: the same, readable;
- `output/eval-<time>.json`: a copy, gitignored;
- the README results block;
- one `RUN_LOG.md` entry per run.

Any number in any document comes from `reports/eval-latest.json`, or is labelled your-input, model-inference or missing.

## Verification checks

- `npm test` runs the extension's unit tests and the harness's own tests.
- `npm run doctor` runs the privacy and honesty checks, then the report recompute.
- The plausibility audit inside `npm run eval` checks:
  - every rate is between 0 and 1;
  - the case counts match the files;
  - negative control: with no profile, zero identity matches;
  - positive control: v0.5.2 is caught sending the profile;
  - all credential shapes were tried;
  - the recording is complete.
- `npm run test:browser` runs end-to-end tests in a real Chromium, with the extension loaded and mock AI sites.
- The Frictional audit runs in `.github/workflows/frictional.yml`: a clean Linux machine installs and tests the project from the README.

## Logging rules

- Every `npm run eval` and `npm run doctor` appends to `RUN_LOG.md`, refused runs included. Never edit or delete an entry.
- `FRICTIONAL.md` gets one dated entry per working session. Mark reconstructed entries "(retrospective)".
- `PREDICTIONS.md`: append the after-run fields. Never edit the before-run fields.
- Never log credentials, private data or conversation transcripts.

## Stop conditions

Stop and ask the person when:

- the ethics gate fails and the fix would rewrite history, force-push or delete their files;
- a test fails and the only fix would weaken the test;
- a number would have to be written with no script behind it;
- a change would send who the person is, file text or anything credential-shaped to an AI;
- a step needs an API key, a paid service or publishing (pushing, opening a pull request, releasing);
- the attestation needs signing. Only a person signs it.
