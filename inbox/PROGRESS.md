# Progress — az104-prep (Azureforge)

Read this first after a context refresh, then `git log --oneline`.

## Decisions
- App name **Azureforge**, id **az104** (never change the id).
- Exam facts (Microsoft, read 2026-12-19): skills outline of 2026-04-17; 100 minutes; pass 700
  on 1–1000; question count not published (40–60 typical) → we use **50 per paper, 120 s each**.
- Domain weights (midpoints of the official ranges, rounded to 100): Identity 24, Storage 19,
  Compute 24, Networking 19, Monitor 14. Per 50-question paper: 12 / 9–10 / 12 / 10–9 / 7
  (storage and networking alternate 10/9 between odd and even papers).
- 24 sections (exam/exam.json), objectives with ids in inbox/objectives.md.
- Bank target: 500 questions = 10 papers. Multi-select ≈ 6 per paper. Yes/No series kept
  together inside one paper; each case study kept together inside one paper.
- Explanations are written with "(#i)" placeholders (0-based option index) and rendered to
  letters only after options are permuted for letter balance (inbox/work/*).
- Extra fields in questions.json (`id`, `src`, `obj`, `lvl`, `type`) are ignored by build.py and
  used by our checks.

## Phase status
- [x] Phase 1 — repo set up, material in inbox/workbook/, exam.json, objectives.md
- [ ] Phase 2 — question bank
  - [ ] convert 278 workbook questions (workflow: convert → verify → judge) → inbox/work/conv/
  - [ ] author original questions to 500
  - [ ] order bank by paper, check table
- [ ] Phase 3 — study chapters, glossary, extras
- [ ] Phase 4 — build and test locally
- [ ] Phase 5 — GitHub, Pages, Supabase

## Next step (paused 2026-12-19: usage limit reached)
Two workflows were stopped mid-run; finished agent calls are cached, so resume them:
- Conversion: Workflow scriptPath ~/.claude/projects/-home-nehoray-Downloads-az-104/7371628e-de09-4026-895d-94ffebf86b54/workflows/scripts/convert-workbook-questions-wf_995efed1-ed7.js, resumeFromRunId wf_995efed1-ed7
  (writes inbox/work/conv/bNN.json; batches whose verify/judge did not finish must be re-run).
- Study chapters: .../workflows/scripts/write-study-chapters-wf_9e840f46-ac2.js, resumeFromRunId wf_9e840f46-ac2
  (writes exam/study/NN-*.md; check each with inbox/work/check_study.py).
If resume is unavailable (new session), re-run the same scripts; they only overwrite their own files.
Then: `python3 inbox/work/bank_tools.py check` → count per domain/objective → author ~222 original
questions into inbox/work/auth/aNN.json (same record shape, key "aid", "(#i)" placeholders) with a
convert→verify→judge style workflow → `bank_tools.py build` → table → build.py --check.
Tools ready: inbox/work/dump_workbook.js, parse_wb.py, extract_en.py (wb_text/), check_study.py, bank_tools.py.
