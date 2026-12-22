"""the push and pull in each wall prop before anything breaks, in kN (pull is plus), and what else a prop touches: ends.py groups"""
import sys,json,collections; import teststand as T, core, numpy as np
for names in sys.argv[1].split('+'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=T.wind.put(T.City(d,log=lambda *a:None)); f=core.Run(c,log=lambda *a:None,max_rounds=1).go().first
    nm=lambda b:c.pieces[int(c.pc[b])]['id'] if b>=0 else 'earth'; rows=collections.defaultdict(list); cs=f['Q'].shape[0]
    pend={q['id']:q['pend'] for q in sel if q.get('pend')}
    for i in range(len(c.ja)):
        a,b=nm(int(c.ja[i])),nm(int(c.jb[i]))
        for x,y in ((a,b),(b,a)):
            if x in pend and y!=x: rows[x].append((y,[tuple(round(float(v)) for v in f['Q'][k][i,:3]) for k in range(cs)],round(float(f['use'][i]),2)))
    print('==',names,cs,'load cases; joint forces are (along, side, side) of the joint'); other=[(k,[y for y,*_ in v if not y.startswith('stub.') and y!=pend[k]]) for k,v in rows.items()]; other=[o for o in other if o[1]]; print('   props that touch something else:',len(other),other[:5])
    for k,v in sorted(rows.items(),key=lambda t:-max(r[2] for r in t[1]))[:12]: print('  ',k,v)
