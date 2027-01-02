"""Independent local-metres public game architecture: aged inset wooden playing floor, pole base/mast, spectator stepped stand. Static only."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
for i,(n,k,c,r,m) in enumerate([('floor_oak','wood',(.70,.59,.43),.88,0),('floor_elm','wood',(.68,.57,.42),.89,0),('floor_old','wood',(.66,.56,.42),.90,0),('subfloor','wood',(.28,.20,.12),.89,0),('mast_wood','wood',(.39,.23,.15),.90,0),('mast_iron','metal',(.24,.22,.19),.80,.5),('mast_stone','paint',(.50,.44,.34),.90,0),('mast_band','metal',(.29,.25,.18),.8,.55),('stand_seat','wood',(.46,.31,.19),.87,0),('stand_side','wood',(.34,.24,.15),.90,0)]):G.MAT[n]=tex(k,c,9181+i*29,r,m)
class Mesh(G.Mesh):
 def __init__(self):super().__init__(colored=False)
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  v=np.asarray([a,b,c]);n=np.cross(v[1]-v[0],v[2]-v[0]);ax=int(np.argmax(abs(n)))
  if uv is None and m.startswith(('floor','stand')) and ax==1:uv=v[:,[2,0]]*np.array([1.7,.48])
  if uv is None and m=='mast_wood':uv=v[:,[0 if ax!=0 else 2,1]]*np.array([2.2,.55])
  return super().tri(m,*v,guide=guide,uv=uv,vn=vn,vc=vc)
def board():
 M=Mesh();W=14.9;L=16.55;M.box('subfloor',[0,-.006,0],[W,-.004,L]);n=24;w=L/n
 for i in range(n):
  # Three staggered solid widths across the original old broad floor. Fine horizontal seams, not contrasting strips.
  for k in range(3):
   z0=i*w+.012+k*(w-.024)/3;z1=i*w+.012+(k+1)*(w-.024)/3;cuts=[0.,3.5+((i+k)%3)*1.7,8.8+((i*2+k)%3)*1.4,W]
   for j,(a,b) in enumerate(zip(cuts,cuts[1:])):M.box(['floor_oak','floor_elm','floor_old'][(i*5+k+j)%3],[a+.002,-.0039,z0+.002],[b-.002,0,z1-.002])
 return M
def mast():
 M=Mesh();M.box('mast_stone',[-.295,0,-.295],[.295,.22,.295]);M.box('mast_stone',[-.315,.025,-.315],[.315,.095,.315]);M.box('mast_stone',[-.30,.225,-.30],[.30,.30,.30]);M.rod('mast_wood',[0,.205,0],[0,7.49,0],.116,12,r2=.108)
 for y,w,r in [(.30,.07,.127),(1.03,.038,.125),(6.99,.065,.126),(7.46,.07,.154),(7.56,.12,.165)]:M.rod('mast_iron' if y>6.9 else 'mast_band',[0,y,0],[0,y+w,0],r,12)
 return M
def stand():
 M=Mesh();w=.85
 for k in range(3):
  x=k*w;y=.45*(k+1)
  for j in range(7):
   z=j*4/7;M.box('stand_seat',[x+.002,y-.06,z+.003],[x+w-.002,y,z+4/7-.003])
  for z in [.1,2,3.9]:M.box('stand_side',[x+.04,.001,z-.049],[x+.139,y-.062,z+.049])
  M.box('stand_side',[x+.021,.001,.002],[x+.049,y-.081,3.998]);M.box('mast_wood',[x+.051,y-.13,.04],[x+.13,y-.062,3.96])
 return M
rows=[board().export('large-inset-weathered-wood-public-playing-floor')]
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n')
