"""where the walls of the under city are bare: a map of each wall, 6 m along by 6 m up. # something stands in front of it, . bare and free, o bare but kept free or taken in front. bare.py"""
import json,sys,math; import numpy as np, under as U
from ground import B,TOPS
P=[q for q in json.load(open('pieces.json')) if q['c'][1]-q['size'][1]/2<-8]; C=np.array([q['c'] for q in P],float); S=np.array([q['size'] for q in P],float)/2; A=np.radians([q['yaw'] for q in P]); ca,sa=np.cos(A),np.sin(A); ids=[q['id'] for q in P]
def near(x,y,z,m):
    d=np.array([x,y,z])-C; u=d[:,0]*ca-d[:,2]*sa; v=d[:,0]*sa+d[:,2]*ca; return np.flatnonzero((np.abs(u)<S[:,0]+m)&(np.abs(d[:,1])<S[:,1]+m*.6)&(np.abs(v)<S[:,2]+m))
for k in 'WE':
    SS=[s for s in range(0,int(B[k].len),6) if max(abs(float(v)) for v in B[k].at(s,0))<262]; print('wall',k,'columns every 6 m from s =',SS[0],'; x, z of every tenth column:',[(s,*(round(float(v)) for v in B[k].at(s,U.inv(k,s,-90)))) for s in SS[::10]])
    print('        '+''.join('|' if n%10==0 else ' ' for n in range(len(SS)))); free=0
    for y in range(-16,-184,-6):
        r=''
        for s in SS:
            d0=U.inv(k,s,y); N=set()
            for d in (-1.5,-4.5,-8.,-12.): x,z=B[k].at(s,d0+d); N.update(near(float(x),y,float(z),1.5).tolist())
            c='.' if not N else '#' if any(P[i]['kind']=='shell' or ids[i].endswith(('.street','.road','.deck')) for i in N) else 'o'; r+=c; free+=c=='.'
        print(f'{y:6d}  '+r)
    print('bare:',free*36,'m2 of',len(SS)*28*36)
