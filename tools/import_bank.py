#!/usr/bin/env python3
"""Turns the plain-text question drafts in exam/bank/*.txt into questions and appends them to the bank.

    python3 tools/import_bank.py            check and show counts
    python3 tools/import_bank.py --write    rebuild the v3- questions in exam/questions.json

Questions that are not v3- are never touched, so published papers keep their order. The new ones are
dealt into papers of 50 with the exam's domain mix, case studies whole, and the last papers
(--final N, default 2) are kept for the final exams.

Draft format:  @section objective level [match|hot|order]
               Q stem      + right option :: reason      - wrong option :: reason
               C a|b|c     R row = choice    (match, hot)      S step|step|step   (order)
               W why (row questions)         #case KEY title|scenario     #end
"""
import json, random, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
BANK = R / "exam/questions.json"
FINAL = int(sys.argv[sys.argv.index("--final") + 1]) if "--final" in sys.argv else 2
errs = []


def parse(f):
    out, case, q = [], None, None
    for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
        line = line.rstrip()
        if not line:
            continue
        at = "%s:%d" % (f.name, n)
        k, rest = line[0], line[1:].strip()
        if line.startswith("#case "):
            key, title = line[6:].split(" ", 1)
            title, text = title.split("|", 1)
            case = dict(key=key, title=title.strip(), text=text.strip())
        elif line.startswith("#end"):
            case = None
        elif k == "@":
            p = rest.split()
            q = dict(at=at, s=int(p[0]), obj=p[1], lvl=int(p[2]), kind=p[3] if len(p) > 3 else "", o=[], rows=[], case=case)
            out.append(q)
        elif k == "Q":
            q["q"] = rest
        elif k in "+-":
            if " :: " not in rest:
                errs.append(at + ": option without a reason"); continue
            t, why = rest.split(" :: ", 1)
            q["o"].append((t.strip(), why.strip().rstrip("."), k == "+"))
        elif k == "C":
            q["c"] = [x.strip() for x in rest.split("|")]
        elif k == "S":
            q["st"] = [x.strip() for x in rest.split("|")]
        elif k == "R":
            t, a = rest.rsplit(" = ", 1)
            if a.strip() not in q.get("c", []):
                errs.append(at + ": '%s' is not a choice" % a); continue
            q["rows"].append((t.strip(), a.strip()))
        elif k == "W":
            q["w"] = rest
        else:
            errs.append(at + ": unknown line " + line[:40])
    return out


def build(q, rnd, load):
    item = {"s": q["s"], "q": q["q"]}
    if q["kind"]:
        if q["kind"] == "order":
            c = q["st"][:]
            while c == q["st"]:
                rnd.shuffle(c)
            item["rows"] = [{"t": "Step %d" % (i + 1), "c": c, "a": c.index(s)} for i, s in enumerate(q["st"])]
        else:
            item["rows"] = [{"t": t, "c": q["c"], "a": q["c"].index(a)} for t, a in q["rows"]]
        if len(item["rows"]) < 3 or not q.get("w"):
            errs.append(q["at"] + ": needs 3+ rows and a W line")
        item["w"], item["x"], item["type"] = q.get("w", ""), q.get("w", "").split(". ")[0].rstrip(".") + ".", q["kind"]
        return item
    good, bad = [o for o in q["o"] if o[2]], [o for o in q["o"] if not o[2]]
    if not good or len(q["o"]) < 4:
        errs.append(q["at"] + ": needs 4+ options and an answer")
    L = "ABCDEF"[:len(q["o"])]
    rnd.shuffle(bad)
    if len(good) == 1:                       # the letter used least so far, so no letter stands out
        slots = [min(L, key=lambda l: (load.get(l, 0), rnd.random()))]
        load[slots[0]] = load.get(slots[0], 0) + 1
    else:
        slots = sorted(rnd.sample(L, len(good)))
    place = dict(zip(slots, good))
    rest = iter(bad)
    opts = [(l, place[l] if l in place else next(rest)) for l in L]
    item["o"] = [[l, o[0]] for l, o in opts]
    item["a"] = slots
    item["w"] = " ".join("%s (%s)." % (o[1], l) for l, o in sorted(opts, key=lambda z: (not z[1][2], z[0])))
    item["x"] = " ".join(g[1] + "." for g in good)
    item["type"] = "multi" if len(good) > 1 else "single"
    if len(good) > 1 and not re.search(r"\(Select (TWO|THREE)\.\)$", q["q"]):
        errs.append(q["at"] + ": say (Select TWO.)")
    return item


def deal(units, old, paper, dom):
    """Papers of `paper` questions: fixed share per domain, units (a case or one question) whole."""
    total = sum(len(u) for u in units)
    papers = [[] for _ in range(-(-(old + total) // paper) - old // paper)]
    room = [paper] * len(papers)
    room[-1] = (old + total) - (old // paper + len(papers) - 1) * paper
    cnt = [dict() for _ in papers]
    for u in sorted(units, key=lambda u: -len(u)):
        d = dom[u[0]["s"]]
        ok = [i for i in range(len(papers)) if room[i] >= len(u)]
        i = min(ok, key=lambda i: (cnt[i].get(d, 0) / max(1, paper), -room[i], i))
        papers[i].append(u); room[i] -= len(u)
        cnt[i][d] = cnt[i].get(d, 0) + len(u)
    return papers, cnt


data = json.loads(BANK.read_text(encoding="utf-8"))
exam = json.loads((R / "exam/exam.json").read_text(encoding="utf-8"))
keep = [q for q in data["questions"] if not str(q.get("id", "")).startswith("v3-")]
DN = [d["name"] for d in exam["domains"]] + [d["short"] for d in exam["domains"]]
sec_dom = {i: (s["domain"] if isinstance(s["domain"], int) else DN.index(s["domain"]) % len(exam["domains"])) for i, s in enumerate(exam["sections"])}
rnd = random.Random(104)
OBJ = set(re.findall(r"^- (\d\.\d\.\d) ", (R / "inbox/objectives.md").read_text(encoding="utf-8"), re.M))
drafts = [q for f in sorted((R / "exam/bank").glob("*.txt")) for q in parse(f)]
norm = lambda s: re.sub(r"\W+", " ", s.lower()).strip()
seen = {norm(q["q"]): q["id"] for q in keep}
units, cases, load = [], {}, {}
for d in drafts:
    if d["obj"] not in OBJ:
        errs.append(d["at"] + ": unknown objective " + d["obj"])
    it = build(d, rnd, load)
    it.update(obj=d["obj"], lvl=d["lvl"], src="authored", at=d["at"])
    key = norm((d["case"]["key"] if d["case"] else "") + d["q"])
    if key in seen:
        errs.append(d["at"] + ": same stem as " + seen[key])
    seen[key] = d["at"]
    if d["case"]:
        c = cases.setdefault(d["case"]["key"], dict(d["case"], qs=[]))
        it["case"] = c["key"]; c["qs"].append(it)
        if len(c["qs"]) == 1:
            units.append(c["qs"])
    else:
        units.append([it])
n0 = len({q["case"] for q in keep if q.get("case")})
for j, c in enumerate(cases.values()):
    for i, it in enumerate(c["qs"]):
        it["q"] = "Case study %d (%s), question %d of %d — %s Question: %s" % (n0 + j + 1, c["title"], i + 1, len(c["qs"]), c["text"], it["q"])
if errs:
    print("\n".join(errs)); sys.exit(1)
rnd.shuffle(units)
papers, cnt = deal(units, len(keep), exam["exam"]["questionsPerExam"], sec_dom)
new = []
for pi, p in enumerate(papers):
    rnd.shuffle(p)
    for u in p:
        for it in u:
            if pi >= len(papers) - FINAL:
                it["final"] = 1
            new.append(it)
for i, it in enumerate(new):
    it["id"] = "v3-%03d" % (i + 1); it.pop("at")
single = [q for q in new if q["type"] == "single"]
longest = sum(1 for q in single if max(q["o"], key=lambda o: len(o[1]))[0] == q["a"][0] and sorted(len(o[1]) for o in q["o"])[-1] > sorted(len(o[1]) for o in q["o"])[-2])
print("%d old + %d new = %d; types %s; %d cases; right option is the single longest in %d of %d (%d%%); letters %s" % (
    len(keep), len(new), len(keep) + len(new), {t: sum(q["type"] == t for q in new) for t in ("single", "multi", "match", "hot", "order")},
    len(cases), longest, len(single), round(100 * longest / max(1, len(single))), load))
print("per domain", [sum(sec_dom[q["s"]] == d for q in new) for d in range(len(exam["domains"]))], "| papers", [(sum(c.values()), [c.get(d, 0) for d in range(len(exam["domains"]))]) for c in cnt])
if "--write" in sys.argv:
    data["questions"] = keep + new
    BANK.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("written")
