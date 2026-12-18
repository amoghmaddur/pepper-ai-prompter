# Pull request: contrib/amogh-m-validation → main

The description of the pull request that merges this branch, kept in the repository so the honesty gate checks its numbers too.

## Title

Pepper 0.7: no API keys, the two checks, and the harness that validates it

## The gap it closes

Pepper made claims with nothing behind them: that it no longer sends who you are to the AI, that its checks catch secrets and made-up claims, and that its reader understands requests. Nothing measured any of it, and versions 0.4 to 0.6 asked for an API key.

This branch removes the keys and adds the evidence:
- **v0.6.0 (commit `e6f1701`).** It is on my local main but was never pushed, so this pull request carries it too: Pepper reads what you meant first, then writes for where the prompt is going, and stops sending who you are.
- **v0.7.0.** No API keys anywhere. The AI path is Chrome's on-device AI, then a free keyless service, then Pepper's own writer. Two checks guard it: `secretIn` before the free service and `dropInvented` after any AI.
- **An offline harness** (`scripts/`, `data/eval/`, `reports/`). Labelled cases, a held-out set, and the v0.5.2 and v0.6.0 engines from this repository's history as baselines. It runs behind an ethics gate that stops on any one failure, and a plausibility audit that publishes nothing if it fails. The doctor recomputes the report and the README's results and fails on any difference, and it checks that both sets of regression tests fail on the engine before their fixes.
- **The two-customer pair:** `recipes/pepper.recipe.md` for an AI agent and `recipes/pepper.card.md` for a person, changed in the same commit.
- **The evidence:**
  - `FRICTIONAL.md`, the process log;
  - `PREDICTIONS.md`, written before the harness existed;
  - `VERIFICATION.md`, the verification record;
  - `CONTRIBUTIONS.md`, who did what;
  - `ATTESTATION.md`, the boundary table and a trace for every number, left for me to sign;
  - `HONEST_RUN.md`, the pasted runs and break attempts;
  - `RUN_LOG.md`, one entry per run;
  - a Frictional audit workflow that installs and tests the project on a clean machine.
- **Fixes from an independent review before handing in:** the spelling fixer no longer turns real words into others ("print" into "point"), a blank request is refused, and the privacy check reads both messages. Each fix has regression tests that fail on the engine before it. A third evaluation run gave the same numbers as the second.
- **The case study** (`docs/case-study.md`, `demo/case-study.html`) and the playground rewritten for 0.7.

## The result, in one line

On the same 51 requests, a made-up person's details went into all 51 of the requests v0.5.2 would send to an AI, and into none of v0.7.0's (built offline; no AI was called). Both controls pass. On 30 held-out requests the reader is right in 83.3% (25 of 30), the same as v0.5.2's reader, so it has not improved on new requests.

## Course chapters it draws on

These are cited by number, as in the course's gap list for the Reallocation Engine:
- **Ch 11 and 16** (a gate-behaviour harness; Ch 16 is "The Build and the Honest Run"). The ethics gate is not a vote: one FAIL and nothing is computed. One failed plausibility check and nothing is published. HONEST_RUN.md shows both happening on purpose.
- **Ch 14 and 4** (a provenance inspector or a recipe↔card drift checker). Every report stores the sha256 of each input, the doctor fails on drift, and the gate fails unless the recipe and the card change in the same commit.
- **Ch 13** (a harness with per-field PASS/FAIL). Every gate and doctor check prints its own PASS or FAIL line with the detail behind it, and the report lists every case Pepper got wrong.
- **Ch 5** (calibration). Four predictions with numeric confidence were committed before the harness existed and judged against its output afterwards.
- **Ch 8** (connectors that keep EMPTY apart from ERROR). A unit test checks that the free AI connector treats an empty answer differently from a refusal, and the test fails when the connector is changed to accept an empty answer.

## Verified and inferred

- **Verified by a script, from records in the repository:** every number in the README results and `reports/eval-latest.md`, recomputed by `npm run doctor`. The leak scan with its positive and negative controls. Both sets of regression tests failing before their fixes and passing after. 187 of 187 unit tests and 42 of 42 browser tests, on the final code.
- **Inferred, and labelled as such:** the case labels. They were drafted with Claude Code under my direction, the same tool that drafted the reader, and adopted as labels; no second person labelled them. The "only you have it" judgments. The expected outcome of each break attempt. My confidence in each prediction.
- **Missing:** live answers from the free AI (it refused all 13 requests on 2026-12-17), Chrome's on-device AI, real users' requests, and behaviour on the real AI sites.

`ATTESTATION.md` has the full boundary table, with every number traced to its script and record.

## The one limitation it cannot verify

Whether a Pepper rewrite gets a better answer from the AI. That needs people rating real answers blind, and the repository has no such data. Every figure here describes how Pepper reads and rewrites requests on labelled cases, not the quality of the answers.

## Checks run before pushing

```
npm run doctor -- --pre
npm test
npm run eval
npm run doctor
npm run break
```

The outputs are pasted in HONEST_RUN.md and logged in RUN_LOG.md. The Frictional audit's clean-machine run is `.github/workflows/frictional.yml`; on this pull request it ran `npm test` in a fresh container with the network off, and it passed.
