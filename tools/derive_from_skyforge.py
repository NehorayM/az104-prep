#!/usr/bin/env python3
"""Derive the engine, and the SAA-C03 example, from Skyforge's index.html.

Skyforge (github.com/NehorayM/neon-grid-aws) is the app this engine came out of: one HTML
file with the AWS exam baked into it — the question bank and study guide as JSON blocks, and
about fifteen AWS-specific tables written straight into the code (the glossary, the four
domains and their weights, 720 out of 1000, 65 questions a paper, the game word lists...).

This script splits the two apart:

  engine/app.html            the app with no exam in it: every one of those tables now reads
                             from the exam pack the build puts into the page
  examples/saa-c03/          the AWS exam, in the same files you fill in for a new exam

Building examples/saa-c03 must give back the app Skyforge is, so the example doubles as the
engine's regression test (tests/README.md). Run this again only to pull a newer Skyforge in:

    python3 tools/derive_from_skyforge.py ../claude/index.html

Every edit to the code is an exact, asserted replacement: when Skyforge changes under one, the
script stops and names it instead of producing a half-converted engine.

It needs Google Chrome (headless) to read the JavaScript tables exactly as the browser does —
regular expressions included — rather than re-parsing JavaScript in Python.
"""
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "claude" / "index.html"
EX = ROOT / "examples" / "saa-c03"
page = SRC.read_text(encoding="utf-8")

BLOCKS = ["rationaledata", "subjectdata", "explaindata", "coursedata", "learndata", "studydata", "data"]
BLOCK_RE = lambda b: re.compile(r'(<script id="%s" type="application/json">)(.*?)(</script>)' % b, re.S)


# ============================================================ 1. the JavaScript tables
def js_const(name):
    """The source of `const NAME=...;`, from its first line to the line that closes it."""
    lines = page.split("\n")
    start = next(i for i, l in enumerate(lines) if l.startswith("const %s=" % name))
    for j in range(start, len(lines)):
        code = re.sub(r"//.*$", "", lines[j]).rstrip()
        if code.endswith("];") or code.endswith("};"):
            return "\n".join(lines[start:j + 1])
    raise SystemExit("no end for " + name)


TABLES = ["HEB", "SEC_EM", "DOMAIN_COL", "DOMAINS", "DOM_CUE", "SORT_SET", "CODEX", "SCENARIOS",
          "STUDY_HINTS", "PATH", "EXAM_CHEER", "TRIGGERS", "PILLARS", "STU_DOM", "STU_SECS"]


def read_tables():
    src = "\n".join(js_const(n) for n in TABLES)
    out = "{" + ",".join('"%s":%s' % (n, n) for n in TABLES) + "}"
    html = ("<!doctype html><meta charset=utf-8><pre id=o></pre><script>\n" + src + "\n"
            "document.getElementById('o').textContent=JSON.stringify(" + out + ",(k,v)=>v instanceof RegExp?"
            "{__re:v.source,flags:v.flags}:v);</script>")
    with tempfile.TemporaryDirectory() as d:
        f = pathlib.Path(d) / "t.html"
        f.write_text(html, encoding="utf-8")
        dom = subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--no-sandbox",
                              "--dump-dom", f.as_uri()], capture_output=True, text=True, timeout=60).stdout
    m = re.search(r'<pre id="o">(.*?)</pre>', dom, re.S)
    if not m or not m.group(1).strip():
        raise SystemExit("Chrome did not evaluate the tables:\n" + dom[:2000])
    import html as H
    return json.loads(H.unescape(m.group(1)))


T = read_tables()


def re_str(r):
    """Regular expressions travel as strings; every one of them is case-insensitive."""
    assert isinstance(r, dict) and r.get("flags") == "i", r
    return r["__re"]


# ============================================================ 2. the example exam
def blk(name):
    return BLOCK_RE(name).search(page).group(2)


bank = json.loads(blk("data"))
SUPA_URL = re.search(r"url:'(https://[a-z0-9]+\.supabase\.co)'", page).group(1)
BANKV = re.search(r"const BANKV='([0-9a-f]+)';", page).group(1)
qsec = int(re.search(r"const SIM_QSEC=(\d+);", page).group(1))
paper = int(re.search(r"const PAPER_LEN=(\d+)", page).group(1))

sec_domain = {}
for d in T["DOMAINS"]:
    for s in d["secs"]:
        assert s not in sec_domain, s
        sec_domain[s] = d["id"]
assert sorted(sec_domain) == list(range(len(bank["sections"])))

exam = {
    "id": "saa-example",
    "brand": {
        "name": "Skyforge",
        "logo": ["SKY", "FORGE"],
        "tagline": "AWS Solutions Architect training, wired into an arcade.",
        "title": "Skyforge — AWS Solutions Architect prep",
    },
    "exam": {
        "code": "SAA-C03",
        "name": "AWS Certified Solutions Architect – Associate",
        "vendor": ["Amazon", "AWS"],
        "questionsPerExam": paper,
        "secondsPerQuestion": qsec,
        "passPercent": 72,
        "scale": {"min": 100, "max": 1000, "pass": 720},
    },
    "words": {"term": "service", "terms": "AWS terms", "question": "AWS question",
              "namePlaceholder": "cloud_architect",
              "pathSub": "Seven stages from IAM to exam prep. Each unlocks the next.",
              "skillTop": "Architect",
              "ranks": ["Cloud Initiate", "Console Cadet", "Solutions Apprentice", "Cloud Engineer",
                        "Systems Architect", "Well-Architected", "Grid Master", "Neon Legend",
                        "Principal Architect", "Distinguished Architect", "Neon Ascendant"]},
    "domains": [{"name": d["nm"], "short": d["short"], "weight": d["w"], "color": T["DOMAIN_COL"][d["id"]]}
                for d in T["DOMAINS"]],
    "sections": [{"name": nm, "short": bank["short"][i], "domain": sec_domain[i], "emoji": T["SEC_EM"][i]}
                 for i, nm in enumerate(bank["sections"])],
    # The example is offline. Skyforge's own project is not the template's to hand out, and a
    # build of the example that signed in there would be writing into the live app's tables.
    "cloud": {"url": "", "key": ""},
    # Skyforge's bank has been re-worded since its stamp was taken, on purpose (see its STATE.md:
    # the stamp tracks which question an index means, not its wording). Pinned so a build of
    # the example keeps the stamp players already have.
    "bankVersion": BANKV,
}
# Skyforge files a domain's sectors in its own order, and "practise this domain" opens the
# first one. The example keeps that order exactly.
for d, src in zip(exam["domains"], T["DOMAINS"]):
    d["sections"] = src["secs"]

extras = {
    "glossary": T["CODEX"],
    "scenarios": T["SCENARIOS"],
    "sort": {"bins": ["compute", "storage"], "items": T["SORT_SET"]},
    "hints": [[re_str(r), t] for r, t in T["STUDY_HINTS"]],
    "domainCues": [re_str(r) for r in T["DOM_CUE"]],
    "triggers": T["TRIGGERS"],
    "pillars": [[re_str(r), t] for r, t in T["PILLARS"]],
    "path": T["PATH"],
    "motivation": T["HEB"],
    "cheer": T["EXAM_CHEER"],
}

study = json.loads(blk("studydata"))
assert len(study["chapters"]) == len(T["STU_SECS"]) == len(T["STU_DOM"])
for ch, secs, dom in zip(study["chapters"], T["STU_SECS"], T["STU_DOM"]):
    ch["sections"] = secs
    ch["domain"] = dom

questions = {"questions": bank["questions"]}

EX.mkdir(parents=True, exist_ok=True)


def dump(name, obj, compact=False):
    p = EX / name
    txt = json.dumps(obj, ensure_ascii=False, indent=None if compact else 1,
                     separators=(",", ":") if compact else None)
    p.write_text(txt + "\n", encoding="utf-8")
    return p


dump("exam.json", exam)
dump("extras.json", extras)
dump("questions.json", questions)
dump("study.json", study)
for b, fname in [("learndata", "learn.json"), ("subjectdata", "subjects.json"),
                 ("explaindata", "explain.json"), ("coursedata", "course.json")]:
    raw = blk(b).strip()
    if raw and raw not in ("{}", "[]"):
        dump(fname, json.loads(raw), compact=True)
for icon in ["favicon.ico", "icon-192.png", "apple-touch-icon.png"]:
    if (SRC.parent / icon).exists():
        shutil.copy(SRC.parent / icon, EX / icon)
print("example: %d questions, %d sections, %d domains, %d chapters, %d glossary terms"
      % (len(bank["questions"]), len(bank["sections"]), len(T["DOMAINS"]), len(study["chapters"]), len(T["CODEX"])))

# ============================================================ 3. the engine
import engine_edits  # noqa: E402  (tools/engine_edits.py: the asserted replacements)
eng = engine_edits.convert(page, BLOCKS, js_const, SUPA_URL)
(ROOT / "engine").mkdir(exist_ok=True)
(ROOT / "engine" / "app.html").write_text(eng, encoding="utf-8")
print("engine: %d KB" % (len(eng.encode()) // 1024))

# ============================================================ 4. the backend
# Skyforge's SQL files, in the order they were written. They go in unchanged except for the
# three places that were about the AWS bank; build.py joins them into supabase/setup.sql with
# the answer key of the exam being built.
SQL_ORDER = ["supabase_setup.sql", "supabase_casino.sql", "supabase_casino_v2.sql", "supabase_duel.sql",
             "supabase_duel_v2.sql", "supabase_exam_history.sql", "supabase_leaderboard.sql",
             "supabase_tournament.sql"]
SQLD = ROOT / "supabase" / "src"
SQLD.mkdir(parents=True, exist_ok=True)
for k, name in enumerate(SQL_ORDER, 1):
    sql = (SRC.parent / name).read_text(encoding="utf-8")
    if name == "supabase_duel.sql":
        # the first answer key (the AWS one); duel_v2 writes the real one
        sql, n = re.subn(r"insert into public\.answer_key \(id, ans\) values \(1, '\{.*?\}'::jsonb\)\non conflict \(id\) do update set ans = excluded\.ans;",
                         "-- (the answer key is written by the last part of setup.sql, from the exam's bank)", sql, flags=re.S)
        assert n == 1
    if name == "supabase_duel_v2.sql":
        sql, n = re.subn(r"insert into public\.answer_key \(id, ans\) values \(1, '\{.*?\}'::jsonb\)\non conflict \(id\) do update set ans = excluded\.ans;",
                         "-- (the answer key is written by the last part of setup.sql, from the exam's bank)", sql, flags=re.S)
        assert n == 1
        old = "language sql immutable as $$ select %d; $$;" % paper
        assert sql.count(old) == 1
        sql = sql.replace(old, "language sql immutable as $$ select {{PAPER_LEN}}; $$;")
    if name == "supabase_tournament.sql":
        # A bank smaller than a tournament (seven matches, five questions and up each) ran dry
        # and handed a match no questions. Once every question has been asked, they repeat.
        old = """  if coalesce(array_length(ids, 1), 0) < n and ex <> 0 then
    return public.tourney_pick(0, used, n);             -- an exam run dry: any exam
  end if;
"""
        assert sql.count(old) == 1
        sql = sql.replace(old, old + """  if coalesce(array_length(ids, 1), 0) < n and coalesce(array_length(used, 1), 0) > 0 then
    return public.tourney_pick(0, '{}', n);             -- the whole bank asked: questions repeat
  end if;
""")
    (SQLD / ("%02d_%s" % (k, name.replace("supabase_", "")))).write_text(sql, encoding="utf-8")
print("backend: %d SQL parts" % len(SQL_ORDER))
