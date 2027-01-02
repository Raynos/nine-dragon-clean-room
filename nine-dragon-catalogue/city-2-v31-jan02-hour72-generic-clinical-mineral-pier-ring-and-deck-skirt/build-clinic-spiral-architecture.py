from pathlib import Path
from fixture_common import Mesh,mat,Mats
from PIL import Image
import json,math,io,numpy as np
D=Path(__file__).resolve().parent;O=D/'models'
def baked(name,base,kind,seed,rough):
 N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N;yy=y/N;r=np.random.default_rng(seed)
 def f(nx,ny,s):
  a=np.random.default_rng(s).uniform(0,1,(ny,nx));X=xx*nx;Y=yy*ny;i=X.astype(int);j=Y.astype(int);u=X-i;v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (1-v)*((1-u)*a[j%ny,i%nx]+u*a[j%ny,(i+1)%nx])+v*((1-u)*a[(j+1)%ny,i%nx]+u*a[(j+1)%ny,(i+1)%nx])
 broad=f(4,4,seed+1);mid=f(11,12,seed+2);run=f(17,4,seed+3);fine=r.normal(0,1,(N,N));stain=np.clip((broad*.65+mid*.35-.46)*2,0,1);flow=np.clip((run-.64)*2.6,0,1)*stain
 base=np.array(base);rgb=base*(.93+.10*broad[...,None]-.12*stain[...,None]-.075*flow[...,None]+.009*fine[...,None]);height=.016*mid+.008*fine-.02*flow
 if kind=='tile':
  nx,ny=4,4;u=(xx*nx)%1;v=(yy*ny)%1;i=np.floor(xx*nx).astype(int);j=np.floor(yy*ny).astype(int);cell=r.uniform(.94,1.06,(ny,nx))[j,i]
  e=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));edge=np.clip((e-.008)/.035,0,1);edge=edge*edge*(3-2*edge)
  grout=base*.73+np.array([.09,.095,.09]);rgb=grout+(rgb*cell[...,None]-grout)*edge[...,None];height+=.038*edge
 dy,dx=np.gradient(height);n=np.stack([-dx*1.6,-dy*1.6,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 def png(a):q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,format='PNG',optimize=True);return q.getvalue()
 Mats[name]={'base':base.tolist(),'rough':rough,'metal':0,'textures':(png(rgb),png(n*.5+.5))}
baked('milky_ivory_glaze',[.78,.79,.71],'tile',3711,.56)
baked('sea_mint_glazed_ceramic',[.43,.63,.55],'tile',3719,.52)
baked('deep_moss_glazed_border',[.24,.43,.36],'tile',3723,.55)
baked('cool_mineral_ivory',[.67,.71,.66],'mineral',3729,.83)
baked('old_mint_mineral',[.46,.56,.49],'mineral',3737,.82)
baked('warm_lime_panel',[.71,.68,.55],'mineral',3742,.79)
baked('shadowed_structural_mineral',[.38,.45,.39],'mineral',3751,.85)
baked('weathered_teal_structural_band',[.28,.45,.41],'mineral',3752,.76)
mat('subtle_brushed_nickel',[.45,.49,.46],'metal',.49,.66)
mat('deep_verdigreen_enamel',[.17,.31,.27],'enamel',.61)
models=[]
def cap(q,m,r,n):
 # Actual nonconvex perimeter: constrained ear clipping preserves all boundary
 # vertices and avoids a self-overlapping center fan over recessed grooves.
 xy=r[:,[0,2]];cross=lambda a,b,c:float((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
 area=.5*sum(xy[i,0]*xy[(i+1)%len(xy),1]-xy[(i+1)%len(xy),0]*xy[i,1] for i in range(len(xy)));sign=1 if area>0 else -1
 ids=list(range(len(xy)));ts=[]
 while len(ids)>3:
  found=False
  for k,i in enumerate(ids):
   a=ids[k-1];b=i;c=ids[(k+1)%len(ids)]
   if sign*cross(xy[a],xy[b],xy[c])<=1e-10:continue
   blocked=False
   for j in ids:
    if j in (a,b,c):continue
    z=xy[j]
    if min(sign*cross(xy[a],xy[b],z),sign*cross(xy[b],xy[c],z),sign*cross(xy[c],xy[a],z))>=-1e-10:blocked=True;break
   if blocked:continue
   ts.append([a,b,c]);del ids[k];found=True;break
  assert found,('ear clipping unable',ids,xy)
 ts.append(ids);assert abs(sum(abs(cross(*xy[t]))*.5 for t in ts)-abs(area))<1e-8
 for t in ts:q.tri(m,*r[t],n)
# Build one continuous closed rectangular-profile loft; side grooves are actual
# inset geometry, not floating pieces, and all details inside local hull.
def loft(name,section,levels,roleShade=None,desc=''):
 q=Mesh();N=len(section);r=[np.column_stack([section[:,0]*sx,np.ones(N)*y,section[:,1]*sz]) for y,sx,sz,mat0 in levels]
 for k in range(len(r)-1):
  a0,a1=r[k],r[k+1];m=levels[k][3]
  for j in range(N):
   a,b,c,d=a0[j],a0[(j+1)%N],a1[(j+1)%N],a1[j];mid=(a+b+c+d)/4;n=[mid[0],0,mid[2]];mm=roleShade(m,j) if roleShade else m
   q.quad(mm,a,b,c,d,n)
 cap(q,levels[0][3],r[0],[0,-1,0]);cap(q,levels[-1][3],r[-1],[0,1,0]);m=q.export(O/(name+'.glb'),desc);m.update(designFamily=name,closedDisjointComponents=1);models.append(m)
# Representative long radial clinic pier. Grooves on both broad long faces;
# original clinical geometry identity: glazed mint wainscot, ivory upper.
zmax=3.20;xx=.57
side=[(xx,-zmax)]
for z in (-1.97,-.67,.67,1.97):
 side.extend([(xx,z-.073),(.535,z-.027),(.535,z+.027),(xx,z+.073)])
side.append((xx,zmax));sec=np.array(side+[(.51,3.241),(-.51,3.241)]+[(-x,z)for x,z in reversed(side)]+[(-.51,-3.241),(.51,-3.241)])
lev=[(-4.488,.97,.995,'shadowed_structural_mineral'),(-4.35,1.,1.,'deep_moss_glazed_border'),(-4.08,1.,1.,'sea_mint_glazed_ceramic'),(-2.40,1.,1.,'sea_mint_glazed_ceramic'),(-2.29,1.009,1.002,'deep_moss_glazed_border'),(-2.20,1.008,1.002,'subtle_brushed_nickel'),(-2.16,1.,1.,'milky_ivory_glaze'),(-.1,1.,1.,'cool_mineral_ivory'),(2.7,1.,1.,'cool_mineral_ivory'),(4.18,1.,1.,'old_mint_mineral'),(4.29,1.008,1.002,'deep_moss_glazed_border'),(4.39,1.008,1.002,'cool_mineral_ivory'),(4.488,.97,.995,'cool_mineral_ivory')]
loft('clinical-radial-mineral-pier',sec,lev,desc='Historic clinic radial structural pier, continuous inward flutes, sea-mint glazed ceramic dado, ivory mineral upper shaft and restrained metal borders. Closed model, no fixtures/windows.')
# Monumental inner ring wall lining. Three broad ceramic/mineral architectural
# panels with vertical recessed joints, top and bottom continuous mineral belt.
side=[(-3.90,1.36)]
for x in (-2.40,-.79,.79,2.40):
 side.extend([(x-.085,1.36),(x-.032,1.315),(x+.032,1.315),(x+.085,1.36)])
side.append((3.90,1.36));sec=np.array(side+[(3.931,1.30),(3.931,-1.30)]+[(x,-z)for x,z in reversed(side)]+[(-3.931,-1.30),(-3.931,1.30)])
lev=[(-4.485,.995,.97,'shadowed_structural_mineral'),(-4.28,1.,1.,'deep_moss_glazed_border'),(-3.99,1.,1.,'old_mint_mineral'),(-2.80,1.,1.,'sea_mint_glazed_ceramic'),(-2.66,1.004,1.005,'deep_moss_glazed_border'),(-2.56,1.004,1.006,'subtle_brushed_nickel'),(-2.52,1.,1.,'cool_mineral_ivory'),(.34,1.,1.,'warm_lime_panel'),(2.50,1.,1.,'cool_mineral_ivory'),(4.13,1.,1.,'old_mint_mineral'),(4.30,1.004,1.005,'deep_moss_glazed_border'),(4.485,.995,.97,'cool_mineral_ivory')]
loft('clinical-spiral-inner-ring-wall-lining',sec,lev,desc='Broad historic clinic wall liner, recessed mineral panel joints and continuous pale sea-green ceramic masonry dado with ivory plaster fields. Closed neutral lining, no openings or fixtures.')
# Massive floor-deck side fascia volume, local top/bottom are merely closed
# caps. Source integrations can retain existing old horizontal walk surfaces.
x=3.565;z=5.40
sec=np.array([[-x+.055,-z],[x-.055,-z],[x,-z+.055],[x,-3.5],[x-.026,-3.45],[x-.026,-3.40],[x,-3.35],[x,-.08],[x-.026,-.025],[x-.026,.025],[x,.08],[x,3.35],[x-.026,3.40],[x-.026,3.45],[x,3.5],[x,z-.055],[x-.055,z],[-x+.055,z],[-x,z-.055],[-x,3.5],[-x+.026,3.45],[-x+.026,3.40],[-x,3.35],[-x,.08],[-x+.026,.025],[-x+.026,-.025],[-x,-.08],[-x,-3.35],[-x+.026,-3.40],[-x+.026,-3.45],[-x,-3.5],[-x,-z+.055]])
lev=[(-.389,.995,.995,'shadowed_structural_mineral'),(-.32,1.,1.,'deep_verdigreen_enamel'),(-.26,1.,1.,'deep_moss_glazed_border'),(-.22,1.,1.,'old_mint_mineral'),(.12,1.,1.,'weathered_teal_structural_band'),(.17,1.004,1.001,'deep_moss_glazed_border'),(.22,1.003,1.001,'subtle_brushed_nickel'),(.245,1.,1.,'sea_mint_glazed_ceramic'),(.389,.995,.995,'cool_mineral_ivory')]
loft('clinical-spiral-structural-deck-skirt',sec,lev,desc='Historic clinic deck fascia, continuous glazed mint structural skirt, recessed joints and dark verdigreen lower moulding with subtle nickel trim. Independent closed visual model, no original floor surface.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independent source-neutral closed clinical structural architecture designs. No game source, windows, signs, light or placement metadata.','models':models},indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in models])
