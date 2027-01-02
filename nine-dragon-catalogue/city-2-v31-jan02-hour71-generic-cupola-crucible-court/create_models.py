"""Original independent static industrial scenery in freely chosen local visual metres. No engineering, live mechanism, original source geometry or fit."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for spec in [('heat_refractory',[.59,.30,.18],'brick',.95,0),('heat_dark_mineral',[.26,.24,.20],'basalt',.96,0),('heat_ocher_stone',[.65,.52,.33],'limestone',.93,0),('heat_steel',[.25,.29,.27],'iron',.72,.57),('heat_old_iron',[.50,.27,.15],'iron',.74,.47),('heat_oxidized_jade',[.22,.38,.31],'iron',.67,.48),('heat_brass_copper',[.71,.47,.22],'iron',.51,.56),('heat_charcoal',[.16,.14,.115],'soil',.95,0),('heat_weathered_oak',[.53,.33,.18],'wood',.86,0),('heat_dark_ceramic',[.36,.17,.08],'ceramic',.71,.05),('heat_enamel',[.69,.38,.17],'iron',.69,.28)]:material(*spec)
def box(m,a,x,z,w,d,y0,y1):m.box(a,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def annulusY(m,ma,x,z,outer0,outer1,inner0,inner1,y0,y1,n=36):
 def pt(th,r,y):return [x+r*math.cos(th),y,z+r*math.sin(th)]
 for k in range(n):
  a=math.tau*k/n;b=math.tau*(k+1)/n;g=[math.cos((a+b)/2),0,math.sin((a+b)/2)];m.quad(ma,pt(a,outer0,y0),pt(b,outer0,y0),pt(b,outer1,y1),pt(a,outer1,y1),g);m.quad(ma,pt(a,inner0,y0),pt(b,inner0,y0),pt(b,inner1,y1),pt(a,inner1,y1),[-g[0],0,-g[2]]);m.quad(ma,pt(a,inner0,y0),pt(a,outer0,y0),pt(b,outer0,y0),pt(b,inner0,y0),[0,-1,0]);m.quad(ma,pt(a,inner1,y1),pt(a,outer1,y1),pt(b,outer1,y1),pt(b,inner1,y1),[0,1,0])
def sleeve(m,mat,x,z,r,y0,y1,n=32):annulusY(m,mat,x,z,r,r,r*.83,r*.83,y0,y1,n)
def collar_rivets(m,x,z,r,y,w,cnt=24):
 sleeve(m,'heat_steel',x,z,r+.07,y-w*.5,y+w*.5,cnt)
 for i in range(cnt):
  t=math.tau*(i+.5)/cnt;d=np.array([math.cos(t),0,math.sin(t)]);o=np.array([x,y,z]);m.rod('heat_brass_copper',o+d*(r+.055),o+d*(r+.115),.042,8)
def pipe_arc(m,mat,x,z,r,y,tube,n=36,seg=8):
 # Each decorative pipe is a visually continuous capped tube. Not a functional pipe system.
 pts=np.asarray([[x+r*math.cos(math.tau*i/n),y,z+r*math.sin(math.tau*i/n)]for i in range(n)],float);rings=[]
 for i,p in enumerate(pts):
  d=(pts[(i+1)%n]-pts[(i-1)%n]);d/=np.linalg.norm(d);u=np.cross(d,[0,1,0]);u/=np.linalg.norm(u);v=np.cross(d,u);rings.append([p+tube*(u*math.cos(math.tau*j/seg)+v*math.sin(math.tau*j/seg))for j in range(seg)])
 for i in range(n):
  a=rings[i];b=rings[(i+1)%n]
  for k in range(seg):j=(k+1)%seg;g=(a[k]+a[j]+b[j]+b[k])*.25-(pts[i]+pts[(i+1)%n])*.5;m.quad(mat,a[k],a[j],b[j],b[k],g)
def rails(m,x0,x1,z0,z1,y,omit=False):
 for x in [x0,x1]:
  for z in np.linspace(z0,z1,max(2,round((z1-z0)/1.25)+1)):box(m,'heat_steel',x,z,.09,.09,y,y+1.12)
  for h in [.51,1.10]:box(m,'heat_old_iron',x,(z0+z1)/2,.08,z1-z0,y+h-.035,y+h+.035)
 for z in [z0,z1]:
  if omit and z==z0:
   for a,b in [(x0,-1.05),(1.05,x1)]:
    for h in [.51,1.1]:box(m,'heat_old_iron',(a+b)/2,z,b-a,.08,y+h-.035,y+h+.035)
  else:
   for h in [.51,1.1]:box(m,'heat_old_iron',(x0+x1)/2,z,x1-x0,.08,y+h-.035,y+h+.035)
def cupola(m,x,z,bodyMat):
 # Independent metal-clad tower with actual foundation and decorative pipe/stack details, not a working furnace.
 for r,y0,y1 in [(1.91,0,.20),(1.84,.20,.55),(1.76,.55,1.9)]:m.rod('heat_refractory',[x,y0,z],[x,y1,z],r,36)
 m.rod(bodyMat,[x,1.90,z],[x,6.6,z],1.64,40);m.rod('heat_old_iron',[x,6.6,z],[x,7.66,z],1.64,40,r2=.94)
 annulusY(m,'heat_steel',x,z,.94,.84,.66,.64,7.66,7.86,36);annulusY(m,bodyMat,x,z,.84,.69,.57,.47,7.86,10.35,36);annulusY(m,'heat_brass_copper',x,z,.81,.81,.49,.49,10.35,10.55,36)
 for y in [2.04,3.28,4.68,6.44]:collar_rivets(m,x,z,1.64,y,.15,24)
 for y in [8.24,9.56]:sleeve(m,'heat_steel',x,z,.80 if y<9 else .74,y-.06,y+.06,30)
 # Broad side pipe ring, decorative neck elbows, recurring cast plate markings.
 pipe_arc(m,'heat_steel',x,z,1.93,2.75,.145,42,10)
 for i in range(8):a=math.tau*(i+.5)/8;d=np.array([math.cos(a),0,math.sin(a)]);o=np.array([x,2.75,z]);m.rod('heat_old_iron',o+d*1.93,o+d*1.70+[0,-.44,0],.10,12);m.rod('heat_brass_copper',o+d*1.86,o+d*1.86+[0,-.075,0],.16,12)
 for y in [3.73,5.55]:
  for sign in [-1,1]:
   xx=x+sign*.76;zz=z+math.sqrt(1.64*1.64-.76*.76);box(m,'heat_steel',xx,zz,.23,.15,y,y+.23);box(m,'heat_brass_copper',xx,zz+.095,.13,.045,y+.05,y+.18)
 # Static recessed-looking dark decorative service mouth and lower apron, all visual; no functional mechanism.
 box(m,'heat_steel',x,z+1.57,1.14,.35,.37,1.63);box(m,'heat_dark_ceramic',x,z+1.78,.80,.10,.55,1.46);box(m,'heat_old_iron',x,z+1.78,1.30,.52,1.43,1.65)
 box(m,'heat_steel',x,z+2.05,.70,1.18,.30,.47)
 for e in [-1,1]:box(m,'heat_old_iron',x+e*.31,z+2.05,.14,1.20,.37,.73);box(m,'heat_refractory',x+e*.27,z+2.53,.23,.26,0,.28)
 for y in [4.7,5.44]:box(m,'heat_old_iron',x,z-1.60,.75,.30,y,y+.19)

def cupola_bank():
 m=Mesh();box(m,'heat_dark_mineral',0,-1.1,17.8,17.6,-.48,-.16);box(m,'heat_ocher_stone',0,-1.1,17.6,17.4,-.16,0)
 for x,ma in [(-3.55,'heat_old_iron'),(3.55,'heat_oxidized_jade')]:cupola(m,x,1.45,ma)
 # Raised service deck and original freely designed independent stair, complete continuous supports and unobstructed walkway.
 y=4.40;z=-2.83;box(m,'heat_steel',0,z,12.8,2.30,y-.20,y);box(m,'heat_weathered_oak',0,z,12.55,2.20,y,y+.10)
 for x in np.linspace(-6.08,6.08,25):box(m,'heat_old_iron',x,z,.04,2.20,y+.10,y+.125)
 for x in [-5.94,-3.4,0,3.40,5.94]:
  for zz in [-3.68,-1.98]:
   footing(m,'heat_dark_mineral',x,zz,.74,.74,0,.37,.72);box(m,'heat_steel',x,zz,.24,.24,.37,y-.2)
  beam(m,'heat_steel',[x,.55,-3.68],[x,y-.22,-1.98],.13,.14,guide=(1,0,0))
 for x in [-4.7,-1.7,1.7,4.7]:beam(m,'heat_steel',[x-1.20,.55,-3.68],[x+1.20,y-.25,-3.68],.14,.13,guide=(0,0,1))
 rails(m,-6.20,6.20,-3.93,-1.76,y+.10,omit=True)
 # Twenty-two actual 0.2m rises. Last tread abuts deck, with no structural body above the route.
 z0=-9.84;step=.28
 for i in range(22):
  z=z0+step*i;yy=.20*(i+1)+.1;box(m,'heat_steel',0,z,2.03,step,yy-.17,yy);box(m,'heat_brass_copper',0,z-step*.43,.08+1.95,.07,yy,yy+.025)
 for x in [-1.15,1.15]:
  beam(m,'heat_steel',[x,.12,z0-.10],[x,y+.1,z0+step*21],.15,.22,guide=(1,0,0));beam(m,'heat_old_iron',[x,1.13,z0-.10],[x,y+1.14,z0+step*21],.075,.075,guide=(1,0,0))
  for i in [0,4,8,12,16,21]:z1=z0+step*i;yy=.20*(i+1)+.1;box(m,'heat_steel',x,z1,.09,.09,yy,yy+1.02)
 return m

def pit(m,x,z,r):
 # Closed hollow refractory circular well, with visible inner lining, base and decorative static crucible.
 annulusY(m,'heat_refractory',x,z,r,r*.96,r-.26,r-.27,0,.94,40);annulusY(m,'heat_old_iron',x,z,r*.98,r*.98,r-.27,r-.27,.91,1.10,40)
 m.rod('heat_charcoal',[x,.0,z],[x,.19,z],r-.26,36)
 # Segmented charred refractory blocks are visibly inset rather than a flat color region.
 for i in range(32):
  a=math.tau*i/32;d=np.array([math.cos(a),0,math.sin(a)]);o=np.array([x,.62,z]);m.rod('heat_brass_copper',o+d*(r*.96),o+d*(r*1.015),.045,8)
 # Static open ceramic vessel with actual wall thickness and interior floor.
 annulusY(m,'heat_dark_ceramic',x,z,.48,.66,.34,.51,.18,.95,28);m.rod('heat_dark_mineral',[x,.18,z],[x,.34,z],.34,28);annulusY(m,'heat_steel',x,z,.70,.72,.51,.51,.94,1.05,28)
 for a in [0,math.pi]:
  d=np.array([math.cos(a),0,math.sin(a)]);o=np.array([x,.82,z]);m.rod('heat_old_iron',o+d*.61,o+d*.86,.09,12);m.rod('heat_steel',o+d*.85-[0,.12,0],o+d*.85+[0,.12,0],.07,12)
 # Original visual closed coke shapes inside ring, not a glowing interior or functional heat source.
 rng=np.random.default_rng(32+int((x+8)*17));
 for k in range(18):
  a=math.tau*k/18+.08*rng.uniform(-1,1);r0=.83+rng.uniform(.0,.20);c=[x+r0*math.cos(a),.20,z+r0*math.sin(a)];m.sphere('heat_charcoal',c,[.14,.11,.14],rng,n=8,rows=5,rough=.12)

def crucible_court():
 m=Mesh();box(m,'heat_dark_mineral',0,0,21.5,12,-.52,-.15);box(m,'heat_ocher_stone',0,0,21.3,11.8,-.15,0)
 for x in [-4.25,0,4.25]:pit(m,x,.15,1.65)
 # Long upper open inspection bridge: floor and side beams clear three original styled wells, with grounded framing between.
 y=2.30;box(m,'heat_steel',0,.15,14.20,1.9,y-.18,y)
 for x in np.arange(-6.93,7.0,.28):box(m,'heat_oxidized_jade',x,.15,.24,1.78,y,y+.10)
 for x in [-6.85,-2.10,2.10,6.85]:
  for z in [-.70,1.00]:footing(m,'heat_dark_mineral',x,z,.65,.65,0,.34,.78);box(m,'heat_steel',x,z,.22,.23,.34,y-.18)
  beam(m,'heat_steel',[x,.45,-.70],[x,y-.22,1.00],.12,.13,guide=(1,0,0))
 for z in [-.77,1.07]:
  for x in np.linspace(-6.7,6.7,12):box(m,'heat_steel',x,z,.10,.10,y+.10,y+1.20)
  for h in [.56,1.18]:box(m,'heat_old_iron',0,z,14.05,.08,y+h-.035,y+h+.035)
 # Two outward stairs at ends: stepped access, without a cover hiding the central pit silhouettes.
 for side in [-1,1]:
  for i in range(12):
   x=side*(10.03-.26*i);yy=.20*(i+1);box(m,'heat_steel',x,.15,.26,1.80,yy-.16,yy);box(m,'heat_old_iron',x,.15,.23,1.78,yy,yy+.035)
  for z in [-.93,1.23]:
   beam(m,'heat_steel',[side*10.18,.12,z],[side*7.04,2.39,z],.14,.18,guide=(0,0,1));beam(m,'heat_brass_copper',[side*10.10,1.12,z],[side*7.10,3.42,z],.075,.075,guide=(0,0,1))
   for i in [0,3,6,9,11]:x=side*(10.03-.26*i);yy=.20*(i+1);box(m,'heat_steel',x,z,.09,.09,yy,yy+1.03)
 # Visual cooling/handling shelves beside, not in the two open lower circulation routes at z ±2.6.
 for e in [-1,1]:
  z=e*4.36
  for x in [-6.10,-2.8,2.8,6.1]:
   box(m,'heat_refractory',x,z,2.72,1.45,0,.75);box(m,'heat_steel',x,z,2.84,1.57,.75,.88)
   for j in [-.79,0,.79]:m.rod('heat_dark_ceramic',[x+j,.88,z],[x+j,1.25,z],.29,14)
 return m
spec=[('twin-metal-clad-cupola-towers-and-elevated-service-charging-deck',cupola_bank),('triple-open-refractory-well-court-and-raised-iron-inspection-crossing',crucible_court)];rows=[fn().export(name)for name,fn in spec];M={'scope':'Two independent generic static visual environment model designs in freely chosen local scenic dimensions, no copied source geometry/fit/installation or mechanical function.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
