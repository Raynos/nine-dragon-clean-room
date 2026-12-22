"""turn the city into picture data"""
import struct, sys, pickle
from city import *
import numpy as np
def rec(t,c,h,yaw,mat,col,em,seed,dist,p):
    a=math.radians(yaw); p=(list(p)+[0]*6)[:6]; return [t,*c,*h,math.cos(a),math.sin(a),mat,*col,em,seed,dist,*p]
def rows():
    out=[]
    for i,q in enumerate(P):
        s=q['size']; sd=q.get('seed',(i*7919)%9973)
        if q.get('tilt'): # tilted box (arch rib): draw as short upright slices
            (a,b,t,w)=q['seg']; n=5
            for k in range(n):
                f=(k+.5)/n; x=a[0]+(b[0]-a[0])*f; y=a[1]+(b[1]-a[1])*f; sl=abs(math.tan(math.radians(q['tilt']))); dx=abs(b[0]-a[0])/n; out.append(rec(0,(x,y,a[2]),(dx/2+.02,t/2*math.sqrt(1+sl*sl)*.96+dx*sl/2,w/2),0,q['mat'],q['col'],0,sd,q['dist'],()))
            continue
        if q.get('truss'): continue
        if q.get('draw'):
            out+=[rec(0,c,[v/2 for v in z],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],(b,)+tuple(q['p'])[1:]) for c,z,b in q['draw']]; continue
        if q['kind']=='raker' and q.get('raw'): continue      # a sloping strut draws its own pipe; its box is only a stand-in
        if q.get('ends3'): (a,b)=q['ends3']; out.append([2,*a,*b,q['size'][1]/2,0,q['mat'],*q['col'],0,sd,q['dist']]+[0]*6); continue
        if q['arch'] and q['kind']!='x': out.append(rec(1,q['c'],[v/2 for v in s],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],q['arch']))
        else: out.append(rec(0,q['c'],[v/2 for v in s],q['yaw'],q['mat'],q['col'],q['em'],sd,q['dist'],q['p']))
    for i,(t,c,s,yaw,mat,col,em,p,dist,seed) in enumerate(DR):
        sd=seed if seed is not None else i%9973
        if t==2: r=[2,*c,*s,yaw,0,mat,*col,em,sd,dist]+[0]*6; out.append(r)
        elif t==4: out.append([4,*c,*s,1,0,mat,*col,em,sd,dist]+[0]*6)
        else: out.append(rec(t,c,[v/2 for v in s],yaw,mat,col,em,sd,dist,p))
    return out
def mesh(X,Z,Y,mask=None,col=(.25,.235,.21),dist=0):
    o=[]; n,m=X.shape
    for k in range(n-1):
        for i in range(m-1):
            if mask is not None and mask[k,i]: continue
            a=(X[k,i],Y[k,i],Z[k,i]); b=(X[k,i+1],Y[k,i+1],Z[k,i+1]); c=(X[k+1,i],Y[k+1,i],Z[k+1,i]); d=(X[k+1,i+1],Y[k+1,i+1],Z[k+1,i+1])
            for u,v,w in ((a,c,b),(b,c,d)): o.append([5,*u,v[0]-u[0],v[1]-u[1],v[2]-u[2],w[0]-u[0],w[1]-u[1],5,*col,0,0,dist,w[2]-u[2],0,0,0,0,0])
    return o
def outside(rn=np.random.default_rng(3)):
    """what lies past the cube: bare hill shapes and plain boxes, seen and never walked"""
    st=12.; g=np.arange(-1100,1101,st); X2,Z2=np.meshgrid(g,g); Y,K,D=height(X2,Z2,False); e=np.maximum(np.abs(X2),np.abs(Z2)); ns=40*np.sin(X2/170+1)*np.cos(Z2/140)+22*np.sin(X2/61+Z2/83); Y=np.where((Y>-60)&(e>270),Y+np.clip((e-270)/300,0,1)*ns,Y); lake=(Z2<-240)&(Y<-4); mask=np.zeros_like(X2,bool); c=np.maximum(np.abs(X2+st/2),np.abs(Z2+st/2)); mask|=c<246
    o=mesh(X2,Z2,Y,mask,(.13,.135,.125),22); 
    o.append(rec(0,(0,-4.2,-720),(700,1,470),0,7,(.01,.02,.02),0,0,22,())); 
    n=9000; x=rn.uniform(-1050,1050,n); z=rn.uniform(-1050,1050,n); m=(np.maximum(abs(x),abs(z))>266); x,z=x[m],z[m]; y,k,d=height(x,z,False); ok=(y>-105)&(d>14)&np.all([np.hypot(x-a,z-b)>52 for a,b in ((-342,282),(-590,468),(-850,662),(283,379),(452,634),(640,890))],axis=0)&~((z<-250)&(y<2)); x,z,y=x[ok],z[ok],y[ok]; h=np.where(rn.random(len(x))<.10,rn.uniform(60,130,len(x)),rn.uniform(10,34,len(x))); w=rn.uniform(12,26,len(x)); dp=rn.uniform(10,18,len(x))
    b=[HOME[int(v)] for v in rn.integers(0,10,len(x))]
    for i in range(len(x)): o.append(rec(0,(x[i],y[i]+h[i]/2-9,z[i]),(w[i]/2,h[i]/2+9,dp[i]/2),float(rn.uniform(0,90)),1,b[i],.3,i%997,22,()))
    for (x_,z_,r_,top_,h_) in ((-342,282,34,10,(.06,.92,.78)),(-590,468,38,-40,(1.,.42,.10)),(-850,662,34,60,(1.,.12,.55)),(283,379,34,40,(1.,.86,.55)),(452,634,38,-20,(1.,.42,.10)),(640,890,34,70,(.06,.92,.78))):      # the chain goes on: bare drums with a ring of light
        o.append([2,x_,-245,z_,x_,top_,z_,r_,0,0,*CONC,0,0,22]+[0]*6); o.append([2,x_,top_-3,z_,x_,top_-2,z_,r_+.4,0,13,*h_,1.6,0,22]+[0]*6); o.append([2,x_,top_-1,z_,x_,top_+.2,z_,r_-3.5,0,3,.03,.03,.035,0,0,22]+[0]*6)
        for q in range(26): a=rn.uniform(0,6.283); y=rn.uniform(-200,top_-12); o.append(rec(0,(x_+math.cos(a)*(r_-.4),y,z_+math.sin(a)*(r_-.4)),(2.4,rn.uniform(2,7),1.),90-math.degrees(a),1,OLD,.55,q*7,22,()))
    # cliffs' feet: houses at the bottom of the gorges further on
    return o
if __name__=='__main__':
    r=rows()+mesh(X,Z,G)+outside(); a=np.array(r,np.float32); print('pieces',len(P),'dressing',len(DR),'lamps',len(LAMP),'triangles and far boxes',len(a)-len(P)-len(DR)); np.save('prims.npy',a); np.save('holes.npy',np.array(HOLES,np.float32).reshape(-1,8)); np.save('lamps.npy',np.array(LAMP,np.float32)); np.save('voids.npy',np.array(VOID,np.float32).reshape(-1,9)); json.dump(WALK,open('walk.json','w'),default=float); json.dump({q['id']:dict(mat=q['mat'],col=q['col'],em=q['em'],p=q['p']) for q in P},open('look.json','w'),default=float); pickle.dump(WALK,open('walk.pkl','wb'))
    json.dump(dict(keep=KEEP,keepo=KEEPO,caps=CAPS,land=LAND,spans=SPANS,rooms=ROOMS),open('fixed.json','w'),default=float)
    # live, on a house: 2 x height / 3, everyone in it, all floors, in kPa over its plan. street, on what hangs or spans: the short name of its street; no test reads it
    json.dump([dict((k,v) for k,v in q.items() if k in('id','kind','c','size','yaw','on','g','dist','arch','tilt','seg','ends','ends3','rise','ay','strong','hinge','anchor','own','cliff','rho','truss','sail','bolts','bars','deep','raw','rawj','tm','peg','tie','pend','cut','links','gap','split','live','street','frame','clear','fix','pin','lean')) for q in P],open('pieces.json','w'))
