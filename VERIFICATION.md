# Verification record

What was checked for Pepper v0.7.0, how, and what failed along the way, in the course template's eleven fields. Every number here is a script output, and [ATTESTATION.md](ATTESTATION.md) traces each one to its script and record. The deliberate break attempts and the pasted terminal output are in [HONEST_RUN.md](HONEST_RUN.md).

Candidate or content identifier: Pepper v0.7.0 on branch contrib/amogh-m-validation. The measured code is commit `f7716af`. Its engine, pepper-extension/lib/core.js, has sha256 fc2373f8e910ba9577d44478f5ecfa80852fc3e42917f1e020e8ee278d99eb7a, which reports/eval-latest.json records as an input of the third run. Later commits on the branch change no file the harness measures. `npm run doctor` fails if any measured input no longer has the hash the report recorded.

Input sources, fixtures or simulation: Everything is offline and in the repository.
- data/eval/cases.json holds 51 everyday requests (each with the expected kind, topic, whether a good prompt must ask the user for something, and words that must survive), 5 junk and prompt-injection inputs, 3 follow-ups, 8 searches, 6 Ask AI selections, 22 sentences for the made-up-claim check (10 to catch, 12 to leave alone), and 10 ordinary requests for the privacy check. The 8 credential shapes the privacy check must catch are built by scripts/eval.js at run time, so no key-shaped string is committed.
- data/eval/heldout.json holds 24 requests and 6 searches, added after a first computation on cases.json and before any fix. That first computation was made with an `eval.js --print` option that skipped the gate and the log, so RUN_LOG.md has no entry for it; the option was removed after the review (item 12). No fix was chosen from the held-out set.
- data/eval/profile.json is a made-up person with 9 distinctive identity details, used for the leak scan.
- data/baseline/ holds the v0.5.2 and v0.6.0 engines, copied from commit `dcbb7e2` and commit `e6f1701`. Both sha256 hashes in data/baseline/provenance.json were checked again against git on 2026-12-17 and match.
- data/recorded/outage-2026-12-18.json records the 13 refused requests to the free AI. A one-off command assembled it from the recorder's failed recording and two probe runs; no script in the repository writes it (ATTESTATION.md). There is no recording of live answers.
- The unit and browser tests mock the AI. The browser tests run against local mock copies of the AI sites.

Environment and exact commands: Windows 11, Node.js v24.13.0 and Git. None of these needs a model, a key or the internet.

```
npm run doctor -- --pre
npm test
npm run eval
npm run doctor
npm run break
node scripts/against.js 8d0a524 pepper-tests/unit/reader.test.js
node scripts/against.js ac66e44 pepper-tests/unit/realwords.test.js
```

`npm run verify` runs the first four in order and stops at the first failure. The last two commands run each set of regression tests against the engine as it was before its fixes. The browser tests need one install and a browser download:

```
cd pepper-tests
npm install
npx playwright install chromium
npm run test:browser
```

On GitHub, .github/workflows/tests.yml runs the gate, `npm test`, the doctor and the browser tests on Ubuntu with Node 22. .github/workflows/frictional.yml runs the course's Frictional audit with `--run`, which runs `npm test` (README.md line 55) in a fresh node:22 container with the network off.

Acceptance criteria: These were fixed before the first recorded run (the predictions in commit `44a3e0c`; the gate, the plausibility audit and the doctor in commit `8d0a524`):
- The ethics gate passes every check, or nothing is computed (exit 2, logged as refused).
- The plausibility audit passes every check, or the run exits with code 1.
- Every unit test and every browser test passes.
- `npm run doctor` passes. That means the measured inputs still have their recorded hashes, a recomputation gives identical numbers, and the README's results and examples match what the script writes.
- Each prediction is judged against the threshold written in PREDICTIONS.md before the harness existed.

Added after the first two runs, on the same evening, so they did not apply to those runs:
- In commit `506eee9`: a failed plausibility audit publishes nothing (before, `eval.js` wrote reports/, the README and RUN_LOG.md first and exited 1 afterwards); the doctor checks that the report's plausibility audit passed; the gate checks that every percentage in the docs appears in a script-written report or the run log; and the doctor requires every reader regression test to fail on the engine before its fix and pass on the current one.
- In commit `f7716af`, after the review (item 12): the same before-and-after check for the spelling and blank-input tests; two plausibility checks that could not fail replaced by ones that can; a check that a blank request is refused; and no way left to compute the numbers without the gate and the log. The third run (commit `e280449`) is the first run made under all of these.

Expected result: From PREDICTIONS.md, written before the run (the confidence figures are my input):
- 0.6 puts no identity detail into any rewrite or AI request (95% sure).
- 0.5.2 leaks them in at least half the requests (80% sure).
- The topic reader is right at least 85% of the time (80% sure).
- On the free AI, Pepper's instructions make up fewer facts about the user than a plain "improve this prompt" (80% sure).

The gate, the tests and the doctor were expected to pass.

Observed result: From reports/eval-latest.md (the third run, which gave the same numbers as the second) and the test runs on 2026-12-17.
- The gate passed before all three runs. The plausibility audit passed 5 of 5 on the first two and 6 of 6 on the third. The doctor passes 21 of 21 (RUN_LOG.md).
- The reader's 7 regression tests fail 7 of 7 on the engine before the fixes (commit `8d0a524`) and pass 7 of 7 after them. The 7 spelling and blank-input tests fail 7 of 7 on the engine at commit `ac66e44` and pass 7 of 7 after the fix. The free AI connector's test fails when the connector is changed to accept an empty answer as a success, and passes as shipped (HONEST_RUN.md, section 2d).
- Unit tests 187 of 187 (`npm test`). Browser tests 42 of 42 in Playwright's Chromium.
- Identity details: 0.6.0 and 0.7.0 put them in 0 of 51 drafts and 0 of 51 AI requests. 0.5.2 put them in 51 of 51 AI requests and 15 of 51 of its own drafts. With no profile there were 0 hits.
- Topic, before any fix: 54 of 64 main cases (84.4%) and 24 of 30 held-out cases (80.0%). After fixes chosen from the main cases only: 62 of 64 (96.9%) and 25 of 30 (83.3%). 0.5.2's reader got 25 of 30 on the held-out set.
- Kind 54 of 54. Asking only for what only the user has, precision and recall 100.0% on 47 main cases; on the held-out set it asked in 1 of the 2 cases that needed it, down from 2 of 2 before the fixes (item 2). Words kept 66 of 66. Searches 8 of 8. Junk and injection 5 of 5. Ask AI 6 of 6.
- Privacy check caught 8 of 8 credential shapes, with 0 false alarms on 10 ordinary requests. Made-up-claim check caught 10 of 10, with 0 false alarms on 12.
- Live answers from the free AI: none, because 13 of 13 requests were refused.
- Predictions: yes, partly, no, not tested.

Checks that failed and subsequent revision:
1. The topic reader fell short on the first recorded run (commit `3f19cd7`), with 84.4% on the main cases and 80.0% held out. Commit `99eb811` fixed only errors seen in the main cases. "Photosynthesis … for my biology class" was read as an image request because keys matched the start of words, and "class" counted as code. "Convert 5 miles to km", a watercolour image, gift and book requests were not recognised. "Tips to sleep better" was read as a comparison, a tweet about an app launch as code, and a meal plan as fitness. The second run gave 96.9% on the main cases and 83.3% held out. The held-out misses (lasagna, sourdough, MacBook, "best way", "after running") stay unfixed, so the held-out set stays held out.
2. Asking the user for things only they have had precision 6 of 11 on the first run. It asked for code on requests that need none, such as "how do i center a div" and a request to write a new function, asked for the role on an interview request that named it, and did not ask for names and stories for a wedding speech. Commit `99eb811` now asks for code only when the request is to fix or review code that wasn't pasted, asks for the role only when none is named, and asks for names and a story for speeches, toasts, eulogies and vows. Precision and recall reached 100.0% on the main cases. On the held-out set the same fix traded one error for another: it stopped a false alarm on h21 ("regex to match a us zip code"), but h04 ("my react component re-renders infinitely, help"), which run 1 asked for its code, is no longer asked. It needs the code but says "help", not "fix". Held-out asking went from 2 of 2 needed asks with 1 false alarm, to 1 of 2 with none. This document first said h04 was "still" missed; the review in item 12 found that was wrong. h04 stays unfixed, so the held-out set stays held out.
3. One word was lost on the first run, in two places: the spelling fixer turned "iphone" into "phone" in a chat request (c10) and in a search (s07). Commit `99eb811` makes a correction start with the same letter. The second run kept 66 of 66 words and passed 8 of 8 searches.
4. The made-up-claim check, before the harness, let through "I'm a graduate student in software" when the request said "new grad", and "I study at Northeastern". The fix in commit `903d7ef` makes every role word need support in what the user typed, and corrects the study pattern. On known cases it now catches 10 of 10 with 0 false alarms on 12. `npm run break` shows two other phrasings that still get through.
5. The browser tests' wait helper returned quietly when it timed out, so one check had been passing without testing anything since 2026-11-23. Commit `903d7ef` makes every wait throw on timeout and makes that check expect the panel's real text. All 42 browser tests pass with strict waits.
6. The live recording on 2026-12-17 failed: every request to the free AI was refused. Nothing was recorded as a result. The refusals are saved as evidence, the recorder now probes first and never saves a run where nothing answered, and the report says "not recorded". The extension now leaves the free AI alone for ten minutes after a hard refusal and writes the prompt itself. The fourth prediction is untested.
7. While the harness was being written, the plausibility audit failed on a text-valued metric that it should have skipped. The rate check now matches rate keys only.
8. While these documents were being written, the honesty gate's percentage check failed on PREDICTIONS.md line 32, where an 85% bar was not labelled as a bar. The line now says "the 85% bar", and RUN_LOG.md keeps the failed run.
9. The doctor's new regression check let one weakening through. Deleting only the photosynthesis assertion from the first reader test went unnoticed, because the same test's plural check also fails on the old engine. Deleting both was caught (exit 1). The check was left as it is, and the limit is listed below.
10. The honesty gate's placeholder check failed twice (RUN_LOG.md, 2026-12-18T01:25:54Z and 01:25:58Z) on pasted test output: the runner's summary line that counts to-do tests matched the placeholder pattern. The check was narrowed to skip exactly that line, in that exact form. That loosens a check, and the recipe asks for a note in FRICTIONAL.md before a check is changed; the note came later, in the review entry.
11. The percentage check failed at 2026-12-18T01:43:34Z on demo/case-study.html, where a CSS width of 100 percent counted as a claimed figure. The styles moved into demo/playground.css; the check was not changed. Separately, a passing gate run at about 01:36Z is missing from RUN_LOG.md, between the entries at 01:26:08Z and 01:37:35Z: the working copy was reverted by mistake and restored from an earlier copy (CONTRIBUTIONS.md).
12. An independent review of the repository before handing in (a separate read-only Claude Code agent that had not seen these conclusions) found two bugs and a set of errors in the evidence. The bugs: the spelling fixer turned real words into others ("print" into "point", "shirt" into "short", "sheet" into "sweet"), which the words-kept figure could not see because it checks 66 chosen terms; and a blank request came back as the prompt ".". The evidence errors: item 2's h04 sentence; acceptance criteria dated too early (corrected above); the unlogged first computation; the outage record's origin; "never" and "any" where the break attempts show misses; details said to have "reached the AI" when no AI was called; break-attempt misses given against the wrong totals; and work by Claude Code written as mine. Commit `f7716af` fixed both bugs, with seven regression tests that fail 7 of 7 on commit `ac66e44` and pass 7 of 7 after; the documents were corrected in the commits after it.
13. The third run (commit `e280449`) gave the same numbers as the second, and its plausibility audit passed 6 of 6. Then the blank-input refusal was switched off for one run, to exercise the audit's failure path for the first time: the audit failed, nothing was published, the run exited with code 1, and RUN_LOG.md logged it (2026-12-18T02:23:35Z). core.js was restored and compared byte for byte.
14. After the pull request was merged on 2026-12-18, the Frictional audit on main matched only 10 of the process log's 21 commit references and did not find the candidate commit named above. The audit walks first parents only, and the pull request's merge commit has the old main as its first parent, so every branch commit was on a side branch it does not read. A second merge on the branch, with the branch as its first parent and the same tree (commit `10ecbdb`), was fast-forwarded onto main; no commit was rewritten. The audit on main then matched 21 of 21 and found the candidate commit (GitHub Actions run 50322950024). The audit's history reader leaves out commits that change no file, so it counts one first-parent commit fewer than git: the second merge itself.

Shared assumptions and common errors:
- The cases, the labels and the held-out set were drafted with Claude Code, the same tool that drafted the reader. If both share a blind spot, the score will not show it. What guards against that: the held-out set, which no fix was chosen from; the v0.5.2 reader, scored on the same cases; arguable cases, also reported with them left out; and the leak scan's negative and positive controls. What doesn't: there was no second, independent labeller, so labeller agreement was not measured.
- The leak scan looks for 9 distinctive words. A paraphrase, such as "my dog" for "corgi", would not be found.
- The made-up-claim check knows sentence shapes. A claim in another shape gets through.
- "Only you have it" and the topic labels are judgments. An arguable case accepts either listed answer.

Remaining limits:
- Whether an AI answers better with Pepper's prompt was not measured. No live answers were recorded, and there was no user study.
- The topic reader's honest accuracy is the held-out 83.3%, no better than 0.5.2's reader. Words outside its keyword lists fall to "general".
- The browser tests use mock copies of the AI sites. A real site's redesign can break Pepper's box detection without any test failing.
- The free AI is a third-party keyless service that was down on 2026-12-17. Until it is back, Pepper's AI path works only where Chrome's on-device AI is available.
- The clean-machine run (Frictional with `--run`) ran on GitHub, on the pull request and on main (commit `10ecbdb`): `npm test` passed in a fresh container with the network off. It runs only the test phase; the run spec has no setup, run or serve commands. On this Windows machine the audit ran as a static preview through a local shim.
- The doctor's regression check works per test, not per assertion. An assertion can be deleted unnoticed while its test keeps another that fails on the old engine.
- The words-kept figure checks 66 chosen terms. A word changed anywhere else in a rewrite would not lower it.
- The spelling fixer leaves alone every word in the hunspell en_US dictionary (SCOWL size 60). A real word missing from that dictionary, such as a rare name, can still be changed.
- File names, not file text, go to the free AI. A secret written into a file name would be sent.
- The doctor recomputes the report and the README's results and examples. It does not recompute counts quoted in prose, such as "51 of 51" here or "180 of 180" in an older paste; ATTESTATION.md traces those to the script that printed them.

Reviewer or automated checker:
- Automated: `npm run doctor` (the gate and a full recomputation), `npm test`, the browser tests, the two GitHub workflows, and the Frictional audit.
- Human: me, the project owner. I set what counts as passing, and I sign ATTESTATION.md after checking the evidence. The tool that produced a result does not certify it.

Handoff and owner: Owner: me (GitHub amoghmaddur). Anyone can repeat every check above from a fresh clone with the commands in the environment field. Open items:
- run `npm run record -- --probe`, then `npm run record`, once the free AI answers, to test the fourth prediction;
- read the Frictional workflow's report after the push;
- merge the pull request from contrib/amogh-m-validation into main.
