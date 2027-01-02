from pathlib import Path
from fixture_common import Mesh,mat
import json,numpy as np
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
# Sustained aged material palette: independent deep lacquer grain, glazed mineral/enamel,
# and coined brass on mechanically restrained trim. No source textures or image references.
mat('smoked_oak_carcass',[.28,.19,.115],'wood',.79)
mat('old_teal_lacquer',[.17,.38,.32],'wood',.57)
mat('warm_amber_oak_top',[.46,.276,.13],'wood',.72)
mat('ochre_wet_steel',[.40,.27,.11],'metal',.39,.54)
mat('slate_dark_frame',[.18,.22,.19],'metal',.54,.34)
mat('warm_oxide_red_lacquer',[.38,.16,.10],'wood',.61)
mat('aged_ivory_tile',[.69,.64,.45],'ceramic',.60)
models=[]
def front(w,h,z,pane,low,high,small):
 q=Mesh();boxes=[]
 def b(name,x0,y0,z0,x1,y1,z1,bev=.008):
  if not (x1>x0 and y1>y0 and z1>z0):raise AssertionError((name,x0,y0,z0,x1,y1,z1))
  q.box(name,[x0,y0,z0],[x1,y1,z1],bev);boxes.append({'material':name,'minimum':[x0,y0,z0],'maximum':[x1,y1,z1]})
 # Distinct large built-in dual-window counter and independently clad standing single-window case.
 # Deep inset frame assembled from separate solid non-overlapping rails, aprons, mullions and top.
 back=z+.017;face=z+.128;out=z+.159
 outer=w+.065;top=h-.134
 # Bottom main panels divided by original aperture edges, no opaque geometry enters the openings.
 xmin=-w+.012;xmax=w-.012
 foot=.050
 # Source bottoms own y=.04..low. Preserve exact front silhouette within envelope.
 rail0=low-.041;rail1=low-.021
 b('slate_dark_frame',xmin,foot,back,xmax,foot+.025,face)
 if small:
  edges=np.linspace(xmin,xmax,6)
  for n,(x0,x1) in enumerate(zip(edges,edges[1:])):
   b('warm_oxide_red_lacquer' if n%2 else 'old_teal_lacquer',x0+.002,foot+.028,back,x1-.002,rail0-.002,face-.003,.004)
 else:
  edges=np.linspace(xmin,xmax,12)
  for n,(x0,x1) in enumerate(zip(edges,edges[1:])):
   b('old_teal_lacquer' if n%4 else 'smoked_oak_carcass',x0+.002,foot+.028,back,x1-.002,rail0-.002,face-.003,.006)
 b('ochre_wet_steel',xmin,rail0,back,xmax,rail1-.002,face,.004)
 # Thin metal lip under existing glass, stays below glass and within original lip depth.
 # Behind rail panels only; split topmost trailing slot outside each pane so no positive area overlap.
 for mid,half in pane:
  b('ochre_wet_steel',mid-half+.002,rail1+.001,z+.085,mid+half-.002,low-.003,z+.158,.005)
 ends=[-w]+[m0 for mid,half in pane for m0 in (mid-half,mid+half)]+[w]
 # Upright face. Rail jamb material from lacquer and yellow brass strips, each centered in existing jamb.
 for j in range(0,len(ends),2):
  a,c=ends[j]+.003,ends[j+1]-.003
  if c-a<.026:continue
  cut=(c-a)*.155
  b('slate_dark_frame',a,low+.002,back,a+cut-.001,high-.002,face+.005,.005)
  b('warm_oxide_red_lacquer' if small else 'old_teal_lacquer',a+cut+.001,low+.002,back,c-cut-.001,high-.002,face,.005)
  b('slate_dark_frame',c-cut+.001,low+.002,back,c,high-.002,face+.005,.005)
 # Header y high..h-.13, wood trim above window and capped face.
 b('aged_ivory_tile' if small else 'old_teal_lacquer',xmin,high+.006,back,xmax,top-.031,face-.008,.006)
 b('ochre_wet_steel',xmin,top-.029,back,xmax,top-.009,face-.001,.004)
 # Outer post accent sits in original -w±.07 and w±.07 while avoiding main panels.
 for edge in (-1,1):
  x0=(-w-.060 if edge<0 else w+.004);x1=(-w-.004 if edge<0 else w+.060)
  b('slate_dark_frame',x0,.012,back,x1,top-.009,out,.008)
 # The source original countertop begins h-.13 and occupies [z-.32,z+.24].
 b('warm_amber_oak_top',-w-.037,top+.017,z-.295,w+.037,h+.015,z+.214,.017)
 if small:
  # Standing case, independent SIDE and REAR skins; behind the front; all stay in original
  # three separate stock role envelopes. Back countertop is separated at original front-cap join.
  for e in (-1,1):
   x0=e*w-.027;x1=e*w+.027
   b('smoked_oak_carcass',x0,.042,-.498,x1,.717,.499,.006)
  b('smoked_oak_carcass',-w-.027,.042,-.528,w+.027,.717,-.502,.006)
  b('warm_amber_oak_top',-w-.030,.734,-.526,w+.030,.860,z-.322,.016)
 # Every candidate closed component's reserved AABB is interior disjoint.
 for i,a in enumerate(boxes):
  for c in boxes[i+1:]:
   o=np.minimum(a['maximum'],c['maximum'])-np.maximum(a['minimum'],c['minimum'])
   assert np.any(o<=1e-9),(a,c,o)
 return q,boxes
for key,args,desc in [
 ('double-display-pier-merchant-counter-front',(2.7,1.5,2.,[(-1.31,1.18),(1.31,1.18)],.3,1.2,False),'Built-in double window merchant counter face, multi-plank mineral trim, dark posts and separated brass lips; no glass or pictures.'),
 ('freestanding-single-pane-lacquer-merchant-case-frame',(.9,.85,.5,[(0.,.74)],.16,.66,True),'Independently clad freestanding one-window merchant case, side and rear timber panels plus contiguous cap; no glass or contents.')]:
 q,boxes=front(*args);p=O/(key+'.glb');r=q.export(p,desc);r['designFamily']=key;r['closedDisjointComponents']=len(boxes);models.append(r)
 (P/(key+'-component-envelopes.json')).write_text(json.dumps({'scope':'Independent generic local nonintersecting component envelopes','components':boxes},indent=2)+'\n')
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Two structurally distinct closed static furniture and architecture frames. No original glass, imagery, source code, collision or placement.','models':models},indent=2)+'\n')
print(models)
