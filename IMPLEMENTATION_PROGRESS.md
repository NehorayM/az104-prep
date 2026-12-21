# v2 upgrade: where it stopped (2026-12-21, stopped by the owner to save tokens)

Branch `upgrade/v2`. Not merged, not live.

**Done:** one saved score everywhere; blanks and half answers add no progress; Simulation hides answers, hints and score and uses one clock; breaks cost exam time and close seen questions; reading is confirmed by a button; bank share is not called exam weight; whole-word term matching; random exam shares; 400 kept sittings; five cut lab steps; Azure Files, guest user, group licensing and SSPR facts. Test: `tests/browser/scoring.js`.

**Prepared, not connected to the app:** `engine/src/` (readiness, KQL, network, RBAC, command checkers), `CONTENT_V2.md`, `tools/validate.mjs`, `exam/kql_data.json`.

**Not started:** new questions, case studies, chapters 17–24, new and simulated labs, new roadmap and readiness, syllabus tracker, search, audit of the other questions, answer-length bias in the chapter checks (15 of 16 chapters), five QA rounds.
