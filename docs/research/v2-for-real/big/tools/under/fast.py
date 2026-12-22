"""Trials with the fast tester, one part after another:  fast.py "d.hum*+d.fou*" [load=2] [fine=.6] [n=6] [v=1]
fine cuts every wall, slab, beam, column and shell into blocks that much smaller: the second block size.
It prints the piece count, what fell, and the joints that were worst before anything broke, so a cause can be read off."""
import sys, os, io, contextlib, json, math, collections, pathlib
import teststand as T, core
ROOT=next(str(p) for p in pathlib.Path(__file__).resolve().parents if (p/'collapse-fast'/'stand').exists()); sys.path.insert(0,ROOT+'/collapse-fast')
import stand
E=lambda k,d:float(os.environ.get(k,d))
def finer(d,f):
    if f!=1:
        for p in d['pieces']:
            if p['kind'] in ('ground','arch','cable') or p.get('anchor'): continue
            c=p.get('cell',core.KIND[p['kind']]['cell']); c=(c,)*3 if isinstance(c,(int,float)) else c; p['cell']=[v*f if v<1e3 else 1e9 for v in c]
    return d
def make(names,load=1.,fine=1.):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,notes=T.export(sel,names); d=finer(d,fine); c0=core.City(json.loads(json.dumps(d)),log=lambda *a:None)
    with contextlib.redirect_stdout(io.StringIO()): T.touching(d,c0)                # a piece may lean only on its own rock
    T.set_wind(d,c0); return T.double(d,load),notes
def go(names,load=None,fine=None,n=None,blast=None,threads=5):
    load,fine,n=load or E('LOAD',1),fine or E('FINE',1),int(n or E('N',5)); d,notes=make(names,load,fine); r=stand.run(d,blast=blast,threads=threads); s=r.summary(); rep=r.report(); down=[q for q in rep if q['fell']]
    print(f"{names:26s} load {load:g} blocks x{fine:g}: {len(d['pieces']):5d} pieces, FELL {s['fell']} of {s['of']} ({s['share']*100:.1f}%), rounds {len(r.rounds)}, input errors {len(r.err)}, feet off {len(notes)}",flush=True)
    if down: print('      by part:',collections.Counter(q['id'].rsplit('.',1)[-1].rstrip('0123456789') for q in down).most_common(8)); print('      by stack:',collections.Counter(T.SP(q['id'])[0] for q in down).most_common(10))
    for q in sorted([q for q in down if q['round']<=1],key=lambda q:-q['load'])[:n]: print('      first',q['round'],q['id'],round(q['load']),q['limit'],q.get('reason','')[:90])
    hot=sorted([q for q in rep if not q['fell'] and q['load']>=60],key=lambda q:-q['load']); print(f'      still up but over 60%: {len(hot)}',[(q['id'],round(q['load']),q['limit']) for q in hot[:3]],flush=True); return r,s
if __name__=='__main__':
    for p in [a for a in sys.argv[1:] if '=' not in a][0].split('+'): go(p)
