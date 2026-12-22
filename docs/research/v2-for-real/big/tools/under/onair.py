"""every piece that loses its rock when the rock is cut to the hill, by kind, what it stands on, and whether it falls: onair.py groups"""
import sys,re,collections; import teststand as T
for g in sys.argv[1].split('+'):
    r=T.run(g); K=collections.defaultdict(list); F=set(r['fallen']); on={q['id']:q['on'] for q in T.pick(g)}
    for i in r['onair']: K[re.sub(r'\d+','#',i.rsplit('.',1)[0] if i.split('.')[1]=='black' else i)].append(i)
    for k,v in K.items(): print(f'   {len(v):4d} {k}: {sum(i in F for i in v)} fall; e.g. {v[0]} on {on.get(v[0])}')
    print('   hottest',r['hot'][:12]); N=collections.Counter(re.sub(r'\d+','#',i) for i in r['fallen']); print('   fallen',N.most_common(14))
