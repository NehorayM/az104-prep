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
  - [x] 278 workbook questions converted and every key checked (conv/b01–b14.json; b10/b11 by
        hand via inbox/work/manual/). Domains now: D0 65, D1 42, D2 62, D3 52, D4 57.
  - [ ] author 222 original questions → inbox/work/auth/aNN.json (written by hand with
        inbox/work/manual/aNN.py). Targets: D0 +55, D1 +53, D2 +58, D3 +43, D4 +13; 25 multi;
        6 Yes/No series of 3 (one series per paper in the end).
  - [ ] bank_tools.py build → per-paper table → build.py --check
- [ ] Phase 3 — study chapters (none written yet; the workflow was stopped), glossary, extras
- [ ] Phase 4 — build and test locally
- [ ] Phase 5 — GitHub, Pages, Supabase

**Work without agents or workflows** — the user asked for this on 2026-12-19.

## Next step
Write inbox/work/manual/a01.py … a12.py (authored batches, allocation in the plan below), run
each, then `python3 inbox/work/bank_tools.py check`.
