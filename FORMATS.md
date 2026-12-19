# What goes in the exam folder

Everything about your exam lives in one folder, `exam/`. `python3 build.py` reads it and writes
the app. The build checks every file first and lists every problem with where it is, so you
can write these by hand, paste from a spreadsheet, or have Claude convert your material.

| File | | What it is |
|---|---|---|
| [`exam.json`](#examjson) | **required** | The exam's name, timing, scoring, domains and sections, and your database keys |
| [`questions.json`](#questionsjson) or [`questions.csv`](#questionscsv) | **required** | The question bank |
| [`study/*.md`](#study-chapters) | recommended | The study material, one Markdown file per chapter |
| [`extras.json`](#extrasjson) | optional | Glossary (flashcards and games), hints, learning path, motivation lines |
| `learn.json`, `subjects.json`, `explain.json`, `course.json` | optional, advanced | The deeper modes. Copy the shape from `examples/saa-c03/` |
| `favicon.ico`, `icon-192.png`, `apple-touch-icon.png` | optional | Icons. If they are missing, the build draws them from your logo |

`examples/saa-c03/` holds a complete exam (1,201 questions, 13 chapters, every optional file).
When in doubt, look at how it does something.

---

## exam.json

```json
{
  "id": "az104",
  "brand": {
    "name": "Azureforge",
    "logo": ["AZURE", "FORGE"],
    "tagline": "Azure Administrator training, wired into an arcade.",
    "title": "Azureforge — AZ-104 prep"
  },
  "exam": {
    "code": "AZ-104",
    "name": "Microsoft Azure Administrator",
    "vendor": ["Microsoft", "Azure"],
    "questionsPerExam": 50,
    "secondsPerQuestion": 120,
    "passPercent": 70,
    "scale": {"min": 1, "max": 1000, "pass": 700}
  },
  "words": {"term": "service", "terms": "Azure terms", "question": "Azure question"},
  "domains": [
    {"name": "Manage identities and governance", "short": "Identity", "weight": 22},
    {"name": "Implement and manage storage",     "short": "Storage",  "weight": 18}
  ],
  "sections": [
    {"name": "Microsoft Entra ID", "short": "Entra ID", "domain": 0, "emoji": "🔑"},
    {"name": "Storage accounts",   "short": "Storage",  "domain": 1, "emoji": "💾"}
  ],
  "cloud": {"url": "", "key": ""}
}
```

| Field | Meaning |
|---|---|
| `id` | A short lowercase name (letters, digits, dashes). It keeps this app's saved progress apart from any other app on the same website. **Choose it once and never change it**, because changing it starts everyone's progress over. |
| `brand.name` | The app's name. It is used in the title, the casino, and the names of downloaded files. |
| `brand.logo` | The logo in two halves. The second half is drawn in the accent colour. |
| `brand.tagline`, `brand.title` | The line under the logo, and the browser tab's title. Both are optional. |
| `exam.code`, `exam.name` | For example `AZ-104` and `Microsoft Azure Administrator`. |
| `exam.vendor` | Words that come before product names, such as `Amazon` in "Amazon S3". The explanations drop them when they match options up by the product they name. Leave it `[]` if there are none. |
| `exam.questionsPerExam` | How many questions the real exam has. The bank is cut into numbered practice exams of this size, in bank order, and the random mock draws this many. |
| `exam.secondsPerQuestion` | The clock for each question in an exam. The whole paper gets this many seconds per question. |
| `exam.passPercent` | The share you must get right to pass. |
| `exam.scale` | The score the real exam reports: `min`, `max` and the `pass` mark. The app maps `passPercent` onto `pass`, so 72% gives 720 on a 100–1000 scale. For an exam scored in plain percent, use `{"min": 0, "max": 100, "pass": 70}`. |
| `words.term` | What one glossary entry is called, such as "service", "term" or "concept". It is used in the game prompts. |
| `words.terms` | The flashcard label, such as "Azure terms". |
| `words.question` | Used in "Answer AZ-104 questions from 12 sectors." on the welcome card. |
| `domains` | The exam's official domains, from its exam guide, with their `weight` (percent of the exam). The weights set how a random mock exam is drawn and how the score is worked out. `short` is the label on badges. `color` is optional. |
| `sections` | The topics the questions are filed under, usually 8–30 of them. Each one belongs to one `domain` (by number, counting from 0). `short` is the label used in tight spaces, and `emoji` is its icon. The app calls these "sectors". |
| `cloud` | Your Supabase project URL and **publishable** key. See [SETUP.md](SETUP.md). Leave both empty to run offline. The build refuses a secret key. |
| `bankVersion` | Usually left out. The build fingerprints the bank, and when the fingerprint changes, everyone's per-question progress (seen, bookmarks, review queue) starts over, because question numbers may now mean different questions. To fix a typo without that reset, set this to the version the last build printed ("bank version …") before rebuilding. Only do that when no question moved, was added in the middle, or had its answer changed. |

---

## questions.json

```json
{
  "questions": [
    {
      "s": "Storage",
      "q": "A company needs to keep 5 TB of logs for seven years at the lowest cost. Which access tier should they use?",
      "o": [["A", "Hot"], ["B", "Cool"], ["C", "Cold"], ["D", "Archive"]],
      "a": ["D"],
      "w": "Archive is the cheapest tier for data that is rarely read and can wait hours to be rehydrated, which suits seven years of logs. Hot, Cool and Cold all cost more to store."
    }
  ]
}
```

| Field | | Meaning |
|---|---|---|
| `s` | required | The section: its number, its `name` or its `short` name. |
| `q` | required | The question text. Put "(Select TWO.)" at the end when two answers are right. |
| `o` | required | The options, as `[["A","text"],["B","text"],...]`, or just `["text","text",...]` and the build letters them. |
| `a` | required | The right letter or letters: `["B"]`, `["A","D"]`, or just `"B"` or `"AD"`. |
| `w` | strongly recommended | **Why**: the explanation. Say why the right answer is right, and why each wrong option is wrong by its letter ("B fails because…"). The app splits this text per option, so naming the letters matters. |
| `x` | optional | A short note shown under the answer, such as a correction or a one-line takeaway. |
| `d` | optional | The domain this question tests, by number, when it is not the section's own domain. |

The order is the bank's order, and it matters: practice exam 1 is the first `questionsPerExam`
questions, exam 2 the next, and so on. Once people are using the app, add new questions **at
the end** so the practice exams they already sat stay the same.

## questions.csv

The same bank as a spreadsheet, if you prefer. Save it as CSV (UTF-8), with one question per row:

```
section,question,A,B,C,D,E,answer,explanation,note
Storage,"A company needs to keep 5 TB of logs…",Hot,Cool,Cold,Archive,,D,"Archive is the cheapest…",
Identity,"Which TWO … (Select TWO.)",opt A,opt B,opt C,opt D,opt E,"A,C","A and C because …",
```

Columns `A` to `J` are options, so leave out the ones a question does not use. `answer` is
`D` or `A,C`. If both files are present, `questions.json` wins.

---

## Study chapters

One Markdown file per chapter in `exam/study/`. They are shown in file-name order, so start
the names with numbers: `01-identity.md`, `02-storage.md`, and so on.

````markdown
---
title: Identity & governance
emoji: 🔑
summary: Who can sign in, what they can touch, and how policy keeps it that way.
sections: Entra ID, RBAC
minutes: 8
---

## A topic — every ## starts one

A paragraph. **Bold**, *italic* and `code` work inside any text.

### A heading inside the topic

- a bullet list
- of short points

1. numbered steps
2. in order

| Column | Column |
|--------|--------|
| a      | b      |

_A caption line right after a table, flow, code block or decision list._

> **Must know:** the one thing to remember from this topic.

> **Exam trap:** the wrong answer the exam hopes you pick, and why it is wrong.

> **Note:** anything else worth a callout.

User → Entra ID → Conditional Access → Resource

? The question says "least privilege" → the narrowest built-in role
? The question says "audit who did what" → Activity Log

:::split
#### Left column title
- item
#### Right column title
- item
:::

```
code or commands, shown exactly as written
```

## Check yourself

1. A question at the end of the chapter?
   - [x] the right option
   - [ ] a wrong option
   - [ ] another wrong option
````

- `sections` names the exam sections this chapter teaches, by name or number. That is how
  the chapter knows how much of the exam it covers and how well you are doing on it.
- `minutes` is optional. If you leave it out, it is worked out from the chapter's length.
- The **Check yourself** questions are a quick quiz after reading. Each has exactly one `[x]`.
- A line with `→` in it becomes a flow diagram, and lines starting with `? ` become a
  decision list.

If you already have chapters in the app's own JSON shape, put them in `study.json` instead,
the way `examples/saa-c03/study.json` does. If both are present, `study.json` wins.

---

## extras.json

All optional. Anything you leave out, the app simply does not offer.

```json
{
  "glossary": {
    "entra id": "Microsoft's cloud identity service: users, groups, sign-in and MFA.",
    "rbac": "Role-based access control: permissions granted through roles at a scope."
  },
  "scenarios": [
    ["Give a user read-only access to one resource group", "rbac"]
  ],
  "sort": {
    "bins": ["identity", "storage"],
    "items": [["Entra ID", "identity"], ["Blob storage", "storage"]]
  },
  "hints": [
    ["least privilege|minimum permissions", "Minimum access means the narrowest built-in role at the narrowest scope."]
  ],
  "domainCues": ["secur|identity|access", "storage|blob|file share"],
  "triggers": [["\"lowest cost\"", "Optimise for spend, even at some operational cost."]],
  "path": [ ... ],
  "motivation": {"daily": ["..."], "right": ["..."], "wrong": ["..."]},
  "cheer": ["Question 1. ...", "Question 2. ..."]
}
```

| Key | What it drives |
|---|---|
| `glossary` | `term: one-line definition`. Terms are matched in questions to build study cards and briefings. Four or more terms turn on the **flashcards** and the **Match** and **Definition** mini-games. Keep definitions under about 120 characters so they fit the games. |
| `scenarios` | `[requirement, glossary term]` pairs for the **Scenario Rush** game. Each term must be in the glossary. |
| `sort` | Two bins and the items that go in each, for the **Sort** game. It needs at least four items. |
| `hints` | `[pattern, tip]`. When a question's text matches the pattern (a case-insensitive regular expression), the tip is shown in its briefing. |
| `domainCues` | One pattern per domain, in domain order. A question whose requirement line matches a domain's cue counts toward that domain, even when its section belongs to another. Without them, each question counts toward its section's domain. |
| `triggers` | `[phrase, what it asks for]`. The trigger-word table in the deep-dive pages. |
| `path` | The learning path's stages. Leave it out and the build makes one stage per domain, then an exam-prep stage. See the SAA example for the shape. |
| `motivation` | Short encouraging lines, keyed `daily`, `right`, `wrong`, `streak`, `pass`, `fail` and `learn`. The built-in lines are Hebrew; set your own in any language. |
| `cheer` | One line per question number during an exam. After the last line, a generic line takes over. |

---

## The advanced files

These power **Learn a Subject**, the deep-dive pages and the Hebrew term explanations in the
Why panel. They are big, hand-authored structures, so copy their shape from
`examples/saa-c03/` (or ask Claude to write them from your material):

- `learn.json`: `{"subjects": {"<section number>": {"nm", "modules": [{"nm", "min", "blocks": [...], "quiz": [...]}], ...}}}`.
  Each section with a subject gets a module-by-module course, with a quiz after each part
  and a ten-question exam at the end.
- `subjects.json`: per-section decision rules, traps and limits. They feed the briefings and the Why panel.
- `explain.json`: `{"glossary": [{"t", "d"}], "cues": [...]}`. Longer term explanations for the Why panel.
- `course.json`: the older course mode's data.

Leave them out and the app hides what depends on them.
