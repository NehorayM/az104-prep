# inbox/

Drop everything you have for the exam here, in any format: PDF, Word, text, CSV, screenshots,
the official exam guide, question dumps, study notes. Then ask Claude Code, in this folder:

> Turn the material in inbox/ into the exam and build the app.

Claude converts it into `exam/`, following `CLAUDE.md` and `FORMATS.md`, and lists anything it
could not verify in `inbox/REVIEW.md`: a doubtful answer key, a near-duplicate, a question
it wrote itself. Read that file before you rely on the bank.

Nothing in this folder goes into the app. The build reads only `exam/`. It is committed with
the repository like everything else, so leave out anything you would not publish.
