"""Check exam/study/*.md with build.py's own parser, without needing a valid question bank.
Usage: python3 inbox/work/check_study.py [file.md ...]"""
import sys, pathlib, json
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
import build
exam = build.read_exam(ROOT / 'exam')
files = [pathlib.Path(f) for f in sys.argv[1:]] or sorted((ROOT / 'exam' / 'study').glob('*.md'))
for f in files:
    ch = build.parse_chapter(f.resolve(), exam)
    if ch:
        kinds = {}
        for t in ch.get('topics', []):
            for b in t.get('blocks', []):
                kinds[b.get('t')] = kinds.get(b.get('t'), 0) + 1
        print('%s: %d topics, %d checks, sections=%s, blocks=%s' % (f.name, len(ch.get('topics', [])), len(ch.get('quiz', [])), ch.get('sections'), kinds))
for w in build.P.warnings: print('  note: ' + w)
for e in build.P.errors: print('  ERROR: ' + e)
sys.exit(1 if build.P.errors else 0)
