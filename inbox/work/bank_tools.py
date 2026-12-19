"""Assemble exam/questions.json from the verified question records.

Records live in inbox/work/conv/b*.json (converted from the workbook, key "wid") and
inbox/work/auth/a*.json (authored, key "aid"). Each record has: type, s, obj, lvl, q, o (option
texts), correct (0-based indices into o), w (explanation that names options as "(#i)"), x, and
optionally series / case. Explanations are rendered to letters only here, after the options are
permuted for letter balance, so the letters in w always match the options on screen.

Usage:
  python3 inbox/work/bank_tools.py check      # validate records, print counts
  python3 inbox/work/bank_tools.py build      # order into papers, permute, write exam/questions.json
"""
import json, re, sys, random, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parents[2]
W = ROOT / 'inbox' / 'work'
EXAM = json.load(open(ROOT / 'exam' / 'exam.json'))
SEC_DOM = [s['domain'] for s in EXAM['sections']]
PAPER = EXAM['exam']['questionsPerExam']
LET = 'ABCDEFGHIJ'
DROP = set()            # record ids left out of the bank (see REVIEW.md)
if (W / 'drop.json').exists():
    DROP = set(json.load(open(W / 'drop.json')))


def load():
    recs = []
    raw = json.load(open(W / 'wb_raw.json'))
    for f in sorted((W / 'conv').glob('b*.json')):
        for r in json.load(open(f)):
            r = dict(r)
            r['id'] = 'wb-%03d' % r['wid']
            r['src'] = 'workbook #%d' % r['wid']
            src = raw[r['wid'] - 1]
            if src.get('case'):
                r['case'] = src['case']
            if src.get('series'):
                r['series'] = 'wb-' + src['series']
            recs.append(r)
    for f in sorted((W / 'auth').glob('a*.json')) if (W / 'auth').exists() else []:
        for r in json.load(open(f)):
            r = dict(r)
            r['id'] = 'au-%03d' % r['aid']
            r['src'] = 'authored'
            if r.get('series'):
                r['series'] = 'au-' + str(r['series'])
            recs.append(r)
    return [r for r in recs if r['id'] not in DROP]


def problems(r):
    p = []
    o, c, w = r.get('o') or [], r.get('correct') or [], r.get('w') or ''
    if not r.get('q'): p.append('no q')
    if len(o) < 2: p.append('fewer than 2 options')
    if not c or any((not isinstance(i, int)) or i < 0 or i >= len(o) for i in c): p.append('bad correct %r' % c)
    if len(set(c)) >= len(o): p.append('every option correct')
    if not isinstance(r.get('s'), int) or not 0 <= r['s'] < len(SEC_DOM): p.append('bad s %r' % r.get('s'))
    for i in range(len(o)):
        if '(#%d)' % i not in w: p.append('w misses (#%d)' % i)
    if re.search(r'\(#(\d+)\)', w) and max(int(x) for x in re.findall(r'\(#(\d+)\)', w)) >= len(o): p.append('w names a missing option')
    for k in ('q', 'w', 'x'):
        v = str(r.get(k) or '')
        if '<' in v or '\n' in v: p.append('%s has < or newline' % k)
    if any('<' in t or '\n' in t for t in o): p.append('option has < or newline')
    if re.search(r'\((?:[A-E])\)|\bOptions? [A-E]\b', w): p.append('w has a bare letter')
    if len(c) > 1 and not re.search(r'\(Select (TWO|THREE)\.\)\s*$', r['q']): p.append('multi without (Select N.)')
    if len(c) == 1 and re.search(r'\(Select (TWO|THREE)\.\)', r['q']): p.append('single with (Select N.)')
    if len(c) > 1:
        n = {'TWO': 2, 'THREE': 3}[re.search(r'\(Select (TWO|THREE)\.\)', r['q']).group(1)] if re.search(r'\(Select (TWO|THREE)\.\)', r['q']) else None
        if n and n != len(c): p.append('Select %d but %d correct' % (n, len(c)))
    if r.get('lvl') not in (1, 2, 3): p.append('bad lvl')
    return p


def is_yn(r):
    return [t.strip().lower() for t in r['o']] == ['yes', 'no']


def kind(r):
    if is_yn(r): return 'yn'
    if len(r['correct']) > 1: return 'multi'
    return 'single'


FIXED = re.compile(r'\b(all of the above|none of the above|both of the above|both [A-E] and [A-E])\b', re.I)


def units(recs):
    """Group records that must stay together: a Yes/No series, or a case study."""
    groups = collections.OrderedDict()
    for r in recs:
        key = ('series', r['series']) if r.get('series') else ('case', r['case']) if r.get('case') else ('one', r['id'])
        groups.setdefault(key, []).append(r)
    return list(groups.values())


def dom(r):
    return SEC_DOM[r['s']]


def targets(n_papers):
    """Per-paper domain counts: weights → counts; storage/networking alternate the odd seat."""
    out = []
    for p in range(n_papers):
        t = [12, 10, 12, 9, 7] if p % 2 == 0 else [12, 9, 12, 10, 7]
        out.append(t)
    return out


def assign(recs, seed=104):
    rnd = random.Random(seed)
    us = units(recs)
    n_papers = len(recs) // PAPER
    T = targets(n_papers)
    tot = collections.Counter(dom(r) for r in recs)
    need = collections.Counter()
    for t in T:
        for d, k in enumerate(t): need[d] += k
    if any(tot[d] != need[d] for d in range(5)):
        print('domain totals %s do not match paper targets %s' % (dict(tot), dict(need)))
    # big units first (cases, series), then singles, spread with a little randomness
    us.sort(key=lambda u: (-len(u), rnd.random()))
    papers = [[] for _ in range(n_papers)]
    lvl_all = collections.Counter(r['lvl'] for r in recs)
    multi_all = sum(1 for r in recs if kind(r) == 'multi')

    def cost(pi, u):
        P = papers[pi] + u
        if len(P) > PAPER: return 1e9
        dc = collections.Counter(dom(r) for r in P)
        over = sum(max(0, dc[d] - T[pi][d]) for d in range(5))
        if over: return 1e8 + over
        c = 0.0
        c += abs(sum(1 for r in P if kind(r) == 'multi') - multi_all / n_papers * len(P) / PAPER) * 3
        for l in (1, 2, 3):
            c += abs(sum(1 for r in P if r['lvl'] == l) - lvl_all[l] / n_papers * len(P) / PAPER) * 2
        oc = collections.Counter(r.get('obj') for r in P)
        c += sum(v - 1 for v in oc.values() if v > 1) * 1.5
        if any(x.get('series') for x in u):
            c += 30 * len({r['series'] for r in papers[pi] if r.get('series')})
        if any(x.get('case') for x in u) and any(r.get('case') for r in papers[pi]):
            c += 50
        return c + rnd.random() * 0.01
    for u in us:
        best = min(range(n_papers), key=lambda pi: cost(pi, u))
        if cost(best, u) >= 1e8:
            raise SystemExit('cannot place unit %s (domains %s)' % ([r['id'] for r in u], [dom(r) for r in u]))
        papers[best].extend(u)
    return papers


def order_paper(P, rnd):
    """Within a paper: singles/multis shuffled (no two of the same section back to back where
    avoidable), Yes/No series as a block in the middle, the case study last."""
    case = [r for r in P if r.get('case')]
    series = collections.OrderedDict()
    for r in P:
        if r.get('series'): series.setdefault(r['series'], []).append(r)
    rest = [r for r in P if not r.get('case') and not r.get('series')]
    rnd.shuffle(rest)
    for _ in range(200):
        bad = [i for i in range(1, len(rest)) if rest[i]['s'] == rest[i - 1]['s']]
        if not bad: break
        i = bad[0]; j = rnd.randrange(len(rest)); rest[i], rest[j] = rest[j], rest[i]
    out = rest[:]
    pos = len(out) // 2
    for blk in series.values():
        out[pos:pos] = blk
        pos = min(len(out), pos + len(blk) + 8)
    return out + case


def permute(P, rnd):
    """Re-letter options so the right letters are spread evenly over A–D in this paper."""
    singles = [r for r in P if kind(r) == 'single' and len(r['o']) >= 3 and not FIXED.search(' '.join(r['o']))]
    rnd.shuffle(singles)
    cnt = collections.Counter()
    for k, r in enumerate(sorted(singles, key=lambda r: len(r['o']))):
        n = len(r['o'])
        choices = sorted(range(n), key=lambda i: (cnt[i], rnd.random()))
        tgt = choices[0]
        others = [i for i in range(n) if i != r['correct'][0]]
        rnd.shuffle(others)
        perm = others[:tgt] + [r['correct'][0]] + others[tgt:]   # perm[newpos] = oldindex
        r['_perm'] = perm
        cnt[tgt] += 1
    for r in P:
        if '_perm' in r: continue
        n = len(r['o'])
        if kind(r) == 'multi' and not FIXED.search(' '.join(r['o'])):
            perm = list(range(n)); rnd.shuffle(perm); r['_perm'] = perm
        else:
            r['_perm'] = list(range(n))


def render(r):
    perm = r['_perm']
    new_of_old = {old: new for new, old in enumerate(perm)}
    o = [[LET[i], r['o'][old]] for i, old in enumerate(perm)]
    a = sorted(LET[new_of_old[i]] for i in r['correct'])
    w = re.sub(r'\(#(\d+)\)', lambda m: '(%s)' % LET[new_of_old[int(m.group(1))]], r['w'])
    q = {'s': r['s'], 'q': r['q'], 'o': o, 'a': a, 'w': w}
    if r.get('x'): q['x'] = r['x']
    q.update({'id': r['id'], 'src': r['src'], 'obj': r.get('obj', ''), 'lvl': r['lvl'], 'type': kind(r)})
    if r.get('case'): q['case'] = r['case']
    if r.get('series'): q['series'] = r['series']
    return q


def table(bank):
    print('\npaper | ' + ' | '.join(d['short'][:7] for d in EXAM['domains']) + ' | multi | yn | lvl1/2/3 | A/B/C/D (singles) | max%')
    for p in range(len(bank) // PAPER):
        P = bank[p * PAPER:(p + 1) * PAPER]
        dc = collections.Counter(SEC_DOM[q['s']] for q in P)
        lc = collections.Counter(q['a'][0] for q in P if q['type'] == 'single')
        ns = sum(lc.values())
        lv = collections.Counter(q['lvl'] for q in P)
        mx = max(lc.values()) / ns * 100 if ns else 0
        print('%5d | ' % (p + 1) + ' | '.join('%7d' % dc[d] for d in range(5)) +
              ' | %5d | %2d | %2d/%2d/%2d | %2d/%2d/%2d/%2d | %4.0f%%' % (
                  sum(1 for q in P if q['type'] == 'multi'), sum(1 for q in P if q['type'] == 'yn'),
                  lv[1], lv[2], lv[3], lc['A'], lc['B'], lc['C'], lc['D'], mx))


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    recs = load()
    bad = 0
    for r in recs:
        pr = problems(r)
        if pr:
            bad += 1
            print('%s: %s' % (r['id'], '; '.join(pr)))
    print('%d records, %d with problems' % (len(recs), bad))
    print('by domain', dict(sorted(collections.Counter(dom(r) for r in recs if isinstance(r.get('s'), int)).items())))
    print('by kind', dict(collections.Counter(kind(r) for r in recs if r.get('o'))))
    if cmd != 'build':
        return
    if bad:
        raise SystemExit('fix the problems first')
    rnd = random.Random(2026)
    papers = assign(recs)
    bank = []
    for P in papers:
        P = order_paper(P, rnd)
        permute(P, rnd)
        bank.extend(render(r) for r in P)
    used = {q['id'] for q in bank}
    left = [r['id'] for r in recs if r['id'] not in used]
    if left:
        print('NOT PLACED (bank must be a multiple of %d): %s' % (PAPER, left))
    json.dump({'questions': bank}, open(ROOT / 'exam' / 'questions.json', 'w'), indent=1, ensure_ascii=False)
    print('wrote exam/questions.json with %d questions (%d papers)' % (len(bank), len(bank) // PAPER))
    table(bank)


if __name__ == '__main__':
    main()
