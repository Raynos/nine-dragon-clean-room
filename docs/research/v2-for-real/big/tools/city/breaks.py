"""breaks.py part[,part] [rounds] [load=2] : which joints give way, round by round, before anything falls. Old tester, on the last build here."""
import sys, os, json, numpy as np
import teststand as T, core
if __name__=='__main__':
    A=[a for a in sys.argv[1:] if '=' not in a]; m=int(A[1]) if len(A)>1 else 12; d,_=T.export([json.loads(json.dumps(q)) for q in T.pick(A[0])],A[0])
    if os.environ.get('FINE')=='1': d=T.fine(d)
    T.touching(d,core.City(json.loads(json.dumps(d)),log=lambda *a:None)); f,_,_=T.fair_wind(d); d['wind']=f*float(os.environ.get('WIND','1')); d=T.double(d,float(os.environ.get('LOAD','1'))); was=None; dead=None
    c=core.City(d,log=lambda *a:None); ids=[p['id'] for p in c.pieces]; n0=None
    for k in range(1,m+1):
        r=core.Run(c,log=lambda *a:None,max_rounds=k).go(); on=r.on.copy(); fell=r.fell>=0
        if was is None: was=np.ones(c.nj,bool); dead=np.zeros(c.nb,bool); hin=np.zeros(c.nj,bool)
        new=np.flatnonzero(was&~on&~fell[c.jb]&~(~c.earth&fell[c.ja])); out={}
        for j in new:
            a,b=ids[c.pc[c.ja[j]]],ids[c.pc[c.jb[j]]]; out.setdefault((b,a,('fixed','pin','rest')[c.jt[j]]),[]).append(round(float(c.w1[j]*c.w2[j]),1))
        h=r.hinge.any(1); nh=int((h&~hin).sum()); print(f'after round {k}: {len(new)} joints gone, {nh} new cracks, {int((fell&~dead).sum())} blocks fell'); [print('    ',x[2],x[0],'on',x[1],'m2',v) for x,v in sorted(out.items(),key=lambda q:(q[0][2]=='rest',q[0]))[:26]]
        if (fell&~dead).any(): print('     fell:',sorted({ids[i] for i in c.pc[np.flatnonzero(fell&~dead)]})[:12])
        was&=on; dead|=fell; hin|=h
