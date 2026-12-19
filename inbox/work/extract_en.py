"""Extract the English side of the workbook's HTML parts into readable text files (one per top section)."""
import re, pathlib, json
from html.parser import HTMLParser
W = pathlib.Path(__file__).parent
B = W.parent / 'workbook' / 'build'
OUT = W / 'wb_text'; OUT.mkdir(exist_ok=True)
VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'col', 'path', 'circle', 'rect', 'line', 'polygon', 'ellipse', 'use'}

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.stack = []; s.skip = 0; s.buf = []; s.sec = None; s.secs = {}
    def handle_starttag(s, t, a):
        a = dict(a); cls = (a.get('class') or '').split()
        hide = ('he' in cls) or t in ('script', 'style', 'svg', 'button', 'select', 'option', 'input')
        if t in VOID:
            if t == 'br' and not s.skip: s.buf.append('\n')
            return
        s.stack.append((t, hide))
        if hide: s.skip += 1
        if t == 'section' and a.get('id'):
            s.flush(); s.sec = a['id']
        if s.skip: return
        if t in ('h1', 'h2', 'h3', 'h4'): s.buf.append('\n\n' + '#' * int(t[1]) + ' ')
        elif t in ('p', 'div', 'ul', 'ol', 'table', 'details', 'summary'): s.buf.append('\n')
        elif t == 'li': s.buf.append('\n- ')
        elif t == 'tr': s.buf.append('\n| ')
        elif t in ('b', 'strong'): s.buf.append('**')
    def handle_endtag(s, t):
        if t in VOID: return
        while s.stack:
            tt, hide = s.stack.pop()
            if not s.skip and tt in ('b', 'strong'): s.buf.append('**')
            if not s.skip and tt in ('td', 'th'): s.buf.append(' | ')
            if hide: s.skip -= 1
            if tt == t: break
    def handle_data(s, d):
        if not s.skip: s.buf.append(d)
    def flush(s):
        if s.sec:
            txt = re.sub(r'[ \t]+', ' ', ''.join(s.buf)); txt = re.sub(r'\n\s*\n\s*\n+', '\n\n', txt)
            s.secs[s.sec] = s.secs.get(s.sec, '') + txt
        s.buf = []

html = ''.join((B / f).read_text() for f in ['p3b_top.html', 'p3c_learn.html', 'p3d_ref.html', 'p3e_cmdkql.html', 'p3f_end.html'])
p = P(); p.feed(html); p.flush()
for k, v in p.secs.items():
    (OUT / (k + '.txt')).write_text(v.strip() + '\n')
    print(k, len(v))
# keywords: DOMAINS (he names) / TX (english) / FACTS / NUMS
d = json.load(open(W / 'workbook_data.json'))
print(type(d['TX']).__name__, list(d['TX'])[:3] if isinstance(d['TX'], dict) else len(d['TX']))
print(type(d['DOMAINS']).__name__, json.dumps(d['DOMAINS'], ensure_ascii=False)[:600])
