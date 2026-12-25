#!/usr/bin/env python3
"""Build the app for one exam.

    python3 build.py                      # exam/  ->  index.html + icons, supabase/setup.sql
    python3 build.py examples/saa-c03     # any exam folder
    python3 build.py exam --out site/     # somewhere else

Reads the exam folder (see FORMATS.md for every file):

    exam.json         required   name, timing, scoring, domains, sections, cloud keys
    questions.json    required   the bank   (or questions.csv — one question per row)
    study/*.md        optional   study chapters in Markdown   (or study.json)
    extras.json       optional   glossary, game word lists, hints, learning path...
    learn.json        optional   "Learn a Subject" modules
    subjects.json, explain.json, course.json   optional, advanced (see the SAA example)
    favicon.ico, icon-192.png, apple-touch-icon.png   optional (made from the logo if missing)

Writes:

    index.html (+ the three icons)   the app — commit it and GitHub Pages serves it
    supabase/setup.sql               the whole backend with this exam's answer key; paste it
                                     into Supabase's SQL editor (again after the bank changes)

Nothing is written unless the whole exam checks out; every problem is listed with where it is.
"""
import argparse
import base64
import csv
import datetime
import hashlib
import html
import io
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
ENGINE = ROOT / "engine" / "app.html"
SQL_SRC = ROOT / "supabase" / "src"

PALETTE = ["#9691cc", "#85c49b", "#7ab6d6", "#d4ae76", "#d4848e", "#c08ab4", "#7fc4bd", "#b9b36e"]
EMOJI = ["📘", "🧩", "⚙️", "🔐", "📊", "🌐", "💾", "🧠", "🛠️", "📦", "🔎", "⚡", "🧪", "🏛", "📈", "🗂"]
NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
                "eleven", "twelve"]
LETTERS = "ABCDEFGHIJ"


class Problems:
    def __init__(self):
        self.errors, self.warnings = [], []

    def err(self, where, msg):
        self.errors.append("%s: %s" % (where, msg))

    def warn(self, where, msg):
        self.warnings.append("%s: %s" % (where, msg))


P = Problems()


def load_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"))
    except json.JSONDecodeError as e:
        P.err(path.name, "is not valid JSON — line %d, column %d: %s" % (e.lineno, e.colno, e.msg))
        return None


# ====================================================================== exam.json
def read_exam(d):
    f = d / "exam.json"
    if not f.exists():
        P.err(str(d), "has no exam.json — copy exam/exam.json from the template and fill it in")
        return None
    x = load_json(f)
    if x is None:
        return None
    W = "exam.json"
    brand = x.get("brand") or {}
    ex = x.get("exam") or {}
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,30}", str(x.get("id", ""))):
        P.err(W, '"id" must be a short lowercase name like "az104" (letters, digits, dashes). '
                 "It keeps this app's saved progress apart from any other app on the same site.")
    if not brand.get("name"):
        P.err(W, 'brand.name is missing — the app\'s one-word name, e.g. "Azureforge"')
    if not ex.get("code"):
        P.err(W, 'exam.code is missing — e.g. "AZ-104"')
    for k, lo, hi in [("questionsPerExam", 5, 400), ("secondsPerQuestion", 10, 1800), ("passPercent", 1, 100)]:
        v = ex.get(k)
        if not isinstance(v, (int, float)) or not lo <= v <= hi:
            P.err(W, "exam.%s must be a number from %d to %d (got %r)" % (k, lo, hi, v))
    sc = ex.get("scale") or {"min": 0, "max": 100, "pass": ex.get("passPercent", 70)}
    if not all(isinstance(sc.get(k), (int, float)) for k in ("min", "max", "pass")) or not sc["min"] < sc["pass"] <= sc["max"]:
        P.err(W, "exam.scale needs min < pass <= max, e.g. {\"min\": 100, \"max\": 1000, \"pass\": 720}")
    ex["scale"] = sc

    doms = x.get("domains") or []
    secs = x.get("sections") or []
    if not doms:
        P.err(W, "needs at least one domain (the exam's official areas and their weights)")
    if not secs:
        P.err(W, "needs at least one section (the topics questions are filed under)")
    for i, dm in enumerate(doms):
        if not dm.get("name"):
            P.err(W, "domains[%d] has no name" % i)
        if not isinstance(dm.get("weight"), (int, float)) or dm["weight"] <= 0:
            P.err(W, "domains[%d] (%s) needs a weight above 0 — its share of the exam, in %%" % (i, dm.get("name")))
    tot = sum(dm.get("weight", 0) for dm in doms if isinstance(dm.get("weight"), (int, float)))
    if doms and abs(tot - 100) > 0.5:
        P.warn(W, "domain weights add up to %g, not 100 — they are used as proportions anyway" % tot)
    names = {}
    for i, sct in enumerate(secs):
        if not sct.get("name"):
            P.err(W, "sections[%d] has no name" % i)
        dm = sct.get("domain")
        if not isinstance(dm, int) or not 0 <= dm < len(doms):
            P.err(W, "sections[%d] (%s): \"domain\" must be a domain number, 0 to %d" % (i, sct.get("name"), len(doms) - 1))
        for k in ("name", "short"):
            if sct.get(k):
                names.setdefault(str(sct[k]).strip().lower(), i)
    x["_secnames"] = names
    for i, dm in enumerate(doms):
        if "sections" in dm:
            own = sorted(j for j, sct in enumerate(secs) if sct.get("domain") == i)
            if sorted(dm["sections"]) != own:
                P.err(W, "domains[%d].sections lists %s, but the sections filed under it are %s"
                      % (i, sorted(dm["sections"]), own))

    cloud = x.get("cloud") or {}
    url, key = str(cloud.get("url", "")).strip(), str(cloud.get("key", "")).strip()
    if url and not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", url):
        P.err(W, 'cloud.url should look like "https://abcdefgh.supabase.co" (got %r)' % url)
    if key:
        why = secret_key(key)
        if why:
            P.err(W, "cloud.key is a SECRET key (%s). It bypasses every security rule and must never "
                     "go in a web page. Use the Publishable key (sb_publishable_...) from "
                     "Settings -> API Keys, and consider rotating the secret one." % why)
    if bool(url) != bool(key):
        P.err(W, "cloud needs both url and key, or neither (neither = the app runs offline)")
    x["cloud"] = {"url": url, "key": key}
    return x


def secret_key(key):
    if key.startswith("sb_secret_"):
        return "it starts with sb_secret_"
    if key.startswith("eyJ"):
        try:
            body = key.split(".")[1]
            role = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4))).get("role")
        except Exception:
            return "it is a token that cannot be read"
        if role != "anon":
            return "its role is %r" % role
    elif not key.startswith("sb_publishable_"):
        return "it is not a publishable key"
    return None


# ====================================================================== questions
def section_index(exam, v, where):
    n = len(exam.get("sections") or [])
    if isinstance(v, int) or (isinstance(v, str) and v.strip().isdigit()):
        i = int(v)
        if 0 <= i < n:
            return i
    elif isinstance(v, str) and v.strip().lower() in exam["_secnames"]:
        return exam["_secnames"][v.strip().lower()]
    P.err(where, "section %r is not one of exam.json's sections (use its number or its name)" % (v,))
    return None


def norm_answer(a):
    if isinstance(a, str):
        a = [c for c in re.split(r"[\s,;/+&]+|(?<=[A-J])(?=[A-J])", a.strip().upper()) if c]
    return sorted({str(c).strip().upper() for c in (a or [])})


def read_rows(q, where):
    """Row questions (matching, ordering, hot area): [{"t": label, "c": [choices], "a": index}]."""
    rows = q.get("rows")
    if not rows:
        return None
    for i, r in enumerate(rows):
        if not (r.get("t") and isinstance(r.get("c"), list) and 2 <= len(r["c"]) <= len(LETTERS)
                and isinstance(r.get("a"), int) and 0 <= r["a"] < len(r["c"])):
            P.err(where, "row %d needs a label, 2+ choices and the number of the right one" % (i + 1))
            return None
    return rows


def read_questions(d, exam):
    jf, cf = d / "questions.json", d / "questions.csv"
    raw = []
    if jf.exists():
        j = load_json(jf)
        if j is not None:
            raw = j["questions"] if isinstance(j, dict) else j
            raw = [(q, "questions.json #%d" % (i + 1)) for i, q in enumerate(raw)]
    elif cf.exists():
        raw = read_csv(cf)
    else:
        P.err(str(d), "has no questions.json or questions.csv")
        return []
    out, seen = [], {}
    for q, where in raw:
        if not isinstance(q, dict):
            P.err(where, "is not a question object")
            continue
        stem = str(q.get("q", "")).strip()
        if not stem:
            P.err(where, "has no question text (\"q\")")
            continue
        opts = q.get("o") or []
        rows = read_rows(q, where)
        if rows:
            opts = [[str(i + 1) + LETTERS[k], r["t"] + " \u2192 " + c] for i, r in enumerate(rows) for k, c in enumerate(r["c"])]
            q = dict(q, a=[str(i + 1) + LETTERS[r["a"]] for i, r in enumerate(rows)])
        if opts and all(isinstance(o, str) for o in opts):
            opts = [[LETTERS[k], o] for k, o in enumerate(opts)]
        if len(opts) < 2 or not all(isinstance(o, list) and len(o) == 2 and str(o[1]).strip() for o in opts):
            P.err(where, "needs at least two options, each [\"A\", \"text\"] (or just the texts)")
            continue
        opts = [[str(l).strip().upper(), str(t).strip()] for l, t in opts]
        letters = [o[0] for o in opts]
        if len(set(letters)) != len(letters):
            P.err(where, "has two options with the same letter")
        ans = norm_answer(q.get("a"))
        if not ans:
            P.err(where, "has no answer (\"a\": [\"B\"], or two letters when two are right)")
        elif not set(ans) <= set(letters):
            P.err(where, "answer %s is not among its options %s" % ("".join(ans), "".join(letters)))
        elif len(ans) >= len(opts):
            P.err(where, "marks every option correct")
        s = section_index(exam, q.get("s"), where)
        key = re.sub(r"\W+", "", stem.lower())[:400]
        if key in seen:
            P.err(where, "repeats %s word for word" % seen[key])
        seen[key] = where
        item = {"s": s, "q": stem, "o": opts, "a": ans, "v": 1}
        if rows:
            item["rows"] = [{"t": r["t"], "c": r["c"]} for r in rows]
            item["k"] = q.get("type", "match")
        if q.get("final"):
            item["f"] = 1
        elif out and out[-1].get("f"):
            P.err(where, "comes after the final-exam questions; those must stay at the end of the bank")
        if str(q.get("w", "")).strip():
            item["w"] = str(q["w"]).strip()
        if str(q.get("x", "")).strip():
            item["x"] = str(q["x"]).strip()
        if "d" in q and q["d"] not in (None, ""):
            dm = q["d"]
            if isinstance(dm, int) and 0 <= dm < len(exam.get("domains") or []):
                item["d"] = dm
            else:
                P.err(where, "\"d\" (its domain) must be a domain number")
        if q.get("series") or q.get("case"):
            item["g"] = str(q.get("series") or "case-" + str(q["case"]))
        if q.get("obj"):
            item["ob"], item["lv"] = q["obj"], q.get("lvl", 2)
        out.append(item)
    if out:
        no_why = sum(1 for q in out if "w" not in q)
        if no_why:
            P.warn("questions", "%d of %d have no explanation (\"w\") — the Why panel will be thin for them"
                   % (no_why, len(out)))
        counts = [0] * len(exam.get("sections") or [])
        for q in out:
            if q["s"] is not None:
                counts[q["s"]] += 1
        for i, c in enumerate(counts):
            if not c:
                P.warn("questions", "section %d (%s) has no questions" % (i, exam["sections"][i].get("name")))
    if 0 < len(out) < 10:
        P.err("questions", "only %d questions — the app needs at least 10" % len(out))
    return out


def read_csv(f):
    text = f.read_text(encoding="utf-8-sig")
    rows = list(csv.DictReader(io.StringIO(text)))
    out = []
    for n, r in enumerate(rows, start=2):
        r = {str(k).strip().lower(): (v or "").strip() for k, v in r.items() if k}
        opts = [[L, r[L.lower()]] for L in LETTERS if r.get(L.lower())]
        out.append(({"s": r.get("section", ""), "q": r.get("question", ""), "o": opts,
                     "a": r.get("answer", ""), "w": r.get("explanation", ""), "x": r.get("note", "")},
                    "questions.csv line %d" % n))
    return out


# ====================================================================== study
def read_study(d, exam):
    jf, md = d / "study.json", d / "study"
    chapters = []
    if jf.exists():
        j = load_json(jf)
        chapters = (j or {}).get("chapters", [])
    elif md.is_dir():
        for f in sorted(md.glob("*.md")):
            ch = parse_chapter(f, exam)
            if ch:
                chapters.append(ch)
    for i, ch in enumerate(chapters):
        where = "study chapter %d (%s)" % (i + 1, ch.get("nm"))
        for k in ("nm", "topics"):
            if not ch.get(k):
                P.err(where, "has no %s" % {"nm": "title", "topics": "topics (## headings)"}[k])
        ch.setdefault("em", "📘")
        ch.setdefault("sub", "")
        ch.setdefault("quiz", [])
        if not ch.get("min"):
            words = len(json.dumps(ch.get("topics", []), ensure_ascii=False).split())
            ch["min"] = max(1, round(words / 200))
        secs = ch.get("sections")
        if not secs:
            P.warn(where, "names no sections, so it cannot say how much of the exam it covers")
            ch["sections"] = []
        for k, qz in enumerate(ch["quiz"]):
            if not (isinstance(qz.get("o"), list) and len(qz["o"]) >= 2 and isinstance(qz.get("a"), int)
                    and 0 <= qz["a"] < len(qz["o"])):
                P.err(where, "check question %d needs options and the number of the right one" % (k + 1))
    return {"v": 1, "chapters": chapters}


def md_inline_ok(t):
    return t.strip()


def parse_chapter(f, exam):
    """A chapter in Markdown. FORMATS.md has the whole syntax; the short version:

    ---                                 front matter
    title: Identity & access
    emoji: 🔑
    summary: One line under the title.
    sections: IAM, 17                   section names or numbers this chapter teaches
    minutes: 6                          optional; worked out from the length if left out
    ---
    ## A topic                          every ## starts a topic
    Paragraphs, - lists, 1. steps, ### headings, | tables |, ```code```,
    > **Must know:** ...   > **Exam trap:** ...   > **Note:** ...
    A → B → C                           a flow
    ? When this → pick that             decision rows
    _caption_                           under the table/flow/code/decision rows above it
    ## Check yourself                   the chapter's quiz:
    1. Question?                          - [x] right   - [ ] wrong
    """
    where = "study/" + f.name
    text = f.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
    meta = {}
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if m:
        for line in m.group(1).split("\n"):
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip().lower()] = v.strip()
        text = text[m.end():]
    else:
        P.err(where, "starts without its --- front matter (title, emoji, summary, sections)")
    ch = {"nm": meta.get("title") or f.stem, "em": meta.get("emoji") or "📘", "sub": meta.get("summary", "")}
    if meta.get("minutes", "").isdigit():
        ch["min"] = int(meta["minutes"])
    secs = []
    for part in [p.strip() for p in meta.get("sections", "").split(",") if p.strip()]:
        i = section_index(exam, part, where)
        if i is not None:
            secs.append(i)
    ch["sections"] = secs
    if "domain" in meta and meta["domain"].isdigit():
        ch["domain"] = int(meta["domain"])

    topics, quiz = [], []
    cur = None
    lines = text.split("\n")
    i = 0

    def block(b):
        if cur is None:
            P.err(where, "has text before its first ## topic heading")
            return
        cur["blocks"].append(b)

    def captionable():
        return cur and cur["blocks"] and cur["blocks"][-1]["t"] in ("table", "flow", "code", "dtree", "split")

    while i < len(lines):
        line = lines[i]
        st = line.strip()
        if not st:
            i += 1
            continue
        if line.startswith("## "):
            title = line[3:].strip()
            if title.lower() in ("check yourself", "quiz", "check"):
                i = parse_quiz(lines, i + 1, quiz, where)
                cur = None
                continue
            cur = {"nm": title, "blocks": []}
            topics.append(cur)
            i += 1
            continue
        if line.startswith("### "):
            block({"t": "h", "x": line[4:].strip()})
            i += 1
            continue
        if st.startswith("```"):
            buf = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            block({"t": "code", "x": "\n".join(buf)})
            i += 1
            continue
        if st == ":::split":
            cols, col = [], None
            i += 1
            while i < len(lines) and lines[i].strip() != ":::":
                l2 = lines[i].strip()
                if l2.startswith("#### ") or l2.startswith("### "):
                    col = {"nm": l2.lstrip("#").strip(), "items": []}
                    cols.append(col)
                elif re.match(r"[-*]\s+", l2) and col is not None:
                    col["items"].append(re.sub(r"^[-*]\s+", "", l2))
                i += 1
            block({"t": "split", "cols": cols})
            i += 1
            continue
        if re.fullmatch(r"_[^_].*_", st) and captionable():
            cur["blocks"][-1]["cap"] = st[1:-1]
            i += 1
            continue
        if st.startswith("|") and i + 1 < len(lines) and re.fullmatch(r"\|?[\s:|-]+\|?", lines[i + 1].strip()):
            row = lambda l: [c.strip() for c in l.strip().strip("|").split("|")]
            head = row(line)
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(row(lines[i]))
                i += 1
            block({"t": "table", "head": head, "rows": rows})
            continue
        if st.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip()[1:].strip())
                i += 1
            q = " ".join(buf)
            m2 = re.match(r"\*\*(must know|key|exam trap|trap|note)\s*:?\*\*\s*:?\s*(.*)", q, re.I)
            kind = "note"
            if m2:
                kind = {"must know": "key", "key": "key", "exam trap": "trap", "trap": "trap"}.get(m2.group(1).lower(), "note")
                q = m2.group(2)
            if kind == "note" and q:
                q = q[0].upper() + q[1:]      # a note has no label in front of it, so it opens the sentence
            block({"t": kind, "x": q})
            continue
        m = re.match(r"exercise:\s*(\S+)$", st)
        if m:
            block({"t": "ex", "id": m.group(1)})
            i += 1
            continue
        if st.startswith("? ") and "→" not in st:
            P.err(f.name, "a decision line needs an arrow: " + st[:60])
        if st.startswith("? ") and "→" in st:
            rows = []
            while i < len(lines) and lines[i].strip().startswith("? ") and "→" in lines[i]:
                a, b = lines[i].strip()[2:].split("→", 1)
                rows.append([a.strip(), b.strip()])
                i += 1
            block({"t": "dtree", "x": rows})
            continue
        if st.count("→") >= 1 and not st.startswith(("-", "*")) and len(st) < 240 and not re.match(r"\d+\.\s", st):
            block({"t": "flow", "x": [p.strip() for p in st.split("→") if p.strip()]})
            i += 1
            continue
        if re.match(r"[-*]\s+", st):
            items = []
            while i < len(lines) and re.match(r"\s*[-*]\s+", lines[i]):
                items.append(re.sub(r"^\s*[-*]\s+", "", lines[i]).strip())
                i += 1
            block({"t": "list", "x": items})
            continue
        if re.match(r"\d+\.\s+", st):
            items = []
            while i < len(lines) and re.match(r"\s*\d+\.\s+", lines[i]):
                items.append(re.sub(r"^\s*\d+\.\s+", "", lines[i]).strip())
                i += 1
            block({"t": "steps", "x": items})
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r"(#{2,4} |[-*]\s|\d+\.\s|>|\||```|:::|\? )", lines[i].strip()):
            para.append(lines[i].strip())
            i += 1
        if para:
            block({"t": "p", "x": " ".join(para)})
        else:
            i += 1
    ch["topics"] = topics
    ch["quiz"] = quiz
    if not topics:
        P.err(where, "has no ## topics")
    return ch


def parse_quiz(lines, i, quiz, where):
    q = None
    while i < len(lines) and not lines[i].startswith("## "):
        st = lines[i].strip()
        m = re.match(r"(?:\d+\.|\*\*Q:?\*\*:?|Q:)\s*(.+)", st)
        o = re.match(r"[-*]\s*\[( |x|X)\]\s*(.+)", st)
        if o and q is not None:
            if o.group(1).lower() == "x":
                if q["a"] is not None:
                    P.err(where, "check question %r marks two options right — checks have one answer" % q["q"][:50])
                q["a"] = len(q["o"])
            q["o"].append(o.group(2).strip())
        elif m:
            q = {"q": m.group(1).strip(), "o": [], "a": None}
            quiz.append(q)
        i += 1
    for q in quiz:
        if q["a"] is None:
            P.err(where, "check question %r has no [x] on its right option" % q["q"][:50])
            q["a"] = 0
    return i


# ====================================================================== the pack
def default_path(exam, questions):
    by_sec = {}
    for q in questions:
        by_sec[q["s"]] = by_sec.get(q["s"], 0) + 1
    stages = []
    for i, dm in enumerate(exam["domains"]):
        secs = dm["_secs"]
        if not secs:
            continue
        pool = sum(by_sec.get(s, 0) for s in secs)
        shorts = [exam["sections"][s].get("short") or exam["sections"][s]["name"] for s in secs]
        desc = ", ".join(shorts[:4]) + (" and more" if len(shorts) > 4 else "") + "."
        stages.append({"id": "d%d" % i, "nm": "", "em": exam["sections"][secs[0]].get("emoji") or "📘",
                       "desc": desc, "secs": secs, "need": max(5, min(40, round(pool * 0.25)))})
    stages.append({"id": "final", "nm": "", "em": "🎓",
                   "desc": "Mock exams until you clear %g%% twice." % exam["exam"]["passPercent"],
                   "secs": [], "need": 0, "mocks": 2})
    names = [dm["name"] for dm in exam["domains"] if dm["_secs"]] + ["Exam Prep"]
    for k, (st, nm) in enumerate(zip(stages, names)):
        st["nm"] = "Stage %d · %s" % (k + 1, nm)
    return stages


def words_n(n):
    return NUMBER_WORDS[n] if 0 <= n < len(NUMBER_WORDS) else str(n)


def make_pack(exam, questions, extras, bankv):
    ex = exam["exam"]
    for i, dm in enumerate(exam["domains"]):
        dm["_secs"] = dm.get("sections") or [j for j, s in enumerate(exam["sections"]) if s.get("domain") == i]
    W = dict(exam.get("words") or {})
    pack = {
        "id": exam["id"],
        "slug": re.sub(r"[^a-z0-9]+", "-", exam["brand"]["name"].lower()).strip("-") or "exam",
        "build": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "bankVersion": bankv,
        "exam": {"code": ex["code"], "name": ex.get("name", ex["code"]), "vendor": ex.get("vendor") or [],
                 "paperLen": int(ex["questionsPerExam"]), "qsec": int(ex["secondsPerQuestion"]),
                 "passPct": ex["passPercent"], "scale": ex["scale"]},
        "words": {k: W[k] for k in ("term", "terms", "voiceSample", "skillTop", "ranks") if W.get(k)},
        "domains": [{"nm": dm["name"], "short": dm.get("short") or dm["name"].split()[0], "w": dm["weight"],
                     "col": dm.get("color") or PALETTE[i % len(PALETTE)], "secs": dm["_secs"]}
                    for i, dm in enumerate(exam["domains"])],
        "secEm": [s.get("emoji") or EMOJI[i % len(EMOJI)] for i, s in enumerate(exam["sections"])],
        "cloud": exam["cloud"],
    }
    ex_ = extras or {}
    gl = ex_.get("glossary") or {}
    if not isinstance(gl, dict):
        P.err("extras.json", "glossary must be an object: {\"term\": \"what it is\", ...}")
        gl = {}
    pack["glossary"] = {str(k).strip().lower(): str(v).strip() for k, v in gl.items() if str(k).strip() and str(v).strip()}
    for k in ("scenarios", "triggers", "cheer"):
        if ex_.get(k):
            pack[k] = ex_[k]
    for k in ("hints", "pillars"):
        if ex_.get(k):
            pack[k] = ex_[k]
            for r in ex_[k]:
                check_re(r[0], "extras.json %s" % k)
    if ex_.get("domainCues"):
        if len(ex_["domainCues"]) != len(exam["domains"]):
            P.err("extras.json", "domainCues needs one pattern per domain (%d)" % len(exam["domains"]))
        for r in ex_["domainCues"]:
            check_re(r, "extras.json domainCues")
        pack["domainCues"] = ex_["domainCues"]
    if ex_.get("sort"):
        pack["sort"] = ex_["sort"]
    if ex_.get("motivation"):
        pack["motivation"] = ex_["motivation"]
    for sc in pack.get("scenarios", []):
        if str(sc[1]).lower() not in pack["glossary"]:
            P.warn("extras.json", "scenario %r points at %r, which is not in the glossary — it is skipped" % (sc[0], sc[1]))
    pack["path"] = ex_.get("path") or default_path(exam, questions)
    return pack


def check_re(src, where):
    # the page compiles these with JavaScript's RegExp; the common syntax is shared with Python
    try:
        re.compile(src)
    except re.error as e:
        if "look-behind" not in str(e):
            P.err(where, "pattern %r does not compile: %s" % (src, e))


# ====================================================================== exercises and syllabus
def add_practice(d, pack, questions, study):
    items = []
    for f in sorted((d / "exercises").glob("*.json")):
        items += (load_json(f) or {}).get("items", [])
    for f in sorted((d / "sims").glob("*.json")):
        items.append(dict(load_json(f), kind="sim"))
    pack["exercises"] = items
    known = {x["id"] for x in items}
    for c in study.get("chapters", []):
        for tp in c.get("topics", []):
            for b in tp.get("blocks", []):
                if b.get("t") == "ex" and b["id"] not in known:
                    P.err(c.get("title", "study"), "no exercise called " + b["id"])
    if (d / "kql_data.json").exists():
        pack["kql"] = load_json(d / "kql_data.json")
    src = d / "exam.json"
    raw = (ROOT / "inbox" / "objectives.md")
    if not raw.exists():
        return
    text = raw.read_text(encoding="utf-8")
    m = re.search(r"Skills measured as of ([A-Za-z]+ \d+, \d{4})", text)
    pack["syllabusDate"] = "as of " + m.group(1) if m else ""
    by = {}
    for i, q in enumerate((load_json(d / "questions.json") or {}).get("questions", [])):
        by.setdefault(q.get("obj"), []).append(i)
    refs = load_json(d / "refs.json") if (d / "refs.json").exists() else {}
    pack["refsChecked"] = "2026-12-25"
    out = []
    for oid, name in re.findall(r"^- (\d\.\d\.\d) (.+?)(?: → .*)?$", text, re.M):
        idx = by.get(oid, [])
        secs = [questions[i]["s"] for i in idx]
        top = max(set(secs), key=secs.count) if secs else None
        # the chapter that is about this section, not an overview that also mentions it
        own = [(len(c["sections"]), n) for n, c in enumerate(study.get("chapters", [])) if top in c.get("sections", [])]
        ch = min(own)[1] if own else -1
        out.append({"id": oid, "nm": name, "dom": int(oid[0]) - 1, "q": idx, "ch": ch, "ref": refs.get(oid, ""),
                    "ex": [x["id"] for x in items if x.get("obj") == oid]})
    pack["syllabus"] = out


# ====================================================================== roadmap
# exam/roadmap.json: levels of tasks the page checks against the learner's own record.
ROAD_TASKS = {
    "read": ["ch"], "quiz": ["ch", "min"], "answered": ["n"], "date": [], "sec": ["dom", "n"],
    "sit": ["n", "min"], "known": ["n"], "review": ["n"], "dom": ["min", "a"], "papers": ["n", "min"],
    "ready": ["min"], "allPapers": [], "seen": ["pct"], "mock": ["min"], "final": ["n", "min"], "run": ["n", "min"],
    "quizAll": ["min"], "hands": ["n"],
}


def check_roadmap(rm, exam, questions, study):
    where = "roadmap.json"
    levels = rm.get("levels") if isinstance(rm, dict) else None
    if not isinstance(levels, list) or not levels:
        P.err(where, "needs a non-empty \"levels\" list")
        return None
    n_ch = len(study.get("chapters", []))
    n_dom = len(exam["domains"])
    per = int(exam["exam"]["questionsPerExam"])
    n_pap = len(questions) // per if per else 0
    sc = exam["exam"].get("scale") or {}
    lo, hi = sc.get("min", 0), sc.get("max", 100)
    for li, lv in enumerate(levels, 1):
        if not lv.get("nm") or not isinstance(lv.get("tasks"), list) or not lv["tasks"]:
            P.err(where, "level %d needs a name (nm) and a tasks list" % li)
            continue
        for t in lv["tasks"]:
            kind = t.get("t")
            if kind not in ROAD_TASKS:
                P.err(where, "level %d: unknown task type %r" % (li, kind))
                continue
            for k in ROAD_TASKS[kind]:
                if k not in t:
                    P.err(where, "level %d: task %r needs %r" % (li, kind, k))
            for c in t.get("ch", []):
                if not isinstance(c, int) or not 0 <= c < n_ch:
                    P.err(where, "level %d: chapter %r does not exist (0..%d)" % (li, c, n_ch - 1))
            if "dom" in t and not 0 <= t["dom"] < n_dom:
                P.err(where, "level %d: domain %r does not exist" % (li, t["dom"]))
            if kind in ("sit", "papers", "mock", "run") and not lo <= t.get("min", lo) <= hi:
                P.err(where, "level %d: score %r is outside the scale %s-%s" % (li, t.get("min"), lo, hi))
            if kind == "papers" and t.get("n", 0) > n_pap:
                P.err(where, "level %d: there are only %d papers" % (li, n_pap))
    return rm


# ====================================================================== icons
def make_icons(exam, out):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        P.warn("icons", "no icons in the exam folder and no Pillow to draw them — the tab shows no icon")
        return
    brand = exam["brand"]
    letters = (brand.get("logo") or [brand["name"]])[0][:1] + ((brand.get("logo") or ["", ""]) + [""])[1][:1]
    letters = (letters or brand["name"][:2]).upper()
    col = exam["domains"][0].get("color") or PALETTE[0]
    for name, size in [("icon-192.png", 192), ("apple-touch-icon.png", 180), ("favicon.ico", 64)]:
        im = Image.new("RGBA", (size, size), (15, 17, 22, 255))
        dr = ImageDraw.Draw(im)
        r = size // 5
        dr.rounded_rectangle([size * .06, size * .06, size * .94, size * .94], r, outline=col, width=max(2, size // 24))
        font = None
        for fp in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/Library/Fonts/Arial Bold.ttf",
                   "C:/Windows/Fonts/arialbd.ttf"]:
            try:
                font = ImageFont.truetype(fp, int(size * .42))
                break
            except Exception:
                pass
        font = font or ImageFont.load_default()
        box = dr.textbbox((0, 0), letters, font=font)
        dr.text(((size - (box[2] - box[0])) / 2 - box[0], (size - (box[3] - box[1])) / 2 - box[1]),
                letters, fill=col, font=font)
        if name.endswith(".ico"):
            im.save(out / name, sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
        else:
            im.save(out / name)


# ====================================================================== the SQL
def make_sql(exam, questions, paper_len):
    parts = sorted(SQL_SRC.glob("*.sql"))
    key = {str(i): q["a"] for i, q in enumerate(questions) if not q.get("f") and not q.get("rows")}   # finals and row questions never reach duels
    key_json = json.dumps(key, separators=(",", ":"))
    assert "'" not in key_json
    head = """-- ============================================================================
--  %s — the whole backend, in one file
--  Supabase dashboard -> SQL Editor -> New query -> paste all of this -> Run.
--
--  Safe to run again: every statement is guarded. Run it again whenever the question bank
--  changes, so duels and tournaments mark answers against the current bank.
--  Written by build.py from supabase/src/ — edit those, not this.
--
--  Every table below has row-level security on. That is what makes it safe to put the
--  PUBLISHABLE key in the page. Never put the SECRET key (sb_secret_...) anywhere public.
-- ============================================================================
""" % exam["brand"]["name"]
    body = [head]
    for p in parts:
        sql = p.read_text(encoding="utf-8").replace("{{PAPER_LEN}}", str(paper_len))
        body.append("\n\n-- ############################################################ %s\n\n%s" % (p.name, sql))
    body.append("""

-- ############################################################ the answer key (%d questions)
-- Duels and tournaments are marked on the server, so a player cannot simply claim a right
-- answer. This is the only copy of the answers the server has; nobody can read it through
-- the API (row-level security, no policies).
insert into public.answer_key (id, ans) values (1, '%s'::jsonb)
on conflict (id) do update set ans = excluded.ans;

-- check: the numbers below should be %d questions, %d exams, and every table with rowsecurity = true
select (select count(*) from jsonb_object_keys((select ans from public.answer_key where id = 1))) as questions,
       public.duel_exam_count() as exams;
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
""" % (len(key), key_json, len(key), max(map(int, key)) // paper_len + 1))
    return "".join(body)


# ====================================================================== main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("exam", nargs="?", default="exam", help="the exam folder (default: exam)")
    ap.add_argument("--out", default=".", help="where index.html goes (default: the repository root)")
    ap.add_argument("--sql", default="supabase/setup.sql", help="where the SQL goes")
    ap.add_argument("--id", help="override exam.json's id (tests use this)")
    ap.add_argument("--check", action="store_true", help="check the exam folder, write nothing")
    a = ap.parse_args()

    d = (ROOT / a.exam) if not pathlib.Path(a.exam).is_absolute() else pathlib.Path(a.exam)
    if not d.is_dir():
        sys.exit("No exam folder at %s" % d)
    exam = read_exam(d)
    questions = read_questions(d, exam) if exam else []
    study = read_study(d, exam) if exam else {"chapters": []}
    extras = load_json(d / "extras.json") if (d / "extras.json").exists() else {}
    roadmap = load_json(d / "roadmap.json") if (d / "roadmap.json").exists() else None
    if a.id:
        exam["id"] = a.id
    pack = None
    if exam and not P.errors:
        identity = json.dumps([[q["q"], q["o"], q["a"], q["s"]] for q in questions],
                              ensure_ascii=False, separators=(",", ":"))
        bankv = exam.get("bankVersion") or hashlib.sha1(identity.encode("utf-8")).hexdigest()[:10]
        pack = make_pack(exam, questions, extras, bankv)
        add_practice(d, pack, questions, study)
        if roadmap:
            pack["roadmap"] = check_roadmap(roadmap, exam, questions, study)

    for w in P.warnings:
        print("  note:  " + w)
    if P.errors:
        print("\n%d problem%s to fix — nothing was written:\n" % (len(P.errors), "" if len(P.errors) == 1 else "s"))
        for e in P.errors:
            print("  ✗ " + e)
        sys.exit(1)

    ex = exam["exam"]
    n_dom = len(exam["domains"])
    W = exam.get("words") or {}
    fills = {
        "title": exam["brand"].get("title") or "%s — %s prep" % (exam["brand"]["name"], ex["code"]),
        "brand": exam["brand"]["name"],
        "logoA": (exam["brand"].get("logo") or [exam["brand"]["name"].upper(), ""])[0],
        "logoB": ((exam["brand"].get("logo") or ["", ""]) + [""])[1],
        "tagline": exam["brand"].get("tagline") or "%s training, wired into an arcade." % ex.get("name", ex["code"]),
        "termsLabel": W.get("terms") or "terms",
        "onboardLine": "Answer %ss from %d sectors." % (W.get("question") or ex["code"] + " question", len(exam["sections"])),
        "readySub": "%s is scored across %s domain%s. This is where you stand in %s." % (
            ex["code"], words_n(n_dom), "" if n_dom == 1 else "s", "it" if n_dom == 1 else "each"),
        "pathSub": (pack.get("roadmap") or {}).get("sub") or W.get("pathSub") or "%s stages to exam day. Each unlocks the next." % words_n(len(pack["path"])).capitalize(),
        "pathTitle": "🗺️ " + ((pack.get("roadmap") or {}).get("title") or "Learning Path"),
        "namePlaceholder": W.get("namePlaceholder") or "exam_ace",
        "scalePass": str(ex["scale"]["pass"]),
        "paperLen": str(ex["questionsPerExam"]),
        "rank0": (W.get("ranks") or ["Initiate"])[0],
    }
    if a.check:
        print("✓ %s checks out: %d questions, %d sections, %d domains, %d study chapters"
              % (d.name, len(questions), len(exam["sections"]), n_dom, len(study["chapters"])))
        return

    page = ENGINE.read_text(encoding="utf-8")
    page = page.replace("/*{ui}*/", "\n".join(f.read_text(encoding="utf-8") for f in sorted((ENGINE.parent / "ui").glob("*.js"))))
    page = page.replace("/*{src}*/", "\n".join((ENGINE.parent / "src" / f).read_text(encoding="utf-8") for f in ("scoring.js", "cond.js", "net.js", "rbac.js", "cmd.js", "kql.js", "readiness.js")))
    for k, v in fills.items():
        page = page.replace("{{%s}}" % k, html.escape(str(v), quote=True))
    left = re.findall(r"\{\{[a-zA-Z]+\}\}", page)
    assert not left, left

    def put(block, obj):
        nonlocal page
        txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        # a "</script" inside the JSON would end the block early
        txt = txt.replace("</", "<\\/")
        pat = re.compile(r'(<script id="%s" type="application/json">)(.*?)(</script>)' % block, re.S)
        assert len(pat.findall(page)) == 1, block
        page = pat.sub(lambda m: m.group(1) + txt + m.group(3), page, count=1)

    put("pack", pack)
    put("data", {"sections": [s["name"] for s in exam["sections"]],
                 "short": [s.get("short") or s["name"] for s in exam["sections"]], "questions": questions})
    put("studydata", study)
    for block, fname, empty in [("learndata", "learn.json", {"subjects": {}}),
                                ("subjectdata", "subjects.json", {"subjects": {}}),
                                ("explaindata", "explain.json", {"glossary": [], "cues": []}),
                                ("coursedata", "course.json", {"courses": []})]:
        f = d / fname
        put(block, (load_json(f) if f.exists() else None) or empty)

    out = (ROOT / a.out) if not pathlib.Path(a.out).is_absolute() else pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page, encoding="utf-8")
    have = [n for n in ("favicon.ico", "icon-192.png", "apple-touch-icon.png") if (d / n).exists()]
    for n in have:
        shutil.copy(d / n, out / n)
    if len(have) < 3:
        make_icons(exam, out)

    sql_path = (ROOT / a.sql) if not pathlib.Path(a.sql).is_absolute() else pathlib.Path(a.sql)
    sql_path.parent.mkdir(parents=True, exist_ok=True)
    sql_path.write_text(make_sql(exam, questions, int(ex["questionsPerExam"])), encoding="utf-8")

    papers = -(-len(questions) // int(ex["questionsPerExam"]))
    print("✓ %s — %d questions (%d practice exam%s), %d sections, %d domains, %d study chapters, %d glossary terms"
          % (exam["brand"]["name"], len(questions), papers, "" if papers == 1 else "s", len(exam["sections"]),
             n_dom, len(study["chapters"]), len(pack["glossary"])))
    print("  bank version %s%s" % (pack["bankVersion"], " (pinned in exam.json)" if exam.get("bankVersion") else ""))
    print("  app:  %s  (%d KB)" % ((out / "index.html").relative_to(ROOT) if out.is_relative_to(ROOT) else out / "index.html",
                                   len(page.encode()) // 1024))
    print("  sql:  %s  — paste into Supabase's SQL editor%s" % (
        sql_path.relative_to(ROOT) if sql_path.is_relative_to(ROOT) else sql_path,
        "" if exam["cloud"]["url"] else " (cloud is off: exam.json has no cloud keys yet)"))


if __name__ == "__main__":
    main()
