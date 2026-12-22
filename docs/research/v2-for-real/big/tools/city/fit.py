"""How many districts really fit? Street front each one can hold: cliff face / 18 m per street, flat ground / 25 m per street, plus the tower streets."""
import numpy as np, math, collections
from ground import G,GR,ground
from districts import *
flat=collections.Counter(); face=collections.Counter(); hi=collections.defaultdict(lambda:[1e9,-1e9])
for k in range(0,250):
    for i in range(0,250):
        c=G[k:k+2,i:i+2]; x,z=GR[i]+1,GR[k]+1; lo,h=float(c.min()),float(c.max())
        if h-lo<3: 
            d=where(x,lo+2,z); flat[d]+=4
            if lo<-235: pass
        else:
            sx=(c[:,1]-c[:,0]).mean(); sz=(c[1]-c[0]).mean(); L=2*max(abs(sx),abs(sz))/math.hypot(sx,sz) if sx or sz else 2
            for y in np.arange(lo+2,h,4.): face[where(x,y,z)]+=2*4/ max(1e-6,1.)*1.0
ring=collections.Counter()
for nm,(r,lv) in dict(lantern=(36,8),gauge=(23,12),well=(24,5),drum=(27,6)).items():
    d={'lantern':[5],'gauge':[10]*6+[23]*6,'well':[11],'drum':[16]}[nm]
    for q in range(lv): ring[d[q%len(d)]]+=2*math.pi*r
ring[4]+=9*2*(60+60); ring[24]+=70*2*math.pi*34; ring[17]+=2*300; ring[26]+=2*250*5; ring[6]+=2*130*3+190*3; ring[7]+=5*2*36*3+400
tot=0
for d in START+UNDER+UPPER: f=face[d]/18+flat[d]/25+ring[d]; tot+=min(80,int(f/10)); print(f'{d:3d} {DIST[d]:20s} flat {flat[d]:6d} m2  cliff {int(face[d]):6d} m2  towers and bridges {int(ring[d]):6d} m  street front {int(f):6d} m')
print('districts',len(START+UNDER+UPPER),'places at one door every 10 m, 80 at most each',tot)
