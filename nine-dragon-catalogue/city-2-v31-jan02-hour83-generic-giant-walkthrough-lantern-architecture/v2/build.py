"""Independent large open canopy cane-rib frame and walk-through timber support system. Local metre art only, no source paper, lamps, collision or gameplay."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
for i,(n,b,k,r,m) in enumerate([('cane_dark',(.46,.30,.16),'wood',.80,0),('cane_honey',(.68,.50,.28),'wood',.83,0),('cane_warmed',(.53,.36,.19),'wood',.8,0),('cane_binding',(.48,.32,.17),'wood',.86,0),('deck_wood',(.48,.36,.25),'wood',.85,0),('deck_wood2',(.47,.35,.24),'wood',.86,0),('deck_wood3',(.49,.37,.26),'wood',.86,0),('trestle_wood',(.36,.26,.17),'wood',.88,0),('trestle_iron',(.25,.23,.20),'metal',.79,.4)]):G.MAT[n]=tex(k,b,9831+i*41,r,m)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);u=int(np.argmax(abs(n)))
  if uv is None and m.startswith('deck') and u==1:uv=v[:,[0,2]]*np.array([2.,.49])
  return super().tri(m,*v,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
def norm(v):return v/max(1e-12,np.linalg.norm(v))
def sweep(m,mat,points,r,ref,closed=False,n=7):
 pts=np.asarray(points,float);rings=[];L=len(pts);ref=np.asarray(ref,float)
 for i,p in enumerate(pts):
  tang=norm(pts[(i+1)%L if closed else min(i+1,L-1)]-pts[(i-1)%L if closed else max(i-1,0)]);u=norm(ref-np.dot(tang,ref)*tang);v=np.cross(tang,u);rings.append(np.array([p+r*(math.cos(j*math.tau/n)*u+math.sin(j*math.tau/n)*v)for j in range(n)]))
 for i in range(L if closed else L-1):
  k=(i+1)%L;A=rings[i];B=rings[k];O=(pts[i]+pts[k])/2
  for j in range(n):q=(j+1)%n;guide=(A[j]+A[q]+B[j]+B[q])/4-O;m.quad(mat,A[j],A[q],B[q],B[j],guide)
 if not closed:
  for i,guide in [(0,pts[0]-pts[1]),(-1,pts[-1]-pts[-2])]:
   for j in range(n):m.tri(mat,pts[i],rings[i][j],rings[i][(j+1)%n],guide)
def frame():
 m=M();N=13;S=20;h=1.72;R=2.35;L=7.4
 def p(i,k):
  z=(i-6)*L/12;rad=R*(1-.30*abs(z/(L/2))**3.2);a=k*math.tau/S;return np.array([rad*math.sin(a),max(.031,h+rad*math.cos(a)),z])
 for i in range(N):
  rad=.039 if i in (0,12) else .017;mat='cane_honey' if i in (0,12) else 'cane_dark';pts=[p(i,k) for k in range(S)];sweep(m,mat,pts,rad,[0,0,1],True,8)
  # Closed bamboo wraps on the major exterior rings; true small raised segment bindings remain within original tube envelope.
  for k in range(S):
   C=p(i,k);axis=norm(p(i,(k+1)%S)-p(i,(k-1)%S));rr=.047 if i in (0,12)else .0185
   if C[1]>.12:m.rod('cane_binding',C-axis*.028,C+axis*.028,rr,8)
 for k in range(S):
  if p(6,k)[1]<=.1 and p(6,(k+1)%S)[1]<=.1:continue
  pts=[p(i,k) for i in range(N)];ref=[1,0,0] if abs(k%10-5)<2 else [0,1,0];sweep(m,'cane_warmed',pts,.011,ref,False,6)
 return m
def support():
 m=M();L=7.9
 for i in range(6):
  a=-1.2+i*.4;aa=a+.011;bb=a+.389;cuts=[-3.95,-1.35+.18*(i%3),1.35-.19*(i%2),3.95]
  for j,(c,d) in enumerate(zip(cuts,cuts[1:])):m.box(['deck_wood','deck_wood2','deck_wood3'][(i+j*2)%3],[aa,.01,c+.002],[bb,.05,d-.002])
 for z in [-2.22,2.22]:
  for e in [-1,1]:
   for a,b in [([e*2.5,0,z],[e*1.95,1.15,z]),([e*1.95,0,z],[e*2.5,1.35,z])]:
    m.rod('trestle_wood',a,b,.039,8);v=np.array(b)-a;P=np.array(a)+v*.48;u=norm(v);m.rod('trestle_iron',P-u*.026,P+u*.026,.045,8)
 return m
rows=[fn().export(name)for name,fn in [('long-open-curved-cane-lantern-architectural-frame',frame),('full-timber-walkthrough-deck-and-cross-trestles',support)]]
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
