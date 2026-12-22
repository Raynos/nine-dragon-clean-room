"""the greatest pull and push on the rock at any beam let into a cliff, in kN, before anything breaks: pull.py groups"""
import sys,json; import teststand as T, core, numpy as np
for names in sys.argv[1].split('+'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=T.wind.put(T.City(d,log=lambda *a:None)); r=core.Run(c,log=lambda *a:None,max_rounds=1); r.go(); f=r.first; nm=lambda b:c.pieces[int(c.pc[b])]['id'] if b>=0 else 'earth'; yaw={p['id']:p.get('yaw',0) for p in d['pieces']}
    out=[]
    for i in range(len(c.ja)):
        a,b=int(c.ja[i]),int(c.jb[i]); na,nb=nm(a),nm(b); k=na if na.startswith('peg.') else nb if nb.startswith('peg.') else None
        if not k: continue
        F=(f['Q'][0][i,:3]@c.jf[i])*(1 if k==na else -1); t=np.radians(yaw[k]); along=float(F[0]*np.cos(t)-F[2]*np.sin(t)); out.append((along,float(F[1]),float(np.linalg.norm(F)),k))
    al=[o[0] for o in out]; print(names,len(out),'beams: along the beam from',round(min(al)),'to',round(max(al)),'kN; greatest up or down',round(max(abs(o[1]) for o in out)),'kN; worst',max(out,key=lambda o:o[2]))
