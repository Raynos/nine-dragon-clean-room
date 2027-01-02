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

# Warm aged mineral and iron hues, faded non-repeating procedural weathering.
baked('chalked_warm_cast_mineral',[.57,.49,.38],'mineral',8101,.89)
baked('oxide_runoff_mineral',[.42,.31,.23],'mineral',8107,.87)
baked('worn_honey_concrete',[.65,.56,.43],'mineral',8111,.84)
baked('smoked_olive_cement',[.38,.39,.30],'mineral',8117,.88)
baked('soot_coated_boardform',[.23,.24,.20],'mineral',8121,.92)
baked('muted_russet_concrete',[.46,.30,.21],'mineral',8123,.86)
baked('second_cast_boardform',[.49,.42,.32],'mineral',8128,.90)
baked('iron_oxide_gray',[.27,.24,.20],'mineral',8133,.86)
baked('weathered_iron_red',[.43,.22,.14],'mineral',8137,.79)
baked('light_stone_cast_joint',[.36,.32,.26],'mineral',8141,.86)
# Original seamless, aged warm mineral texture with deeply layered formwork
# weathering. Broad mottling, patchy moisture, directional runoff, chalk
# efflorescence, aggregate pitting. Kept separate from accepted soffit/fascia.
def agedMineral(name,base,seed,rough):
 N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N;yy=y/N;r=np.random.default_rng(seed)
 def f(nx,ny,s):
  a=np.random.default_rng(s).uniform(0,1,(ny,nx));X=xx*nx;Y=yy*ny;i=X.astype(int);j=Y.astype(int);u=X-i;v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (1-v)*((1-u)*a[j%ny,i%nx]+u*a[j%ny,(i+1)%nx])+v*((1-u)*a[(j+1)%ny,i%nx]+u*a[(j+1)%ny,(i+1)%nx])
 broad=f(3,4,seed+1);med=f(7,9,seed+2);coarse=f(17,17,seed+3);flow=f(23,3,seed+4);fine=f(40,39,seed+5)
 wet=np.clip((.68*broad+.32*med-.39)*2.85,0,1);mineral=np.clip((med-.44)*2.8,0,1)
 runoff=np.clip((flow-.60)*3.3,0,1)*(.22+.78*wet)
 salt=np.clip((f(10,11,seed+6)-.66)*3.7,0,1)*(.25+.75*(1-wet))
 pitting=np.clip((coarse*.65+fine*.35-.78)*5.2,0,1);grit=r.normal(0,.024,(N,N))
 # Non-grey warm base but real mineral/green-brown chromatic patches.
 base=np.array(base);luma=.87+.33*broad+.20*med+.10*coarse-.51*wet-.27*runoff+.27*salt-.24*pitting+grit
 rgb=base*luma[...,None]+wet[...,None]*np.array([-.025,.023,.007])+salt[...,None]*np.array([.075,.065,.040])-runoff[...,None]*np.array([.012,.018,.008])
 # Inward formwork scoring and churned aggregates, no floating details.
 board=np.sin(yy*np.pi*2*7 + .17*np.sin(xx*6.28));form=.012*board;h=.040*coarse+.030*med+.016*fine-.12*pitting-.036*wet-.025*runoff+form
 dy,dx=np.gradient(h);normal=np.stack([-dx*4.5,-dy*4.5,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 def png(a):q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,format='PNG',optimize=True);return q.getvalue()
 Mats[name]={'base':base.tolist(),'rough':rough,'metal':0,'textures':(png(rgb),png(normal*.5+.5))}
agedMineral('aged_warm_formwork',[.58,.53,.43],8801,.88)
agedMineral('aged_old_ochre_formwork',[.62,.55,.43],8803,.89)
agedMineral('aged_gray_olive_formwork',[.50,.48,.37],8807,.88)
agedMineral('aged_oxide_foot_mineral',[.40,.31,.24],8811,.90)
agedMineral('aged_soot_cap',[.34,.34,.28],8813,.90)
agedMineral('aged_dark_course_joint',[.34,.29,.22],8817,.89)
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

# Full-height industrial party support: actual recessed longitudinal seams,
# weathered cast sections and original-source compatible panel bands. One
# continuous shell; no attached brackets or surface projections.
side=[(.43,-1.8),(.475,-1.70)]
for z in [-.9,0,.9]:side.extend([(.475,z-.08),(.395,z-.035),(.395,z+.035),(.475,z+.08)])
side.extend([(.475,1.70),(.43,1.8)])
# Front and rear face actual two longitudinal inward channels. Strong beveled
# return edges within the same envelope, not applied geometry.
front=[(.31,1.8),(.28,1.705),(.22,1.705),(.19,1.8),(-.19,1.8),(-.22,1.705),(-.28,1.705),(-.31,1.8)]
sec=np.array(side+front+[(-x,z)for x,z in reversed(side)]+[(x,-z) for x,z in reversed(front)])
levels=[(-5.05,.91,.99,'aged_soot_cap'),(-4.95,1,1,'aged_gray_olive_formwork'),(-4.12,1,1,'aged_oxide_foot_mineral'),(-4.04,.96,.985,'aged_dark_course_joint'),(-3.95,1,1,'aged_warm_formwork'),(-.6,1,1,'aged_warm_formwork'),(-.53,.95,.985,'aged_dark_course_joint'),(-.45,1,1,'aged_old_ochre_formwork'),(2.05,1,1,'aged_old_ochre_formwork'),(2.13,.95,.985,'aged_dark_course_joint'),(2.2,1,1,'aged_warm_formwork'),(4.65,1,1,'aged_gray_olive_formwork'),(4.76,.96,.985,'aged_dark_course_joint'),(4.84,1,1,'aged_gray_olive_formwork'),(5.05,.93,.98,'aged_soot_cap')]
loft('boardformed-industrial-party-pier',sec,levels,desc='Continuous weathered mineral industrial support with strongly recessed longitudinal channels on all four faces, stepped cast-course joints, layered mottled mineral, aggregate pitting and vertical runoff.')
# Construct a single structural beam envelope along X, not overlapping
# panels. Cross-section coordinates [y,z] with directional expressed normal.
# A continuous stepped/recessed soffit profile and true longitudinal seam
# courses remain within a 0.1m parent slab.
def extrudeX(name,section,levels,materials,desc):
 # Reuse exact concave cap ear clipping by constructing in temporary axes
 # [y,x,z], then exchange axes and reorient normals from geometry.
 q=Mesh();N=len(section);r=[np.column_stack([np.ones(N)*x,section[:,0]*sy,section[:,1]*sz]) for x,sy,sz,_ in levels]
 for k in range(len(r)-1):
  for j in range(N):
   a,b,c,d=r[k][j],r[k][(j+1)%N],r[k+1][(j+1)%N],r[k+1][j]
   # Polygon winding in yz selected CCW; the outward side normal is rightward.
   # Use vertices along x and signed outward normal exactly, not guessed centre.
   e=b-a;n=[0,e[2],-e[1]];q.quad(materials(levels[k][3],j),a,b,c,d,n)
 # Cap at ends: transform to shape expected by ear clip, then manually map triangles.
 xy=section.copy();cross=lambda a,b,c:float((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));area=.5*sum(xy[i,0]*xy[(i+1)%N,1]-xy[(i+1)%N,0]*xy[i,1] for i in range(N));assert area>0
 ids=list(range(N));ts=[]
 while len(ids)>3:
  found=False
  for k,b in enumerate(ids):
   a=ids[k-1];c=ids[(k+1)%len(ids)]
   if cross(xy[a],xy[b],xy[c])<=1e-12:continue
   if any(min(cross(xy[a],xy[b],xy[j]),cross(xy[b],xy[c],xy[j]),cross(xy[c],xy[a],xy[j]))>=-1e-12 for j in ids if j not in (a,b,c)):continue
   ts.append([a,b,c]);del ids[k];found=True;break
  assert found,(name,ids)
 ts.append(ids)
 for t in ts:
  q.tri(levels[0][3],*r[0][t],[-1,0,0]);q.tri(levels[-1][3],*r[-1][t],[1,0,0])
 m=q.export(O/(name+'.glb'),desc);m.update(designFamily=name,closedDisjointComponents=1);models.append(m)
# Section yz positive area (counterclockwise): bottom from +z to -z.
zz=4.30;yy=.046
section=[(-yy,-zz)]
for z in [-2.6,-1.1,.4,1.9,3.35]:section.extend([(-yy,z-.16),(-.022,z-.12),(-.022,z+.12),(-yy,z+.16)])
section.extend([(-yy,zz),(yy,zz),(yy,-zz)])
section=np.array(section[::-1]) # positive signed area
levels=[(-29.5,.96,1.,'soot_coated_boardform')]
for k in range(20):
 x=-29.5+k*2.95
 if k:
  levels.extend([(x-.07,1,1,'second_cast_boardform'),(x-.025,.77,1,'soot_coated_boardform'),(x+.025,.77,1,'soot_coated_boardform'),(x+.07,1,1,'second_cast_boardform')])
 levels.append((x+1.48,1,1,'chalked_warm_cast_mineral' if k%3==0 else 'second_cast_boardform'))
levels.append((29.5,.96,1,'soot_coated_boardform'));levels.sort(key=lambda a:a[0])
# Section bottom edges get mineral panel tone, grooves darker; other sides
# remain closed invisible backing after fitting.
def soffitMat(m,j):
 a,b=section[j],section[(j+1)%len(section)]
 if max(a[0],b[0])<-.015 and min(a[0],b[0])>-.044:return 'soot_coated_boardform'
 return m
extrudeX('industrial-boardformed-coffered-soffit',section,levels,soffitMat,'Long shallow industrial ceiling slab underside, continuous shallow recessed coffers, cast-board seams and stained warm mineral panels. Closed thin slab envelope, preserved existing structure expected.')
# Continuous slim fascia, within 20mm old band: real shallow section recess,
# broad oxide/red contrast, dark rim and metallic-weathered cement joint.
section=np.array([(-.39,-.008),(.39,-.008),(.39,.008),(.29,.008),(.26,.003),(.23,.008),(-.20,.008),(-.24,.003),(-.27,.008),(-.39,.008)])[::-1]
# Ensure polygon signed area positive.
if sum(section[i,0]*section[(i+1)%len(section),1]-section[(i+1)%len(section),0]*section[i,1] for i in range(len(section)))<0:section=section[::-1]
levels=[(-29.5,1,.94,'iron_oxide_gray')]
for k in range(20):
 x=-29.5+k*2.95
 if k:levels.extend([(x-.055,1,1,'weathered_iron_red'),(x-.02,1,.66,'iron_oxide_gray'),(x+.02,1,.66,'iron_oxide_gray'),(x+.055,1,1,'weathered_iron_red')])
 levels.append((x+1.475,1,1,'weathered_iron_red' if k%3 else 'muted_russet_concrete'))
levels.append((29.5,1,.94,'iron_oxide_gray'));levels.sort(key=lambda a:a[0])
def fasciaMat(m,j):
 c=(section[j]+section[(j+1)%len(section)])/2
 if abs(c[0])>.26 or c[1]<0:return 'iron_oxide_gray'
 return m
extrudeX('oxide-banded-industrial-slab-fascia',section,levels,fasciaMat,'Continuous narrow industrial structural slab-edge fascia, warm oxide mineral panel fields, shallow horizontal rebates and segmented cast joints. Closed thin source-neutral strip.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independent source-neutral closed industrial architectural structure designs; no game-specific placement, source, lamps or identifiers.','models':models},indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in models])
