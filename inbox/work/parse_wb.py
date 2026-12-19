"""Turn the workbook's English questions (QS_EN) into plain-text records for conversion."""
import json, re, html, pathlib
W = pathlib.Path(__file__).parent
d = json.load(open(W / 'workbook_data.json'))
QS, E, CASES = d['QS'], d['QS_EN'], d['CASES_EN']
DOM = {'זהויות': 'identity', 'ממשל': 'governance', 'אחסון': 'storage', 'מחשוב': 'compute',
       'רשתות': 'networking', 'ניטור': 'monitoring', 'גיבוי': 'backup'}

def table_txt(m):
    t = m.group(0)
    rows = []
    for tr in re.findall(r'<tr>(.*?)</tr>', t, re.S):
        cells = [plain(c) for c in re.findall(r'<t[hd]>(.*?)</t[hd]>', tr, re.S)]
        rows.append(' | '.join(cells))
    return ' [TABLE: ' + ' || '.join(rows) + '] '

def plain(s):
    s = re.sub(r'<div class="tw">.*?</div>', table_txt, s, flags=re.S)
    s = re.sub(r'<table.*?</table>', table_txt, s, flags=re.S)
    s = re.sub(r'<li>', ' • ', s)
    s = re.sub(r'<br\s*/?>|</p>|<p>|</li>|</?ul>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()

out = []
for i, (h, e) in enumerate(zip(QS, E)):
    meta = h[5] if len(h) > 5 and isinstance(h[5], dict) else {}
    t = meta.get('t')
    ans = h[3]
    if t == 'yn': typ = 'yn'
    elif t == 'match': typ = 'match'
    elif t == 'order': typ = 'order'
    elif isinstance(ans, list): typ = 'multi'
    else: typ = 'single'
    r = {'wid': i + 1, 'type': typ, 'domain_he': DOM[h[0]], 'q': plain(e[0]),
         'options': [plain(o) for o in e[1]], 'expl': plain(e[2])}
    if typ in ('single', 'yn'): r['answer'] = [ans]
    elif typ == 'multi': r['answer'] = ans
    elif typ == 'match':
        r['answer_per_row'] = ans
        r['match_values'] = [plain(x) for x in (e[3] if len(e) > 3 else [])]
    elif typ == 'order': r['note'] = 'options are listed in the correct order'
    if meta.get('c'):
        c = CASES[meta['c']]
        r['case'] = meta['c']
        r['case_text'] = plain(c['t']) + '. ' + plain(c['h'])
    if meta.get('s'): r['series'] = meta['s']
    out.append(r)
json.dump(out, open(W / 'wb_raw.json', 'w'), indent=1, ensure_ascii=False)
import collections
print(len(out), collections.Counter(r['type'] for r in out))
print(json.dumps(out[191], ensure_ascii=False)[:1500])
print(json.dumps(out[175], ensure_ascii=False)[:1200])
