# Tests

## The backend — `tests/sql/run.sh`

Needs Docker. It starts a throwaway Postgres 15 and loads `harness.sql` (a stand-in for the
parts of Supabase the SQL expects: `auth.users`, `auth.uid()`, the `anon` and `authenticated`
roles). Then it runs the real `supabase/setup.sql` **twice**, to prove it can be run again, and
plays every game against it:

- **the SAA-C03 example:** casino and blackjack, roulette, duels, exam history, the weekly
  leaderboard, and tournaments. These are the suites Skyforge runs.
- **the starter exam:** a tournament on a 12-question bank, which has to repeat questions
  instead of stalling. Its exam is kept in `tests/starter_exam/`.
- **this app's exam (`exam/`):** the same suites against this app's own `setup.sql`, with the
  bank-size checks (question count, exam count, which questions belong to exam 3 and to the
  last exam) worked out from `exam/questions.json` and `exam.json`.

```bash
tests/sql/run.sh
```

Run it after any change to `supabase/src/`.

## Any exam, in the browser — `tests/browser/smoke.js`

It drives the built app the way a person would. It opens every screen and taps every entry
point. It sits a practice exam through the real option buttons, answers a study chapter's
checks, plays each mini-game, and opens the flashcards, the readiness report and the redo
list. It fails on any JavaScript error and on any `undefined` or `NaN` that reaches the screen.

```bash
python3 build.py
python3 -m http.server 8000
```

Open <http://localhost:8000/?test=1> in a browser that is **not signed in** (the test writes
to the profile), keep the tab in front (timers pause in background tabs), and in the console run:

```js
eval(await (await fetch('/tests/browser/smoke.js')).text());
await SMOKE();
```

## The engine — Skyforge's own suite

`examples/saa-c03` is the exam Skyforge ships, so a build of it has to behave exactly like
Skyforge. Skyforge's `qa_bank.js` is the regression test for the engine. It has about 21,700
assertions, all of them written against the AWS bank.

1. Build the example with Skyforge's storage keys, and bring in Skyforge's suite with its file
   paths pointed at that build:

   ```bash
   tests/skyforge/prepare.sh ../claude      # the path to your Skyforge checkout
   ```

2. Serve the folder (`python3 -m http.server 8000`), and open
   <http://localhost:8000/_check/saa/index.html?test=1>.
3. With the tab in front, run:

   ```js
   eval(await (await fetch('/_check/qa_each.js')).text()); await QA_EACH('/_check/qa_bank.js');
   await QA_BANK();  await QA_UI();
   ```

   `QA_EACH` loads the suite so that a check which throws is reported, and the rest still run.

Expected result: everything passes except **one** check, "while the session loads it says
Loading". That check needs a Supabase project configured, and the example ships with none.

Last run on 2026-09-28: QA_BANK passed 21,682 of 21,683, and QA_UI found 36 screens and no problems.

Timers and the question clock stop while the tab is in the background. A run with the tab
hidden reports clock failures that are not real.
