from pathlib import Path
from fixture_common import Mesh,mat,Mats
from PIL import Image
import json,math,io,numpy as np
D=Path(__file__).resolve().parent;O=D/'models'
# Source-neutral period construction material. Mineral inclusions, rain staining
# and a vertical runoff field, all periodic and independent from game/scan art.
def mineral(name,base,seed,rough):
 N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N;yy=y/N
 def field(nx,ny,seed0):
  r=np.random.default_rng(seed0).uniform(0,1,(ny,nx));gx=xx*nx;gy=yy*ny;i=gx.astype(int);j=gy.astype(int);a=gx-i;b=gy-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
  return (1-b)*((1-a)*r[j%ny,i%nx]+a*r[j%ny,(i+1)%nx])+b*((1-a)*r[(j+1)%ny,i%nx]+a*r[(j+1)%ny,(i+1)%nx])
 wide=field(4,3,seed+1);mid=field(13,11,seed+2);long=field(23,4,seed+3);grit=field(47,51,seed+4);pore=np.random.default_rng(seed+5).normal(0,1,(N,N))
 runoff=np.clip((long-.58)*2.4,0,1)*(.3+.7*wide);fleck=np.clip((grit-.78)*3,0,1)
 tint=np.asarray(base);v=.84+.16*wide+.12*mid-.16*runoff-.05*fleck+.013*pore
 rgb=tint[None,None,:]*v[...,None];rgb=rgb*(1-.11*runoff[...,None])+np.array([.30,.27,.19])*.11*runoff[...,None]
 h=.025*(mid-.5)+.012*pore-.018*fleck-.025*runoff;dy,dx=np.gradient(h);norm=np.stack([-dx*1.7,-dy*1.7,np.ones_like(dx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
 def png(a):b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
 Mats[name]={'base':base,'rough':rough,'metal':0,'textures':(png(rgb),png(norm*.5+.5))}
mineral('aged_warm_mineral_concrete',[.58,.485,.355],6271,.79)
mineral('shaded_vertical_mineral',[.44,.39,.295],6272,.83)
mineral('warm_collar_mineral',[.48,.41,.30],6273,.77)
mat('patinated_iron_collar',[.20,.28,.245],'metal',.55,.55)
mat('oxidized_bronze_edge',[.33,.235,.12],'metal',.57,.55)
q=Mesh()
# A square cross section with eight inward-only flute shoulders. The corners
# preserve 20mm nominal silhouette clearance. No openings are fabricated.
face=[(1.575,-1.535),(1.575,-1.37),(1.575,-1.10),(1.515,-1.025),(1.480,-.90),(1.480,-.72),(1.530,-.65),(1.555,-.56),(1.555,.56),(1.530,.65),(1.480,.72),(1.480,.90),(1.515,1.025),(1.575,1.10),(1.575,1.37),(1.575,1.535)]
# Each ring is star-shaped and each face segment is outward in a single CCW order.
section=np.array([[(x*math.cos(k*math.pi/2)-z*math.sin(k*math.pi/2)),(x*math.sin(k*math.pi/2)+z*math.cos(k*math.pi/2))]for k in range(4)for x,z in face])
N=len(section);assert N==64
# Tall sections remain continuous; collars and metal seams are part of the
# one solid loft, not intersections or floating mesh decorations.
levels=[(.004,.98,'aged_warm_mineral_concrete'),(.20,1.,'warm_collar_mineral'),(.32,1.,'aged_warm_mineral_concrete')]
for y0 in (2.0,12.0,22.0,32.0,42.0):
 levels.extend([(y0-.18,1.,'aged_warm_mineral_concrete'),(y0-.10,1.007,'oxidized_bronze_edge'),(y0-.065,1.007,'patinated_iron_collar'),(y0+.21,1.007,'patinated_iron_collar'),(y0+.25,1.007,'oxidized_bronze_edge'),(y0+.32,1.,'warm_collar_mineral'),(y0+.60,1.,'aged_warm_mineral_concrete')])
levels.extend([(43.8,1.,'aged_warm_mineral_concrete'),(43.996,.98,'warm_collar_mineral')]);assert all(a[0]<b[0]for a,b in zip(levels,levels[1:]))
rings=[np.column_stack([section[:,0]*s,np.ones(N)*y,section[:,1]*s])for y,s,_ in levels]
for k in range(len(rings)-1):
 r0,r1=rings[k],rings[k+1];m=levels[k][2]
 for j in range(N):
  a,b,c,d=r0[j],r0[(j+1)%N],r1[(j+1)%N],r1[j];center=(a+b+c+d)/4;want=np.array([center[0],0,center[2]]);slot=j%16
  mm='shaded_vertical_mineral' if m=='aged_warm_mineral_concrete' and slot in (3,4,5,9,10,11) else m
  q.quad(mm,a,b,c,d,want)
q.triangulate_ring('warm_collar_mineral',rings[0],[0,-1,0]);q.triangulate_ring('warm_collar_mineral',rings[-1],[0,1,0])
name='monumental-fluted-mineral-structural-core'
m=q.export(O/(name+'.glb'),'Monumental aged mineral structural core with continuous inset vertical flutes, weathered iron collars and bronze seams. Forty-four-metre standalone closed architectural volume, no windows or fixtures.')
m.update(designFamily=name,closedDisjointComponents=1)
m['lod']='LOD0'
# Same design family, reduced topology for distant rendering. Silhouette, upper
# collar position and lowest/highest envelope preserved; only tiny grooves
# and narrow copper trim thickness are simplified.
ql=Mesh();chosen=[0,2,4,6,9,11,13,15];sec=np.array([section[k*16+i]for k in range(4)for i in chosen]);Nl=len(sec)
levels2=[(.004,.98,'aged_warm_mineral_concrete'),(.20,1.,'warm_collar_mineral'),(.32,1.,'aged_warm_mineral_concrete')]
for y0 in (2.0,12.0,22.0,32.0,42.0):levels2.extend([(y0-.18,1.,'aged_warm_mineral_concrete'),(y0-.10,1.007,'patinated_iron_collar'),(y0+.25,1.007,'oxidized_bronze_edge'),(y0+.32,1.,'aged_warm_mineral_concrete')])
levels2.extend([(43.8,1.,'aged_warm_mineral_concrete'),(43.996,.98,'warm_collar_mineral')])
rr=[np.column_stack([sec[:,0]*s,np.ones(Nl)*y,sec[:,1]*s])for y,s,_ in levels2]
for k in range(len(rr)-1):
 a0,a1=rr[k],rr[k+1];mat0=levels2[k][2]
 for j in range(Nl):
  a,b,c,d=a0[j],a0[(j+1)%Nl],a1[(j+1)%Nl],a1[j];center=(a+b+c+d)/4;want=np.array([center[0],0,center[2]])
  mm='shaded_vertical_mineral' if mat0=='aged_warm_mineral_concrete' and j%8 in (2,4) else mat0
  ql.quad(mm,a,b,c,d,want)
ql.triangulate_ring('warm_collar_mineral',rr[0],[0,-1,0]);ql.triangulate_ring('warm_collar_mineral',rr[-1],[0,1,0])
l=ql.export(O/(name+'-lod1.glb'),'Reduced topology LOD of the same monumental fluted structural core, same envelope and collar positions, no independent design claim.')
l.update(designFamily=name,closedDisjointComponents=1,lod='LOD1',variantOf=m['file'])
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'One source-neutral closed historic monumental column design with two alternative LOD geometry variants. No source data, lights, fixtures or placements.','models':[m,l]},indent=2)+'\n')
print(m,l)
