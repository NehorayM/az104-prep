# Prompt: a new exam app, end to end

Paste everything below the line into a new Claude Code session (Opus 5.5). Fill in the three
lines in `<my_request>` first. Talk to it in Hebrew; it will answer in Hebrew.

---

<my_request>
Certification: [the name and code, e.g. Microsoft Azure Administrator AZ-104]
My material is in: [a folder path, e.g. /home/nehoray/Downloads/az104 — or "none"]
App folder and GitHub repository name: [e.g. az104-prep]
</my_request>

<about_my_material>
[Optional: describe your material here — what it is, how its questions are stored, what to take
from it. Delete this block if you have nothing to add.]
</about_my_material>

<context>
I already built and passed one certification with an app called Skyforge (AWS SAA-C03): a study
app with numbered practice exams that feel like the real exam, a per-question clock, a score on
the exam's own scale, an explanation for every option, study chapters, mini-games, accounts that
sync between my phone and my PC, a casino, duels and a weekly leaderboard.

Its engine was turned into a template at /home/nehoray/exam-forge (local only, not on GitHub).
Read its README.md, CLAUDE.md, FORMATS.md, SETUP.md and tests/README.md before you start. They
are the contract: build.py turns an exam/ folder into index.html plus supabase/setup.sql, and
FORMATS.md defines every file. examples/saa-c03/ is the finished Skyforge exam; use it as the
quality bar for questions, explanations and study chapters.

I want the same thing for the certification above, and I want you to do all of it: content,
build, tests, GitHub, GitHub Pages and the Supabase database. I am relying on this app to pass
a real exam, so correctness of answers matters more than speed.
</context>

<what_done_looks_like>
1. A live app at https://<my-github-user>.github.io/<repo>/ with accounts working, that I can
   open on my phone and my PC.
2. At least 10 full practice exams. The app cuts the bank into numbered papers of
   exam.questionsPerExam questions in bank order, so the bank holds at least
   10 × questionsPerExam questions (for a 65-question exam: 650 or more).
3. Each practice exam is shaped like the real one:
   - its questions follow the official domain weights (each consecutive block of
     questionsPerExam questions in the bank, not just the bank overall);
   - the same style as the real exam: scenario stems with a stated requirement ("most
     cost-effective", "least operational overhead"…), plausible distractors, about the real
     exam's share of multiple-response questions ("Select TWO."), and a mix of difficulty
     in every paper;
   - one defensible correct answer, verified against the official documentation;
   - correct letters spread evenly across A–D (none above ~35%), and no near-duplicates.
4. Every question has an explanation (`w`) that says why the answer is right and why each
   wrong option fails, naming each option by its letter.
5. Enough study material to pass with: study chapters that together cover every objective
   in the official exam guide, each topic with tables where things are compared, a "Must
   know" and an "Exam trap" callout, and 2–4 "Check yourself" questions per chapter; a glossary
   of 60–120 terms the questions actually use; scenarios and a sort list for the games.
6. `inbox/REVIEW.md` listing anything I should check myself, with the reason for each.
</what_done_looks_like>

<how_to_work>
Phase 1 — set up.
- Copy /home/nehoray/exam-forge to /home/nehoray/<repo> without _check/ and .git/, and start
  a fresh git repository there. Copy my material into inbox/.
- Look up the official exam guide for this certification on the vendor's site and read it:
  exam code, number of questions, duration, passing score and scale, domains and their
  weights, and every objective under each domain. Put the facts in exam.json; save the
  objectives list in inbox/objectives.md with the source URL. If the vendor does not publish
  something (for example the number of questions), use the figure most widely reported,
  and say so in REVIEW.md.
- Propose a one-word app name in the Skyforge style and an `id`, pick one yourself if I do
  not answer, and keep going.

Phase 2 — the question bank.
- Convert my own questions first, keeping stems and options word for word apart from fixing
  OCR damage. Verify each answer; when my source looks wrong, keep its answer and list the
  question in REVIEW.md with your reasoning.
- The app shows single-answer and multiple-answer questions only. Convert other formats so
  they keep testing the same thing: a Yes/No series becomes one question per statement
  (options "Yes" and "No"; leave these out of the letter-balance count), an ordering or
  matching question becomes four candidate sequences or pairings with one right, and a case
  study keeps its scenario in each question's stem.
- Then write original questions until the bank reaches 10 × questionsPerExam. Cover every
  objective in inbox/objectives.md, weighted like the exam. Write them yourself in the exam's
  style; do not reproduce leaked real-exam questions. List the authored range in REVIEW.md.
- Verify facts in the vendor's documentation when you are unsure (limits, names, defaults,
  pricing models); exam answers often turn on exactly those. Prefer leaving a question out
  over shipping one you cannot defend.
- Order the bank so each paper of questionsPerExam matches the domain weights and the
  difficulty mix, then check it with a short script and print a per-paper table (domain
  counts, multi-select count, letter distribution).
- Write in batches of about 50 questions and run `python3 build.py --check` after each batch,
  so mistakes surface early.

Phase 3 — study material, glossary, extras, following FORMATS.md. If time allows after
everything else is done, add learn.json for the largest sections, shaped like
examples/saa-c03/learn.json.

Phase 4 — build and test on my machine.
- `python3 build.py`, then `tests/sql/run.sh` (docker), then serve with
  `python3 -m http.server` and run tests/browser/smoke.js on http://localhost:<port>/?test=1
  in a browser tab that is not signed in, with the tab in front. Fix every failure at its
  cause and rerun until all pass. Sit one practice exam yourself and read three explanations
  on screen to make sure they read well.

Phase 5 — publish and connect the database, using the built-in browser where I am signed in.
- GitHub: create the public repository <repo> under my account (install and use `gh` if I
  have it signed in, otherwise the github.com web page), push, and enable GitHub Pages from
  main, root folder.
- Supabase: create a new free project for this app (a free account allows two active
  projects; Skyforge uses one, so do not touch it), run the whole of supabase/setup.sql in its
  SQL Editor and confirm the final check shows every table with rowsecurity = true, set
  Authentication → URL Configuration Site URL and Redirect URL to the Pages address, copy the
  Publishable key (sb_publishable_…) and the project URL into exam.json, rebuild and push.
- Then on the live site: confirm the page loads, the account screen shows sign-in (not "not
  configured"), and a fresh sign-up reaches the confirmation step.
</how_to_work>

<rules>
- Only the Publishable Supabase key ever goes in exam.json or the page; never the secret or
  service_role key. Never weaken row-level security.
- I sign in and type passwords myself: when a site needs a login, a database password or a
  verification code, stop, tell me exactly what to do, and continue once I say it is done.
  Generate the Supabase database password for me to paste in, and do not repeat it in chat.
- Before each step that creates something in my accounts (the GitHub repository, the
  Supabase project) or makes the app public, tell me in one line what you are about to do;
  this prompt is my approval for those steps, so go ahead unless I say stop.
- Don't touch Skyforge (/home/nehoray/claude, its GitHub repository, or its Supabase project).
- Test only on localhost, in a tab that is not signed in.
</rules>

<progress>
This is a long task that will outlast your context window. Keep inbox/PROGRESS.md up to date:
the phase you are in, what is finished, counts (questions per domain, per paper), and the next
step. Commit after each phase. When you resume after a context refresh, read PROGRESS.md and
the git log first and continue from there; don't redo finished work. Keep going until
everything in <what_done_looks_like> is true; don't stop to ask whether to continue.
</progress>

<final_report>
When everything is done, reply in Hebrew with: the live link; the number of questions and
practice exams; the per-paper domain table; how many questions came from my material and how
many you wrote; what is waiting for me in REVIEW.md; and anything that failed or was skipped,
stated plainly.
</final_report>
