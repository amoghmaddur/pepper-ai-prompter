# Run log

One entry per run of `npm run eval` (and of `npm run doctor`), appended by the scripts. Entries are never edited.

## 2026-12-18T00:53:28Z · eval · commit 8d0a524
- Gate: 13/13 checks passed (privacy 6, honesty 7)
- Plausibility audit: 5/5 passed
- Topic 84.4% (54/64); strict 89.4%; v0.5.2 reader 84.4%. Held-out topic 80.0% (24/30). Kind 96.3%. Ask precision 54.5%, recall 85.7%.
- Sent to the AI with who-you-are details: v0.5.2 100.0% · v0.6.0 0.0% · v0.7.0 0.0%
- Live: not recorded; 13/13 requests refused (data/recorded/outage-2026-12-18.json)
- Written: reports/eval-latest.json, reports/eval-latest.md, output/eval-20261218T005328Z.json, README.md (results and examples)

## 2026-12-18T00:53:36Z · doctor · commit 8d0a524
- PASS: 17/17 checks passed

## 2026-12-18T00:57:29Z · eval · commit 99eb811
- Gate: 13/13 checks passed (privacy 6, honesty 7)
- Plausibility audit: 5/5 passed
- Topic 96.9% (62/64); strict 95.7%; v0.5.2 reader 84.4%. Held-out topic 83.3% (25/30). Kind 100.0%. Ask precision 100.0%, recall 100.0%.
- Sent to the AI with who-you-are details: v0.5.2 100.0% · v0.6.0 0.0% · v0.7.0 0.0%
- Live: not recorded; 13/13 requests refused (data/recorded/outage-2026-12-18.json)
- Written: reports/eval-latest.json, reports/eval-latest.md, output/eval-20261218T005729Z.json, README.md (results and examples)

## 2026-12-18T00:57:45Z · doctor · commit 99eb811
- PASS: 17/17 checks passed

## 2026-12-18T01:11:44Z · doctor --pre · commit e766831
- FAIL: 13/14 checks passed. Failed: every percentage in the docs traces to a script-written report or the run log

## 2026-12-18T01:11:52Z · doctor --pre · commit e766831
- PASS: 14/14 checks passed

## 2026-12-18T01:23:22Z · doctor --pre · commit e766831
- PASS: 14/14 checks passed

## 2026-12-18T01:23:36Z · doctor --pre · commit e766831
- PASS: 14/14 checks passed

## 2026-12-18T01:23:44Z · doctor · commit e766831
- FAIL: 17/19 checks passed. Failed: every number in the report matches a fresh recompute; the README results block is exactly what the report says

## 2026-12-18T01:23:52Z · eval refused by the gate · commit e766831
- FAIL [privacy] git status: nothing private waiting to be committed: notes.txt

## 2026-12-18T01:23:59Z · doctor --pre · commit e766831
- FAIL: 13/14 checks passed. Failed: every percentage in the docs traces to a script-written report or the run log

## 2026-12-18T01:24:06Z · doctor · commit e766831
- FAIL: 17/19 checks passed. Failed: every percentage in the docs traces to a script-written report or the run log; the README results block is exactly what the report says

## 2026-12-18T01:25:54Z · doctor --pre · commit e766831
- FAIL: 13/14 checks passed. Failed: no placeholders in the docs

## 2026-12-18T01:25:58Z · doctor --pre · commit e766831
- FAIL: 13/14 checks passed. Failed: no placeholders in the docs

## 2026-12-18T01:26:08Z · doctor --pre · commit e766831
- PASS: 14/14 checks passed

## 2026-12-18T01:37:35Z · doctor --pre · commit e766831
- PASS: 14/14 checks passed

## 2026-12-18T01:37:47Z · doctor · commit e766831
- PASS: 20/20 checks passed

## 2026-12-18T01:37:48Z · doctor · commit e766831
- PASS: 20/20 checks passed

## 2026-12-18T01:38:08Z · doctor · commit e766831
- FAIL: 19/20 checks passed. Failed: the reader's regression tests fail on the engine before its fixes (commit 8d0a524) and pass on this one

## 2026-12-18T01:38:09Z · doctor · commit e766831
- PASS: 20/20 checks passed

## 2026-12-18T01:43:34Z · doctor · commit e766831
- FAIL: 19/20 checks passed. Failed: every percentage in the docs traces to a script-written report or the run log

## 2026-12-18T01:43:56Z · doctor · commit e766831
- PASS: 20/20 checks passed

## 2026-12-18T01:46:01Z · doctor · commit e766831
- PASS: 20/20 checks passed

## 2026-12-18T01:47:29Z · doctor --pre · commit 506eee9
- PASS: 14/14 checks passed

## 2026-12-18T01:47:31Z · doctor · commit 506eee9
- PASS: 20/20 checks passed

## 2026-12-18T01:48:02Z · doctor --pre · commit 506eee9
- PASS: 14/14 checks passed

## 2026-12-18T01:51:40Z · doctor --pre · commit 1741e61
- PASS: 14/14 checks passed

## 2026-12-18T01:52:04Z · doctor · commit 1741e61
- PASS: 20/20 checks passed

## 2026-12-18T02:22:58Z · doctor --pre · commit ac66e44 (with uncommitted changes)
- PASS: 14/14 checks passed

## 2026-12-18T02:23:14Z · eval · commit f7716af
- Gate: 14/14 checks passed (privacy 6, honesty 8)
- Plausibility audit: 6/6 passed
- Topic 96.9% (62/64); strict 95.7%; v0.5.2 reader 84.4%. Held-out topic 83.3% (25/30). Kind 100.0%. Ask precision 100.0%, recall 100.0%.
- Sent to the AI with who-you-are details: v0.5.2 100.0% · v0.6.0 0.0% · v0.7.0 0.0%
- Live: not recorded; 13/13 requests refused (data/recorded/outage-2026-12-18.json)
- Written: reports/eval-latest.json, reports/eval-latest.md, output/eval-20261218T022314Z.json, README.md (results and examples)

## 2026-12-18T02:23:35Z · eval stopped by the plausibility audit · commit e280449
- FAIL a blank or symbol-only request is refused, not turned into a prompt: not refused: "", "   ", ".", "?!"
- Nothing published: reports/ and README.md were left as they were. The numbers are in output/eval-20261218T022335Z.json (gitignored), for diagnosis only.

## 2026-12-18T02:23:41Z · doctor · commit e280449
- PASS: 21/21 checks passed

## 2026-12-18T02:33:07Z · doctor --pre · commit e280449 (with uncommitted changes)
- FAIL: 13/14 checks passed. Failed: no placeholders in the docs

## 2026-12-18T02:33:18Z · doctor --pre · commit e280449 (with uncommitted changes)
- PASS: 14/14 checks passed

## 2026-12-18T02:33:20Z · doctor · commit e280449 (with uncommitted changes)
- PASS: 21/21 checks passed

## 2026-12-18T02:33:39Z · doctor --pre · commit e280449 (with uncommitted changes)
- PASS: 14/14 checks passed

## 2026-12-18T02:34:06Z · doctor --pre · commit 1884d09
- PASS: 14/14 checks passed

## 2026-12-18T02:34:07Z · doctor · commit 1884d09
- PASS: 21/21 checks passed

## 2026-12-18T02:34:23Z · doctor --pre · commit 1884d09 (with uncommitted changes)
- PASS: 14/14 checks passed

## 2026-12-18T02:34:54Z · doctor · commit fc51fcc
- PASS: 21/21 checks passed

## 2026-12-18T14:58:05Z · doctor · commit e68c2ef (with uncommitted changes)
- PASS: 21/21 checks passed

## 2026-12-18T15:01:12Z · doctor --pre · commit 5da8d85 (with uncommitted changes)
- PASS: 14/14 checks passed

## 2026-12-18T15:10:10Z · doctor --pre · commit 10ecbdb (with uncommitted changes)
- PASS: 14/14 checks passed

## 2026-12-18T15:12:19Z · doctor --pre · commit f666d26 (with uncommitted changes)
- PASS: 14/14 checks passed

