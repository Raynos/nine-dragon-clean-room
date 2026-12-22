import os; os.environ['SOLID']='1'
import copy, mytest as M, core, teststand as T, numpy as np
def data(names):
    sel=[copy.deepcopy(q) for q in T.pick(names) if q['own']=='upper']; st=M.shelf(sel); d,_=T.export(sel,names)
    for q in st: x,y,z=q['c']; L,H,D=q['size']; d['pieces'].append(dict(id='stand.'+q['id'],kind='ground',mat='rock',mid=[x,(y+H/2-262)/2,z],size=[L*.999,y+H/2+262,D*.999],yaw=q['yaw']))
    M.bolts(sel,d); return d
def go(tag,d,f=None,load=2.,rock=False,n=3,sel=None):
    d=copy.deepcopy(d); f and f(d); load!=1 and T.double(d,load); d['wind']=M.fair(d); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); dn=sorted([q for q in rep if q['fell']>0],key=lambda q:(q['round'],-q['load'])); hot=sorted([q for q in rep if q['load']>=60 and not q['fell']],key=lambda q:-q['load'])
    print(f"{tag:30s} x{load:g} fell {s['fell']}/{s['of']} rounds {s['rounds']} hot {len(hot)}",[(q['round'],q['id'].split('.',1)[1],round(q['load']),q['limit']) for q in dn[:n]],[(q['id'].split('.',1)[1],round(q['load']),q['limit']) for q in hot[:3]]); u=r.first['use']
    for k in np.argsort(-u)[:3]: a,b=c.ja[k],c.jb[k]; print('      ',round(100*u[k]),core.WHY.get(int(r.first['why'][k]),'?'),'|',c.pieces[c.pc[a]]['id'],'->',c.pieces[c.pc[b]]['id'],'y',round(float(c.jp[k,1]),1),flush=True)
def by(d): return {p['id']:p for p in d['pieces']}
def mat(m,*keys):
    def f(d):
        for p in d['pieces']:
            if any(k in p['id'] for k in keys) and p['kind']=='shell': p['mat']=m
    return f
def both(*fs): return lambda d:[f(d) for f in fs]
def size(key,t):
    def f(d):
        for p in d['pieces']:
            if key in p['id'] and p['kind']=='column': p['size'][0]=p['size'][2]=t
    return f
d=data('u.laststair,u.switchhouse'); go('stair',d); go('stair halls mega',d,mat('mega','.hall')); go('stair halls steel',d,mat('steel','.hall')); go('mega low half, steel top',d,both(mat('mega','.hall0','.hall1','.hall2','.hall3'),mat('steel','.hall4','.hall5','.hall6','.hall7','.hall8')))
d=data('u.richA,u.engine7'); go('A',d)
d=data('u.mover'); go('mover',d); go('mover steel tops',d,mat('steel','u.mover.1','u.mover.2','u.mover.3')); go('mover mega low steel tops',d,both(mat('mega','u.mover.0'),mat('steel','u.mover.2','u.mover.3')))
d=data('u.yard*'); go('yard',d)
