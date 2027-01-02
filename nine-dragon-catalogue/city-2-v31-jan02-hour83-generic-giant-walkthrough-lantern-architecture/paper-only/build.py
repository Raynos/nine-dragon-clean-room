"""Independent cylindrical washi-like paper pavilion skin, open at both ends, partially uncovered frame; source-neutral geometry with original measured local layout. PBR diffuse plus emissive paper texture, no fixture lamps."""
from pathlib import Path
import math,json,numpy as np,io
from PIL import Image
import geometry_material_base as G
N=512;y,x=np.mgrid[0:N,0:N].astype(float);u=(x+.5)/N;v=(y+.5)/N;rng=np.random.default_rng(44129)
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def png(a):a=np.rint(np.clip(a,0,1)*255).astype('u1');f=io.BytesIO();Image.fromarray(a,'RGB').save(f,'PNG',optimize=True);return f.getvalue()
# Fine paper fibres, subtle natural irregularities and warm lantern diffusion around two fixed fixtures.
low=.5+.25*np.sin(u*math.tau*17+np.sin(v*29))+.14*np.cos(v*math.tau*19+u*23);fib=.45+.28*np.sin(u*math.tau*123+np.sin(v*math.tau*16)*.55)+.13*np.cos(v*math.tau*157+u*47);grain=rng.random((N,N));seam=np.minimum(np.abs(u*20-np.round(u*20)),np.abs(v*12-np.round(v*12)));hem=1-.21*np.exp(-(seam/.035)**2)
a=u*math.tau;z=(v-.5)*7.4;r=2.35*(1-.30*np.abs(z/3.7)**3.2);xx=np.sin(a)*r;yy=np.cos(a)*r+1.72;d=np.minimum(np.sqrt(xx**2+(yy-2.77)**2+(z+2.072)**2),np.sqrt(xx**2+(yy-2.77)**2+(z-.444)**2));hot=1/(1+(d/1.6)**2);tone=(.88+.11*(low-.5)+.055*(fib-.5)+.025*(grain-.5))*hem
for mat,inside in [('outer_paper',False),('inner_paper',True)]:
 rgb=np.stack([(.62+.23*hot)*tone,((.15 if not inside else .29)+(.29 if not inside else .37)*hot)*tone,((.055 if not inside else .08)+.10*hot)*tone],-1);base=np.stack([(.72+.10*hot)*tone,((.21 if not inside else .38)+.22*hot)*tone,((.075 if not inside else .12)+.10*hot)*tone],-1);nn=np.stack([.5+.025*np.sin(u*math.tau*123),.5+.018*np.cos(v*math.tau*157),np.ones_like(u)],-1);orm=np.stack([np.ones_like(u)*.97,np.ones_like(u)*.86,np.zeros_like(u)],-1);G.MAT[mat]={'base':png(base),'normal':png(nn),'orm':png(orm),'emit':png(rgb),'strength':2.2 if inside else 1.7}
M=G.Mesh(colored=False);W=2.35;L=7.4;H=1.72;S=20;B=12;R=3
complete=[0,1,2,3,4,5,6,7,12,13,14,15,16,17,18,19];partial=[0,1,2,3,4,6,7,12,14,16,19]
def pt(i,k,a,b,inward):
 z=-L/2+(i+a)*L/B;th=(k+b)*math.tau/S;rad=(W-inward)*(1-.30*abs(z/(L/2))**3.2);p=np.array([math.sin(th)*rad,max(.03+(.003 if inward>.01 else 0),H+math.cos(th)*rad),z]);return p
# The paper bends between seam boundaries without closing the existing unfinished strip or either end.
for i in range(8):
 for k in complete if i<7 else partial:
  out=np.zeros((R+1,R+1,3));inside=np.zeros_like(out);UV=np.zeros((R+1,R+1,2))
  for a in range(R+1):
   for b in range(R+1):
    aa=.003+.994*a/R;bb=.003+.994*b/R;out[a,b]=pt(i,k,aa,bb,.003);inside[a,b]=pt(i,k,aa,bb,.020);UV[a,b]=[(k+bb)/20,(i+aa)/12]
  def quad(mat,P,indices,g):
   ps=[P[a,b]for a,b in indices];uv=[UV[a,b]for a,b in indices];M.tri(mat,*ps[:3],guide=g,uv=uv[:3]);M.tri(mat,ps[0],ps[2],ps[3],guide=g,uv=[uv[0],uv[2],uv[3]])
  for a in range(R):
   for b in range(R):
    q=[(a,b),(a+1,b),(a+1,b+1),(a,b+1)];rad=out[a,b]-[0,H,out[a,b][2]];quad('outer_paper',out,q,rad);quad('inner_paper',inside,q,-rad)
  # Narrow closed paper hems, explicit thickness. UV material on outer edge.
  for edge in [[(0,b)for b in range(R+1)],[(R,b)for b in range(R+1)],[(a,0)for a in range(R+1)],[(a,R)for a in range(R+1)]]:
   for q,s in zip(edge,edge[1:]):
    A=out[q];B0=out[s];C=inside[s];D=inside[q];mid=(A+B0+C+D)/4;guide=mid-(out.mean((0,1))+inside.mean((0,1)))/2;M.tri('outer_paper',A,B0,C,guide=guide,uv=[UV[q],UV[s],UV[s]]);M.tri('outer_paper',A,C,D,guide=guide,uv=[UV[q],UV[s],UV[q]])
rows=[M.export('partially-covered-large-curved-warm-emissive-paper-canopy')];(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n');print(rows)
