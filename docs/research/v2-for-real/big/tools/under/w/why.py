"""who stands in which kept space: count by space and by group"""
import json,math,collections
from check import P,F,pts
C=collections.defaultdict(collections.Counter)
for q in P:
    if q.get('own')!='under': continue
    X=pts(q); g='.'.join(q['id'].split('.')[:2]).rstrip('0123456789')
    for nm,x0,x1,y0,y1,z0,z1 in F['keep']:
        if any(x0<p[0]<x1 and y0+.3<p[1]<y1-.3 and z0<p[2]<z1 for p in X): C[nm][g]+=1
    for nm,cx,cz,hw,hd,yw,b0,b1 in F['keepo']:
        a=math.radians(yw); c,s=math.cos(a),math.sin(a)
        if any(b0+.3<p[1]<b1-.3 and abs((p[0]-cx)*c-(p[2]-cz)*s)<hw-.2 and abs((p[0]-cx)*s+(p[2]-cz)*c)<hd-.2 for p in X): C[nm][g]+=1
for k,v in sorted(C.items(),key=lambda t:-sum(t[1].values())): print(sum(v.values()),k,dict(v.most_common(6)))
print([ [n]+[round(v) for v in q] for n,*q in F['keep'] if 'leg' in n])
