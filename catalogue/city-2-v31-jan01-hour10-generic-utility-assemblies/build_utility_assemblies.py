"""Five closed, source-neutral metre-scale urban infrastructure assets. No source runtime dependency; local axes Y up. Original modelling and PBR textures."""
from pathlib import Path
import math,json,random
from utility_mesh import Mesh,mat,np
from hashlib import sha256
OUT=Path(__file__).parent/'models';OUT.mkdir(exist_ok=True)
# restrained aged mineral, iron and timber, no baked lighting.
for args in [('granite_body',[.44,.43,.37],'stone',.92,0),('stone_course',[.55,.50,.43],'stone',.94,0),('stone_dark',[.36,.36,.30],'damp-stone',.98,0),('bone_stone',[.63,.58,.49],'stone',.92,0),('lime_joint',[.32,.30,.25],'stone',.98,0),('green_cast',[.25,.34,.27],'cast-metal',.71,.35),('aged_iron',[.26,.21,.17],'cast-metal',.76,.45),('tread_steel',[.46,.38,.29],'cast-metal',.76,.35),('mineral_paver',[.58,.53,.45],'stone',.91,0),('timber_dark',[.30,.19,.11],'wood',.89,0),('timber_light',[.51,.35,.19],'wood',.91,0),('timber_mid',[.40,.26,.14],'wood',.88,0),('bronze_bell',[.56,.34,.12],'cast-metal',.62,.58),('salmon_brick',[.48,.26,.20],'brick',.94,0),('ochre_brick',[.53,.31,.22],'brick',.93,0),('brown_brick',[.40,.23,.17],'brick',.96,0)]:mat(*args)
class Civil(Mesh):
 def plain(self,m,lo,hi):
  x,y,z=lo; X,Y,Z=hi; assert X>x and Y>y and Z>z
  self.quad(m,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,-1]);self.quad(m,[X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z],[0,0,1]);self.quad(m,[x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z],[-1,0,0]);self.quad(m,[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[1,0,0]);self.quad(m,[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,1,0]);self.quad(m,[x,y,Z],[X,y,Z],[X,y,z],[x,y,z],[0,-1,0])
 def steel(self,m,a,b,r):
  # closed small-scale rectangular bar, inside original circumscribed envelope.
  self.rod(m,a,b,r,4)
 def module(self,m,lo,hi,bevel=.012):
  self.box(m,lo,hi,bevel)

def lake():
 m=Civil();step=.28;gap=1.6;wid=1.9;rise=(4.12-.35)/22
 slabs=[(0,gap,4.12,-.02)]+[(gap+i*step,gap+(i+1)*step,4.12-rise*(i+1),.3)for i in range(21)]+[(7.48,9.88,.35,.3)]
 for i,(a,b,y,z) in enumerate(slabs):
  # Continuous original support volume, bevelled exact original cap. Exposed face is separate weathered masonry articulated within the volume.
  m.plain('granite_body',(a-.01,-.8,z),(b+.01,y-.095,wid-.012))
  m.module('stone_course',(a-.01,y-.095,z),(b+.01,y,wid),.014)
  n=max(1,math.ceil((y+.8-.11)/.78))
  for j in range(n):
   Y=-.8+(y+.8-.095)*j/n;T=-.8+(y+.8-.095)*(j+1)/n
   m.plain('stone_dark' if j==0 else ['stone_course','granite_body','bone_stone'][(i+j)%3],(a-.009,Y+.006,wid-.016),(b+.009,T-.006,wid))
 for u in [-.2,gap+.2]:
  m.plain('granite_body',(u-.24,3.52,-.12),(u+.24,5.28,.46))
  for j in range(4):
   y0=3.52+j*.44;m.module('stone_course',(u-.24,y0+.006,-.12),(u+.24,min(5.28,y0+.434),.46),.012)
  m.module('bone_stone',(u-.24,5.28,-.12),(u+.24,5.36,.46),.013)
 return m,dict(walkingTopCount=23,retainedOriginalLampAndMooringRing=True,originalMirrorPair=True)

def gorge():
 m=Civil();laid=[(0,5,0,4.2,0),(3.15,5,-1.02,.02,0),(1.2,5,-7.8,-5.8,2.67)]
 for i,(x,X,z,Z,y) in enumerate(laid):
  m.plain('aged_iron',(x,y-.16,z),(X,y-.05,Z));m.module('mineral_paver' if i==0 else 'tread_steel',(x,y-.05,z),(X,y+.012,Z),.008)
  # underside sections already inside exact original deck volume, not route obstacles
  for ix in range(max(1,math.ceil((X-x)/.65))):
   a=x+(X-x)*ix/math.ceil((X-x)/.65);b=x+(X-x)*(ix+1)/math.ceil((X-x)/.65)
   m.plain('green_cast',(a+.003,y-.16,z),(b-.003,y-.135,Z))
 for i in range(16):
  z=-5.8+i*.3;Z=z+.33;y=2.67-(i+1)*2.67/17
  m.plain('aged_iron',(3.15,y-.05,z),(5,y-.023,Z));m.module('tread_steel',(3.15,y-.023,z),(5,y+.008,Z),.004)
 y0=2.67-2.67/17;y1=2.67-16*2.67/17
 for x in [3.19,4.96]:m.steel('green_cast',(x,y0-.16,-5.8),(x,y1-.16,-1),.07)
 for z,x,y,back in [(3.7,4.9,0,-.7),(2.1,4.9,0,-.7),(.3,4.9,0,-.7),(-7.6,4.9,2.67,1.2),(-6.,4.9,2.67,1.2),(-3.1,4.9,1.2,1.5)]:
  m.steel('green_cast',(x,y-.2,z),(back,y-.2,z),.06);m.steel('aged_iron',(x-.2,y-.24,z),(back,y-2.4,z),.05)
 return m,dict(walkingTopCount=19,originalRailAndLampsRetained=True)

def hatch():
 m=Civil();slabs=[(-2.45,-.9,-1.775,3.475),(.9,1.65,-1.775,3.475),(-.9,.9,1.525,3.475),(-.9,.9,-1.775,-1.525)]
 for x,X,z,Z in slabs:
  # closed 6mm surface only on exact original plane. No replacement collision.
  m.plain('lime_joint',(x,.007,z),(X,.010,Z));nx=max(1,math.ceil((X-x)/.62));nz=max(1,math.ceil((Z-z)/.61))
  for i in range(nx):
   for j in range(nz):
    a=x+(X-x)*i/nx;b=x+(X-x)*(i+1)/nx;c=z+(Z-z)*j/nz;d=z+(Z-z)*(j+1)/nz
    m.plain(['mineral_paver','stone_course','granite_body'][(i+2*j)%3],(a+.006,.010,c+.006),(b-.006,.013,d-.006))
    m.plain('lime_joint',(a+.006,.010,c),(b-.006,.013,c+.006));m.plain('lime_joint',(a+.006,.010,d-.006),(b-.006,.013,d))
   m.plain('lime_joint',(a,.010,z),(a+.006,.013,Z));m.plain('lime_joint',(b-.006,.010,z),(b,.013,Z))
 for e in [-1,1]:
  x=e*.9;m.module('aged_iron',(x-.07,-.3,-1.525),(x+.07,.035,1.525),.008)
 for z,bottom in [(-1.525,-.07),(1.525,-.3)]:m.module('aged_iron',(-.9,bottom,z-.07),(.9,.035,z+.07),.008)
 for e in [-1,1]:
  x=e*1.06;m.module('green_cast',(x-.03,.04,-1.225),(x+.03,.94,1.175),.008)
  j=0;z=-1.025
  while z<1.125:
   m.module('aged_iron',(x-.05,.08,z-.02),(x+.05,.90,z+.02),.006);z+=.24;j+=1
 def rail(a,b):
  ax,az=a;bx,bz=b;n=max(1,round(math.hypot(bx-ax,bz-az)/.95))
  for y,r in [(1,.026),(.5,.016)]:m.rod('green_cast',(ax,y,az),(bx,y,bz),r,8)
  for i in range(n+1):
   t=i/n;x=ax+(bx-ax)*t;z=az+(bz-az)*t;m.rod('aged_iron',(x,0,z),(x,1,z),.022,8)
 rail((-.96,1.325),(-.96,-1.525));rail((-.96,-1.565),(.96,-1.565));rail((.96,-1.525),(.96,1.325))
 return m,dict(originalOpening=[1.8,3.05],minimumProtectedInnerClear=[1.66,2.91],originalLampRetained=True)

def stage():
 m=Civil();r=random.Random(85);x=0;i=0
 while x<5.75:
  m.module(['timber_light','timber_mid','timber_dark'][r.choices([0,1,2],[3,5,1])[0]],(x+.01,-.07,0),(x+.29,0,3.2),.007);x+=.3;i+=1
 for z in [.15,3.05]:
  m.module('timber_dark',(0,-.28,z-.1),(6.2,-.07,z+.1),.016)
  for x in [.2,2.9]:
   h=2.6 if x<1 else .5;m.rod('timber_mid',(x,-4.23,z),(x,h,z),.11,10)
   # plate remains inside original original post radius
   for y in [-.28,h-.09]:m.lathe('aged_iron',x,z,[(y,.107),(y+.045,.109)],10)
 # original rail retained exactly in source, not part of selected replacement
 m.module('timber_dark',(.1,2.5,0),(.3,2.64,3.2),.014)
 m.rod('aged_iron',(.2,2.5,1.6),(.2,2.2,1.6),.015,8)
 m.lathe('bronze_bell',.2,1.6,[(1.98,.13),(2.005,.13),(2.035,.116),(2.075,.098),(2.14,.083),(2.175,.061),(2.2,.045)],18)
 return m,dict(deckPlanks=i,sourceRailLanternsRetained=True)

def wall():
 m=Civil();long=34.14798676349749;mid=15.5;G=2.3;r=random.Random(44)
 for x,X in [(0,mid-G),(mid+G,long)]:
  m.module('stone_dark',(x,-.2,-.21),(X,.42,.21),.014)
  m.plain('lime_joint',(x,.42,-.147),(X,3.36,.147))
  # Long horizontal masonry courses; dark mortar and slight coherent alternating ochre/umber tones. Mortared brick imperceptibly set back relative to original max volume.
  for j in range(6):
   y=.42+(3.36-.42)*j/6;Y=.42+(3.36-.42)*(j+1)/6
   # Coherent 0.6m running bond; clipped endpoints exact
   a=x-(.725 if j%2 else 0)
   while a<X:
    b=a+1.45;lo=max(a,x);hi=min(b,X)
    if hi-lo>.018:
     m.plain(r.choices(['salmon_brick','ochre_brick','brown_brick'],[5,4,3])[0],(lo+.004,y+.007,-.16),(hi-.004,Y-.007,.16))
    a=b
  m.module('bone_stone',(x,3.36,-.23),(X,3.5,.23),.02)
  n=max(1,round((X-x)/3.8))
  for i in range(n+1):
   a=min(X-.24,max(x+.24,x+(X-x)*i/n));m.plain('brown_brick',(a-.24,0,-.265),(a+.24,3.62,.265))
   for j in range(9):
    y=3.62*j/9;Y=3.62*(j+1)/9;m.plain(['salmon_brick','ochre_brick'][(i+j)%2],(a-.24,y+.007,-.28),(a+.24,Y-.007,.28))
   m.module('bone_stone',(a-.3,3.62,-.34),(a+.3,3.76,.34),.023);m.rod('aged_iron',(a,3.76,0),(a,4.32,0),.016,6)
  for y in [3.92,4.10,4.28]:m.rod('aged_iron',(x+.24,y,0),(X-.24,y,0),.007,4)
 # shut two solid original iron leaves; no extra portals. Ribbed guard plate and riveted reinforcement.
 for e in [-1,1]:
  origin=mid+e*G
  def bx(matl,x,X,y,Y,z,Z):
   A,B=sorted([origin+(-e)*x,origin+(-e)*X]);m.plain(matl,(A,y,z),(B,Y,Z))
  bx('green_cast',.03,G-.03,.1,3.1,-.035,.035)
  for y in [.12,1.55,2.98]:
   for z in [-.06,.06]:bx('aged_iron',.03,G-.03,y,y+.12,z-.02,z+.02)
  for a in [.03,G-.15]:
   for z in [-.06,.06]:bx('aged_iron',a,a+.12,.12,3.1,z-.02,z+.02)
  for i in range(1,12):a=i*G/12;bx('aged_iron',a-.01,a+.01,.24,2.98,-.045,.045)
  for i in range(9):a=origin+(-e)*(.16+i*.25);m.rod('aged_iron',(a,3.1,0),(a,3.42,0),.012,6)
 return m,dict(closedGateLeaves=2,gateSpan=4.6,originalChainLampRetained=True)

builders=[('lake-stone-escape-stair',lake),('cantilevered-access-terrace',gorge),('open-drain-access-surround',hatch),('river-landing-bell-stage',stage),('masonry-utility-yard-enclosure',wall)]
if __name__=='__main__':
 records=[]
 for name,fn in builders:
  mesh,guards=fn();r=mesh.export(OUT/(name+'.glb'),name);r.update(contactSummary=guards);records.append(r);print(r,flush=True)
 (OUT.parent/'manifest.json').write_text(json.dumps(dict(scope='Five complete independent local-metre original generic infrastructure designs. Standard static PBR GLB. Not installed gameplay; source fit private, not embedded.',models=records,triangleTotal=sum(x['triangles']for x in records),byteTotal=sum(x['bytes']for x in records)),indent=2)+'\n')
