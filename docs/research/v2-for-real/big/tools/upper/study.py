_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys; sys.path.insert(0,(_ROOT+'/upper/t/base')); import os; os.environ['SOLID']='1'
import copy, collections, mytest as M, core, teststand as T, json
def data(names):
    sel=[copy.deepcopy(q) for q in T.pick(names) if q['own']=='upper']; st=M.shelf(sel); d,_=T.export(sel,names)
    for q in st: x,y,z=q['c']; L,H,D=q['size']; d['pieces'].append(dict(id='stand.'+q['id'],kind='ground',mat='rock',mid=[x,(y+H/2-262)/2,z],size=[L*.999,y+H/2+262,D*.999],yaw=q['yaw']))
    M.bolts(sel,d); M.beachrock(sel,d); return d
def go(tag,d,f=None,wind=None,n=6):
    d=copy.deepcopy(d); f and f(d); d['wind']=M.fair(d) if wind is None else wind; c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); dn=sorted([q for q in rep if q['fell']>0],key=lambda q:(q['round'],-q['load'])); hot=sorted([q for q in rep if q['load']>=60 and not q['fell']],key=lambda q:-q['load'])
    print(f"{tag:34s} wind x{d['wind']:.2f} fell {s['fell']}/{s['of']} rounds {s['rounds']} hot {len(hot)}",[(q['round'],q['id'].split('.',1)[1],round(q['load']),q['limit'],q['reason'][:24]) for q in dn[:n]],[(q['id'].split('.',1)[1],round(q['load']),q['limit']) for q in hot[:4]],flush=True); return r
