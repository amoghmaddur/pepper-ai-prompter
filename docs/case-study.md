# Pepper: a prompt rewriter that writes from what you want, never from who you are

A case study of Pepper 0.7, a browser extension, and the harness I built to check it. The web version of this page is [demo/case-study.html](../demo/case-study.html). The code and all the evidence are in [the repository](https://github.com/amoghmaddur/pepper-ai-prompter).

## In short

Pepper rewrites a rough message to an AI chat into a clear one and puts it back in the chat box. You still press send. Version 0.5.2 sent the user's whole profile with every request, and the AI used it where it didn't belong. Version 0.7 sends none of it. On the same 51 test requests, a made-up person's details went into all 51 of the requests 0.5.2 would send to an AI, and into none of the requests 0.7 would send. The requests were built offline by each version's own code; no AI was called. A positive and a negative control show that the scan behind those numbers works. What the harness cannot tell you is whether Pepper's rewrites get better answers. Nothing in the repository measures that, and this page doesn't claim it.

## The problem

The person I built it for is someone who uses ChatGPT, Claude or Gemini every day, starting with me. They type something rough, like "write a cover letter for the stripe new grad swe role", and get a generic answer back. Fixing the prompt by hand every time is slow, so they stop doing it.

Earlier versions of Pepper fixed vagueness the obvious way. They asked a few questions at setup (your role, your field, your goals) and sent those answers along with every request, with an instruction to use only what was relevant. That created two problems, and they are the ones this version attacks:

- **A privacy cost.** Personal details went to a third-party AI on every request, including requests that had nothing to do with them.
- **A correctness risk.** The AI used the details anyway. My degree and "software engineer" turned up in prompts about other things. In a cover letter, a sentence like "I'm a graduate student in software" is a claim made in your name that you never typed.

Earlier versions also asked for an API key, which is a liability to anyone who pastes one into a browser extension.

## What I built

Pepper 0.7 is a Chrome, Brave and Edge extension (Manifest V3). It has no API keys and no server.

```mermaid
flowchart LR
  A["You type a rough message<br/>in an AI chat box"] --> B["core.js reads it:<br/>kind, topic, details given,<br/>what only you can add"]
  B --> P["Pepper's own writer<br/>drafts a version at once"]
  B --> D{"Which AI is there?"}
  D -->|"Chrome's on-device AI"| E["rewrite on this computer"]
  D -->|"none on the device"| S["secretIn: text shaped like a key,<br/>password or card number stops here"]
  S --> F["free keyless AI<br/>(text.pollinations.ai, marked private)"]
  E --> X["dropInvented: claims about you<br/>that you never typed come out"]
  F --> X
  F -.->|"refused, empty or too slow"| P
  S -.->|"stopped"| P
  X --> Z["the rewrite goes into the box;<br/>you press send"]
  P --> Z
```

In a few sentences:
- A rule-based reader (`pepper-extension/lib/core.js`) works out what kind of request it is, what it's about, which details you gave, and what only you could add. It runs instantly, offline, and can say why it read a request the way it did.
- Pepper's own writer drafts a prompt from that reading straight away. If an AI is available, the AI rewrites it, using the reading as hints: Chrome's on-device AI first, then a free service that needs no key. Pepper never tells the AI who you are.
- Two checks guard the AI path. `secretIn` keeps text in the credential, ID and card-number shapes it knows away from the free service. `dropInvented` takes out claims about you that you never typed, in the sentence shapes it knows, and shows them as assumptions you can add back. Both miss shapes they don't know (see Failure modes).
- Pepper never presses send.

The harness beside it runs offline with no model and no key:
- labelled cases;
- the v0.5.2 and v0.6.0 engines, copied from the repository's own history, as baselines;
- an ethics gate (privacy and honesty) that must pass before anything is computed;
- a plausibility audit that must pass before anything is published;
- a doctor that recomputes every published number and fails if one differs.

## The measurable improvement

**Who-you-are details in the requests sent to the AI: 51 of 51 in v0.5.2, 0 of 51 in v0.7.0.**

The harness gives a made-up person 9 distinctive details, runs the same 51 everyday requests through each version, and scans every AI request and every draft for those details. Each request is built by that version's own code exactly as it would be sent; the scan reads it before anything is sent, so no AI is needed. A scan that finds nothing could just be broken, so two controls run with it. The positive control requires the scan to catch v0.5.2, which it does in 51 of 51 requests. The negative control requires 0 hits when there is no profile, so the scan isn't matching words that are in the requests anyway. v0.6.0 also scores 0 of 51. v0.5.2's own drafts carried the details in 15 of 51, or 29.4%.

What did not improve, stated with the same care:
- **Reading the topic of a new request.** On 30 held-out cases, written before any fix and never used to choose one, Pepper reads the topic right in 83.3% (25 of 30). That is the same as v0.5.2's reader. On the main cases it scores 96.9%, but that figure is inflated, because the fixes were chosen from those cases. It was 84.4% before them.
- **Asking for what only you have, on new requests.** The fix that stopped Pepper asking for code it didn't need also stopped it asking for the code in one held-out request that needed it ("my react component re-renders infinitely, help"). On the held-out set it now asks in 1 of the 2 cases that need it; before the fixes it asked in both, with one false alarm.
- **Live answers.** On the evening the comparison against a plain "improve this prompt" instruction was to be recorded, the free AI refused all 13 requests. Nothing was estimated in their place.

The harness also catches the bugs it was built for. The reader's seven regression tests came from errors the first run found on the main cases; all seven fail on the engine before the fixes and pass after them. Seven more came from an independent review before handing in, which found that the spelling fixer turned real words into others ("how do i print a list" became "How do I point a list") and that a blank request came back as the prompt ".". Those fail on the engine before the fix and pass after it. `npm run doctor` repeats both checks on every run.

## Verified and inferred

| Verified by a script, from records in the repository | A judgment, and labelled as one | Not known |
|---|---|---|
| The leak scan's counts for v0.5.2, v0.6.0 and v0.7.0, with both controls | The expected answer for each case. These were drafted with Claude Code under my direction, the same tool that drafted the reader, and adopted as labels. | Whether a rewrite gets a better answer from an AI |
| Topic, kind and asking accuracy on the labelled cases, including the held-out set | Whether a detail is something "only you have", which decides when Pepper should ask | What real people type: Pepper collects nothing |
| What the privacy and claim checks catch on known shapes: 8 of 8 and 10 of 10, with no false alarms | The expected outcome of each break attempt, written before it ran | How Chrome's on-device AI rewrites, since the harness can't reach it |
| That every published number matches a fresh recompute, and that the regression tests fail before the fixes | My confidence in each prediction, given before the harness existed | Whether the free AI's outage was temporary |

[ATTESTATION.md](../ATTESTATION.md) traces every number to the script and the record behind it.

## Failure modes

- **Drift.** The code changes and the report doesn't. Each report stores the sha256 of every input, and the doctor fails until the evaluation runs again.
- **Claims in shapes the check doesn't know.** In deliberate break attempts, 2 of the 6 claims meant to be caught got past the made-up-claim check, such as "Highlight my 5 years of experience".
- **Secrets in shapes the check doesn't know.** 3 of the 6 secrets in the privacy break attempts got through: a password with no digit, a key with spaces in it, and a key split over two lines. File names, unlike file text, do go to the free AI.
- **A real word "fixed" into another.** Before the last fix, the spelling fixer turned "print" into "point". The words-kept figure couldn't see it, because it checks 66 chosen terms. Pepper now leaves alone every word in a standard English dictionary (SCOWL); a word missing from it can still be changed.
- **A third-party AI that changes or stops.** On 2026-12-17 the free service refused every request. Pepper falls back to its own writer and says so, and the browser tests check that path.
- **Labels that share the reader's blind spots.** The same tool drafted both. The held-out set, the v0.5.2 baseline and the arguable-case figures expose some of that, but no second person labelled the cases.
- **Mock sites.** The browser tests run against local copies of the AI sites. A real redesign could break Pepper's box detection with no test failing.

## The one limitation it cannot verify

**Whether a Pepper rewrite gets you a better answer from the AI.** That needs people rating real answers to the original and the rewritten prompt, without knowing which is which. The repository has no such data. The live recording that would have been a first step was blocked by the outage. Every accuracy figure above describes how Pepper reads and rewrites requests on labelled cases. None of them describes answer quality.

## Try it

- **In the browser, nothing to install:** [the playground](https://amoghmaddur.github.io/pepper-ai-prompter/) runs the same `core.js` the extension ships, with no AI, and nothing typed leaves the page.
- **From a fresh clone,** with Node.js 22 or newer and nothing else:

  ```sh
  git clone https://github.com/amoghmaddur/pepper-ai-prompter.git
  cd pepper-ai-prompter
  npm test
  npm run doctor
  node scripts/against.js 8d0a524 pepper-tests/unit/reader.test.js
  ```

  The last command runs the reader's regression tests against the engine as it was before the fixes. All seven fail there.
- **The extension:** load the `pepper-extension` folder unpacked (instructions in the README). A walkthrough video, recorded with an earlier version (0.5.1), is in `demo/media/`.

## How I worked

The idea, the verification, the orchestration and the oversight are mine. I used Claude Code (Claude Opus 5.5) as a directed tool. It drafted the code, the tests, the case files and first drafts of the documents, ran the checks, and reported what failed. I found many of the problems that drove each version by using Pepper myself; others came from reviews and from the course's rule against API keys. I gave each prediction its confidence before the harness existed, and decided what shipped and what was cut. I stayed skeptical of what the tool reported and asked for every result to be verified, then verified again. That second pass, an independent review, found the spelling bug and a misdescribed held-out case that the first pass had missed. One prediction missed outright: I expected the topic reader to reach the 85% bar, and on new requests it didn't.

## What's next

1. Record live answers once the free AI answers again (`npm run record -- --probe`, then `npm run record`), to test the fourth prediction.
2. Run a small blind rating study of answers to original and rewritten prompts. That is the only way to address the limitation above.
3. Have the cases labelled a second time, by someone independent.
4. Turn the break attempts that got through into new held-out cases before fixing the checks, so the fixes can be measured honestly.
