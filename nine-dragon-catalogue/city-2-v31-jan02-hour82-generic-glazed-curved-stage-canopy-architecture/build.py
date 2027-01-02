"""Independent period lacquered stage plinth and curved glazed-tile canopy in local metres. No performance surfaces, glyphs, puppets or gameplay."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
for i,(n,b,k,r,m) in enumerate([('red_lacquer',(.42,.17,.12),'paint',.78,0),('red_worn',(.48,.21,.15),'paint',.78,0),('red_dark',(.34,.15,.10),'paint',.82,0),('under_wood',(.24,.18,.13),'wood',.86,0),('brass_rim',(.53,.39,.20),'metal',.75,.4)]):G.MAT[n]=tex(k,b,993+i*43,r,m)
for n,b,k,r,m in [('tile_deep',(.17,.29,.245),'glazed_tile',.58,.06),('tile_jade',(.22,.33,.275),'glazed_tile',.58,.05),('tile_worn',(.20,.30,.255),'glazed_tile',.68,.05),('tile_bed',(.19,.20,.16),'mineral_fracture',.85,0)]:G.material(n,b,k,r,m)
class M(G.Mesh):
 def __init__(self):super().__init__(colored=False)
def base():
 m=M();W=5.7;H=1.5
 m.box('under_wood',[-W,0,-1.13],[W,1.36,.335]);m.box('red_dark',[-W-.059,0,.301],[W+.059,.159,.439]);m.box('red_lacquer',[-W-.078,1.362,-1.128],[W+.078,H,.459]);
 # Local panel face original 30 mm thick. Real bevel bands and recessed panel faces preserve front gilt ornament layer unmodified.
 for i in range(8):
  a=-W+i*11.4/8+.100;b=a+11.4/8-.200
  m.box('red_dark',[a,.26,.340],[b,1.26,.347]);m.box('red_worn',[a+.004,.264,.348],[b-.004,.292,.369]);m.box('red_worn',[a+.004,1.228,.348],[b-.004,1.256,.369]);m.box('red_worn',[a+.004,.294,.348],[a+.036,1.226,.369]);m.box('red_worn',[b-.036,.294,.348],[b-.004,1.226,.369]);m.box('red_lacquer',[a+.038,.294,.348],[b-.038,1.226,.365]);
 return m
def roof():
 m=M();W=6.45;high=6.6;z0=-1.05;z1=1.30
 def lift(u):return .55*abs(u/W)**5
 def top(u,z):
  t=(z-z0)/(z1-z0);return high+((1-t)*1.30+t*.62)+lift(u)*(.5+.5*t)
 def panel(a,b,c,d,mat,depth=.04):
  P=np.array([[a,top(a,c),c],[b,top(b,c),c],[b,top(b,d),d],[a,top(a,d),d]]);Q=P-[0,depth,0];m.quad(mat,*P,[0,1,0]);m.quad('red_dark',*Q,[0,-1,0]);
  for i in range(4):
   j=(i+1)%4;mid=(P[i]+P[j])*.5-P.mean(0);mid[1]=0;m.quad('tile_bed',P[i],P[j],Q[j],Q[i],mid)
 # Closed continuous canopy body (non-coplanar inset) with independently closed small ceramic barrel tile courses.
 for i in range(40):
  a=-W+i*2*W/40;b=a+2*W/40;aa=a+.001;bb=b-.001
  # segmented structural body sits below independently raised tile surface
  panel(aa,bb,z0+.001,z1-.002,'tile_bed',.065)
  for j in range(7):
   c=z0+j*(z1-z0)/7+.004;d=z0+(j+1)*(z1-z0)/7-.004;P=np.array([[aa+.008,top(aa+.008,c)+.009,c],[bb-.008,top(bb-.008,c)+.009,c],[bb-.008,top(bb-.008,d)+.004,d],[aa+.008,top(aa+.008,d)+.004,d]]);Q=P-[0,.006,0];mat=['tile_deep','tile_jade','tile_worn'][(i*7+j)%3];m.quad(mat,*P,[0,1,0]);m.quad(mat,*Q,[0,-1,0]);
   for k in range(4):
    l=(k+1)%4;g=(P[k]+P[l])*.5-P.mean(0);g[1]=0;m.quad(mat,P[k],P[l],Q[l],Q[k],g)
  # Slightly ridged roof seams (within original seam tube AABB), old eave brass edging below tile lip.
  m.rod('tile_deep',[a,top(a,z0)+.018,z0+.014],[a,top(a,z1)+.020,z1-.014],.029,7)
  y=high+.54+lift(a);Y=high+.54+lift(b);P=np.array([[aa,y,1.298],[bb,Y,1.298],[bb,Y+.08,1.302],[aa,y+.08,1.302]]);Q=P-[0,0,.018];m.quad('brass_rim',*P,[0,0,1]);m.quad('brass_rim',*Q,[0,0,-1]);
  for k in range(4):
   l=(k+1)%4;g=(P[k]+P[l])*.5-P.mean(0);g[2]=0;m.quad('brass_rim',P[k],P[l],Q[l],Q[k],g)
 return m
rows=[roof().export('wide-upturned-glazed-tile-shadow-stage-canopy')]
(Path(__file__).parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n')
