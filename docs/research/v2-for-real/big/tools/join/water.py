"""Which surfaces of the drawing are water. walk.py and togame.py ask here, so that nobody stands on it.
Water is what is drawn with surface 7 (black water), flat and at least 1.2 m wide each way, and the lit pool of the beach hall, which has a colour of its own.
Puddles are smaller or rounder than that, and the ice rink is ice: both stay ground.
Its box says where the surface is, not how deep it is: walk.c measures the depth down to the next solid thing."""
import json
import numpy as np
POOL=np.array((.10,.62,.68)); ICE=np.array((.72,.86,.94))
def mask(R):
    m=np.array(R[:,9]); c=np.array(R[:,10:13],float); like=lambda q:np.abs(c-q).max(1)<.01; wide=(np.array(R[:,4])>=.6)&(np.array(R[:,6])>=.6)&(np.array(R[:,5])<=2.01); return (np.array(R[:,0])==0)&wide&((m==7)&~like(ICE)|(m==13)&like(POOL))
def boxes(R,m):
    """rows for walk.c. Rivers in the rock are drawn up to 0.7 m short of their banks; walk.c lets the water run on into what lies open beside it"""
    Q=np.array(R[m],float); B=np.zeros((len(Q),12)); B[:,0]=8; B[:,1:9]=Q[:,1:9]; return B
def write(f,version,B,told):
    """told: for each box how many half-metre columns of open water, their mean depth, and how many of them are over 0.5 m"""
    out=[dict(c=[round(float(v),2) for v in b[1:4]],half=[round(float(v),2) for v in b[4:7]],yaw=round(float(np.degrees(np.arctan2(b[8],b[7]))),2),top=round(float(b[2]+b[5]),2),area=n*.25,depth=round(d,2),deep=round(e/n,2) if n else 0) for b,(n,d,e) in zip(B,told)]
    with open(f,'w') as h: json.dump(dict(version=version,water=out),h)
