"""whatson.py piece-id [groups]: what stands on a piece, what it stands on, and how much each hands over, in kN, before anything breaks"""
import sys, json, os
import teststand as T, core, numpy as np
i=sys.argv[1]; names=sys.argv[2] if len(sys.argv)>2 else '.'.join(i.split('.')[:2]).rstrip('0123456789')+'*'
sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=core.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); d=T.double(d,float(os.environ.get('LOAD','1')))
c=T.wind.put(core.City(d,log=lambda *a:None)); r=core.Run(c,log=lambda *a:None,max_rounds=1); r.go(); f=r.first; nm=lambda b:c.pieces[int(c.pc[b])]['id']
for want in i.split(','):
    q=next(p for p in d['pieces'] if p['id']==want); print(want,q['kind'],[round(float(v),1) for v in q.get('mid',q.get('from'))],[round(float(v),2) for v in q['size']],'inside',round(float(f['cut'][c.pc==c.index[want]].max()),2))
    out={}
    for j in range(c.nj):
        a,b=int(c.ja[j]),int(c.jb[j]); A=nm(a) if a>=0 else 'earth'; B=nm(b)
        if want in (A,B) and A!=B: F=f['Q'][0][j,:3]@c.jf[j]; o=out.setdefault(B if A==want else A,[0,0.,0.,0.]); o[0]+=1; o[1]+=float(F[1]); o[2]+=float(np.hypot(F[0],F[2])); o[3]=max(o[3],float(f['use'][j]))
    for k,v in sorted(out.items(),key=lambda t:-abs(t[1][1]))[:14]: p=c.pieces[c.index[k]] if k in c.index else {}; print('    ',k.ljust(30),'up',round(v[1]),'side',round(v[2]),'use',round(v[3],2),'at',[round(float(x),1) for x in p.get('mid',p.get('from',[]))],[round(float(x),1) for x in p.get('size',[])])
