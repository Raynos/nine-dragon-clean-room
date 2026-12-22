"""A READOUT, NEVER A VERDICT (that is groups.py, the shared runner). One group: what falls, the first causes and the hardest joints. G="u.v*" WIND=1 python look1.py, in a folder with a finished build. Checks for pins that hold like clamps, as teststand.py does"""
import sys,os,copy,json,collections; sys.argv=['x']; sys.path.insert(0,os.getcwd())
import careful as C, numpy as np
T,core=C.T,C.core
def setup(names,edit=None):
    sel=[copy.deepcopy(q) for q in T.pick(C.widen(names))]; edit and edit(sel); d,_=T.export(sel,names); d=T.finer(d) if os.environ.get('FINE') else d; c0=T.City(copy.deepcopy(d),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=C.WD.put(T.City(d,log=lambda *a:None)); os.environ['PINS']='1'; global BAD; BAD=len(T.pins(c)); T.pincheck(d,c); return sel,d,c      # says which pins hold like clamps and goes on; the answer below is then marked as no verdict
def look(names,n=12,edit=None,who=None):
    sel,d,c=setup(names,edit); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); print('LOOK ONLY, fell',s['fell'],'of',s['of'],*(['| NO VERDICT, too kind:',BAD,'pins hold like clamps'] if BAD else []),'|',collections.Counter('.'.join(q['id'].split('.')[:2]) for q in r.report() if q['fell']>0).most_common(12)); [print('     r',q['round'],q['id'],round(q['load']),q['limit'],'|',q['reason'][:60]) for q in sorted([q for q in r.report() if q['fell']>0],key=lambda q:(q['round'],-q['load']))[:8]]; u=r.first['use']; Q=r.first['Q']; pid=lambda b:c.pieces[c.pc[b]]['id']; k_=0
    for k in np.argsort(-u):
        a,b=int(c.ja[k]),int(c.jb[k])
        if who and not (who in pid(a) or who in pid(b)): continue
        print(pid(a),'|',pid(b),'use %.2f'%u[k],core.WHY.get(int(r.first['why'][k])),'area %.2f'%c.area[k],'w %.2f %.2f'%(c.w1[k],c.w2[k]),'force',np.round(Q[0,k]).tolist(),'wind',np.round(Q[1,k]).tolist(),np.round(Q[2,k]).tolist()); k_+=1
        if k_>=n: break
    return c,r
if __name__=='__main__': look(*[a for a in os.environ['G'].split(';')][:1],who=os.environ.get('WHO'),n=int(os.environ.get('N','12')))
