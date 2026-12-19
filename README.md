# Exam Forge

**Your own exam-prep app for any certification exam.** You bring the questions and the study
material, and this template turns them into a full study app on your own web address:
practice exams, a timed simulation, explanations for every answer, study chapters,
mini-games, and accounts that sync between your phone and your computer. There is also a
casino, duels and a weekly leaderboard, so you can study with friends.

It is the engine behind **Skyforge**, the AWS Solutions Architect (SAA-C03) app, with the AWS
exam taken out. That exam ships as the worked example in
[`examples/saa-c03/`](examples/saa-c03).

## Start here → [SETUP.md](SETUP.md)

It takes you from nothing to a live app with accounts, one step at a time. In short:

```bash
# 1. put your exam in exam/   (FORMATS.md — or drop material in inbox/ and ask Claude)
# 2. build it
python3 build.py
# 3. look at it
python3 -m http.server 8000        # → http://localhost:8000
# 4. push; turn on GitHub Pages; run supabase/setup.sql in Supabase; put the keys in exam.json
```

The `exam/` folder starts with a small sample exam, so the steps work before you have added
anything.

## What's in the box

| | |
|---|---|
| **Practice exams** | The whole bank cut into numbered papers the size of the real exam, and a random mock drawn to the official domain weights. Each runs on a per-question clock, in simulation or practice mode, with two breaks per paper. |
| **Scoring like the real thing** | The score is weighted by domain and shown on the exam's own scale (for example 100–1000, pass at 720). A readiness report shows where you stand in each domain. |
| **Why, for every option** | After each question: what the question was really asking, why the answer is right, and why each option you might have picked is wrong. Every explanation can be read aloud. |
| **Redo and mistakes** | Every exam you sit is kept. Redo any of them, export it as CSV, or take a timed exam of every question you got wrong, with a breakdown of which topics they came from. |
| **Study** | Your material as chapters, with tables, decision lists, must-know and exam-trap callouts, a check at the end of each, and read-aloud on every paragraph. |
| **Games** | Answer streaks charge mini-games and boss fights. The glossary powers flashcards and three word games. |
| **Accounts & sync** | Optional. Sign in, and progress, running exams and exam history follow you between devices. |
| **With friends** | Casino chips (earned by studying, capped), a weekly leaderboard, question duels, and tournaments against seven bots, all on exam questions. |

## The folders

```
exam/            ← your exam: exam.json, questions, study/*.md, extras.json   (FORMATS.md)
inbox/           ← raw material for Claude to convert (PDFs, dumps, notes)    (CLAUDE.md)
build.py         ← exam/ → index.html + supabase/setup.sql
engine/app.html  ← the app, with no exam in it
supabase/        ← the backend: src/ holds the parts; setup.sql is what you run
examples/        ← saa-c03: a complete exam in these formats (1,201 questions)
tests/           ← backend tests (docker) and browser tests
tools/           ← how the engine was derived from Skyforge
index.html       ← the built app (GitHub Pages serves this)
```

## Safety, briefly

The app is a static page, and the database is locked down by row-level security. That is why
the Supabase **publishable** key can sit in the page. The **secret** key must never go there,
and the build refuses it. Chips, duels and tournaments are settled on the server, so a player
can't edit their way to a win. [SETUP.md](SETUP.md) has the details.
