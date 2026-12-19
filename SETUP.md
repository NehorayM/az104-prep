# Setting up a new exam app, from zero

About 30 minutes the first time. You end up with your own copy of the app for your exam,
live on the web, with accounts that sync between your phone and your computer, plus the casino,
duels, tournaments and the weekly leaderboard.

**What you need:** a GitHub account, Python 3.9 or newer, and a free
[Supabase](https://supabase.com) account (for step 5). [Claude Code](https://claude.com/claude-code)
is optional, but it turns step 2 into "drop your files in, ask".

```
1. Copy the template        GitHub → Use this template
2. Put your exam in         exam/  (or drop raw material in inbox/ and ask Claude)
3. Build and look at it     python3 build.py  →  http://localhost:8000
4. Put it online            GitHub Pages
5. Create the database      Supabase → run supabase/setup.sql
6. Connect the two          exam/exam.json → build → push
7. Check it works           sign up, sync, play
```

Steps 1–4 already give you a working app. It saves progress in the browser. Steps 5–7 add
accounts and everything that needs a server.

---

## 1. Copy the template

1. On this repository's GitHub page, click **Use this template → Create a new repository**.
2. Name it after the exam, such as `az104-prep`.
3. Make it **Public**. GitHub Pages is free for public repositories; a private one needs a
   paid plan. Anyone with the link can see the app either way, so don't put anything in it
   you would not publish.
4. Clone it to your computer:

```bash
git clone https://github.com/YOUR-NAME/az104-prep.git
```

```bash
cd az104-prep
```

## 2. Put your exam in

There are two ways to do this.

**Let Claude do it.** Put everything you have for the exam in `inbox/`: question dumps (PDF,
Word, text, screenshots, CSV), study notes, the official exam guide. Then open Claude Code in
the folder and say:

> Turn the material in inbox/ into the exam and build the app.

Claude reads `CLAUDE.md` for how to do it. It writes `exam/exam.json` from the exam guide,
converts the questions, writes an explanation for each one, turns the notes into study
chapters, builds a glossary, and lists anything it could not verify in `inbox/REVIEW.md` for
you to check.

**Or do it yourself.** Replace the sample in `exam/` with your exam.
[FORMATS.md](FORMATS.md) describes every file, and `examples/saa-c03/` is a complete exam to
copy from. At minimum you need `exam/exam.json` and `exam/questions.json` (or a spreadsheet
saved as `exam/questions.csv`).

Two things in `exam.json` deserve a minute of thought:

- **`id`**: a short name such as `az104`. It keeps this app's saved progress separate from
  your other exam apps on the same site. Pick it once; changing it later starts everyone over.
- **`domains` and their weights**: take them from the official exam guide. They drive the
  random mock exam and the score.

## 3. Build and look at it

```bash
python3 build.py
```

If anything is wrong, it lists every problem with its file and question number, and writes
nothing. Fix them and run it again. When it succeeds, it writes `index.html` (the app) and
`supabase/setup.sql` (the database for step 5).

To see it, serve the folder and open it:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The account screen says cloud sync is not configured.
That's expected until step 6.

## 4. Put it online (GitHub Pages)

```bash
git add -A
```

```bash
git commit -m "My exam"
```

```bash
git push
```

Then, on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch →
Branch: `main`, folder `/ (root)` → Save.** After a minute or two the app is live at:

```
https://YOUR-NAME.github.io/az104-prep/
```

Add it to your phone's home screen from the browser's Share menu, and it opens like an app.

## 5. Create the database (Supabase)

1. Sign in at [supabase.com](https://supabase.com) → **New project**. Give it a name and a
   region near you. The database password it asks for is for the database itself; the app
   never needs it. Wait about two minutes for it to finish setting up.
   - The free plan allows **two active projects**. If you already run another exam app,
     this uses the second one. For a third exam, pause a project you are not using
     (**Project Settings → General → Pause project**).
2. **SQL Editor → New query**. Open `supabase/setup.sql` from this folder, copy **all** of
   it, paste it in, and click **Run**. It takes a few seconds. The last results should show
   your number of questions and exams, and every table with `rowsecurity` = `true`.
3. **Authentication → URL Configuration**:
   - **Site URL**: your GitHub Pages address from step 4, such as
     `https://YOUR-NAME.github.io/az104-prep/`.
   - Add the same address under **Redirect URLs**.

   Without this, the sign-up confirmation email links to `localhost` and goes nowhere.
4. Optional: **Authentication → Sign In / Providers → Email → Confirm email**. On (the
   default) means new accounts must click a link in an email first. Off means instant
   sign-up, which is fine for an app shared with a few friends. The free plan sends only a
   few emails an hour.

> `setup.sql` is safe to run again, and you **should** run it again whenever you change the
> questions. Duels and tournaments mark answers on the server, against the answer key in that
> file.

## 6. Connect the app to the database

1. In Supabase, go to **Project Settings → API Keys** and copy the **Publishable key**. It
   starts with `sb_publishable_`. Older projects call it the *anon public* key.
2. Your **Project URL** is `https://<project-ref>.supabase.co`. The project ref is the code in
   your dashboard address, `supabase.com/dashboard/project/<project-ref>`. It is also under
   **Project Settings → Data API**.
3. Put both in `exam/exam.json`:

```json
"cloud": {"url": "https://abcdefghijklm.supabase.co", "key": "sb_publishable_..."}
```

4. Build and publish:

```bash
python3 build.py
```

```bash
git add -A
```

```bash
git commit -m "Connect the database"
```

```bash
git push
```

> ⚠️ **Only the publishable key goes in the app.** The same page shows a **secret** key
> (`sb_secret_…`, or `service_role` in older projects). That key ignores every security rule.
> If it were in a public web page, anyone could read and change every user's data. The build
> refuses to use one. If one ever gets out, rotate it in the same settings page.
>
> The publishable key is safe in the page because every table has row-level security: a
> signed-in user can reach their own rows and nothing else.

## 7. Check that it works

On the live site:

1. Tap the badge at the top-left. Fill in a username, your email and a password, then tap
   **Create account**. If email confirmation is on, click the link in the email, then come
   back and **Sign in**.
2. Answer a few questions. On your phone, open the same address and sign in. It should show
   the same progress.
3. Open **Casino**: you should have chips, and the tournament lobby should open.
4. The **Top this week** card on the home page should list you once you answer correctly.

If something fails, the account screen shows the error. The most common causes are:

| Symptom | Fix |
|---|---|
| "Could not reach the server" | Wrong `cloud.url`, or the project is paused. Check the URL and that the project is running. |
| The confirmation email opens `localhost` | Step 5.3: set the Site URL. |
| The casino shows an error, or the leaderboard stays empty after a right answer | `setup.sql` did not run to the end. Run it again and read the first error. |
| A duel marks a right answer wrong | The questions changed after you ran `setup.sql`. Run it again. |

---

## Later

- **Adding or fixing questions:** edit `exam/`, run `python3 build.py`, push, and run
  `supabase/setup.sql` again. Add new questions **at the end**, so the numbered practice
  exams people already sat stay the same. Changing a question's text, options or answer
  resets per-question progress (seen, bookmarks, review queue), because the app can't tell
  whether a question number still means the same question.
- **A newer engine:** the app itself is `engine/app.html`. Copy a newer one from the
  template repository and build again. Your `exam/` folder doesn't change.
- **Testing:** see [tests/README.md](tests/README.md).
