# Predictions

My predictions for Pepper's validation harness, written down before the harness existed or ran. The confidence numbers are mine, picked before I saw any result. After-run sections are appended once the run is done; the before-run sections are never edited.

## Before the run
Date: 2026-12-17
Question: Will Pepper 0.6 put none of a test profile's identity details (job title, school, goals, memories) into any rewrite or AI request it builds, across the whole test set?
Expected result: yes
Confidence and reason: 95%, picked before the run. 0.6 was rebuilt so the writer only reads tone, style, length, format and things to avoid.
## After the run — append, do not rewrite above
Actual output and evidence path: 0.6.0 put a detail from the made-up profile into 0 of 51 of its own drafts and 0 of 51 of the requests it would send to an AI. 0.7.0 gave the same 0 and 0. The scan's controls behaved: with no profile there were 0 hits, and 0.5.2, which sends the profile, was caught in 51 of 51. Evidence: reports/eval-latest.md (Who-you-are details), made by `npm run eval` (scripts/eval.js) from data/eval/profile.json and data/eval/cases.json.
Difference from prediction: None on what was measured. Two limits: the made-up profile has a job and an employer but no school, so a school was not tested on its own; and the scan covers what Pepper writes and sends, not what a live AI writes back, because the free AI was down (see the fourth prediction).
Prediction held: yes

## Before the run
Date: 2026-12-17
Question: Will the old 0.5.2 engine leak those identity details in at least half of the same test requests?
Expected result: yes
Confidence and reason: 80%, picked before the run. I saw 0.5.2 put "software engineer" and my degree into prompts that had nothing to do with them.
## After the run — append, do not rewrite above
Actual output and evidence path: 0.5.2 put the made-up person's details into all 51 of the 51 requests it would send to an AI, because its instructions carry the profile (the requests were built offline; no AI was called). In Pepper's own draft, written without an AI, the details appeared in 15 of 51 (29.4%). Evidence: reports/eval-latest.md (Who-you-are details); the 0.5.2 engine is data/baseline/core-v0.5.2.js, sha256 2959de88, taken from commit `dcbb7e2`.
Difference from prediction: At least half held for what 0.5.2 sends to the AI (every request) and did not hold for the drafts it writes itself (under a third). The AI rewrites I saw at the time were not measured again, because the free AI was down.
Prediction held: partly

## Before the run
Date: 2026-12-17
Question: Will Pepper's built-in topic detector (no AI) label at least 85% of the test requests with the right topic?
Expected result: yes
Confidence and reason: 80%, picked before the run.
## After the run — append, do not rewrite above
Actual output and evidence path: First run, before any fix: 54 of 64 main cases (84.4%) and 24 of 30 held-out cases (80.0%). After fixes chosen only from the main cases' errors: 62 of 64 main cases (96.9%) and 25 of 30 held-out cases (83.3%), the same as 0.5.2's reader on the held-out set. Evidence: the run 1 report in commit `3f19cd7`, reports/eval-latest.md (run 2), RUN_LOG.md.
Difference from prediction: Short of the 85% bar on the first run by one case (55 of 64 was needed), and short on the held-out set both before and after the fixes. The 96.9% after the fixes is on the same cases the fixes came from, so it is not evidence for this prediction.
Prediction held: no

## Before the run
Date: 2026-12-17
Question: On the same free AI, will Pepper's instructions make up fewer facts about the user than a plain "improve this prompt" instruction does?
Expected result: yes
Confidence and reason: 80%, picked before the run.
## After the run — append, do not rewrite above
Actual output and evidence path: Not measured. Every request to the free AI was refused on 2026-12-17 (US Eastern): 12 times HTTP 400 ("Invalid model or alias") and once HTTP 401 from its newer endpoint, which wants a key. No answers were recorded for either set of instructions, and nothing was filled in to stand for them. Evidence: data/recorded/outage-2026-12-18.json; the row for live answers in reports/eval-latest.md.
Difference from prediction: Unknown until the free AI answers again. `npm run record -- --probe` checks whether it is back before any recording starts.
Prediction held: not tested
