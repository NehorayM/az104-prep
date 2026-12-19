"""Helper for hand-written question batches: B = Batch(n); B.q(...); B.save()."""
import json, pathlib, re
W = pathlib.Path(__file__).resolve().parents[1]

class Batch:
    def __init__(self, n):
        self.n, self.items = n, []
    def q(self, s, obj, lvl, q, o, correct, w, x='', series=None, review=''):
        if isinstance(correct, int): correct = [correct]
        if len(correct) > 1 and '(Select' not in q:
            q = q.rstrip() + ' (Select %s.)' % {2: 'TWO', 3: 'THREE'}[len(correct)]
        r = dict(aid=self.n * 100 + len(self.items) + 1, type='yn' if o == ['Yes', 'No'] else ('multi' if len(correct) > 1 else 'single'),
                 s=s, obj=obj, lvl=lvl, q=q, o=o, correct=correct, w=w, x=x, review=review)
        if series: r['series'] = series
        self.items.append(r)
    def yn(self, s, obj, lvl, series, intro, solution, yes, w, x=''):
        self.q(s, obj, lvl, '%s Solution: %s Does this meet the goal?' % (intro, solution), ['Yes', 'No'], 0 if yes else 1, w, x, series=series)
    def save(self):
        f = W / 'auth' / ('a%02d.json' % self.n)
        json.dump(self.items, open(f, 'w'), indent=1, ensure_ascii=False)
        print('%s: %d questions' % (f.name, len(self.items)))
