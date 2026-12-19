# Attestation

This file says what kind of thing each claim about Pepper is, traces every number to the script and the record behind it, and shows the ethics gate passing. A person signs it at the end. Claude Code, which produced much of the evidence, does not sign, and nothing here is certified by the tool that wrote it.

The numbers are from the third evaluation run (reports/eval-latest.json; the measured code is commit `f7716af`), which gave the same numbers as the second. `npm run doctor` recomputes the report and the README's results and examples from the records and fails if any differs. Counts quoted in prose are traced to their script in section 2, but the doctor does not recompute them.

## 1. Boundary table

Kinds, as the course defines them:
- **record**: a file in this repository that the numbers are computed from;
- **script-output**: what a script in this repository printed or wrote;
- **local-evidence**: something taken from this machine or this repository's own history;
- **external-source**: what an outside service said;
- **model-inference**: written by an AI model's judgment;
- **your-input**: my own judgment or choice;
- **missing**: not known, and not filled in.

| What | Kind | Where it lives | What produced it |
|---|---|---|---|
| The 73 main cases (requests, junk, follow-ups, searches, Ask AI selections) and their expected answers | record; the expected answers are model-inference, adopted as labels | data/eval/cases.json, sha256 1b90df93 | Drafted with Claude Code under my direction on 2026-12-17 and fixed before the harness ran. Not labelled a second time by anyone independent. |
| The 30 held-out cases and their expected answers | record; the expected answers are model-inference, adopted as labels | data/eval/heldout.json, sha256 b8421e78 | Drafted the same way, after a first computation on the main cases and before any fix. That first computation was made with an option, since removed, that skipped the gate and the log, so RUN_LOG.md has no entry for it. Unchanged since commit `8d0a524`. |
| The 22 claim sentences and the 10 ordinary privacy inputs | record; the labels are model-inference, adopted as labels | data/eval/cases.json (claims, secrets) | Same as above. The 8 credential shapes are built by scripts/eval.js at run time. |
| The made-up person | record | data/eval/profile.json, sha256 d3fda275 | Invented for the test, with 9 distinctive details. Not a real person. |
| The v0.5.2 and v0.6.0 engines | local-evidence | data/baseline/, data/baseline/provenance.json | Copied from commit `dcbb7e2` and commit `e6f1701`. Both hashes match `git show` (checked 2026-12-17). |
| The free AI refusing every request on 2026-12-17 | external-source | data/recorded/outage-2026-12-18.json, sha256 f788d1b1 | The service's own replies (HTTP 400 ×12, 401 ×1). No script in this repository writes this file. At 2026-12-18T00:48Z a one-off command, run by Claude Code and not committed, combined the 6 refusals in the recorder's failed recording (written by scripts/record-live.js) with the console output of two probe runs (7 attempts). The 401 attempt has no time because the service's reply carried none. |
| Every figure in the README's results block and in reports/eval-latest.md | script-output | reports/eval-latest.json and .md | scripts/eval.js, from the records above. |
| The first run's figures | script-output | RUN_LOG.md (2026-12-18T00:53:28Z), and the report in commit `3f19cd7` | scripts/eval.js at commit `8d0a524`. |
| Unit tests 187 of 187 | script-output | pasted in HONEST_RUN.md | `npm test` |
| Browser tests 42 of 42 | script-output | pasted in HONEST_RUN.md | `npm run test:browser`, Playwright's Chromium on Windows 11 |
| Break-attempt results | script-output | pasted in HONEST_RUN.md | `npm run break` (scripts/break.js) |
| The reader's regression tests failing before the fixes and passing after | script-output | pasted in HONEST_RUN.md (2d), and every `npm run doctor` entry in RUN_LOG.md since 2026-12-18T01:37Z | scripts/against.js, run by hand and by scripts/doctor.js, on the engine at commit `8d0a524` and the current one |
| What Pepper and v0.5.2 send to the AI for a case | script-output | pasted in HONEST_RUN.md (2f) | `node scripts/record-live.js --show c01`, built from core.js, the v0.5.2 baseline, cases.json and profile.json |
| The spelling and blank-input regression tests failing before the fix and passing after | script-output | pasted in HONEST_RUN.md (2g), and every `npm run doctor` entry in RUN_LOG.md since 2026-12-18T02:23:41Z | scripts/against.js on the engine at commit `ac66e44` and the current one |
| The spelling fixer's list of real words | script-output, from an external source | the REAL_WORDS list in pepper-extension/lib/core.js | scripts/realwords.js, from the hunspell en_US dictionary (SCOWL size 60, Kevin Atkinson, permissive licence) that MiKTeX installed on this machine. The dictionary is not in the repository. |
| The plausibility audit stopping a run | script-output | RUN_LOG.md (2026-12-18T02:23:35Z), pasted in HONEST_RUN.md (3a) | `npm run eval`, with the blank-input refusal switched off for one run |
| The free AI connector keeping EMPTY apart from ERROR | script-output | pasted in HONEST_RUN.md (2d) | the unit test in pepper-tests/unit/background.test.js, run on the shipped connector and on one changed for a single run to accept an empty answer |
| Each break attempt's expected outcome | model-inference | scripts/break.js | Written by Claude Code with each attempt, before it was run. |
| Gate, plausibility and doctor results | script-output | RUN_LOG.md, section 3 below | scripts/lib/gate.js, scripts/eval.js, scripts/doctor.js |
| What each topic's expert and checklist say | model-inference | the DOMAINS table in pepper-extension/lib/core.js | Drafted by Claude Code. It is part of the code under test, not a result. |
| What the extension shows when you use it: the rewrite, "What you meant", the lines on why it changed things, "Fixed the spelling", and the assumptions | model-inference when an AI wrote the rewrite; otherwise the output of Pepper's own writer (core.js) | the panel, at the time; nothing from it is in this repository | Pepper says which writer produced each prompt. These are not measured results. "Fixed the spelling" can be wrong for a real word missing from the dictionary. |
| The dashboard's figures, such as the share of your prompts Pepper improved and your average rating | local-evidence | your browser's storage | Computed by the dashboard from your own history and ratings. The harness does not measure them. |
| The four predictions' confidence figures | your-input | PREDICTIONS.md, before-run sections (commit `44a3e0c`) | My answers, given before the harness existed. |
| The four prediction questions and their thresholds, including the 85% bar | model-inference, then answered by me | PREDICTIONS.md, before-run sections | Claude Code proposed them. I gave each a confidence before the harness existed. |
| Whether each prediction held (yes, partly, no, not tested) | your-input, judged against script output | PREDICTIONS.md, after-run sections | A judgment against the thresholds above. |
| The commit order and dates | record | git history | Git. Several commits on 2026-12-17 were made within minutes of each other, so the order is the evidence, not the gaps. |
| Node version and operating system | local-evidence | reports/eval-latest.json (meta) | The machine the run was on. |
| Live answers from the free AI, and the fourth prediction | missing | none | The service refused every request. Nothing was estimated in its place. |
| Whether a rewrite gets a better answer from an AI | missing | none | Not measured: no live answers, and no user study. |
| How Chrome's on-device AI rewrites | missing | none | It can't be reached from Node. |
| What real people type | missing | none | Pepper collects nothing, by design. |
| Behaviour on the real AI sites in v0.7 | missing | none | The browser tests use mock copies of the sites. |
| The Frictional audit's clean-container run | external-source | the frictional-report artifact of GitHub Actions run 50322950024, on main at commit `10ecbdb`; the same result on pull request 1 | The course's Frictional tool, run by .github/workflows/frictional.yml in a fresh node:22-bookworm-slim container with the network off: `npm test` (README.md line 55) exited 0, and the report lists no next steps. The run spec has no setup, run or serve commands, so those phases were not exercised. Docker isn't available on this machine; the local audit was a static preview. |

## 2. Every number, traced

Field names are the keys in reports/eval-latest.json, which scripts/eval.js writes. The records named are the inputs whose sha256 the report stores.

| Number as written | Field | Records |
|---|---|---|
| Topic 96.9% (62 of 64) | metrics.topic.accuracy, right, cases | cases.json, core.js |
| Topic with arguable cases left out, 95.7% (45 of 47) | metrics.topic.strict_accuracy | cases.json, core.js |
| v0.5.2's reader on the main cases, 84.4% (54 of 64) | metrics.topic.v052_accuracy | cases.json, data/baseline/core-v0.5.2.js |
| Held-out topic 83.3% (25 of 30), and v0.5.2's reader 83.3% | metrics.heldout.topic_accuracy, v052_topic_accuracy | heldout.json, core.js, core-v0.5.2.js |
| Held-out with arguable cases left out, 20 of 25 | metrics.heldout.topic_strict_right, topic_strict_cases | heldout.json, core.js |
| Held-out kind 23 of 24; held-out asking recall 1 of 2; held-out words kept 42 of 42 | metrics.heldout.kind_right, ask.recall, keep.kept | heldout.json, core.js |
| Kind 100.0% (54 of 54) | metrics.kind.accuracy | cases.json, core.js |
| Asking precision and recall 100.0% on 47 cases | metrics.ask.precision, recall, cases | cases.json, core.js |
| Words kept 100.0% (66 of 66) | metrics.keep.rate, kept, terms | cases.json, core.js |
| Details sent to the AI: v0.5.2 100.0% (51 of 51), v0.6.0 0.0%, v0.7.0 0.0% | metrics.identity.versions[v].sent_to_ai, sent_to_ai_rate | profile.json, cases.json, core.js, both baselines |
| Details in Pepper's own draft: v0.5.2 29.4% (15 of 51), v0.6.0 0.0%, v0.7.0 0.0% | metrics.identity.versions[v].in_own_draft, in_own_draft_rate | the same |
| Negative control: 0 hits with no profile | metrics.identity.negative_control_hits | the same |
| Same opening words: v0.5.2 15.7%, v0.7.0 11.8% | metrics.repetition[v].shared_opening_share | cases.json, core.js, core-v0.5.2.js |
| Searches 100.0% (8 of 8) | metrics.search.rate | cases.json, core.js |
| Junk and injection handled, 5 of 5 | metrics.junk.handled | cases.json, core.js |
| Ask AI 6 of 6 | metrics.ask_ai.right | cases.json, core.js |
| Privacy check caught 100.0% (8 of 8), false alarms 0.0% (0 of 10) | metrics.secrets.recall, falseAlarmRate | cases.json, the shapes built in scripts/eval.js, core.js |
| Made-up-claim check caught 100.0% (10 of 10), false alarms 0.0% (0 of 12) | metrics.claims.recall, falseAlarmRate | cases.json, core.js |
| Live answers not recorded, 13 of 13 refused (HTTP 400 ×12, 401 ×1) | metrics.live_attempt.attempts, answered, statuses | data/recorded/outage-2026-12-18.json |
| First run: topic 84.4%, held-out 80.0%, kind 96.3%, asking precision 54.5% and recall 85.7% | the same fields, in the report in commit `3f19cd7` | the same records at commit `8d0a524` (cases and held-out unchanged since) |
| Plausibility audit 6 of 6 (5 of 5 on the first two runs) | plausibility | the report itself, and the reports in commit `3f19cd7` and commit `e766831` |
| Unit tests 187 of 187 | `npm test` output | pepper-tests/unit/, scripts/test/ |
| Browser tests 42 of 42 | `npm run test:browser` output | pepper-tests/e2e/ |
| Break attempts: claims 8 of 10, privacy 5 of 8, injection 3 of 3, topic 3 of 6 as expected | `npm run break` output | scripts/break.js, core.js |
| Regression tests: 7 of 7 fail before the reader fixes, 7 of 7 pass after; 7 of 7 fail before the spelling and blank-input fix, 7 of 7 pass after | `node scripts/against.js` output, and the doctor's last two checks | pepper-tests/unit/reader.test.js with core.js at commit `8d0a524`; pepper-tests/unit/realwords.test.js with core.js at commit `ac66e44`; core.js now |
| Held-out asking: 2 of 2 needed asks before the fixes, 1 of 2 after | metrics.heldout.ask (tp, fn) | the reports in commit `3f19cd7` and now; heldout.json |
| Break attempts: 2 of the 6 claims meant to be caught got through; 3 of the 6 secrets got through | `npm run break` output | scripts/break.js, core.js |
| Real-words list: 1157 words, from 83407 dictionary forms of which 1263 would have been changed | `node scripts/realwords.js` output | the hunspell en_US dictionary, core.js |
| Doctor 21 of 21 | `npm run doctor` output | RUN_LOG.md |
| Confidence 95%, 80%, 80%, 80% | your-input, not computed | PREDICTIONS.md |
| The 85% bar | proposed by Claude Code with the question, not computed | PREDICTIONS.md |

## 3. The ethics gate, shown passing

The gate runs before every evaluation and on its own. If any check fails, scripts/eval.js computes nothing, exits with code 2 and logs the refusal in RUN_LOG.md. HONEST_RUN.md shows that happening on purpose.

- **Privacy** is the secret scan plus git status against .gitignore. It looks for credentials in every tracked file and in every line ever added to the history, personal email addresses, private files that are tracked, the .gitignore entries for private data and run output, and untracked files that look private or hold a secret.
- **Honesty** checks that nothing misrepresents status or invents a metric. It covers:
  - the version matching across the manifest, the README and the CHANGELOG;
  - no placeholders;
  - the AI instructions file and the human card being a matched pair;
  - every named command existing;
  - every report having been written by a script;
  - the README results block coming from the script;
  - every case being labelled;
  - every percentage in the docs being found in a script-written report or RUN_LOG.md, unless its line says it is an input.

The output below is from `npm run doctor -- --pre` at 2026-12-18T02:34:06Z, on commit `1884d09` with nothing uncommitted, after the review's fixes and the third run. It was pasted in afterwards, in the next commit, and RUN_LOG.md has the entry. The full `npm run doctor`, which adds the report recompute and both regression checks, passed 21 of 21 one second later (HONEST_RUN.md, section 2h). The same gate passed before each of the three recorded runs (RUN_LOG.md).

```text
$ npm run doctor -- --pre

> pepper-ai-prompter@0.7.0 doctor
> node scripts/doctor.js --pre

PASS  [privacy] no credentials in tracked files (95 text files scanned)
PASS  [privacy] no personal email addresses in tracked files (only made-up fixtures and no-reply addresses)
PASS  [privacy] no credentials anywhere in git history (23508 added lines scanned across all commits)
PASS  [privacy] no private files tracked (.env, keys, transcripts, output/, data/private/) (none)
PASS  [privacy] .gitignore keeps private data and run output out (node_modules/, output/, data/private/, .env*)
PASS  [privacy] git status: nothing private waiting to be committed (0 untracked files, none private)
PASS  [honesty] version matches across manifest, README and CHANGELOG (manifest 0.7.0)
PASS  [honesty] no placeholders in the docs (none)
PASS  [honesty] AI-instructions file and human card are a matched pair (9 recipe sections, 6 failure modes, changed together)
PASS  [honesty] every command the docs name exists (npm scripts and script files all present)
PASS  [honesty] every report was written by a script (1 report)
PASS  [honesty] README results come from the eval script (the block between the results markers is written by scripts/eval.js)
PASS  [honesty] every known-answer case is labelled, ids unique (103 cases)
PASS  [honesty] every percentage in the docs traces to a script-written report or the run log (188 percentages in 12 docs)

All 14 checks passed.
exit code: 0
```

## 4. What I attest, and what I don't

I attest that:
- every number in the README's results, the report and these documents comes from the script and records named above, or is labelled as my input;
- no figure was typed into a results table by hand;
- the gate passed before each recorded run;
- the free AI's outage is reported as missing, with nothing estimated in its place;
- the held-out cases were not used to choose any fix, and their sha256 is unchanged since commit `8d0a524`.

I don't attest:
- that Pepper gets anyone a better answer from an AI;
- that the labels are free of the shared assumptions described in VERIFICATION.md;
- that Pepper works on the live AI sites today.

## Signature

Signed by the project owner, after reading the evidence above.

Name: VENKATA AMOGH MADDUR 
Date: 12/19/2026
Commit attested: 811a0f7
