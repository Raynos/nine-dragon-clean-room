import sys,copy,os; sys.dont_write_bytecode=True
os.environ.setdefault('VECLIB_MAXIMUM_THREADS','4')
import teststand as T, core
def first(d,tag,full=False,top=4):
    c=core.City(copy.deepcopy(d),log=lambda *a:None); r=core.Run(c,log=lambda *a:None,max_rounds=60 if full else 1).go(); rep=r.report(); s=r.summary(); hot=sorted([q for q in rep if q['load']>=60],key=lambda q:-q['load']); print(f"{tag:26s} over 60%: {len(hot):4d} over 100%: {sum(q['load']>=100 for q in hot):4d}  fell {s['fell']}/{s['of']} rounds {s['rounds']}",[(q['id'].split('.',1)[1],round(q['load']),q['limit']) for q in hot[:top]] if hot else ''); return r
def V(d,f): d=copy.deepcopy(d); f(d); return d
def slabs(t):
    def f(d):
        for p in d['pieces']:
            if p['kind']=='slab' and p['id'].endswith('.street'): y=p['mid'][1]+p['size'][1]/2; p['size'][1]=t; p['mid'][1]=y-t/2
    return f
def drop(*k):
    def f(d): ids={p['id'] for p in d['pieces'] if p['id'].rsplit('.',1)[-1] in k}; d['pieces']=[p for p in d['pieces'] if p['id'] not in ids]; d['joints']=[j for j in d['joints'] if j['a'] not in ids]
    return f
def noanchor(d): d['joints']=[]
def light(d):
    for p in d['pieces']:
        if p['kind']=='shell': p['weight']=.01
def pinledge(d):
    P={p['id']:p for p in d['pieces']}
    for p in list(d['pieces']):
        if p['kind']=='slab' and p['id'].endswith('.street'):
            pass
def both(*fs):
    def g(d):
        for f in fs: f(d)
    return g
if __name__=='__main__':
    for n in sys.argv[1:]:
        d,notes=T.export([copy.deepcopy(q) for q in T.pick(n)],n); r=first(d,n,'-1' not in sys.argv,8)
