# v2 upgrade: where it stopped (2026-12-21, stopped by the owner to save tokens)

Branch `upgrade/v2`. Not merged, not live.

**Done:** one saved score everywhere; blanks and half answers add no progress; Simulation hides answers, hints and score and uses one clock; breaks cost exam time and close seen questions; reading is confirmed by a button; bank share is not called exam weight; whole-word term matching; random exam shares; 400 kept sittings; five cut lab steps; Azure Files, guest user, group licensing and SSPR facts. Test: `tests/browser/scoring.js`.

**Prepared, not connected to the app:** `engine/src/` (readiness, KQL, network, RBAC, command checkers), `CONTENT_V2.md`, `tools/validate.mjs`, `exam/kql_data.json`.

**Not started:** new questions, case studies, chapters 17–24, new and simulated labs, new roadmap and readiness, syllabus tracker, search, audit of the other questions, answer-length bias in the chapter checks (15 of 16 chapters), five QA rounds.

## Round 2 (2026-12-22, economical, no parallel agents)
Done: chapter checks no longer guessable by answer length; 18 interactive exercises (CLI/PowerShell 6, KQL 6, network 4, access 2) on a new Hands-on screen; syllabus tracker for the 82 objectives. Tests: tests/browser/exercises.js, scoring.js, smoke.js. Not merged to main.
Next, in order: connect engine/src/readiness.js; chapters 17-24; new questions and case studies; simulated labs; roadmap redesign; accuracy audit of the 500 questions; full QA rounds. Note: the 500-question bank still has the answer-length bias reported by QA.
Round 3: 27 more exercises (storage 8, IaC 6, backup 6, monitoring 7), 45 in total, covering 30 of 82 objectives.
