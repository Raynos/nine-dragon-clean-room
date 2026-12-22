"""the hold of each beam in the rock, by hand sum: pull at normal load against a cone of cracked rock 2.5 m deep at 45 degrees and 0.14 MPa on its base. Rock shared with a beam next to it counts once; where there is no rock over the beam, near a lip, there is no cone. cone.py groups+groups"""
import sys,json; import teststand as T, core, numpy as np
from kit import ground
R0=2.5; S=140.
uv=[(a,b) for a in np.arange(-2.4,2.5,.2) for b in np.arange(-2.4,2.5,.2) if a*a+b*b<R0*R0]
for names in sys.argv[1].split('+'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=T.wind.put(T.City(d,log=lambda *a:None)); f=core.Run(c,log=lambda *a:None,max_rounds=1).go().first
    nm=lambda b:c.pieces[int(c.pc[b])]['id'] if b>=0 else 'earth'; pull={}
    G={p['id']:p for p in d['pieces'] if p['id'].startswith('peg.')}
    for i in range(len(c.ja)):
        na,nb=nm(int(c.ja[i])),nm(int(c.jb[i])); k=(na if na.startswith('peg.') else nb if nb.startswith('peg.') else '').split('~')[0]
        if not k or k not in G: continue
        F=(f['Q'][0][i,:3]@c.jf[i])*(1 if G[k]['id']==na else -1); t=np.radians(G[k]['yaw']); pull[k]=pull.get(k,0)+float(F[0]*np.cos(t)-F[2]*np.sin(t))
    P=np.array([G[k]['mid'] for k in G]); K=list(G); out=[]
    for n,k in enumerate(K):
        if k not in pull: continue
        t=np.radians(G[k]['yaw']); ux,uz=np.sin(t),np.cos(t); m=P[n]; dl=P-m; near=[(float(v[0]*ux+v[2]*uz),float(v[1])) for v in dl[np.abs(dl).max(1)<5.2] if np.abs(v).max()>.01]; A=0
        for a,b in uv:
            if float(ground(m[0]+a*ux,m[2]+a*uz))<m[1]+b: continue
            if any((a-p)**2+(b-q)**2<a*a+b*b for p,q in near): continue
            A+=.04
        out.append((A*S/max(1.,-pull[k]),round(-pull[k]),round(A,1),k))
    out.sort(); pl=[o for o in out if o[1]>0]
    print(f'== {names}: {len(out)} beams, {len(pl)} pulled; most pull {max(o[1] for o in out)} kN; holds under 2 times: {sum(o[0]<2 for o in pl)}, under 1: {sum(o[0]<1 for o in pl)}; worst (times, pull kN, base m2):',[(round(o[0],2),*o[1:]) for o in pl[:4]])
