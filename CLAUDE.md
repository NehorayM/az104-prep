# Working in this repository

This is an exam-prep app template. `engine/app.html` is the app with no exam in it.
`exam/` is the exam. `python3 build.py` puts them together into `index.html` (served by GitHub
Pages) and `supabase/setup.sql` (the backend). The owner's workflow is: put material in
`inbox/`, and ask you to turn it into the exam and build the app.

Read [FORMATS.md](FORMATS.md) before writing anything in `exam/`. It is the contract the build
checks. [SETUP.md](SETUP.md) is the owner's guide. Walk them through it, but do the steps in
their accounts (Supabase, GitHub settings) only when they ask, and never sign in or type
passwords for them.

## Turning inbox/ into the exam

Work in this order. Each step feeds the next.

1. **Read everything in `inbox/`** before writing anything. Note what is there: question
   dumps, notes, the official exam guide, answer keys.
2. **`exam/exam.json`.** Take the exam code, number of questions, time, passing score and the
   **official domains with their weights** from the exam guide. If there is no guide, ask
   the owner rather than guessing; the weights drive scoring. Then choose 8–30 **sections**
   (the topics questions are filed under), each in exactly one domain. Suggest a one-word
   brand name for the app (Skyforge was the first), and ask about `id` if the exam code does
   not make an obvious one.
3. **`exam/questions.json`.** One entry per question, in the source's order.
   - Keep the stem and the options **word for word**. Fix OCR damage (broken words, stray
     page numbers, merged options), and change nothing else.
   - **Verify every answer key** against the material and what you know. When the source's
     answer looks wrong, keep the source's answer, and add the question to `inbox/REVIEW.md`
     with your reasoning. When the source gives no answer, work it out, and record it in
     REVIEW.md as yours.
   - Write `w` (why) for **every** question in 2–5 plain sentences: why the answer is right,
     then why each wrong option fails, **by letter** ("B would work, but …"). The app splits
     this text per option, so each wrong option should get its own sentence that names its
     letter.
   - Drop exact duplicates; the build rejects them. Put near-duplicates in REVIEW.md.
4. **`exam/study/*.md`.** One chapter per major area, usually 8–15. Rewrite the notes into the
   Markdown format. Don't paste them. Each topic needs short paragraphs, a table where
   things are compared, a `Must know` callout, an `Exam trap` callout where the exam has
   one, and 2–4 **Check yourself** questions at the end. Every chapter names its
   `sections`, and together the chapters should cover every section.
5. **`exam/extras.json`.** Write a `glossary` of 40–120 terms that the questions actually
   use, each defined in one line under ~120 characters. Add `scenarios` (a requirement
   phrased the way the exam phrases it, pointing at a glossary term), and a `sort` with two
   bins that fit the exam. `hints` are optional. Leave out anything you can't do well.
6. **Build:** `python3 build.py`. Fix what it reports. Its notes (sections with no
   questions, questions with no explanation) usually mean something was missed.
7. **Test** (below), then tell the owner what was built. Give the numbers, list what is
   waiting in REVIEW.md, and name the next step in SETUP.md.

If `inbox/` is large, do it in passes (all questions first, then study), and build between
passes. Never invent questions and pass them off as the source's. If the owner asks for extra
questions, file them after the source's, and list them in REVIEW.md as written by you.

## Build and test

```bash
python3 build.py --check        # check exam/ without writing anything
python3 build.py                # exam/ -> index.html + icons + supabase/setup.sql
python3 -m http.server 8000     # then http://localhost:8000/?test=1
tests/sql/run.sh                # the backend, in a throwaway Postgres (needs docker)
```

In the browser, `tests/browser/smoke.js` drives any exam through every screen (see
tests/README.md). Test on `localhost` in a browser that is not signed in to the owner's
account. The tests write to the profile.

## Changing the engine

`engine/app.html` came from Skyforge (github.com/NehorayM/neon-grid-aws) through
`tools/derive_from_skyforge.py`, and `examples/saa-c03/` is the same exam Skyforge ships. After
changing the engine, build the example and run Skyforge's full suite against it, as described
in tests/README.md. It is the regression test.

- The engine must never name an exam. Anything exam-specific reads from `PACK` (the JSON the
  build writes into `<script id="pack">`), or from a `{{placeholder}}` the build fills.
- A feature whose content is missing hides itself. It must not show empty or broken screens.

## Rules that are not negotiable

- **Only the publishable Supabase key** (`sb_publishable_…`) goes in `exam.json` or anywhere in
  the page. Never the secret or `service_role` key. The build refuses it, and you must not
  work around that.
- Every table keeps row-level security. The casino wallet, duels and tournaments are written
  only through the `security definer` functions in `supabase/src/`. Don't add a policy that
  lets a client write chips, duel results or the answer key.
- Study coins are written by the browser, so the coins-to-chips exchange stays capped at
  1,000 a day, and study coins never back a wager directly.
- Commit and push only when the owner asks.
