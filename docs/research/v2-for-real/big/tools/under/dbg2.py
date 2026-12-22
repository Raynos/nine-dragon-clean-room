"""what a named piece touches, and how: dbg2.py groups piece-prefix"""
import sys,json; import teststand as T, core, numpy as np
sel=[json.loads(json.dumps(q)) for q in T.pick(sys.argv[1])]; d,_=T.export(sel,sys.argv[1]); c0=core.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); pre=sys.argv[2]
for p in d['pieces']:
    if p['id'].startswith(pre): print('piece',json.dumps(p,default=float)[:400])
for j in d['joints']:
    if j['a'].startswith(pre) or j['b'].startswith(pre): print('asked',j)
c=T.wind.put(core.City(d,log=lambda *a:None)); r=core.Run(c,daf=1.,log=lambda *a:None); r.go(); f=r.first; nm=lambda b:c.pieces[int(c.pc[b])]['id'] if b>=0 else 'earth'
print('errors',[e for e in c.err if pre in e][:6])
for i in range(len(c.ja)):
    a,b=int(c.ja[i]),int(c.jb[i])
    if nm(a).startswith(pre) or nm(b).startswith(pre): print('joint',nm(a),a,nm(b),b,'kind',int(c.jk[i]) if hasattr(c,'jk') else '?','area',round(float(c.area[i]),2),'use',round(float(f['use'][i]),2),core.WHY.get(int(f['why'][i])))
print([k for k in vars(c) if k.startswith('j')])
for b in np.flatnonzero(r.fell>=0): print('fell',nm(b),int(r.fell[b]),r.why[b],c.pos[b].round(1),c.half[b].round(2))
