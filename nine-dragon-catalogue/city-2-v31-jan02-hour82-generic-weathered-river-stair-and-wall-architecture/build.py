"""Independent static local-metre waterside stone stair, masonry thermal court base, and timber waterside landing structure. No mechanics, water or game source."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
for n,c,k in [('warm_limestone',(.49,.46,.38),'mineral_fracture'),('old_sandstone',(.54,.49,.40),'limestone'),('wear_sandstone',(.51,.47,.39),'aged_plaster_soft'),('wet_mineral',(.43,.43,.36),'rainwall'),('wet_mineral_alt',(.425,.438,.367),'mineral_fracture'),('wet_mineral_low',(.40,.42,.35),'wet'),('dark_damp_mortar',(.29,.30,.25),'rainwall'),('brick_red',(.45,.29,.23),'aged_plaster_soft'),('brick_ochre',(.44,.30,.25),'mineral_fracture'),('brick_soot',(.40,.27,.21),'rainwall'),('brick_mortar',(.30,.28,.23),'limestone'),('brick_coping',(.46,.34,.26),'mineral_fracture')]:G.material(n,c,k,.9,0)
for i,(n,c,k) in enumerate([('wood_deck',(.49,.36,.24),'wood'),('wood_deck_alt',(.47,.35,.24),'wood'),('wood_worn',(.50,.38,.27),'wood'),('wood_support',(.37,.26,.17),'wood'),('iron_old',(.30,.28,.24),'metal')]):G.MAT[n]=tex(k,c,1831+i*43,.84 if k=='wood' else .78,0 if k=='wood' else .45)
class Mesh(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  V=np.asarray([a,b,c]);n=np.cross(V[1]-V[0],V[2]-V[0]);ax=int(np.argmax(abs(n)))
  if uv is None and m.startswith('wood') and ax==1:uv=V[:,[0,2]]*np.array([1.9,.64])
  if uv is None and m=='wood_support' and ax!=1:uv=V[:,[0 if ax!=0 else 2,1]]*np.array([2.4,.54])
  return super().tri(m,*V,guide=guide,uv=uv,scale=scale,vn=vn,vc=vc)
def stair():
 M=Mesh();W=7.6;dx=.55
 for i in range(7):
  a=-(i+1)*dx;b=-i*dx+.04;top=-(i+1)*.24;bot=top-.6
  mort='dark_damp_mortar' if i>=3 else 'warm_limestone';M.box(mort,[a+.018,bot,0],[b,top-.055,W])
  # Carefully aligned treads with offset local segment ends; wet lower three courses.
  cuts=[0]+[v for j in range(12) if .07<(v:=j*.8+(.37 if i%2 else .12))<W-.07]+[W]
  for k,(u,v) in enumerate(zip(cuts,cuts[1:])):
   mat=['warm_limestone','old_sandstone','wear_sandstone'][((k+i)*7)%3] if i<3 else ['wet_mineral','wet_mineral_alt','wet_mineral_low'][(k+i)%3]
   M.box(mat,[a+.003,top-.052,u+.003],[b-.001,top,v-.003]);M.box(mat,[a+.001,bot+.008,u+.004],[a+.016,top-.054,v-.004])
 for z0,z1 in [(-.44,0),(W,W+.44)]:
  a=-3.85;b=.30;M.box('dark_damp_mortar',[a,-2.6,z0+.025],[b,.32,z1-.025]);n=8
  for row in range(7):
   y0=-2.6+row*2.92/7;y1=-2.6+(row+1)*2.92/7;cuts=[a]+[a+j*.61+(.27 if row%2 else 0) for j in range(1,7)if a+j*.61+(.27 if row%2 else 0)<b-.1]+[b]
   for i,(u,v) in enumerate(zip(cuts,cuts[1:])):
    mat=['wet_mineral','wet_mineral_alt','wet_mineral_low'][(i+row)%3] if row<3 else ['warm_limestone','wear_sandstone','old_sandstone'][(i+row)%3]
    for z in [z0+.001,z1-.024]:M.box(mat,[u+.004,y0+.004,z],[v-.004,y1-.004,z+.023])
  for i in range(6):
   u=a+(b-a)*i/6;v=a+(b-a)*(i+1)/6;M.box('old_sandstone',[u+.003,.323,z0+.003],[v-.003,.5,z1-.003])
 return M
def copper():
 M=Mesh();a=-.75;b=.75;M.box('brick_mortar',[a+.027,0,a+.027],[b-.027,.73,b-.027]);n=10
 for row in range(8):
  y0=row*.09;y1=y0+.09;cuts=[a]+[a+i*.23+(.11 if row%2 else 0) for i in range(1,7)if a+i*.23+(.11 if row%2 else 0)<b-.06]+[b]
  for i,(x,z) in enumerate(zip(cuts,cuts[1:])):
   mat=['brick_ochre','brick_red','brick_red','brick_soot'][(i+row*3)%4]
   for xx in [a+.002,b-.026]:M.box(mat,[xx,y0+.003,x+.029],[xx+.024,y1-.003,z-.029] if z-x>.065 else [xx+.024,y1-.003,z-.005])
   # Side edges stop inside corner at first/last face, no coincident same surface
   for zz in [a+.002,b-.026]:M.box(mat,[x+.004,y0+.003,zz],[z-.004,y1-.003,zz+.024])
 for ix in range(4):
  for iz in range(4):
   x=a+ix*.375;z=a+iz*.375;M.box('brick_coping',[x+.002,.734,z+.002],[x+.373,.8,z+.373])
 return M
def stage():
 M=Mesh();W=5.8;L=3.2
 for k in range(20):
  a=k*.3+.01;b=k*.3+.29
  # Source last visual plank end 5.99, but existing exact geometry AABB limited by support to 6.2.
  for j,(z,w) in enumerate([(0,1.60),(1.60,3.20)]):M.box(['wood_deck','wood_deck_alt','wood_worn'][(k+j)%3],[a,-.07,z+.002],[b,0,w-.002])
 for z in [.15,3.05]:
  M.box('wood_support',[0,-.28,z-.10],[6.2,-.071,z+.10]);
  for x in [.2,2.9]:
   t=2.6 if x<1 else .5;M.rod('wood_support',[x,-4.23,z],[x,t,z],.102,9,r2=.096)
   for y in [-.30,-.10,.04]:M.rod('iron_old',[x,y,z],[x,y+.03,z],.109,10)
 return M
rows=[stair().export('wide-seven-tier-wet-stone-riverside-staircase')]
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n')
