"""Which district any point of the city belongs to. The one place where the edges are written down. x east, y up, z south."""
import math, numpy as np
from ground import G, KIND, TOPS, LANTERN, GORGE, GW, FLOOR
DIST=['none','Dragon Gate Square','West Market','Station Road','Night Market','The Well','First Station','Kitchen Line','Coffin Row','Hum Street','Riverside','The Foundry','Sparrow Town','spare','Temple Street','Red Door',
      'Drowned Market','Goodnight Bridge','Hanging Village','Engine Row','The Four Towers','Kite Roofs','outside','White Wards','The New Tower','Cloud Gardens','Black Streets']      # 13 is spare, 22 is everything past the cube
START=(1,2,3); UNDER=(4,5,6,7,8,9,10,11,12,14,15,16,26); UPPER=(17,18,19,20,21,23,24,25)
TOWER=dict(lantern=(*LANTERN,50.,5),gauge=(0.,-140.,30.,23),well=(-126.,122.,34.,11),drum=(120.,140.,45.,16))          # x, z, outer radius, district
RIM=dict(lantern=-12,gauge=135,well=-52,drum=217)                                                                       # the tower's own space ends here. The drum's is the Drum to 0 m and the New Tower above it
LOW,HIGH=-12.,12.                                        # the band round 0 m
_S=np.array([(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for a,b in zip(GORGE,GORGE[1:]) for t in np.linspace(0,1,12)])
def where(x,y,z):
    if max(abs(x),abs(z))>251: return 22
    if y<-186.8: return 26 if z>11 and np.hypot(_S[:,0]-x,_S[:,1]-z).min()<GW+11 else 10 if y>-191 and z<12 and x<-30 else 6
    for k,(tx,tz,r,d) in TOWER.items():
        if math.hypot(x-tx,z-tz)<r+7 and y<RIM[k]:
            if k=='lantern': return 6 if y<-152 else 5
            if k=='gauge': return 23 if y>=0 else 10     # the foot of the White Wards' tower belongs to Riverside
            if k=='drum': return 24 if y>=0 else 16
            return d
    if y>62 and abs(z+61)<11 and abs(x)<150: return 17
    i=int(np.clip((x+250)/2,0,250)); k=int(np.clip((z+250)/2,0,250)); h='WSE'[KIND[k,i]]; g=G[k,i]; floor=g<=FLOOR+.5; side=2 if x<0 else 3
    if z<-184 and abs(x)<92 and g<0: return side if y>LOW else 10           # the dam: its face is Riverside, its crest is street
    if h=='S' or (floor and abs(x)<33 and 76<z<150):
        if y>-14: return 1
        if z<151 and abs(x)<46: return 4
        return 11 if x<0 else 12
    if x<-50 and -14<z<48 and y<-140: return 11          # the lip and the fall
    if floor and y<-168: return 10 if z<66 else 11 if x<0 else 12
    part='gorge' if z<-40 else 'bowl' if z<72 else 'arm'
    if h=='W':
        if part=='bowl' and -70<=y<(60 if abs(z)<27 and x<-130 else HIGH): return 7
        if y<LOW: return dict(gorge=8,bowl=14,arm=11)[part]
        if y<HIGH: return 2
        if y>=148 and part!='arm': return 19
        return 18 if part=='gorge' else 2
    if y<LOW: return dict(gorge=9,bowl=15,arm=12)[part]
    if y<HIGH or part=='arm': return 3
    if part=='bowl' and y<137: return 3
    return 20 if x<166 or y<137 else 21 if x<205 else 25
