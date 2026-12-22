"""where the rock begins behind each end of the Lid's arches: how far out from the river's middle the ground stands higher than the arch's foot, and higher than the deck"""
import scene,kit,math,sys; import numpy as np; import under as U
for n,(x,z,yw) in enumerate(U.near_line(U.GORGE,8.,U.MOUTH+1,243)):
    r=math.radians(yw); at=lambda u,v:(x+u*math.cos(r)+v*math.sin(r),z-u*math.sin(r)+v*math.cos(r)); west=1 if at(0,1)[0]<x else -1; out=[]
    for e in (-1,1):
        far=U.GW+(U.STAIRW if z<78 and e==west else 0); g=lambda d:min(float(U.ground(*at(u,e*d))) for u in (-2.,0,2.)); D=np.arange(far-2,far+16,.25); f=lambda y:next((round(float(d)-far,1) for d in D if min(g(d+k) for k in (0,.7,1.5,3.))>y),None); out.append((far,'foot',f(U.SPR-.2),'deck',f(U.LID-1.2)))
    print(n,round(z),round(yw),out)
