"""Generic decorative structural visual assemblies, local metres, +Y up.
Three independent role compositions. No source geometry, dynamic game mechanisms, or source identities.
"""
import json, math, sys
from pathlib import Path
import geometry_material_base as G
G.OUT=Path(__file__).resolve().parent/'models';G.OUT.mkdir(exist_ok=True)
import numpy as np
from macro_finish import generate
specs=[
('glazed_jade',(.25,.41,.34),'glazed_tile',.46,.06),('old_ochre_tile',(.59,.33,.16),'aged_vertical_porcelain',.62,.04),('oxide_skirt',(.40,.18,.10),'iron',.80,.40),
('deep_bronze',(.40,.25,.14),'iron',.78,.45),('weathered_red_trim',(.43,.22,.13),'iron',.76,.36),('old_bleached_cream',(.72,.56,.33),'rainwall',.89,0),('aged_oak_band',(.40,.28,.16),'wood_long',.86,0),
('redoxide',(.42,.18,.11),'iron',.79,.38),('burnished_steel',(.22,.29,.23),'iron',.64,.55),('dark_seam',(.19,.21,.19),'iron',.82,.38),('warm_brass',(.60,.40,.19),'iron',.63,.55),('old_oak',(.38,.29,.18),'floor_oak',.85,0),('older_oak',(.31,.25,.17),'floor_oak',.87,0),('oiled_oak',(.44,.33,.21),'wood_long',.85,0)]
for it in specs:G.material(*it)
for name,role,base,seed in [('warm_limewash','plaster',(.80,.65,.41),1765),('sun_ochre_mineral','plaster',(.79,.59,.31),2374),('weathered_fired_brick','firebrick',(.70,.40,.24),4383)]:
 G.MAT[name]=generate(role,base,seed)
class ArchitecturalMesh(G.Mesh):
 def __init__(self,height):super().__init__(colored=False);self.height=height
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  if m in ('warm_limewash','sun_ochre_mineral','weathered_fired_brick'):
   p=np.asarray([a,b,c]);n=np.cross(p[1]-p[0],p[2]-p[0]);axis=int(np.argmax(abs(n)))
   if axis==0:
    horiz=p[:,2]/18.5
    if p[:,0].mean()>13.5:horiz=1-horiz
   elif axis==2:
    horiz=p[:,0]/27.1
    if p[:,2].mean()<9:horiz=1-horiz
   else:horiz=p[:,0]/27.1
   uv=np.stack([.015+.97*horiz,.015+.97*p[:,1]/self.height],1)
  return super().tri(m,a,b,c,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
# Wainscot, upper coherent material fields and architecturally aligned band hierarchy;
# true fixed structure remains strictly within 80mm source lining area.
def lining(M,H,kind):
 def wall(axis,edge,L,sign):
  def put(mat,u0,u1,y0,y1,depth0,depth1):
   v=sorted([edge-sign*depth0,edge-sign*depth1])
   if axis==0:M.box(mat,[v[0],y0,u0],[v[1],y1,u1])
   else:M.box(mat,[u0,y0,v[0]],[u1,y1,v[1]])
  start=.252;end=L-.252
  low,main,trim,top={'gallery':('glazed_jade','warm_limewash','aged_oak_band','deep_bronze'),'belt':('old_ochre_tile','sun_ochre_mineral','deep_bronze','weathered_red_trim'),'ram':('oxide_skirt','weathered_fired_brick','weathered_red_trim','old_bleached_cream')}[kind]
  put(main,start,end,.006,H-.006,.065,.078)
  # Original floor contact protected by continuous skirting. No huge alternating panels.
  put('deep_bronze',start,end,.012,.135,.001,.063)
  if kind=='ram':
   width=1.04;n=math.ceil((end-start)/width);step=(end-start)/n
   for i in range(n):
    a=start+i*step+.003;b=start+(i+1)*step-.003;put(low,a,b,.143,1.365,.003,.062)
  else:put(low,start,end,.143,1.365,.003,.062)
  put(trim,start,end,1.375,1.47,.001,.063)
  # Gallery timber rail at actual gallery-support level; belts retain simpler field; ram keeps a single
  # band of exposed firebrick with stained limewash head.
  if kind=='gallery':
   put(main,start,end,1.48,6.17,.002,.064)
   put('aged_oak_band',start,end,6.18,6.41,.001,.063)
   put(main,start,end,6.42,H-.35,.002,.064)
   put(top,start,end,H-.34,H-.02,.001,.064)
  elif kind=='belt':
   put(main,start,end,1.48,H-.30,.002,.064)
   put(top,start,end,H-.29,H-.02,.001,.064)
  else:
   put(main,start,end,1.48,H-1.08,.002,.064)
   put('deep_bronze',start,end,H-1.07,H-1.00,.001,.063)
   put(top,start,end,H-.99,H-.02,.002,.064)
 for axis,edge,L,sign in [(0,.25,18.5,1),(0,26.85,18.5,-1),(2,.25,27.1,1),(2,18.25,27.1,-1)]:wall(axis,edge,L,sign)
def gallery(M):
 # Two side decks and fixed fascia, originally static. Planks on a continuous bearing substrate.
 for a,b in [(.25,5),(22.1,26.85)]:
  M.box('burnished_steel',[a,5.95,.25],[b,6.19,18.25])
  M.box('old_oak',[a,6.201,.25],[b,6.455,18.25])
  n=math.ceil((b-a)/.215);w=(b-a)/n
  for i in range(n):
   x=a+i*w;offset=(i%3)*.79;cuts=[.25]+[.25+offset+k*2.37 for k in range(0,8) if .32<.25+offset+k*2.37<18.16]+[18.25]
   for k,(z0,z1) in enumerate(zip(cuts,cuts[1:])):
    M.box(['old_oak','older_oak','oiled_oak'][(i+2*k)%3],[x+.002,6.457,z0+.002],[x+w-.002,6.5,z1-.002])
  # fascia is a series of actual deep steel cassettes inset into bearing beam;
  # no steel projection into room beyond existing collision box.
  edge=b if a<10 else a;inside=-1 if a<10 else 1
  # Original beam already fills the structural depth: top facing ribbing represented by separate closed inlaid body.
def belt(M):
 # six original fixed boundary tracks; moving lanes not present in models.
 for c in [3,7,7.25,11.25,11.5,15.5]:
  M.box('burnished_steel',[4.7,.002,c-.059],[12.9,.033,c+.059])
  n=10
  for i in range(n):
   a=4.7+i*8.2/n; b=4.7+(i+1)*8.2/n
   M.box('warm_brass',[a+.006,.034,c-.051],[b-.006,.060,c+.051])
def rams(M):
 # Four stationary floor-slot hems only; no ram hardware or moving actor.
 for a in [14.4,16.32,18.4,20.32]:
  M.box('dark_seam',[a+.001,.001,2.8],[a+.079,.014,15.8])
  for i in range(13):
   z=2.8+i
   M.box('redoxide' if i%3==1 else 'warm_brass',[a+.006,.015,z+.005],[a+.074,.030,z+.995])
rows=[]
for name,H,kind,fn in [('double-elevated-timber-gallery-industrial-hall',12.6,'gallery',gallery),('three-parallel-static-belt-border-industrial-hall',11.6,'belt',belt),('opposed-slot-static-industrial-approach-hall',10.1,'ram',rams)]:
 m=ArchitecturalMesh(H);lining(m,H,kind);fn(m);rows.append(m.export(name))
(Path(__file__).resolve().parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n')
print([(r['file'],r['triangles'],r['bytes'])for r in rows])
