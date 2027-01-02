import math,collections
import numpy as np
from generic_mesh import unit
def B(m,role,c,d,mat,b=.014,angle=0):m.box(role,c,d,mat,b,angle)
def loop(m,role,rings,mat,closed=False):
 V=np.asarray(rings,float);J,N,C=V.shape;V=V.reshape(-1,3);F=[]
 if not closed:
  # Radial caps with true interior center vertex; avoids long thin fan on a broad rim.
  ca=len(V);cb=ca+1;V=np.vstack([V,np.mean(V[:N],0),np.mean(V[(J-1)*N:J*N],0)])
  for i in range(N):
   k=(i+1)%N;F.extend([(ca,k,i),(cb,(J-1)*N+i,(J-1)*N+k)])
 for j in range(J if closed else J-1):
  a=j*N;b=((j+1)%J)*N
  for i in range(N):
   k=(i+1)%N;F.extend([(a+i,a+k,b+k),(a+i,b+k,b+i)])
 vol=sum(np.dot(V[a],np.cross(V[b],V[c]))for a,b,c in F)/6
 if vol<0:F=[(a,c,b)for a,b,c in F];vol=-vol
 e=collections.Counter((t[i],t[(i+1)%3])for t in F for i in range(3))
 assert all(q==1 and e.get((b,a),0)==1 for (a,b),q in e.items()) and vol>1e-9,role
 assert all(np.linalg.norm(np.cross(V[b]-V[a],V[c]-V[a]))>1e-10 for a,b,c in F),role
 m.parts.append((role,V,F,mat,vol))
def rod(m,role,a,b,r,mat,n=12):
 a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);v=unit(np.cross(u,[0,1,0]if abs(u[1])<.9 else [1,0,0]));w=np.cross(u,v)
 loop(m,role,[[p+r*(v*math.cos(k*math.tau/n)+w*math.sin(k*math.tau/n))for k in range(n)]for p in [a,b]],mat)
def lathe(m,role,center,profile,mat,n=24,axis='y',turn=0.,closed=False):
 # profile = [(axial offset,radius),...] axis y or z; local rotation around Y for upright wheel.
 x,y,z=center;c=math.cos(turn);s=math.sin(turn);rings=[]
 for a,r in profile:
  rr=[]
  for k in range(n):
   th=k*math.tau/n;cx=r*math.cos(th);cy=r*math.sin(th)
   q=(cx,a,cy)if axis=='y'else(cx,cy,a)
   rr.append((x+c*q[0]+s*q[2],y+q[1],z-s*q[0]+c*q[2]))
  rings.append(rr)
 loop(m,role,rings,mat,closed)
def curved_tube(m,role,points,r,mat,n=10,closed=False):
 qs=np.asarray(points,float);rings=[];prev=None
 for i,p in enumerate(qs):
  tangent=unit(qs[(i+1)%len(qs)]-qs[(i-1)%len(qs)])if closed else unit(qs[min(len(qs)-1,i+1)]-qs[max(0,i-1)])
  if prev is None:side=unit(np.cross(tangent,[0,1,0]if abs(tangent[1])<.85 else [1,0,0]))
  else:
   q=prev-tangent*np.dot(prev,tangent)
   side=unit(q)if np.linalg.norm(q)>1e-6 else unit(np.cross(tangent,[0,1,0]if abs(tangent[1])<.85 else [1,0,0]))
   if np.dot(side,prev)<0:side=-side
  up=np.cross(tangent,side);prev=side
  rings.append([p+r*(side*math.cos(k*math.tau/n)+up*math.sin(k*math.tau/n))for k in range(n)])
 loop(m,role,rings,mat,closed)
def frame_disc(m,role,c,r0,r1,thick,mat,n=32,axis='y',turn=0):
 lathe(m,role,c,[(-thick/2,r0),(-thick/2,r1),(thick/2,r1),(thick/2,r0)],mat,n,axis,turn,True)
def sphere(m,role,c,rx,ry,rz,mat,n=12):
 # sphere with capped tiny poles, no degenerate ring
 rings=[]
 for th in np.linspace(-math.pi/2+.08,math.pi/2-.08,9):
  rings.append([(c[0]+rx*math.cos(th)*math.cos(k*math.tau/n),c[1]+ry*math.sin(th),c[2]+rz*math.cos(th)*math.sin(k*math.tau/n))for k in range(n)])
 loop(m,role,rings,mat)
