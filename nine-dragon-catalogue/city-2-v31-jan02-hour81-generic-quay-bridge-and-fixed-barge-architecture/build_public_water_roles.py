"""Independent generic local visual waterfront architecture and stationary broad timber vessels.
No moving craft, source data, runtime water, game route or collision authored.
"""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as G
from weathered_finish import tex
G.OUT=Path(__file__).resolve().parent/'models';G.OUT.mkdir(exist_ok=True)
for name,base,kind,r,m in [('golden_stone',(.52,.45,.34),'mineral_fracture',.89,0),('sandstone_worn',(.58,.51,.40),'aged_plaster_soft',.89,0),('damp_sandstone',(.46,.39,.31),'rainwall',.85,0),('algae_dark',(.26,.32,.20),'moss',.88,0),('algae_warm',(.31,.36,.24),'wet',.86,0),('stone_mortar',(.28,.26,.20),'limestone',.90,0)]:
 G.material(name,base,kind,r,m)
for i,(name,kind,base,r,m) in enumerate([('timber_aged','wood',(.34,.28,.20),.86,0),('timber_dark','wood',(.23,.18,.12),.87,0),('timber_worn','wood',(.36,.30,.22),.86,0),('deck_weathered','wood',(.32,.27,.195),.86,0),('timber_iron','metal',(.27,.28,.21),.79,.45),('lacquer_jade','paint',(.16,.29,.24),.82,.02),('lacquer_red','paint',(.37,.18,.13),.84,.02),('lacquer_indigo','paint',(.19,.28,.35),.82,.02),('lacquer_ochre','paint',(.40,.30,.16),.82,.02),('lacquer_tarry','paint',(.22,.23,.19),.86,.02),('old_brass','metal',(.38,.29,.16),.77,.52)]):
 G.MAT[name]=tex(kind,base,3187+i*37,r,m)
class TMesh(G.Mesh):
 def __init__(self):super().__init__(colored=False);self.at=np.zeros(3);self.R=np.eye(3)
 def move(self,x,y,z,angle=0):
  self.at=np.array([x,y,z]);c=math.cos(angle);s=math.sin(angle);self.R=np.array([[c,0,s],[0,1,0],[-s,0,c]])
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  V=np.asarray([a,b,c]);g=None if guide is None else np.asarray(guide)@self.R.T;N=None if vn is None else np.asarray(vn)@self.R.T
  # Keep local board grain direction relative to timber, preserve physical metres.
  if uv is None:
   n=np.cross(V[1]-V[0],V[2]-V[0]);axis=int(np.argmax(abs(n)));uv=V[:,[k for k in range(3)if k!=axis]]*scale
   if axis==1 and m in ('timber_aged','timber_worn','deck_weathered'):uv=V[:,[2,0]]*np.array([1.8,.72])
  V=V@self.R.T+self.at
  return super().tri(m,*V,guide=g,uv=uv,vn=N,vc=vc)
def bank():
 M=TMesh()
 # Seven independently measured lengths form complete waterside retaining system, in generic local metres.
 bank_edges=[(38,33,18.9,33),(18.9,33,.4,33),(.4,26.9,18.9,26.9),(18.9,20.1,18.9,6.5),(18.9,6.5,40.5,6.5),(40.5,6.5,40.5,16.7),(40.5,25.6,40.5,30.8)]
 # origin world (-38,64,-112); actual source banks preserve exact local length/angle, waterline and top.
 for k,(ax,az,bx,bz) in enumerate(bank_edges):
  L=math.hypot(bx-ax,bz-az);M.move(ax,0,az,-math.atan2(bz-az,bx-ax))
  # continuous static backing inside original .3m old wall core
  M.box('stone_mortar',[.004,-1.6,-.30],[L-.004,-.383,-.07])
  # Two underwater courses, damp joint geometry. Top course extends no further than original .03m face.
  for row,(y0,y1) in enumerate([(-1.598,-1.09),(-1.086,-.594),(-.590,-.382)]):
   w=1.12 if row<2 else 1.32;cuts=[0]+[w*(i+.5*(row%2))for i in range(1,int(L/w)+1)if .05<w*(i+.5*(row%2))<L-.06]+[L]
   for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
    mat=['algae_dark','algae_warm','damp_sandstone'][(k+i+row)%3];M.box(mat,[a+.004,y0,-.067],[b-.004,y1,.029])
  # Warm stone upper face and shallow coping stones, grouped in offset rhythmic cuts.
  for row,(y0,y1) in enumerate([(-.378,-.279),(-.267,-.125),(-.117,.076)]):
   n=max(1,round(L/(1.10 if row==2 else .92)))
   for i in range(n):
    a=L*i/n;b=L*(i+1)/n;mat=['golden_stone','sandstone_worn','golden_stone','damp_sandstone'][(i+row+k)%4]
    z0=-.30 if row==0 else -.42 if row==2 else -.40;z1=.019 if row==0 else .10 if row==2 else .089
    M.box(mat,[a+.005,y0,z0],[b-.005,y1,z1])
 return M
def bridge():
 M=TMesh();F=-3.1;L=3.1;up=1.15;run=.34;step=up/5
 for side in [-1,1]:
  z=L if side==1 else F
  for i in range(5):
   A=z+side*(5-i-1)*run;B=z+side*(5-i)*run;a,b=sorted([A,B]);top=(i+1)*step
   M.box('golden_stone',[-1.1,-.047,a+.001],[1.1,top-.045,b-.001])
   for j in range(4):
    x=-1.1+j*.55;mat=['sandstone_worn','golden_stone','damp_sandstone'][(i+j+side)%3]
    M.box(mat,[x+.002,top-.043,a+.002],[x+.548,top,b-.002])
 # Original crown deck top unchanged; replace shallow deck and support within old original floor-solid height.
 M.box('timber_dark',[-.92,up-.29,F],[.92,up-.052,L])
 n=round((L-F)/.22);w=(L-F)/n
 for k in range(n):
  a=F+k*w;b=F+(k+1)*w;M.box(['timber_aged','timber_worn','deck_weathered'][(k*7+k//3)%3],[-1.097,up-.05,a+.003],[1.097,up,b-.003])
 return M
def hull(M,x,z,w,h,angle,mat,seed):
 # W/H are half beam/length. Closed body with layered strakes and closed timber deck.
 M.move(x,0,z,angle)
 def ring(y,inset):
  a=w-inset;b=h-inset
  return np.array([[-a,y,b-.5],[-a+.45,y,b],[a-.45,y,b],[a,y,b-.5],[a,y,-b+.5],[a-.45,y,-b],[-a+.45,y,-b],[-a,y,-b+.5]])
 levels=[(-.95,.28),(-.77,.218),(-.59,.156),(-.40,.09),(-.22,.039),(-.04,0)]
 rings=[ring(*v)for v in levels]
 # Multi-course true hull shape; near water dark tar strake and muted body.
 for i in range(len(rings)-1):
  A,B=rings[i],rings[i+1];m='timber_dark' if i==0 else mat
  for k in range(8):
   n=(k+1)%8;hint=np.array([(A[k,0]+A[n,0]+B[n,0]+B[k,0])/4,0,(A[k,2]+A[n,2]+B[n,2]+B[k,2])/4]);M.quad(m,A[k],A[n],B[n],B[k],hint)
 for ring_,guide in [(rings[0],np.array([0,-1,0])),(rings[-1],np.array([0,1,0]))]:
  center=ring_.mean(0)
  for k in range(8):M.tri('timber_dark',center,ring_[k],ring_[(k+1)%8],guide)
 # Broad dark continuous rub rail around exact original hull (original extent includes .08m).
 inner=ring(-.19,0.012);outer=ring(-.19,-.047);upper=ring(-.12,-.047);inup=ring(-.12,.012)
 for k in range(8):
  j=(k+1)%8;rad=np.array([(outer[k,0]+outer[j,0])/2,0,(outer[k,2]+outer[j,2])/2])
  M.quad('timber_aged',outer[k],outer[j],upper[j],upper[k],rad);M.quad('timber_aged',inup[k],inup[j],inner[j],inner[k],-rad);M.quad('timber_worn',upper[k],upper[j],inup[j],inup[k],[0,1,0]);M.quad('timber_dark',inner[k],inner[j],outer[j],outer[k],[0,-1,0])
 # Same original open flat deck footprint and exact top, narrow segmented wood boards.
 z0=-h+.5;z1=h-.5;n=max(1,round((z1-z0)/.23));d=(z1-z0)/n
 for i in range(n):
  a=z0+d*i;b=z0+d*(i+1);M.box(['timber_aged','timber_worn','deck_weathered'][(i*7+i//3+seed)%3],[-w+.06,-.045,a+.003],[w-.06,0,b-.003])
 for e in [-1,1]:
  a,b=(h-.5,h-.02) if e>0 else(-h+.02,-h+.5);M.box(mat,[-w+.42,-.06,a+.002],[w-.42,.01,b-.002])
 for u in [-1,1]:
  for v in [-1,1]:
   a=u*(w-.2);b=v*(h-.62);M.box('timber_dark',[a-.067,-.098,b-.067],[a+.067,.331,b+.067])
   # Small metal cap below existing post height, no additional traversal obstacle.
   M.box('old_brass',[a-.066,.332,b-.066],[a+.066,.34,b+.066])
 return M
def fleet():
 M=TMesh()
 # Original fixed large flat boats as one shared hull family in a generic relational fleet assembly.
 for i,(x,z,w,h,a,mat) in enumerate([(14.35,17.3,1.35,3.4,0,'lacquer_jade'),(1.8,5.1,1.3,3.6,0,'lacquer_red'),(16.25,23.45,1.35,2.95,math.pi/2,'lacquer_indigo'),(18.2,5.25,1.3,4.15,0,'lacquer_tarry'),(14.35,11.4,1.25,1.5,0,'lacquer_ochre')]):
  hull(M,x,z,w,h,a,mat,i)
 return M
rows=[]
for name,fn in [('extensive-aged-stone-and-algae-market-quay-edges',bank),('stepped-mineral-hump-crossing-with-aged-timber-crown',bridge),('five-fixed-broad-timber-market-barges-stationary-fleet',fleet)]:rows.append(fn().export(name))
(Path(__file__).resolve().parent/'generic-model-manifest.json').write_text(json.dumps(rows,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
