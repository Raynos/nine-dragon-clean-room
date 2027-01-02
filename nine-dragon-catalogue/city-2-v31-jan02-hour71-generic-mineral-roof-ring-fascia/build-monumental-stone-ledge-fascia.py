from pathlib import Path
from fixture_common import Mesh,mat,Mats
from PIL import Image
import json,math,io,numpy as np
D=Path(__file__).resolve().parent;O=D/'models'
def stone(name,base,seed,rough=.8):
 N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N;yy=y/N
 def f(nx,ny,s):
  a=np.random.default_rng(s).uniform(0,1,(ny,nx));X=xx*nx;Y=yy*ny;i=X.astype(int);j=Y.astype(int);u=X-i;v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (1-v)*((1-u)*a[j%ny,i%nx]+u*a[j%ny,(i+1)%nx])+v*((1-u)*a[(j+1)%ny,i%nx]+u*a[(j+1)%ny,(i+1)%nx])
 wide=f(4,4,seed);mid=f(9,13,seed+1);run=f(19,4,seed+2);fine=f(54,50,seed+3);p=np.random.default_rng(seed+4).normal(0,1,(N,N))
 stain=np.clip((wide*.6+mid*.4-.4)*1.8,0,1);flow=np.clip((run-.63)*2.5,0,1)*stain
 value=.96+.09*wide-.14*stain-.12*flow+.025*fine+.011*p
 col=np.asarray(base)*value[...,None];h=.03*mid+.013*fine+.006*p-.025*flow;dy,dx=np.gradient(h);n=np.stack([-dx*1.8,-dy*1.8,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 def png(a):q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,format='PNG',optimize=True);return q.getvalue()
 Mats[name]={'base':base,'rough':rough,'metal':0,'textures':(png(col),png(n*.5+.5))}
stone('weathered_ochre_limestone',[.56,.46,.34],2823)
stone('pale_age_stone',[.60,.54,.42],2830)
stone('muted_red_oxide_mineral',[.45,.27,.19],2833)
stone('dark_mineral_dado',[.32,.335,.29],2837)
mat('green_patinated_perimeter_iron',[.19,.285,.235],'metal',.59,.57)
mat('old_bronze_narrow_trim',[.42,.29,.13],'metal',.54,.53)
# 14.15m structural fascia module. Original style of historic masonry cornices,
# restrained alternating broad masonry bays and continuous recessed belt.
q=Mesh()
prof=[(-1.488,1.635,'dark_mineral_dado'),(-1.39,1.686,'dark_mineral_dado'),(-1.17,1.686,'green_patinated_perimeter_iron'),(-1.095,1.670,'old_bronze_narrow_trim'),(-1.046,1.645,'weathered_ochre_limestone'),(-.96,1.60,'weathered_ochre_limestone'),(-.81,1.585,'pale_age_stone'),(.72,1.585,'pale_age_stone'),(.88,1.61,'weathered_ochre_limestone'),(.97,1.666,'weathered_ochre_limestone'),(1.11,1.685,'old_bronze_narrow_trim'),(1.158,1.680,'muted_red_oxide_mineral'),(1.34,1.678,'green_patinated_perimeter_iron'),(1.40,1.685,'dark_mineral_dado'),(1.488,1.640,'dark_mineral_dado')]
section=np.array([(y,z)for y,z,m in prof]+[(y,-z)for y,z,m in reversed(prof)])
N=len(section)
x0=-7.064;x1=7.064;breaks=np.linspace(x0,x1,7)
xs=[(x0,0.)]
for b in breaks[1:-1]:xs.extend([(b-.06,0.),(b-.019,.032),(b+.019,.032),(b+.06,0.)])
xs.append((x1,0.));assert all(a[0]<b[0]for a,b in zip(xs,xs[1:]))
rings=[]
for x,cut in xs:
 z=section[:,1].copy();z-=np.sign(z)*cut
 rings.append(np.column_stack([np.ones(N)*x,section[:,0],z]))
for i in range(len(rings)-1):
 a0,a1=rings[i],rings[i+1];bay=min(5,max(0,int((.5*(xs[i][0]+xs[i+1][0])-x0)/(x1-x0)*6)))
 for j in range(N):
  a,b,c,d=a0[j],a0[(j+1)%N],a1[(j+1)%N],a1[j];mid=(a+b+c+d)/4;n=np.array([0,mid[1],mid[2]])
  k=j if j<len(prof)-1 else (2*len(prof)-2-j)
  m=prof[k][2] if 0<=k<len(prof)-1 else 'dark_mineral_dado'
  if m=='pale_age_stone' and bay%3==1:m='weathered_ochre_limestone'
  if xs[i][1]>.01 and xs[i+1][1]>.01 and m in ('pale_age_stone','weathered_ochre_limestone'):m='dark_mineral_dado'
  q.quad(m,a,b,c,d,n)
q.triangulate_ring('dark_mineral_dado',rings[0],[-1,0,0]);q.triangulate_ring('dark_mineral_dado',rings[-1],[1,0,0])
name='monumental-moulded-stone-roof-ledge-fascia'
m=q.export(O/(name+'.glb'),'Monumental historic stone roof-edge fascia segment with inset moulded plinth, continuous weathered mineral belt, shallow stone joints, dark green patinated iron and aged bronze bead. Closed neutral model.')
m.update(designFamily=name,closedDisjointComponents=1)
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'One source-neutral closed independent historic architectural stone ledge fascia module. No source geometry, original floor or collision, no source placements.','models':[m]},indent=2)+'\n')
print(m)
