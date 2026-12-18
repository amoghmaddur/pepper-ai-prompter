# Frictional log

My process log for Pepper. Each entry is one stretch of work: what I tried, what got in the way, what I did about it, who contributed what, and the evidence.

The entries before 2026-12-17 are reconstructed from the commit history and my notes, and are marked retrospective. The 2026-12-17 entries were written on the day. Dates are local (US Eastern). The commits made on the evening of 2026-12-17 carry 2026-12-18 in UTC.

## 2026-10-07 Pepper v0.3: a prompt writer that knows the user
Date (mark retrospective entries): 2026-10-07 (retrospective, reconstructed from commit history)
What I tried and expected: A Chrome extension that turns a few rough words into a structured six-part prompt (role, context, task, constraints, output format, success criteria), built from a profile I fill in once. I expected structure plus profile to be enough to make prompts better.
What happened / what I found difficult or checked: The extension, a browser playground and a demo shipped together in one commit (79 files). The playground and the extension had to behave the same, or the playground would show a Pepper that doesn't exist.
What I did next: Kept the engine in one file (pepper-extension/lib/core.js) that the playground loads too, rather than keeping two copies.
What Claude or another person contributed: The idea and what Pepper should do were mine. Claude Code drafted the extension and the playground from that description.
What I understand now / still do not understand: At the time I believed more structure always meant a better prompt. Later versions showed that a fixed template makes every prompt read the same.
Evidence, commit, and next step: commit `740d61e`. Next step at the time was a floating companion that works on any page.

## 2026-11-23 v0.4: the floating companion, and two review rounds
Date (mark retrospective entries): 2026-11-23 (retrospective, reconstructed from commit history)
What I tried and expected: Grow Pepper from a prompt writer on five AI sites into a companion that floats on any page, with Fix, a Pocket for files and details, and a job-application filler. I expected the features to work the first time on real sites.
What happened / what I found difficult or checked: A review of v0.4 found 14 issues, and a second review found gaps in the fixes for those. ChatGPT and Claude show bot checks to automated browsers, so they can't be tested live by a script. The GitHub Pages deploy was failing on old Action versions.
What I did next: Had all 14 findings fixed, then the gaps from the second review. Had mock copies of the AI sites built for the browser tests, the Actions updated so Pages deployed again, and the browser-test screenshots kept as CI artifacts so a person can see what the tests saw.
What Claude or another person contributed: Claude Code drafted the v0.4 code, the fixes and the mock sites from my instructions. The findings from both reviews were fixed in full.
What I understand now / still do not understand: A passing test on a mock site says nothing about the real site's next redesign. That limit is still in the extension's README.
Evidence, commit, and next step: commit `da1a93a`, commit `0559bde`, commit `92489b3`, commit `40afb48`, commit `d65c493`. Next step at the time was getting an AI to write the prompts.

## 2026-11-24 v0.5 to v0.5.2: an AI writes the prompt, and my own details leak into it
Date (mark retrospective entries): 2026-11-24 (retrospective, reconstructed from commit history and my notes)
What I tried and expected: Have an AI improve every prompt in place, with my profile sent along so it could tailor the result. I expected better prompts with no extra clicks.
What happened / what I found difficult or checked: Using it myself, I found that the core job (turning a vague prompt into a clear one) was weak. Some of the default prompts didn't work. Onboarding asked how deep and long Pepper should go far too early. And I saw "software engineer" and my degree turn up in prompts that had nothing to do with them. The AI was also slow or busy, and a busy AI broke the result.
What I did next: Asked for the depth question to come out of onboarding and for the core rewrite to be fixed with as few clicks as possible. Pepper now answers at once with its own version while the AI polishes it, and a busy AI falls back to Pepper's own writer instead of failing.
What Claude or another person contributed: I reported each of these from my own use and set the goals (fewer clicks, every prompt improved, nothing broken when the AI is busy). Claude Code drafted the changes.
What I understand now / still do not understand: Telling an AI "use only the profile facts that matter" does not stop it using the others. That is what led to 0.6.
Evidence, commit, and next step: commit `88870a9`, commit `6886761`, commit `2d291ec`, commit `dcbb7e2`. Next step was rebuilding the writer to work from what you want, not who you are.

## 2026-12-10 v0.6: read first, then write, and never from who you are
Date (mark retrospective entries): 2026-12-10 (retrospective, reconstructed from commit history)
What I tried and expected: Make Pepper read what was typed first (what kind of request it is, the topic, the details given, what's missing), then write for where the prompt is going. Stop sending my role, field, goals and memories anywhere. Add Ask AI to explain a selection.
What happened / what I found difficult or checked: Without a fixed template, the writer had to know what a good answer covers for each kind of request, so each topic got its own expert and checklist. I also wanted proof that nothing about who I am still goes in, but at that point the proof was only that the tests passed.
What I did next: Shipped 0.6 and wrote down the next step: measure it, rather than trust the tests' word for it.
What Claude or another person contributed: The rule came out of my complaint about 0.5.2. Claude Code drafted the reader, the writer and Ask AI.
What I understand now / still do not understand: "Tests pass" was not evidence that the leak was gone. It took a scan with a made-up profile and two controls (2026-12-17) to show it.
Evidence, commit, and next step: commit `e6f1701`. Next step was the final project's validation work.

## 2026-12-17 Predictions before the harness exists
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Write down, before any measuring code existed, what I expected the measurements to show, each with my confidence. The four predictions: 0.6 leaks no identity details; 0.5.2 leaks in at least half the cases; the topic reader is right at least 85% of the time; Pepper makes up fewer user facts than a plain "improve this prompt".
What happened / what I found difficult or checked: My confidences were 95% for the 0.6 leak prediction and 80% for each of the other three.
What I did next: Had PREDICTIONS.md committed on its own, before the harness, so the order is visible in the history.
What Claude or another person contributed: Claude Code proposed the four questions and their thresholds, including the 85% bar, asked me for each confidence and wrote my answers into the file. The confidence figures are mine.
What I understand now / still do not understand: Until the run, nothing showed whether 85% was an easy or a hard bar for a keyword reader.
Evidence, commit, and next step: commit `44a3e0c`. Next step was making sure Pepper uses no API keys at all.

## 2026-12-17 No API keys anywhere
Date (mark retrospective entries): 2026-12-17
What I tried and expected: The course forbids API keys, and I thought Pepper no longer needed one. I asked for it to be checked and made true.
What happened / what I found difficult or checked: Pepper 0.6 still had OpenAI, Anthropic and Gemini key settings in the code, the dashboard and the stored settings. Removing them meant deciding what replaces them. It also meant dealing with keys that older versions had already stored on people's computers.
What I did next: Had every keyed provider removed. Automatic now uses Chrome's on-device AI, else a free service that needs no key, else Pepper's own writer, and None uses no AI. Updating deletes stored keys. Tests check that no code anywhere in the repository mentions an *_API_KEY variable and that the only address the extension contacts is the free service.
What Claude or another person contributed: I set the requirement. Claude Code found the keyed code, drafted the replacement and wrote the tests.
What I understand now / still do not understand: A keyless free service is a dependency I do not control. That turned out to matter the same evening.
Evidence, commit, and next step: commit `903d7ef`; pepper-tests/unit/nokeys.test.js. Next step was the made-up-claim check.

## 2026-12-17 A browser-test wait that never failed
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Convert the browser tests from the keyed providers to the free service, and expect the same results.
What happened / what I found difficult or checked: While converting them, Claude Code noticed that the tests' wait helper returned quietly when it timed out. One check (expecting "From your model" when the panel says "From your AI") had been passing for weeks without testing anything.
What I did next: Every wait now throws on timeout, and that check expects the real text. All browser tests passed again with strict waits. That check was the only one that had been passing silently.
What Claude or another person contributed: Claude Code found it during the conversion and made the waits strict. It is recorded here and in HONEST_RUN.md as a finding about the tests.
What I understand now / still do not understand: A test that cannot fail is worse than no test, because it looks like evidence. I do not know whether other projects' helpers have the same flaw.
Evidence, commit, and next step: commit `903d7ef` (pepper-tests/e2e/browser.test.js, companion.test.js). Next step was the made-up-claim check.

## 2026-12-17 Claims about me that I never made
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Pepper no longer tells the AI who I am, so any claim about me in the AI's rewrite ("I'm a graduate student…") is made up. I wanted Pepper to catch such claims and take them out.
What happened / what I found difficult or checked: The first version missed two cases. "I'm a graduate student in software" got through when I had typed "new grad", because the check counted "grad" as support. "I study at Northeastern" got through because the pattern expected a capital right after "study".
What I did next: Every role word in a claim now needs support in what I typed. The study pattern was fixed. A claimed sentence is taken out and shown as an assumption I can add back or drop. If taking it out would lose part of my request, Pepper uses its own draft instead.
What Claude or another person contributed: Claude Code wrote the check and found both misses by testing it on sentences with known answers. The original complaint, my degree showing up where it didn't belong, is mine.
What I understand now / still do not understand: The check only knows certain sentence shapes. "With 5 years of experience" in the middle of a sentence gets through. It catches some made-up claims, not all of them.
Evidence, commit, and next step: commit `903d7ef`; pepper-tests/unit/claims.test.js; data/eval/cases.json (claims). Next step was the harness.

## 2026-12-17 The free AI stops answering mid-recording
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Record real answers from the free AI for ten cases, three ways each (Pepper now, Pepper 0.5.2, a plain "improve this prompt"), to test my fourth prediction.
What happened / what I found difficult or checked: Every request came back HTTP 400, "Invalid model or alias". Claude Code probed four model names, the service's two older request formats and its new endpoint. All the keyless ones failed the same way, and the new endpoint wants an API key. That also means Pepper's free-AI path was failing for anyone without Chrome's on-device AI.
What I did next: Did not record anything that looks like a result. The 13 refused attempts are saved as evidence. The recorder now probes first and never saves a run where nothing answered as live results. The report says "not recorded" instead of showing zeros. Pepper now leaves the free AI alone for ten minutes after a hard refusal, and it still writes the prompt itself and says why.
What Claude or another person contributed: Claude Code ran the recording and the probes and drafted the changes. Not fabricating a live result is the course's rule and mine.
What I understand now / still do not understand: I don't know whether the outage is temporary. My fourth prediction is untested until it comes back.
Evidence, commit, and next step: data/recorded/outage-2026-12-18.json; commit `903d7ef` and commit `8d0a524`. Next step is to run npm run record -- --probe again later.

## 2026-12-17 First evaluation run, fixes, and the held-out set
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Measure Pepper against labelled cases, with v0.5.2 and v0.6.0 as baselines, behind a privacy and honesty gate that must pass before anything is computed. A held-out set of 30 cases was added after a first computation on the main cases and before any fix, committed with them (commit `8d0a524`), and kept out of any tuning. That first computation used an option that skipped the gate and the log, so it is not in RUN_LOG.md; the option was removed on 2026-12-17 after the review in the last entry.
What happened / what I found difficult or checked: The first recorded run gave topic 54 of 64 on the main cases, no better than v0.5.2's reader, and 24 of 30 on the held-out set. It asked for things only I have with precision 6 of 11: it asked for my code when I only wanted to know how to center a div. The spelling fixer turned "iphone" into "phone". "Photosynthesis" was read as an image request because it starts with "photo". The leak scan showed 51 of 51 requests carrying my made-up person's details for v0.5.2, and 0 of 51 for v0.6.0 and v0.7.0.
What I did next: Had only errors seen in the main cases fixed, never ones in the held-out set. After the fixes the main cases went to 62 of 64. The held-out set went to only 25 of 30, the same as v0.5.2's reader. Its misses are words the reader doesn't know (lasagna, sourdough, MacBook) and misleading words ("best", "running"). They stay unfixed so the held-out set stays held out. (An independent review later found that the asking fix had also broken one held-out case that run 1 got right: h04, "my react component re-renders infinitely", was no longer asked for its code. This entry and VERIFICATION.md first missed that; see the last entry.)
What Claude or another person contributed: Claude Code wrote the harness and the held-out set, made the fixes, and reported the held-out topic result plainly. I set the bar (verify, then reverify, and nothing fabricated) and decide what ships.
What I understand now / still do not understand: Tuning on the cases that measure you makes the number look good and says little. The honest topic accuracy is the held-out one. A keyword reader has a vocabulary ceiling. Whether a small on-device model would read topics better is untested.
Evidence, commit, and next step: commit `3f19cd7` (run 1), commit `99eb811` (fixes), commit `e766831` (run 2); reports/eval-latest.md; RUN_LOG.md. Next step is the Frictional audit and the clean-machine run.

## 2026-12-17 Running the Frictional audit on Windows
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Run the course's Frictional audit on my own machine before handing in.
What happened / what I found difficult or checked: The tool needs a POSIX system (it stopped on a missing os.O_DIRECTORY on Windows) and Docker or Podman for the clean-machine run, and this computer has neither WSL nor Docker. Its first pass said I had no FRICTIONAL.md, no licence, and no usage section in the README.
What I did next: Had the audit run through a small local shim for the POSIX calls, the missing files and sections added (LICENSE arrived in commit `8d0a524`), and a GitHub Actions workflow added that runs the audit with --run on a clean Linux machine.
What Claude or another person contributed: Claude Code wrote the shim and the workflow. The shim stays outside the repository because it only patches the tool for Windows.
What I understand now / still do not understand: The clean-machine result only exists once the workflow runs on GitHub, which needs the branch pushed.
Evidence, commit, and next step: commit `506eee9`; .github/workflows/frictional.yml; frictional-run.json. Next step is to push the branch and read the workflow's report.

## 2026-12-17 Does each check fail on the bug it targets?
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Show that each check fails on the bug it was written for and passes once that bug is fixed, instead of showing only clean runs. I expected the reader's regression tests to fail on the engine from before the fixes, because each one came from an error the first run found.
What happened / what I found difficult or checked: On the engine at commit `8d0a524`, all 7 reader regression tests failed; on the engine after the fixes, all 7 passed. The free AI connector already kept an empty answer apart from a refusal in its code, but no test covered that; the new test fails when the connector is changed to accept an empty answer as a success. One deliberate weakening got past the new doctor check: deleting one assertion went unnoticed, because the same test has another that also fails on the old engine. While outputs were being pasted, the working copy of RUN_LOG.md was reverted by mistake. It was restored from a copy taken minutes before. One passing gate run logged in between was lost; the gate was run again rather than the entry being retyped.
What I did next: Had scripts/against.js added, `npm run doctor` made to repeat the before-and-after check on every run, and the connector test added. The per-test limit stays as it is and is recorded in VERIFICATION.md and HONEST_RUN.md.
What Claude or another person contributed: Claude Code wrote scripts/against.js, the doctor check and the connector test, ran the break attempts, and reported both the weakening that got through and the run-log slip. I asked for every grading point to be checked by the project's own tools and verified twice, and I decide what ships.
What I understand now / still do not understand: A test that passes on broken code tests nothing, and the only way to find out is to run it on the broken code. A check per test can still miss a deleted assertion; checking each assertion on its own is untried.
Evidence, commit, and next step: commit `506eee9`; scripts/against.js; scripts/doctor.js; pepper-tests/unit/background.test.js; HONEST_RUN.md sections 2d and 3a; RUN_LOG.md. Next step is pushing the branch for the clean-machine audit.

## 2026-12-17 An independent review before handing in
Date (mark retrospective entries): 2026-12-17
What I tried and expected: Have the whole repository checked against the course rubric by a reviewer that had not seen the earlier conclusions: a separate Claude Code agent, read-only, given the rubric and the files but not the claims made about them. I expected wording problems, not bugs.
What happened / what I found difficult or checked: It reported 15 problems and 10 smaller ones. Each was checked before anything changed. Two were bugs in Pepper: the spelling fixer turned real words into others ("how do i print a list in python" became "How do I point a list in Python?", shirt became short, sheet became sweet, plane became plan), and a blank request came back as the prompt ".". The words-kept figure could not see the first one, because it checks 66 chosen terms. The rest were in the evidence. VERIFICATION.md said held-out case h04 was "still" not asked for its code, but run 1 had asked for it and the asking fix broke it. The first computation, before the held-out set, was made with an `eval.js --print` option that skipped the gate and the log. The outage record was said to be saved by the recorder, but a one-off command had assembled it. Several documents said "never" where the break attempts show misses, said details "reached the AI" when no AI was called, or wrote work Claude Code did as if I had done it. Two plausibility checks could not fail. The gate's placeholder check had been narrowed (it now skips the test runner's summary line that counts to-do tests) with no note here first, as the recipe asks for any loosened check. Seventeen OneDrive duplicate screenshots carried a device name.
What I did next: Had both bugs fixed with regression tests that fail first (7 of 7 fail on commit `ac66e44`, 7 of 7 pass after), the real-words list built from the hunspell en_US dictionary (scripts/realwords.js), the privacy check extended to the system message, `--print` removed, the two plausibility checks replaced, a blank-input check added, the duplicates removed, and every document corrected. The third run gave the same numbers as the second. The failed-audit path, never exercised before, was tried once on purpose: with the blank-input refusal switched off, the run published nothing (RUN_LOG.md, 2026-12-18T02:23:35Z).
What Claude or another person contributed: I asked for every grading point to be verified and then verified again. Claude Code ran the review agent, checked each finding against the code and the history, made the fixes and corrected the documents. The decision to fix the two bugs before handing in, rather than only record them, follows my instruction that Pepper work properly.
What I understand now / still do not understand: Checks written by the same tool that wrote the code missed things a fresh reader found in one pass. A real word missing from the dictionary can still be "fixed" into another; how often that happens on real prompts is not measured.
Evidence, commit, and next step: commit `f7716af` (fixes), commit `e280449` (run 3); pepper-tests/unit/realwords.test.js; scripts/realwords.js; VERIFICATION.md items 10 to 13; HONEST_RUN.md sections 2g and 3a. Next step is pushing the branch for the clean-machine audit.

## 2026-12-18 Pushing, merging, and the audit on GitHub
Date (mark retrospective entries): 2026-12-18
What I tried and expected: Push the branch, open the pull request, merge it into main with a merge commit so that every commit these documents cite stays in the history, and then read the Frictional audit that GitHub runs on main. I expected the same process figures as the local preview of the branch.
What happened / what I found difficult or checked: All three checks passed on the pull request: the unit tests, gate and doctor; the browser tests in Chromium; and the Frictional audit, whose fresh container ran `npm test` with the network off. Before merging, the changelog was found to list 0.6.0 below 0.5.0, and that was moved into date order (commit `24dfa93`). After the merge, the audit on main matched only 10 of this log's 21 commit references and did not find the commit VERIFICATION.md names. It walks first parents only, and the pull request's merge commit has the old main as its first parent, so every branch commit sat on a side branch the audit does not read.
What I did next: Had a second merge made on the branch, with the branch as its first parent and the same tree as the pull request's merge (10ecbdb), and main fast-forwarded to it. No commit was rewritten and nothing was force-pushed. The audit on main then read 30 first-parent commits, matched 21 of 21 references, found the candidate commit, and passed its clean-container test phase (GitHub Actions run 50322950024).
What Claude or another person contributed: I gave the instruction to push, merge and run the audit on GitHub. Claude Code made the pushes, the merge and the release, read the audit's report, traced the missing references to the first-parent walk, proposed the second merge, checked it with the local preview before pushing, and drafted this entry for me to confirm.
What I understand now / still do not understand: How a branch is merged changes what a reader of the history can see, even when every commit is still there; a fast-forward would have avoided it. I don't know which branch or commit the course will audit. Main and the branch now give the same result.
Evidence, commit, and next step: commit `24dfa93` (changelog order); the second merge, 10ecbdb, which changes no file, so the audit's history reader does not list it; https://github.com/amoghmaddur/pepper-ai-prompter/pull/1; the frictional-report artifact of GitHub Actions run 50322950024; VERIFICATION.md item 14. Next step is signing ATTESTATION.md.
