from kit import *
import skeleton as K
for z in (20,30,40,50,58,66,76,86):
    s=at_z('E',z); print(z,round(s),'edge1',round(edge('E',s,1),1),'back1',round(back('E',s,1),1),'edge0',round(edge('E',s,0),1),'back0',round(back('E',s,0),1))
sl=at_z('E',58); s0,d0=min(((s,d) for s in np.arange(sl-60,sl+60,1) for d in np.arange(0,90,1)),key=lambda q:math.dist(B['E'].at(*q),(K.LUCKY[0],K.LUCKY[1]))); print('block at s,d',s0,d0,'sl',sl)
for d in range(-8,30,4):
    print(d,[round(float(ground(*B['E'].at(s0+u,d0+d)))) for u in range(-50,51,10)])
for u in (-12,0,12):
    a=math.radians(K.LUCKY[2]); print(u,[round(v) for v in (K.LUCKY[0]+u*math.cos(a),K.LUCKY[1]-u*math.sin(a))])
print(sum(1 for q in P),'pieces'); print([ (n,round(k,1)) for n,k in list(LAND.items())[:0]])
