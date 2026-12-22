"""what holds a piece: joints.py "groups" id [id...]. Its blocks, and every joint they have, with the kind and the middle of the touching face"""
import sys,json,numpy as np,teststand as T
names=sys.argv[1]; d,_=T.export([json.loads(json.dumps(q)) for q in T.pick(names)],names); c=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c); T.feet_lost(d,c,T.export.uncut); T.set_wind(d,c); c=T.wind.put(T.City(d,log=lambda *a:None)); ids=[c.pieces[k]['id'] for k in c.pc]
print('fields per joint:',[a for a in dir(c) if isinstance(getattr(c,a,None),np.ndarray) and len(getattr(c,a))==c.nj and len(ids)!=c.nj])
F=[a for a in ('jp','jpos','at','slides','bearing','earth','jt','kind','jh','jw') if isinstance(getattr(c,a,None),np.ndarray) and len(getattr(c,a))==c.nj]
for want in sys.argv[2:]:
    for b in [i for i,n in enumerate(ids) if n==want]:
        print('==',want,'at',c.pos[b].round(2),'half',c.half[b].round(2),'weight',round(float(c.dead[b]),1))
        for j in np.flatnonzero((np.asarray(c.ja)==b)|(np.asarray(c.jb)==b)):
            o=c.jb[j] if c.ja[j]==b else c.ja[j]; print('    to',ids[o],'under it' if c.ja[j]==o else 'on it',*[(f,np.round(np.asarray(getattr(c,f)[j],float),2).tolist()) for f in F])
