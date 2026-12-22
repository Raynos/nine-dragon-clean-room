"""which of my pieces stand in a length of wall: inspace.py E 1019.5 1032.5 -58 0 [how far out from the wall's front]"""
import sys, math; import teststand as T
from kit import *
k,s0,s1,y0,y1=sys.argv[1],*map(float,sys.argv[2:6]); out=float(sys.argv[6]) if len(sys.argv)>6 else 16.
for q in T.PC:
    if not q['g'].startswith('d.'): continue
    L,H,D=q['size']; x,y,z=q['c']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a)
    if y+H/2<=y0+.05 or y-H/2>=y1-.05: continue
    P=[(x+u*L/2*c+v*D/2*s,z-u*L/2*s+v*D/2*c) for u in (-1,-.5,0,.5,1) for v in (-1,0,1)]; S=[float(B[k].near(*p)) for p in P]
    hit=[p for p,t in zip(P,S) if s0<t<s1 and math.dist(p,B[k].at(t,front(k,t,min(y,-.1))))<out]
    if hit or (min(S)<s0 and max(S)>s1 and math.dist((x,z),B[k].at((s0+s1)/2,front(k,(s0+s1)/2,min(y,-.1))))<out): print(q['id'],q['kind'],'at',[round(v,1) for v in q['c']],'size',[round(v,1) for v in q['size']],'s',round(min(S),1),round(max(S),1))
print('looked')
