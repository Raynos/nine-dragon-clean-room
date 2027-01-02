"""Generic stationary industrial kitchen-service scenery; no original runtime records.
Local convention: +Y up. Decor visual only, no fluid systems, agents, route or moving bowls.
"""
import math,json
from pathlib import Path
import numpy as np
import geometry_material_base as G
G.OUT=Path(__file__).resolve().parent/'models';G.OUT.mkdir(exist_ok=True)
materials=[
('teak_oiled',(.38,.25,.14),'wood_long',.83,0),('teak_light',(.48,.32,.18),'wood_long',.83,0),('aged_mahogany',(.38,.19,.11),'wood_long',.82,0),('jaded_paint',(.25,.38,.31),'wood_long',.72,.02),('aged_lacquer',(.45,.22,.12),'wood_long',.74,.01),
('brass_dark',(.50,.34,.17),'iron',.64,.58),('cast_iron',(.23,.28,.23),'iron',.72,.60),('old_copper',(.53,.31,.18),'iron',.72,.57),('oxidized_tin',(.41,.46,.39),'rainwall',.67,.46),('old_tin_worn',(.50,.53,.44),'iron',.69,.51),('weathered_copper_green',(.30,.42,.34),'rainwall',.68,.49)]
from weathered_finish import tex
muted=[('teak_oiled','wood',(.29,.23,.15),.85,.0),('teak_light','wood',(.34,.27,.18),.86,.0),('aged_mahogany','wood',(.30,.21,.13),.88,0),('jaded_paint','paint',(.16,.25,.21),.82,.02),('aged_lacquer','paint',(.31,.20,.12),.85,.01),('brass_dark','metal',(.37,.29,.18),.78,.51),('cast_iron','metal',(.22,.25,.21),.79,.58),('old_copper','metal',(.38,.27,.16),.76,.54),('oxidized_tin','tin',(.37,.39,.33),.75,.50),('old_tin_worn','tin',(.45,.46,.40),.72,.53),('weathered_copper_green','metal',(.26,.34,.285),.76,.49)]
for i,(name,kind,base,r,m) in enumerate(muted):G.MAT[name]=tex(kind,base,7231+17*i,r,m)
def B(m,*args):m.box(*args)
def shelf():
 m=G.Mesh(colored=False)
 # A hand-built long kitchen dresser with open bays. Source-independent local geometry; no bowls included.
 for i in range(6):
  z=14.2*i/5
  for x in [-.22,.22]:
   B(m,'jaded_paint',[x-.04,0,z-.045],[x+.04,2.72,z+.045])
   for y in [.10,2.49]:
    B(m,'brass_dark',[x-.041,y,z-.046],[x+.041,y+.05,z+.046])
 for k,y in enumerate([.12,.78,1.44,2.1,2.7]):
  # continuous and flat actual top; separable aged front edge and return lip below top.
  B(m,'teak_oiled',[-.268,y-.04,-.06],[.268,y,14.26])
  for i in range(5):
   z0=14.2*i/5;z1=14.2*(i+1)/5
   B(m,'aged_lacquer',[.239,y-.093,z0+.047],[.266,y-.041,z1-.047])
   B(m,'teak_light',[-.264,y-.073,z0+.048],[-.242,y-.041,z1-.048])
   if k<4:
    # Back panel in its own room bay, behind retained source bowl piles. Original front remains open.
    for j in range(3):
     a=z0+.052+(z1-z0-.104)*j/3;b=z0+.052+(z1-z0-.104)*(j+1)/3
     B(m,['teak_light','aged_mahogany','teak_oiled'][j%3],[-.268,y+.006,a+.003],[-.25,y+.54,b-.003])
  # Bronze fascia pin line, realistic shallow decorative seam, no new projection beyond shelf envelope.
  for z in [.18,2.64,3.02,5.46,5.89,8.3,8.71,11.13,11.52,14.02]:
   B(m,'brass_dark',[.266,y-.070,z-.017],[.269,y-.047,z+.017])
 return m
def trough_pair():
 m=G.Mesh(colored=False)
 # Two long fixed scullery troughs at separate stock lengths; all water/contents remain external source.
 for x,z0,L in [(0,1.55,5.25),(4,0,5.8)]:
  z1=z0+L
  B(m,'teak_oiled',[x-.52,.40,z0],[x+.52,.46,z1])
  # closed side boards within original stationary standing extent, actual interior water clear.
  for e in [-1,1]:
   a,b=sorted([x+e*.51,x+e*.595])
   # lower cladding stays below original upper metal rail.
   B(m,'aged_mahogany',[a,.47,z0],[b,.76,z1])
   for k in range(math.ceil(L/.78)):
    z=z0+k*L/math.ceil(L/.78)
    a2,b2=sorted([x+e*.596,x+e*.61])
    B(m,'cast_iron',[a2,.47,z+.035],[b2,.76,min(z+.085,z1-.01)])
   a,b=sorted([x+e*.50,x+e*.61])
   B(m,'oxidized_tin',[a,.77,z0-.02],[b,.88,z1+.02])
  for z in [z0,z1]:
   B(m,'teak_light',[x-.50,.46,z-.039],[x+.50,.875,z+.039])
   # original end profile no new collision.
  for k in range(4):
   z=z0+.4+k*1.45
   if z>=z1:continue
   for e in [-1,1]:
    a=x+e*.42
    B(m,'teak_oiled',[a-.07,0,z-.07],[a+.07,.39,z+.07])
    B(m,'cast_iron',[a-.071,.012,z-.071],[a+.071,.066,z+.071])
   # Cross member below basin, entirely inside source footprint and outside retained water.
   B(m,'teak_light',[x-.48,.20,z-.048],[x+.48,.27,z+.048])
 return m
def chute():
 m=G.Mesh(colored=False);N=84;H=15.48
 def V(k,r,up):t=(1-k)*7*math.pi;return np.array([math.sin(t)*r,H*(1-k)+up,math.cos(t)*r])
 def strip(r0,r1,y0,y1,mat0,mat1,mat2,mat3):
  rings=[[V(i/N,r0,y0),V(i/N,r1,y0),V(i/N,r1,y1),V(i/N,r0,y1)] for i in range(N+1)]
  mats=[mat0,mat1,mat2,mat3]
  for i in range(N):
   A,B=rings[i],rings[i+1];mid=(i+.5)/N;th=(1-mid)*7*math.pi;rad=np.array([math.sin(th),0,math.cos(th)])
   guides=[np.array([0,-1,0]),rad,np.array([0,1,0]),-rad]
   for j in range(4):
    z=(j+1)%4;material=mats[j]
    # Darker weathered patina develops by long sections, not alternating toy colors.
    if material=='old_tin_worn' and (i//7)%5 in (2,3) and j in (0,1,3):material='oxidized_tin'
    m.quad(material,A[z],A[j],B[j],B[z],guides[j]) if j==2 else m.quad(material,A[j],A[z],B[z],B[j],guides[j])
  A,B=rings[0],rings[-1];t0=np.mean(rings[0],0)-np.mean(rings[1],0);t1=np.mean(rings[-1],0)-np.mean(rings[-2],0)
  m.quad(mat1,A[0],A[1],A[2],A[3],t0);m.quad(mat1,B[0],B[1],B[2],B[3],t1)
 # Exact open run width and top course. Side edges have thin closed decorative walls; no obstruction of center.
 strip(2.000,2.560,-.018,0,'oxidized_tin','weathered_copper_green','old_tin_worn','oxidized_tin')
 strip(2.551,2.560,.002,.220,'old_copper','old_copper','old_tin_worn','weathered_copper_green')
 strip(2.551,2.560,.222,.240,'old_copper','old_copper','old_copper','old_copper')
 strip(2.000,2.011,.002,.120,'oxidized_tin','old_tin_worn','old_copper','weathered_copper_green')
 # Upper original static hood remains open path beneath; closed plate envelope same dimensions.
 B(m,'oxidized_tin',[-.5,H-.1,-2.78],[.5,H+.40,-1.78])
 return m
rows=[]
for name,fn in [('long-open-bay-painted-timber-dish-stock-wall',shelf),('paired-aged-timber-and-tin-open-scullery-trough-bank',trough_pair),('tall-open-tin-and-copper-spiral-return-channel-static',chute)]:
 rows.append(fn().export(name))
(Path(__file__).resolve().parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n')
print([(r['file'],r['triangles'],r['bytes'])for r in rows])
