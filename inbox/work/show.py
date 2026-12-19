import json,glob,sys
R={r['wid']:r for f in glob.glob('conv/b*.json') for r in json.load(open(f))}
a,b=int(sys.argv[1]),int(sys.argv[2])
for w in range(a,b+1):
    r=R[w]; q=r['q']
    if q.startswith('Case study'): q='[CASE] '+q.split(' Question: ')[-1]
    print(f"{w} s{r['s']} {r['obj']} L{r['lvl']} {r['type']}: {q[:330]}")
    for i,o in enumerate(r['o']): print(('   *' if i in r['correct'] else '    ')+o[:150])
