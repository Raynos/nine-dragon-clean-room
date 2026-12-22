"""what of the under city stands inside something else: clash.py pieces.json [least depth, m] [all]. Depth = the shortest way out of the other box; arches, trusses and rings are left out"""
import json,sys,math,re,collections; import numpy as np
P=[q for q in json.load(open(sys.argv[1])) if q['kind'] not in ('arch','truss','ring','ground')]; M=float(sys.argv[2]) if len(sys.argv)>2 else .3
def ax(q):
    if q.get('ends3'):
        a,b=map(np.array,q['ends3'][:2]); u=(b-a)/np.linalg.norm(b-a); v=np.cross(u,(0,1,0)); v=v/np.linalg.norm(v) if np.linalg.norm(v)>1e-6 else np.array((1.,0,0)); return (a+b)/2,np.array([u,v,np.cross(u,v)]),np.array([np.linalg.norm(b-a),q['size'][2],q['size'][1]])/2
    r=math.radians(q.get('yaw',0)); c,s=math.cos(r),math.sin(r); return np.array(q['c'],float),np.array([(c,0,-s),(0,1,0),(s,0,c)]),np.array(q['size'],float)/2
B=[ax(q) for q in P]; E=np.array([np.abs(R.T)@h for _,R,h in B]); C=np.array([c for c,_,_ in B]); out=collections.defaultdict(list)
mine=[i for i,q in enumerate(P) if q['id'].startswith('d.')]
for i in mine:
    near=np.nonzero((np.abs(C-C[i])<E+E[i]-M).all(1))[0]
    for j in near:
        a,b=P[i]['id'],P[j]['id']
        if j==i or (b.startswith('d.') and (j<i or 'all' not in sys.argv)) or a.split('.')[:3]==b.split('.')[:3]: continue
        (c1,R1,h1),(c2,R2,h2)=B[i],B[j]; d=9e9
        for x in [*R1,*R2,*[np.cross(p,q) for p in R1 for q in R2]]:
            n=np.linalg.norm(x)
            if n<1e-6: continue
            x=x/n; d=min(d,np.abs(R1@x)@h1+np.abs(R2@x)@h2-abs(x@(c1-c2)))
            if d<M: break
        if d>=M: out[('.'.join(a.split('.')[:3]) if a.startswith('d.kit') or a.startswith('d.sp') or 'slot' in a or 'coffin' in a else '.'.join(a.split('.')[:2]),'.'.join(b.split('.')[:3]))].append((round(float(d),2),a,b,[round(float(v)) for v in C[i]]))
for k,v in sorted(out.items(),key=lambda t:-max(t[1])[0]): m=max(v); print(f'{m[0]:5.2f} m x{len(v):<3d} {m[1]}  in  {m[2]}  at {m[3]}'+(' (names each other)' if m[2] in P[0].get('on',[]) else ''))
