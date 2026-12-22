from kit import *
import skeleton as K
print('LUCKY',[round(v,1) for v in K.LUCKY],'riser s',[(n,k,round(at_z(k,z))) for n,k,z in K.RISERS])
for k,zs in (('W',(-190,-150,-110,-80,-60,-40,-20,0,12,24,40,62,80,110,142,190,240)),('E',(-190,-150,-110,-60,-40,-20,0,22,40,60,80,110,142,190,240)),('S',())):
    for z in zs:
        s=at_z(k,z); f=B[k].at(s,0); print(k,z,'s',round(s),'foot x',round(f[0]),'edges',[round(edge(k,s,j)) for j in range(4)],'x at edges',[round(B[k].at(s,edge(k,s,j))[0]) for j in range(3)],'yaw',round(B[k].yaw(s)))
print({n:(l['k'],round(l['s']),l['y'],[round(v) for v in l.get('d',[])]) for n,l in LAND.items()})
print([[n]+[round(v) for v in q] for n,*q in KEEP if not n.startswith(('0 m','land','bridge','line'))])
