# v2 upgrade: where it stopped (2026-12-21, stopped by the owner to save tokens)

Branch `upgrade/v2`. Not merged, not live.

**Done:** one saved score everywhere; blanks and half answers add no progress; Simulation hides answers, hints and score and uses one clock; breaks cost exam time and close seen questions; reading is confirmed by a button; bank share is not called exam weight; whole-word term matching; random exam shares; 400 kept sittings; five cut lab steps; Azure Files, guest user, group licensing and SSPR facts. Test: `tests/browser/scoring.js`.

**Prepared, not connected to the app:** `engine/src/` (readiness, KQL, network, RBAC, command checkers), `CONTENT_V2.md`, `tools/validate.mjs`, `exam/kql_data.json`.

**Not started:** new questions, case studies, chapters 17–24, new and simulated labs, new roadmap and readiness, syllabus tracker, search, audit of the other questions, answer-length bias in the chapter checks (15 of 16 chapters), five QA rounds.

## Round 2 (2026-12-22, economical, no parallel agents)
Done: chapter checks no longer guessable by answer length; 18 interactive exercises (CLI/PowerShell 6, KQL 6, network 4, access 2) on a new Hands-on screen; syllabus tracker for the 82 objectives. Tests: tests/browser/exercises.js, scoring.js, smoke.js. Not merged to main.
Next, in order: connect engine/src/readiness.js; chapters 17-24; new questions and case studies; simulated labs; roadmap redesign; accuracy audit of the 500 questions; full QA rounds. Note: the 500-question bank still has the answer-length bias reported by QA.
Round 3: 27 more exercises (storage 8, IaC 6, backup 6, monitoring 7), 45 in total, covering 30 of 82 objectives.

## Round 4 (2026-12-22)
Done: readiness from first unaided attempts, hands-on work and unseen papers; 50 new questions with 3 case studies (bank 550, paper 11); chapters 17 (CLI/PowerShell) and 18 (KQL); 6 simulated labs (51 hands-on items); targeted scan for outdated Azure topics (one wording fix); random exams no longer split mixed-domain cases.
Not done: one-by-one accuracy audit of the older 500 questions; 1,000-question and 15-case targets (550 and 7); remaining chapters and labs; roadmap redesign; search and reference screens; five QA rounds. supabase/setup.sql must be run again so duels know the 50 new answers.

## Round 5 (2026-12-25)
Done: the answer key of all 500 older questions read one by one (no wrong key found; one duplicate replaced; VM insights Map deprecation noted; licence assignment moved to the Microsoft 365 admin center). Longest-option share 22% over 468 single-choice questions. 82 official links, each returned HTTP 200 on 2026-12-25 (exam/refs.json). Objective, level, chapter and link under every explanation. Search and reference (engine/ui/reference.js), topic bookmarks, seven chapter states, new roadmap with unaided hands-on tasks.
Tests: reference.js 34, scoring.js 19, smoke.js 304, exercises.js (51 items). Widths 360/390/768/1024/1440 on 17 screens. Real refresh in the middle of a simulation.
Migration: P.stuMarks and P.study[i].op are new; old read marks, quiz scores, sittings and exercise records are reused, so met roadmap tasks tick again by themselves.
Not done: explanations and chapters were not checked line by line against Microsoft Learn; 1,000 questions / 15 case studies (550 / 7); drag-and-drop, matching and hot-area exam items; reserved final pool; chapters for IaC, networks, governance, storage, compute, backup in depth; full lab template (cost, licence, diagram, challenge, cleanup) for the 20 labs; 48 objectives still without an exercise (see tracker); keyboard and screen-reader audit.

## Round 6 (2026-12-25)
Done:
- Accuracy: the 550 older explanations and chapters 1-15 were checked against Microsoft Learn and corrected. Sensitive claims in the new material were compared with about 32 more Learn pages.
- Bank: 1,000 questions in 20 papers and 15 case studies. New item types: match 31, hot area 18, order 17. All 82 objectives have 6 to 26 questions. The first 550 keep their id, text, options and key.
- Reserved finals: the last two papers (100 questions) stay out of practice, random exams, duels and tournaments. The first sitting is exam mode.
- Chapters 19-24, 98 exercises, 12 simulated labs, a lab card on each of the 20 guided labs, links from chapters 19-24 to 43 exercises.
- Keyboard and screen reader: names, headings, focus after a screen change, chosen/right/wrong in words, spoken results, contrast (engine/ui/a11y.js).
- Each objective now points to its own chapter; many used to point to the chapter 1 overview.

How to add questions: write a draft in exam/bank/*.txt, run tools/import_bank.py --write, then build.py.
Tests: tests/browser/all.js (rows, reference, scoring, exercises), a11y.js and smoke.js on localhost with ?test=1; tests/sql/run.sh; tools/validate.mjs (does not read the .txt drafts).

Limits:
- The rest of the new questions, chapters 19-24, the chapter 16 tables and chapters 17-18 were not checked line by line against Microsoft.
- The guided labs were not run in a real Azure subscription.
- Accessibility was checked by script and keyboard, not with a real screen reader. No test on a physical phone.
- Row questions use pick lists, not dragging.
- supabase/setup.sql must be run again by the owner after publishing, so duels and tournaments know the new answers.
