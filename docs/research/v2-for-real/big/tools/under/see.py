"""see.py: can floor 40 of the New Tower be seen from Kang's door? Straight lines from the top step to points across the tower's near face"""
from under import *
import numpy as np
q_=[q for q in P if q['kind'] not in ('truss',) and not q.get('truss')]; C=np.array([q['c'] for q in q_]); H=np.array([q['size'] for q in q_])/2; A=np.radians([q['yaw'] for q in q_])
def stop(e,t):
    e,t=np.array(e,float),np.array(t,float); d=t-e; L=np.linalg.norm(d); d/=L; r=e-C; ca,sa=np.cos(A),np.sin(A); o=np.stack([r[:,0]*ca-r[:,2]*sa,r[:,1],r[:,0]*sa+r[:,2]*ca],1); v=np.stack([d[0]*ca-d[2]*sa,np.full(len(ca),d[1]),d[0]*sa+d[2]*ca],1); v=np.where(abs(v)<1e-9,1e-9,v)
    a,b=(-H-o)/v,(H-o)/v; n,f=np.minimum(a,b).max(1),np.maximum(a,b).min(1); k=np.where((n<f)&(f>0)&(n<L-1)&(n>.05),n,1e9); i=int(k.argmin()); return None if k[i]>1e8 else (q_[i]['id'],round(float(k[i]),1),[round(float(z)) for z in C[i]])
for nm,(a,b,h) in dict(step=(-6,-8.4,-55.7),street=(-6,-12,-56.3),below=(0,-15,-56.3)).items():
    x,z=rd(a,b); g=np.arctan2(z-140,x-120); print(nm,(round(x),round(z)),[(w,stop((x,h,z),(120+23.5*math.cos(g+w),121,140+23.5*math.sin(g+w)))) for w in (-.9,-.6,-.3,0,.3,.6,.9)])
