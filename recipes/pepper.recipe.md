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
| 2. Evaluation | `npm run eval` | The gate passes and the plausibility audit passes. | Treat every number as wrong until you find the cause. A failed audit publishes nothing: `reports/` and the README keep the last good run, and `RUN_LOG.md` records the failure. Copy nothing into documents. |
| 3. Report check | `npm run doctor` | The report and the README results match a fresh recompute, the report's plausibility audit passed, and every regression test (the reader's, and the spelling and blank-input ones) fails on the engine before its fix and passes on this one. | Run `npm run eval` again. Never edit a number by hand. If the regression check fails, find out whether a test was weakened or the engine regressed, and fix that. Never loosen a test to make it pass. |
| 4. Browser tests, when the UI changed | `npm run test:browser` | All tests pass in a real Chromium. | Stop and fix. Never loosen a wait or an assertion to make a test pass. |
| 5. Live recording, optional, needs the internet | `npm run record` | The recording finishes with an answer for each of the three sets of instructions, for every case. (The plausibility audit checks only that it is marked finished and that its calls come in threes; read the file to see each case.) | Keep the previous recording. Write the failure and its error into `FRICTIONAL.md`. |

## Primary stored tools

- `scripts/lib/gate.js` is the ethics gate.
  - Privacy: credentials in tracked files and in all of git history, personal email addresses, private file types, `.gitignore` and `git status`.
  - Honesty: version consistency, placeholders, this file and its card being a matched pair, every named command existing, every report having been written by a script, the README results block, the case labels, and every percentage in the docs tracing to a script-written report or `RUN_LOG.md` (a confidence or a bar must say so on its line).
- `scripts/eval.js` computes every number from the records and runs the plausibility audit. It writes `reports/eval-latest.json`, `reports/eval-latest.md`, `output/eval-<time>.json`, the README results block and a `RUN_LOG.md` entry. It has no mode that computes without the gate or without logging.
- `scripts/doctor.js` runs the gate, then recomputes the latest report, compares it and checks that its plausibility audit passed. Last, it runs two sets of regression tests on the engine before their fixes, where every test must fail, and on the current engine, where every test must pass: the reader's (`pepper-tests/unit/reader.test.js`, before commit `8d0a524`'s engine was fixed) and the spelling and blank-input ones (`pepper-tests/unit/realwords.test.js`, against commit `ac66e44`). Its `RUN_LOG.md` entry says when files other than the log had uncommitted changes.
- `scripts/realwords.js <en_US.dic> <en_US.aff>` rebuilds the list of real English words the spelling fixer leaves alone, from the hunspell en_US dictionary (SCOWL). Rerun it whenever you change the engine's word lists.
- `scripts/against.js` runs one test file against the prompt engine as it was at an earlier commit. It changes no file. Use it to show that a new regression test fails on the code before your fix.
- `scripts/break.js` runs the deliberate break attempts and prints what happened. It changes nothing and is never used to choose a fix.
- `scripts/record-live.js` records real answers from the free AI into `data/recorded/`: every request and every reply. With `--show <case>` it prints exactly what each set of instructions sends for one case, offline.
- `scripts/lib/metrics.js` holds the metric functions. Hand-worked answers in `scripts/test/metrics.test.js` check them.
- `pepper-tests/` holds the extension's tests: unit tests (`node --test`) and browser tests (Playwright).

## Workflow

1. Read the required reads and the last `RUN_LOG.md` entries.
2. Run phases 0 and 1. If either fails, stop and report.
3. Make the change, and keep it small. If it changes what Pepper writes or sends, first add a known-answer case to `data/eval/cases.json`. Never change `data/eval/heldout.json` to fit a fix. When you fix a bug, add a regression test, and show that it fails on the code before the fix with `node scripts/against.js <commit-before-the-fix> <test-file>`.
4. Run phases 1 to 3, and phase 4 if the UI changed.
5. Add a dated entry to `FRICTIONAL.md` in the form under Log template. It has a title, the date and six fields:
   - what was tried and expected;
   - what happened;
   - what was done next;
   - who contributed what (the person's decisions are theirs; say what you did);
   - what is understood now and what is still open;
   - the evidence, the commit and the next step.
6. If the change touches the contract (files, commands, outputs or checks), update this file and the card in the same commit.
7. Hand off with:
   - the commands you ran and their results;
   - what is still unverified.

   Never call something verified when no check covers it.

### Commands, verbatim

Run these from the repository root, exactly as written, in this order. Stop at the first one that fails.

```
npm run doctor -- --pre
npm test
npm run eval
npm run doctor
npm run break
```

Only when the UI changed:

```
cd pepper-tests
npm install
npx playwright install chromium
cd ..
npm run test:browser
```

## Output contract

Pepper writes, for a chat:
- the rewritten prompt, which Pepper never sends: the person presses send;
- one line on what it understood;
- up to three lines on why it changed what it did;
- assumptions the person can add or drop.

For a search box, Pepper writes one short line.

What Pepper does and doesn't do:
- Pepper's own writer never adds who the person is (job, studies, employer, location, age), and no profile goes into an AI request. If an AI writes a claim like that in a sentence shape `dropInvented` knows, it is taken out and shown as an assumption. Other shapes get through: `npm run break` shows two.
- Text that `secretIn` recognises as a credential, password, ID number or card number, in either message, is not sent to the free AI. Shapes it doesn't know get through: `npm run break` shows three.
- File text is never sent to the free AI. File names are.
- A blank request, or one with no letters or digits, is refused.
- The spelling fixer leaves real English words alone (the dictionary list from `scripts/realwords.js`). A real word missing from that dictionary can still be changed.

The harness writes:
- `reports/eval-latest.json`: every number, plus the sha256 of every input;
- `reports/eval-latest.md`: the same, readable;
- `output/eval-<time>.json`: a copy, gitignored;
- the README results block;
- one `RUN_LOG.md` entry per run.

Any number in any document has one of the kinds in `ATTESTATION.md`'s boundary table: script-output (from `reports/eval-latest.json`, or a script's printed output pasted with its command), record, local-evidence, external-source, model-inference, your-input or missing. If it has none of these, take it out.

## Verification checks

- `npm test` runs the extension's unit tests and the harness's own tests.
- `npm run doctor` runs the privacy and honesty checks, then the report recompute, then the two regression checks: every test in `pepper-tests/unit/reader.test.js` must fail on the engine at commit `8d0a524`, every test in `pepper-tests/unit/realwords.test.js` must fail on the engine at commit `ac66e44`, and all of them must pass on the current one.
- `npm test` includes a check that the free AI connector keeps an empty answer (EMPTY) apart from a refusal (ERROR), and one that text shaped like a secret, in either message, makes no network call at all.
- The plausibility audit inside `npm run eval` checks:
  - every rate is between 0 and 1;
  - every case is scored once: ids are unique across both case files, every case has its labels, and the counts match;
  - negative control: with no profile, zero identity matches;
  - positive control: v0.5.2 is caught sending the profile;
  - every credential kind the case file lists was built and tried, and no other;
  - a blank or symbol-only request is refused, not turned into a prompt;
  - the recording is complete, when there is one.
- `npm run test:browser` runs end-to-end tests in a real Chromium, with the extension loaded and mock AI sites.
- The Frictional audit runs in `.github/workflows/frictional.yml`: a clean Linux machine installs and tests the project from the README.

## Logging rules

- Every `npm run eval` and `npm run doctor` appends to `RUN_LOG.md`, refused runs included. Never edit or delete an entry.
- `FRICTIONAL.md` gets one dated entry per working session. Mark reconstructed entries "(retrospective)".
- `PREDICTIONS.md`: append the after-run fields. Never edit the before-run fields.
- Never log credentials, private data or conversation transcripts.

### Log template

The scripts write `RUN_LOG.md` entries themselves. Never write one by hand. An entry looks like this:

```
## <UTC time, e.g. 2026-12-18T00:57:29Z> · <eval | doctor | doctor --pre> · commit <short hash>[ (with uncommitted changes)]
- <PASS | FAIL>: <checks passed>/<checks run> checks passed[. Failed: <names of the failed checks>]
```

An `eval` entry lists instead: the gate result, the plausibility result, the headline numbers, the live-answer status and the files written. A refused or stopped run says so on its first line.

Write each `FRICTIONAL.md` entry by hand, in this form, one per working session:

```
## <YYYY-MM-DD> <short title>
Date (mark retrospective entries): <YYYY-MM-DD>[ (retrospective)]
What I tried and expected: <the plan and what you expected to happen>
What happened / what I found difficult or checked: <what happened, with the numbers a script printed>
What I did next: <the fix, or the decision not to fix>
What Claude or another person contributed: <who did what; the person's decisions are theirs>
What I understand now / still do not understand: <what is known, and what is still open>
Evidence, commit, and next step: commit `<hash>`; <files>; <next step>
```

## Stop conditions

Stop and ask the person when:

- the ethics gate fails and the fix would rewrite history, force-push or delete their files;
- a test fails and the only fix would weaken the test;
- a number would have to be written with no script behind it;
- a change would send who the person is, file text or anything credential-shaped to an AI;
- a step needs an API key, a paid service or publishing (pushing, opening a pull request, releasing);
- the attestation needs signing. Only a person signs it.
