# Pepper: the personal AI prompter

Version 0.7.0 · a Chrome, Brave and Edge extension (Manifest V3) · MIT licence · no API keys, no server

[![Tests](https://github.com/amoghmaddur/pepper-ai-prompter/actions/workflows/tests.yml/badge.svg)](https://github.com/amoghmaddur/pepper-ai-prompter/actions/workflows/tests.yml)
[![Frictional audit](https://github.com/amoghmaddur/pepper-ai-prompter/actions/workflows/frictional.yml/badge.svg)](https://github.com/amoghmaddur/pepper-ai-prompter/actions/workflows/frictional.yml)

## Why do you believe it?

This README answers that question in four parts. It says what Pepper is, how to run it from a fresh clone, how I checked it (results included, each with the command that reproduces it), and why I built it this way. The results table in part 3 is written by a script, not by hand, and `npm run doctor` fails if anyone edits it or the report behind it. Counts quoted in the prose, such as "51 of 51", are not recomputed that way; [ATTESTATION.md](ATTESTATION.md) traces each one to the script that printed it.

### 1. What it is (overview)

Pepper is a browser extension for people who talk to AI chats.

**What it does in a chat box.** You type a rough message into ChatGPT, Claude, Gemini, Perplexity or Copilot, then click Improve. Pepper reads what you typed:
- what kind of request it is (a task, a question, a follow-up or a search);
- what it's about;
- which details you gave;
- what only you could add.

Then it rewrites the message so the AI understands exactly that, and puts it back in the box. You still press send. In a site's search box, Pepper does the same for a search.

**The problem it solves.** I built it because my own prompts were vague, and fixing them by hand every time was slow. The earlier versions taught me a second problem: Pepper itself was putting my job and my degree into prompts that had nothing to do with them. So the rule since 0.6 is that **Pepper writes from what you want, never from who you are.** In 0.7 it also checks the AI's rewrite for claims about you that you never typed, and takes out the ones written in sentence shapes it knows. The break attempts in [`HONEST_RUN.md`](HONEST_RUN.md) show two shapes it misses.

**Who writes the rewrite.** Three writers, in this order, and Pepper tells you which one wrote each prompt:
1. Chrome's on-device AI, when the computer has it. Nothing leaves the machine.
2. A free AI service that needs no key (`text.pollinations.ai`). Text that Pepper's privacy check recognises as a password, key, card or ID number is not sent to it, and neither is file text (file names are). The check knows certain shapes: a password with no digit, or a key with spaces in it, gets through (HONEST_RUN.md, section 3b).
3. Pepper's own rule-based writer, which needs no AI at all. Choose "None" in settings and Pepper uses only this.

**What else is in the extension:**
- a writing helper that fixes selected text on any page;
- Ask AI, which explains a selection and suggests questions to ask next;
- a Pocket for files, links and your details;
- a form filler for job applications that never submits.

**What it is not:**
- It doesn't send messages for you.
- It doesn't collect anything: there is no server, and everything is stored in your browser. See [PRIVACY.md](pepper-extension/PRIVACY.md).
- It has no measured effect on how good the AI's answers are. Nothing here claims one.

### 2. How to run it

#### Requirements

- Node.js 22 or newer (the test command relies on Node expanding `*.test.js` itself, which Node 20 doesn't do on Windows), and Git. The tests and the validation harness need nothing else: no `npm install`, no model, no key, no internet.
- Chrome, Brave or Edge, to use the extension.
- Only for the browser tests: one `npm install` and Playwright's Chromium (see below).

#### Install and test from a fresh clone

```sh
git clone https://github.com/amoghmaddur/pepper-ai-prompter.git
cd pepper-ai-prompter
npm test
```

`npm test` runs the extension's unit tests and the harness's own tests, offline. The AI's answers are mocked.

#### Usage: load the extension

1. Open `chrome://extensions` (Brave: `brave://extensions`; Edge: `edge://extensions`).
2. Turn on Developer mode.
3. Click **Load unpacked** and choose the `pepper-extension` folder.
4. Pepper opens its short setup. Then go to chatgpt.com (or Claude, Gemini, Perplexity or Copilot), type a rough message and click **Improve** next to the box, or the peppercorn.

Pepper works with no AI at all ("None"). In "Automatic", the default, it uses Chrome's on-device AI when the browser offers it, and otherwise the free AI.

#### Run the checks

```sh
npm run doctor -- --pre
npm test
npm run eval
npm run doctor
```

What each command does:
- `npm run doctor -- --pre` is the ethics gate on its own:
  - privacy: no credentials in the files or in git history, no personal email addresses, no private files, and `.gitignore` covers private data;
  - honesty: the version is consistent, there are no placeholders, the AI-instructions file and human card match, every named command exists, every report was written by a script, and every percentage in the docs traces to a script-written report or the run log (a confidence or a bar has to say so on its line).
- `npm run eval` runs the gate first and refuses to go on if any check fails. Then it computes every number from the records and runs a plausibility audit. Only if the audit passes does it write `reports/eval-latest.md` and `.json` and update the results and examples in this README. Either way it appends to `RUN_LOG.md`.
- `npm run doctor` runs the gate again, recomputes the latest report, checks that its plausibility audit passed, and checks this README against it. It also checks that both sets of regression tests (the reader's, and the spelling and blank-input ones) still fail on the engine from before their fixes, so a test weakened until it passes on broken code fails the doctor. Its `RUN_LOG.md` entry says when files other than the log had uncommitted changes.
- `npm run verify` runs all four in order and stops at the first failure.
- `npm run break` runs the deliberate break attempts in [`HONEST_RUN.md`](HONEST_RUN.md): inputs written to get past the checks. It prints what happened and changes nothing.
- `node scripts/against.js 8d0a524 pepper-tests/unit/reader.test.js` runs one test file against the prompt engine as it was at an earlier commit, here the one before the reader fixes. It changes no file. `node scripts/against.js ac66e44 pepper-tests/unit/realwords.test.js` does the same for the spelling and blank-input fixes.
- `node scripts/realwords.js <en_US.dic> <en_US.aff>` rebuilds the list of real English words the spelling fixer leaves alone, from the hunspell en_US dictionary (SCOWL). It needs a copy of that dictionary; MiKTeX and LibreOffice install one.
- `npm run record -- --show c01` prints exactly what Pepper sends to the AI for one case (and what v0.5.2 and a plain instruction would send), offline. It sends nothing.

#### Browser tests (optional)

```sh
cd pepper-tests
npm install
npx playwright install chromium
npm run test:browser
```

These run in a real Chromium with the extension loaded, against mock copies of the AI sites, with the AI mocked.

#### What needs a model or the internet

| Step | Needs a model? | Needs the internet? |
|---|---|---|
| `npm test` | No: AI answers are mocked | No |
| `npm run doctor`, `npm run eval` | No: the live numbers come from a saved recording | No |
| `npm run test:browser` | No: the AI is mocked | Only for the one-time `npm install` and Chromium download |
| `npm run record` | Yes: the free AI at text.pollinations.ai (no key). `--show` needs no model | Yes, except `--show` |
| Using the extension | Optional: Chrome's on-device AI or the free AI; "None" uses neither | Only for the free AI |

### 3. How I validated it (tests and verification)

**Known-answer cases.**
- [`data/eval/cases.json`](data/eval/cases.json) has labelled chat requests, junk and prompt-injection attempts, follow-ups, searches, Ask AI selections, and two sets of sentences for the made-up-claim check (claims to catch, claims to leave alone).
- [`data/eval/heldout.json`](data/eval/heldout.json) is a second set, written after a first computation on the main cases and before any fix. That first computation was made with an option that skipped the gate and the log, so it is not in `RUN_LOG.md`; the option has since been removed. No fix was chosen from the held-out set.
- Each label is the answer a person would expect from the request, fixed before the harness ran. Where two answers are both fair, the case lists both and is marked arguable, and the report also gives the accuracy with those cases left out.
- The cases were drafted with Claude Code under my direction, the same tool that drafted the reader. That shared origin is a known risk (failure mode 4 in [the card](recipes/pepper.card.md)); the held-out set and the v0.5.2 baseline are there to expose it.

**Both kinds of error.**
- Topics: per-topic precision and recall.
- Asking: asking you when it shouldn't, and not asking when it should.
- The privacy check: misses, and false alarms on ordinary requests.
- The made-up-claim check: misses, and false alarms.
- The identity scan has two controls:
  - a negative control: with no profile, nothing may match;
  - a positive control: v0.5.2, which sent the profile, must be caught.

**Baseline comparison.** The same cases go through Pepper v0.5.2 and v0.6.0, copied from this repository's own history into [`data/baseline/`](data/baseline/) with their sha256 hashes. The live comparison adds a plain "improve this prompt" instruction on the same free AI.

**Each check fails on the bug it targets.** A check that passes on broken code tests nothing, so each one was also run on the broken version:
- The leak scan catches v0.5.2, which sent the profile, in 51 of 51 AI requests, and finds nothing in v0.6.0 or v0.7.0 (0 of 51 each, in the results below).
- The reader's seven regression tests, written with the fixes for the errors the first run found on the main cases, fail 7 of 7 on the engine before the fixes (commit `8d0a524`) and pass 7 of 7 after them (commit `99eb811`).
- Seven more cover two errors an independent review found after the second run: the spelling fixer turned real words into others ("how do i print a list" became "How do I point a list"), and a blank request came back as the prompt ".". They fail 7 of 7 on the engine at commit `ac66e44` and pass 7 of 7 after the fix (commit `f7716af`). `scripts/against.js` shows both sets, and `npm run doctor` repeats them on every run.
- The doctor fails when a number in the report or a result in this README is edited by hand, or when a document has a percentage that appears in no script-written report. It passes again once the edit is undone.
- The plausibility audit stops a run that turns a blank request into a prompt. With that refusal switched off for one run, `npm run eval` published nothing and exited with code 1.

The outputs are pasted in [`HONEST_RUN.md`](HONEST_RUN.md).

**Results.** Written by `npm run eval`, from the third run (commit `f7716af`), which gave the same numbers as the second. The full report, including every case Pepper got wrong, is [`reports/eval-latest.md`](reports/eval-latest.md).

<!-- results:start -->
<!-- written by scripts/eval.js from reports/eval-latest.json; rerun `npm run eval` to refresh. Do not edit by hand: `npm run doctor` checks it. -->
| What was checked | Result | Cases | Source |
|---|---|---|---|
| Topic read correctly (an arguable case accepts either listed answer) | 96.9% (62/64) | 64 | script output |
| Topic read correctly, arguable cases left out | 95.7% (45/47) | 47 | script output |
| Same cases through v0.5.2's topic reader (baseline) | 84.4% (54/64) | 64 | script output |
| Held-out cases (written before any fix): topic read correctly | 83.3% (25/30); v0.5.2 reader 83.3% | 30 | script output |
| Kind of request read correctly (task, question, follow-up) | 100.0% (54/54) | 54 | script output |
| Asks you only for what only you have: precision / recall | 100.0% / 100.0% | 47 | script output |
| Your own words kept in Pepper's draft | 100.0% (66/66 terms) | 66 | script output |
| Who-you-are details sent to the AI, by version | v0.5.2 100.0% · v0.6.0 0.0% · v0.7.0 0.0% | 51 | script output |
| Who-you-are details in Pepper's own draft, by version | v0.5.2 29.4% · v0.6.0 0.0% · v0.7.0 0.0% | 51 | script output |
| Drafts opening with the same three words (lower is less template) | v0.5.2 15.7% · v0.7.0 11.8% | 51 | script output |
| Searches kept as short, one-line searches with your terms | 100.0% (8/8) | 8 | script output |
| Privacy check before the free AI: catches / false alarms | 100.0% / 0.0% | 8 + 10 | script output |
| Made-up-claim check: catches / false alarms | 100.0% / 0.0% | 10 + 12 | script output |
| Live answers from the free AI | not recorded: 13 of 13 requests refused (HTTP 400 ×12, HTTP 401 ×1) on 2026-12-18 | 13 attempts | missing; the failed attempt is recorded in data/recorded/outage-2026-12-18.json |
<!-- results:end -->

**Reproduce every number:** run `npm run eval`, offline, then `npm run doctor`, which recomputes it all. [`ATTESTATION.md`](ATTESTATION.md) has the boundary table. It says, for every number, which record and script it comes from, and whether it is a record, a script output, my input, a model's output or missing.

**The deliberate break attempts, the plausibility audit and the pasted terminal output** are in [`HONEST_RUN.md`](HONEST_RUN.md). My predictions, made before the harness existed, and how they turned out are in [`PREDICTIONS.md`](PREDICTIONS.md).

**What these checks can't tell you:**
- whether a rewrite gets a better answer from the AI;
- how Pepper does on what real people type (the cases were written for this harness);
- whether every word you typed survives: "words kept" checks 66 chosen terms, and it missed the spelling fixer changing real words, which the review found;
- how the free AI behaves on another day: on the evening of 2026-12-17, US Eastern (2026-12-18 in UTC, the date in the record), it refused every keyless request, so the live comparison couldn't be recorded (the refusals are saved in [`data/recorded/outage-2026-12-18.json`](data/recorded/outage-2026-12-18.json));
- anything about Chrome's on-device AI, which the harness can't reach.

### 4. Why it's built this way (decisions and what I rejected)

- **No API keys.** Versions 0.4 to 0.6 asked for an OpenAI, Anthropic or Gemini key.
  - I rejected that because a key stored in a browser extension is a liability to the person who pastes it in, and the course this was built for forbids keys.
  - 0.7 deletes old keys on update, and a test checks that no code anywhere in the repository reads an `*_API_KEY` variable.
- **Who you are is never sent.** v0.5.2 sent the whole profile with every request and trusted the AI to use only what fit.
  - It didn't. My degree and "software engineer" turned up in prompts that had nothing to do with them.
  - I rejected "use only what's relevant" instructions as the safeguard. Now nothing about who you are goes in. A check after the AI catches claims it makes up anyway.
- **On-device first, then a keyless free service, then Pepper's own writer.**
  - `claude -p` isn't possible, because a browser extension can't run a command-line program.
  - Ollama would need every user to install it and allow the extension's origin. I couldn't test it on the machine this was built on, so it is "not implemented yet" rather than shipped untested.
  - My own server would put people's prompts on a machine I control, which I rejected.
  - The free service is the part I can't control. It failed on the day I tried to record it. Pepper's own writer is always there, and "None" uses no AI at all.
- **Pepper never presses send.** I rejected auto-send. A rewrite can misread you, so you see it first.
- **A rule-based reader, not a model, for the first read.** It is instant, works offline, can be tested case by case, and can say why it read something the way it did. When an AI is available, the AI does the rewriting, with Pepper's reading as hints.
- **Labelled test cases, not user data.** Pepper collects nothing, by design. The price is that the accuracy describes these cases, not real traffic (see failure mode 4 in [the card](recipes/pepper.card.md)).

## Example

Pepper's own writer (no AI), from the current code. `npm run eval` regenerates this block and `npm run doctor` checks it.

<!-- example:start -->
<!-- written by scripts/eval.js from the current code (Pepper's own writer, no AI); `npm run doctor` checks it -->

**You type to ChatGPT:** `write a cover letter for the stripe new grad swe role`

**Pepper writes:**

```text
You're an experienced recruiter and career coach. Write a cover letter for the stripe new grad swe role. Include an opening about why this role and company, not a generic line; 2–3 of my strongest real experiences matched to the job's requirements; and [brackets] for anything you need from me. Keep it under 350 words, confident and specific. Keep a professional tone, no em dashes. If you need the job description and my background, ask me for them first.
```

**What you meant, as Pepper read it:** You want the AI to write a cover letter for the stripe new grad swe role.

**You type to ChatGPT:** `chiken curry recipe spicy`

**Pepper writes:**

```text
You're an experienced home chef. Give me a complete, authentic recipe for a spicy chicken curry. Include ingredients with exact quantities for 4 servings, with good substitutes for anything hard to find or not fresh (fresh vs. dried, whole vs. ground spices) and how each swap changes the taste; prep first (marinating, chopping, grinding or roasting the masala), then numbered cooking steps with times and heat levels; how to tell each stage is right: colour, smell, texture and consistency; and how to make it hotter or milder to taste. Assume a normal home kitchen and ingredients from an ordinary grocery store.
```

**What you meant, as Pepper read it:** You want a complete, authentic recipe for a spicy chicken curry.

**You type in a search box:** `chiken curry recipie`

**Pepper writes:**

```text
chicken curry recipe
```

**What you meant, as Pepper read it:** You're looking for a recipe: chicken curry.
<!-- example:end -->

The walkthrough video and GIF in [`demo/media/`](demo/media/) were recorded with v0.5.1. The panel has changed since.

## Project layout

| Folder | What's in it |
|---|---|
| `pepper-extension/` | The extension: `lib/core.js` (the prompt engine and both checks), `background.js` (the only code that touches the network), `content.js` (the panel), the dashboard and the setup. |
| `pepper-tests/` | Unit tests (`node --test`) and browser tests (Playwright, real Chromium, mock sites). |
| `scripts/` | The harness: `eval.js`, `doctor.js`, `record-live.js`, `lib/gate.js`, `lib/metrics.js` and their tests; `break.js` (the break attempts), `against.js` (runs a test against an older engine) and `realwords.js` (builds the spelling fixer's list of real words). |
| `recipes/` | [The instructions for an AI agent](recipes/pepper.recipe.md) and [the card for a person](recipes/pepper.card.md). |
| `data/` | The cases, the made-up test profile, the baselines and the recordings. `data/private/` is gitignored. |
| `reports/` | The latest evaluation report, written by `scripts/eval.js`. It is an output, never an input: `npm run doctor` recomputes it from the records and fails if it differs. |
| `output/` | A timestamped copy of every run (gitignored). |
| `docs/`, `demo/` | [The case study](docs/case-study.md), [the pull request's description](docs/pull-request.md), the playground on GitHub Pages (`demo/index.html`, with the case study as `demo/case-study.html`), and older planning drafts in `docs/archive/`. |
| top level | The evidence: [`FRICTIONAL.md`](FRICTIONAL.md) (process log), [`PREDICTIONS.md`](PREDICTIONS.md), [`VERIFICATION.md`](VERIFICATION.md), [`CONTRIBUTIONS.md`](CONTRIBUTIONS.md), [`ATTESTATION.md`](ATTESTATION.md), [`HONEST_RUN.md`](HONEST_RUN.md), [`RUN_LOG.md`](RUN_LOG.md), and `frictional-run.json` (the clean-machine run spec for the Frictional audit). |

## AI use

The idea, the direction, the verification and the oversight are mine. I used Claude Code (Claude Opus 5.5) as a directed tool.

What I did:
- had the idea, and decided what Pepper should do and what it must never do;
- found many of the problems that drove each version by using Pepper myself (vague rewrites, too many clicks, my own details leaking into prompts); others came from reviews (of v0.4, and an independent review before handing in) and from the course's rule against API keys;
- directed Claude Code through each change and set the checks every change had to pass;
- gave each prediction its confidence before the harness existed;
- stayed skeptical of what the tool reported, checked the results, and decided what shipped and what was cut;
- sign the attestation. The tool does not certify its own work.

What Claude Code did, under my direction: drafted the code, the tests, the harness scripts, the case files and first drafts of the documents, ran the checks, ran an independent review of the repository against the course rubric, and reported what failed.

Pepper itself calls an AI only as described in part 1, never with a key. The details, including what I accepted, changed and rejected, are in [`CONTRIBUTIONS.md`](CONTRIBUTIONS.md) and [`FRICTIONAL.md`](FRICTIONAL.md).

## License

MIT. See [LICENSE](LICENSE).
