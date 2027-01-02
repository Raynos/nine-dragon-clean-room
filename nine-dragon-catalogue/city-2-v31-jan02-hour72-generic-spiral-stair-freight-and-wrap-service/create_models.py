"""Three independent large static transit and building-service assemblies. Authored local metres, no source geometry or installation."""
from pathlib import Path
import math,json,numpy as np
import geometry_material_base as g
D=Path(__file__).resolve().parent
Mesh=g.Mesh; beam=g.beam
for mat,c,k,r,m in [
('oxide_red',[.57,.24,.14],'iron',.81,.30),('dark_jade',[.23,.40,.33],'iron',.76,.40),('worn_jade',[.38,.52,.40],'iron',.83,.30),('worn_bronze',[.64,.47,.23],'iron',.66,.45),('tread_steel',[.47,.48,.41],'iron',.79,.30),('tread_plate',[.48,.49,.43],'tread_plate',.79,.30),('walk_grating',[.42,.45,.40],'walk_grating',.78,.32),('rail_cast',[.54,.45,.33],'shaft_mineral',.94,0),('rail_mortar',[.36,.31,.25],'rainwall',.95,0),('rail_brick',[.47,.25,.16],'brick',.92,0),('rail_clay',[.62,.39,.23],'brick',.92,0),('rail_roof_red',[.47,.25,.16],'corrugated',.83,.20),('rail_roof_green',[.32,.43,.36],'corrugated',.83,.20),('rail_roof_patched',[.39,.38,.31],'corrugated',.87,.22),('rail_sleepers',[.38,.27,.17],'wood',.94,0),('rail_yellow',[.62,.43,.17],'iron',.87,.18),('rail_gap',[.16,.20,.18],'iron',.84,.15),('rail_gravel',[.44,.40,.30],'basalt',.92,0),('rail_deck',[.57,.52,.41],'limestone',.94,0),('hall_wall_cream',[.65,.56,.41],'rainwall',.95,0),('hall_wall_gray',[.47,.45,.34],'shaft_mineral',.94,0),('hall_wall_damp',[.35,.39,.31],'wet',.94,0),('fan_hood_green',[.34,.48,.37],'corrugated',.76,.20),('fan_hood_blue',[.33,.41,.44],'corrugated',.80,.22),('fan_frame',[.53,.43,.30],'iron',.79,.35),('fan_grate',[.25,.32,.29],'iron',.77,.25)]:g.material(mat,c,k,r,m)

_material_base=g.build_material
def material(name,base,kind,rough=.88,metal=0.):
 if kind not in {'tread_plate','walk_grating'}:return _material_base(name,base,kind,rough,metal)
 N=g.N;u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
 seed=sum((i+5)*ord(c) for i,c in enumerate(name));b=g.periodic_noise(5,7,seed);f=g.periodic_noise(34,39,seed+1);fine=g.periodic_noise(62,65,seed+2)
 if kind=='tread_plate':
  # Oval alternating pressed anti-slip lozenges, smooth wide steel and rust flecks around the embosses.
  X=u*14;Y=v*14;row=np.floor(Y);a=(X+.5*(row%2))%1-.5;c=Y%1-.5
  along=np.where(row%2==0,(a+c)*.707,(a-c)*.707);cross=np.where(row%2==0,(a-c)*.707,(a+c)*.707)
  raised=g.smooth(np.clip(1-(np.abs(along)/.39)**2-(np.abs(cross)/.105)**2,0,1))
  h=.030*raised+.014*(f-.5)+.012*(b-.5);pigment=.91+.16*(b-.5)+.11*(f-.5)+.04*(fine-.5)+.15*raised;ao=.94-.07*raised+.04*(b-.5)
 else:
  # Real pressed surface relief appearance only. Closed structural mesh beneath it.
  X=(u*12)%1;Y=(v*20)%1;dx=np.minimum(X,1-X);dy=np.minimum(Y,1-Y)
  web=np.maximum(1-g.smooth(np.clip((dx-.11)/.13,0,1)),1-g.smooth(np.clip((dy-.055)/.12,0,1)))
  h=.038*web+.009*(f-.5)+.012*(b-.5);pigment=.71+.23*web+.12*(b-.5)+.10*(f-.5);ao=.83+.11*web+.05*(b-.5)
 rgb=np.asarray(base)[None,None,:]*pigment[...,None];rgb=g.seam_regularize(rgb);h=g.seam_regularize(h);dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5
 normal=g.seam_regularize(np.stack([-dx*8,-dy*8,np.ones_like(h)],axis=-1));normal/=np.linalg.norm(normal,axis=-1,keepdims=True);normal=normal*.5+.5;orm=g.seam_regularize(np.stack([ao,np.clip(rough+.04*(f-.5),.12,.98),np.full_like(h,metal)],axis=-1))
 g.MAT[name]={'base':g.png(rgb),'normal':g.png(normal),'orm':g.png(orm)}
 def sm(a):return [float(np.abs(a[:,0]-a[:,-1]).mean()),float(np.abs(a[0]-a[-1]).mean())]
 g.QA[name]={'baseRepeatSeamMean':sm(rgb),'normalRepeatSeamMean':sm(normal),'ormRepeatSeamMean':sm(orm),'size':[N,N]}
g.build_material=material

def box(m,ma,x0,x1,y0,y1,z0,z1):
 if x1>x0 and y1>y0 and z1>z0:m.box(ma,[x0,y0,z0],[x1,y1,z1])
def sector(m,ma,r0,r1,y0,y1,a,b):
 g.ash_ring(m,ma,r0,r1,y0,y1,max(1,math.ceil(abs(b-a)/.13)),(0,0),a,b)
def p(r,a,y):return [r*math.cos(a),y,r*math.sin(a)]
def ringpath(m,ma,r0,r1,y0,y1,a,b,n):
 for i in range(n):
  A=a+(b-a)*i/n;B=a+(b-a)*(i+1)/n
  sector(m,ma,r0,r1,y0,y1,A,B)
def spiral():
 m=Mesh();N=168;end=math.pi*3.50;ri=6.4;ro=9.15;rise=.185
 # Open full climb, separated stair treads with broad red twin helical girders and reinforced edge attachments.
 for i in range(N):
  a=i*end/N;b=(i+1)*end/N;y=(i+1)*rise
  sector(m,'tread_plate',ri,ro,y-.105,y,a+.010,b+.0006)
  # Physically separate edge strip, same top height with shared seam, no coplanar top overlays.
  sector(m,'worn_bronze',ri,ro,y-.105,y,a,a+.010)
  if i%3==0:
   for r in [ri-.10,ro+.10]:
    A=p(r,a,y-.24);B=p(r,min(end,(i+3)*end/N),min(N,i+4)*rise-.24);beam(m,'oxide_red',A,B,.15,.25)
   for r in [ri-.02,ro+.02]:
    A=p(r,a,y+1.04);B=p(r,min(end,(i+3)*end/N),min(N,i+4)*rise+1.04);m.rod('worn_bronze',A,B,.045,6)
    A=p(r,a,y+.54);B=p(r,min(end,(i+3)*end/N),min(N,i+4)*rise+.54);m.rod('dark_jade',A,B,.028,5)
    m.rod('dark_jade',p(r,a,y-.12),p(r,a,y+1.04),.044,6)
 # Tall external support columns / paired attachment shoes, with no post in walk.
 for i in range(8):
  a=2*math.pi*i/8;R=ro+.48;x,_,z=p(R,a,0);box(m,'rail_cast',x-.37,x+.37,-.12,.27,z-.37,z+.37);box(m,'oxide_red',x-.14,x+.14,.27,N*rise+1.25,z-.14,z+.14)
  # Tie each post to the real outer stringer at every crossing of the helical path.
  for aa in [a,a+2*math.pi]:
   if 0<=aa<end:
    y=(int(aa/end*N)+1)*rise-.25
    beam(m,'dark_jade',p(R,a,y-.36),p(ro+.10,a,y),.16,.19)
    beam(m,'worn_jade',p(ro+.10,a,y),p(R,a,y),.16,.12)
    box(m,'worn_bronze',x-.21,x+.21,y-.09,y+.09,z-.21,z+.21)
  # Curved outside braces join the neighboring post, all intentionally out of the stair envelope.
  aa=a+math.pi/4
  for y in [4.0,14.0,24.0]:
   bb=np.linspace(a,aa,5)
   for j,(q,w) in enumerate(zip(bb[:-1],bb[1:])):
    beam(m,'dark_jade',p(R,q,y),p(R,w,y),.12,.15)
    beam(m,'dark_jade',p(R,q,y+2.0*j/4),p(R,w,y+2.0*(j+1)/4),.09,.12)
   for yy in [y,y+2]:
    box(m,'worn_bronze',x-.20,x+.20,yy-.07,yy+.07,z-.20,z+.20)
 # Lower entry and top terminal plate with extension; path open.
 sector(m,'tread_plate',ri,ro,-.20,0,-.27,0)
 sector(m,'tread_plate',ri,ro,N*rise-.18,N*rise,end,end+.34)
 for r in [ri-.04,ro+.04]:
  m.rod('worn_bronze',p(r,end,N*rise+1.04),p(r,end+.34,N*rise+1.04),.052,8)
  m.rod('dark_jade',p(r,end+.34,N*rise-.1),p(r,end+.34,N*rise+1.04),.045,8)
 return m

def freight():
 m=Mesh();W=25.;Z=11.0;centers=[-7.7,0,7.7];h=5.2;hole=1.72
 # Deep path deck with no invented rolling stock or functional signal.
 box(m,'rail_cast',-W/2,W/2,-1.12,-.10,-Z-6.8,Z+4.4);box(m,'rail_deck',-W/2,W/2,-.10,0,-Z-6.8,Z+4.4)
 for e in [-1,1]:
  x=e*W/2
  box(m,'rail_mortar',x-.35,x+.35,-1.4,-.9,-Z-6.8,Z+4.4)
  box(m,'rail_cast',x-e*2.8-.18,x-e*2.8+.18,-4.0,-3.65,-Z-6.8,Z+4.4)
  for z in np.arange(-Z-6,Z+4,3.1):
   z=float(z);box(m,'rail_cast',x-.18,x+.18,-1.62,-.93,z-.27,z+.27)
   beam(m,'dark_jade',[x,-.92,z],[x-e*2.8,-3.8,z],.15,.18)
 for i,c in enumerate(centers):
  box(m,'rail_gravel',c-1.65,c+1.65,0,.046,-Z-6.6,Z+4.25)
  for z in np.arange(-Z-6.4,Z+4.2,.82):
   z=float(z);box(m,'rail_sleepers',c-1.25,c+1.25,.046,.15,z-.12,z+.12)
  for e in [-1,1]:
   x=c+e*.76;box(m,'oxide_red',x-.077,x+.077,.15,.185,-Z-6.65,Z+4.3);box(m,'tread_steel',x-.042,x+.042,.185,.237,-Z-6.65,Z+4.3)
  for z in [-4.6,4.8]:
   for a,b in [(-1.45,-.90),(-.59,.59),(.90,1.45)]:
    box(m,'rail_sleepers',c+a,c+b,.16,.245,z-.78,z+.78)
 # Opposed portal sheds of unequal depths: reinforced iron jambs, actual opening to recessed belt curtains, no moving stock.
 for e,depth,roof in [(-1,6.6,'rail_roof_red'),(1,4.2,'rail_roof_green')]:
  def B(ma,x0,x1,y0,y1,z0,z1):
   z0,z1=e*(Z+z0),e*(Z+z1);box(m,ma,x0,x1,y0,y1,min(z0,z1),max(z0,z1))
  sections=[-W/2]+[v for c in centers for v in [c-hole,c+hole]]+[W/2]
  for a,b in zip(sections[::2],sections[1::2]):
   B('rail_brick',a,b,0,h,0,.38);B('rail_cast',a,b,.03,.45,-.08,.05)
   for x in np.arange(a+.26,b-.15,1.18):B('rail_clay',float(x)-.095,float(x)+.095,.42,h-.24,-.075,.02)
  for j,c in enumerate(centers):
   B('rail_brick',c-hole,c+hole,3.65,h,0,.38)
   for sign in [-1,1]:
    x=c+sign*(hole+.13);B('oxide_red',x-.13,x+.13,0,3.88,-.17,.10)
    for k in range(5):
     B('rail_yellow' if k%2==0 else 'rail_gap',x-.12,x+.12,.12+k*.26,.32+k*.26,-.19,-.171)
   B('oxide_red',c-hole-.22,c+hole+.22,3.65,3.88,-.15,.13)
   for k in range(11):
    q=c-hole+.027+(2*hole-.054)*k/11;qq=c-hole+.027+(2*hole-.054)*(k+1)/11
    B('rail_gap' if k%3 else 'rail_sleepers',q+.025,qq-.025,.6+.095*(k%3),3.63,.76+.055*(k%2),.84+.055*(k%2))
   B('rail_gap',c-hole,c+hole,.1,3.65,1.45,1.55)
  B('rail_cast',-W/2,W/2,h-.18,h+.04,-.12,.44)
  for x in [-W/2,W/2-.35]:B('rail_brick',x,x+.35,0,h,0,depth)
  B('rail_brick',-W/2,W/2,0,h,depth-.35,depth)
  # Exterior bearing cornices, drain bands and regular dark brace bays at both opaque sides.
  for yy in [.28,2.63,4.90]:
   B('rail_cast' if yy!=2.63 else 'rail_mortar',-W/2,W/2,yy,yy+.10,depth,depth+.10)
  for x in np.linspace(-W/2+.3,W/2-.3,10):
   x=float(x);B('rail_clay',x-.13,x+.13,.22,h-.14,depth,depth+.11)
   B('rail_cast',x-.22,x+.22,0,.36,depth-.02,depth+.17)
  for x in [-W/2,W/2-.015]:
   for q in np.arange(.40,depth-.1,1.20):
    B('rail_cast',x-.06,x+.06,.26,h-.20,float(q),float(q)+.115)
  # Livery stripe below the roof and actual recessed vent blocks over the solid portal lintel.
  B('rail_mortar',-W/2,W/2,4.74,4.92,-.13,.06)
  for c in centers:
   B('rail_gap',c-.95,c+.95,4.03,4.56,-.13,.015)
   B('rail_cast',c-1.04,c+1.04,3.96,4.04,-.16,.035)
   B('rail_cast',c-1.04,c+1.04,4.56,4.64,-.16,.035)
   for k in range(6):B('dark_jade',c-.9,c+.90,4.065+k*.082,4.095+k*.082,-.172,-.13)
  for k in range(26):
   x=-W/2+(W+.42)*k/26-.21;X=-W/2+(W+.42)*(k+1)/26-.21
   B(roof if k%7 else 'rail_roof_patched',x+.012,X-.012,h,h+.17,-.45,depth+.30)
   B('fan_frame',x-.016,x+.016,h+.17,h+.22,-.45,depth+.30)
   for q in np.linspace(x+.09,X-.09,4):
    B(roof,float(q)-.014,float(q)+.014,h+.17,h+.20,-.42,depth+.28)
  for c in [-6.1,6.1]:
   B('rail_roof_patched',c-.45,c+.45,h+.16,h+.49,depth*.39,depth*.60)
   B('fan_frame',c-.59,c+.59,h+.49,h+.58,depth*.36,depth*.63)
  B('dark_jade',-W/2-.25,W/2+.25,h-.02,h+.13,-.55,-.42)
  for x in np.linspace(-W/2+.6,W/2-.6,7):
   P=[float(x),-.10,e*(Z+depth-.2)];Q=[float(x),-3.8,e*(Z+.4)];beam(m,'dark_jade',P,Q,.19,.22)
 return m

def fan_walk():
 m=Mesh();R=22.;out=R+2.75;N=12;arc=math.pi*1.02;fans={3,8}
 # Curved industrial shell facing retained wall, open lower brackets and real detours around two static fan housings.
 for i in range(N):
  a=i*arc/N;b=(i+1)*arc/N;d=(b-a)/3
  sector(m,'hall_wall_gray',R-.72,R-.04,-4.8,3.65,a,b)
  for k in range(3):
   aa=a+d*k;bb=a+d*(k+1)
   sector(m,'hall_wall_cream' if (i+k)%4 else 'hall_wall_gray',R-.04,R+.055,-3.6,3.35,aa+.002,bb-.002)
  for y in [-4.25,-.32,3.35]:sector(m,'hall_wall_damp' if y<0 else 'fan_frame',R-.05,R+.19,y,y+.14,a,b)
  # Thick cast mullion strip and rust-streaked panel grid reinforce massive façade at long distance.
  for aa in [a+.010,b-.010]:
   sector(m,'hall_wall_gray',R-.01,R+.24,-4.58,3.55,aa-.009,aa+.009)
   sector(m,'fan_frame',R+.20,R+.29,-4.55,-4.22,aa-.014,aa+.014)
  for yy in [-2.63,1.18,2.87]:
   sector(m,'hall_wall_gray',R+.043,R+.115,yy,yy+.068,a+.015,b-.015)
  for aa in [a+d*.48,a+d*1.48,a+d*2.48]:
   sector(m,'hall_wall_damp',R+.06,R+.078,-4.12,-.42,aa-.010,aa+.010)
  if i not in fans: 
   sector(m,'walk_grating',R+.08,out,-.19,0,a,b)
   rail_r=out
  else:
   ma=(a+b)/2;A=ma-.064;B=ma+.064;rr=R+4.85
   sector(m,'walk_grating',R+.08,rr,-.19,0,a,A)
   sector(m,'walk_grating',R+.08,rr,-.19,0,B,b)
   sector(m,'walk_grating',R+3.06,rr,-.19,0,A,B)
   c=Mesh(); # tangential x, radial z; static housings with enclosed backs and visual louvre banks.
   box(c,'fan_hood_green' if i==3 else 'fan_hood_blue',-1.38,1.38,.05,2.75,0,2.66)
   box(c,'fan_frame',-1.54,1.54,2.72,2.93,-.06,2.85)
   # circular face flange with individual blades and cage rods behind, no dynamic motor.
   c.rod('fan_frame',[0,1.53,2.61],[0,1.53,2.84],1.04,24);c.rod('fan_grate',[0,1.53,2.84],[0,1.53,2.90],.86,24)
   for j in range(8):
    ang=2*math.pi*j/8;beam(c,'tread_steel',[0,1.53,2.92],[.73*math.cos(ang),1.53+.73*math.sin(ang),2.92],.105,.055,guide=(0,0,1))
   c.rod('fan_frame',[0,1.53,2.92],[0,1.53,3.03],.20,12)
   for yy in np.linspace(.91,2.15,7):
    w=math.sqrt(max(0,.82**2-(yy-1.53)**2));c.rod('fan_grate',[-w,float(yy),3.055],[w,float(yy),3.055],.018,6)
   for sign in [-1,1]:
    for yy in np.arange(.46,2.32,.22):
     box(c,'fan_grate',min(sign*1.385,sign*1.47),max(sign*1.385,sign*1.47),float(yy),float(yy)+.10,.22,2.35)
   g.orient_into(m,c,ma,R*math.cos(ma),R*math.sin(ma))
   rail_r=rr
   # Protected inside and expanded outside transition returns: no obstruction of the through-route.
   for side in [a,b]:
    for y in [.52,1.10]:m.rod('dark_jade',p(out-.04,side,y),p(rr-.04,side,y),.034,6)
    m.rod('fan_frame',p(out-.04,side,-.05),p(out-.04,side,1.10),.042,6)
   for side in [A,B]:
    for y in [.52,1.10]:m.rod('dark_jade',p(R+2.78,side,y),p(R+3.07,side,y),.035,6)
   for side0,side1 in zip(np.linspace(A,B,5)[:-1],np.linspace(A,B,5)[1:]):
    for y in [.52,1.10]:m.rod('dark_jade',p(R+3.12,side0,y),p(R+3.12,side1,y),.035,6)
    m.rod('fan_frame',p(R+3.12,side0,-.05),p(R+3.12,side0,1.10),.043,6)
  # walkway outer rail follows sector, drop edges guarded while detour remains open.
  ss=6
  for k in range(ss):
   aa=a+(b-a)*k/ss;bb=a+(b-a)*(k+1)/ss
   for y in [.52,1.10]:m.rod('dark_jade',p(rail_r-.04,aa,y),p(rail_r-.04,bb,y),.035,6)
   m.rod('fan_frame',p(rail_r-.04,aa,-.06),p(rail_r-.04,aa,1.10),.044,6)
  for aa in [a+.038,b-.038]:
   beam(m,'dark_jade',p(rail_r-.12,aa,-.12),p(R+.03,aa,-3.9 if i in fans else -2.5),.14,.19)
   beam(m,'fan_frame',p(rail_r-.12,aa,-.15),p(R+.03,aa,-.15),.11,.15)
  # Distinct narrow cross metal panels suggesting grating, solid visual floor below, no physical gaps in route.
  for k in range(1,6):
   aa=a+(b-a)*k/6
   if i not in fans:sector(m,'fan_frame',R+.14,out-.11,-.020,-.008,aa,aa+.0018)
 return m
spec=[('complete-open-twin-girder-helical-industrial-stair-with-column-bank',spiral),('opposed-three-track-freight-portal-sheds-and-raised-transfer-deck',freight),('curved-tower-foot-maintenance-walk-with-paired-fixed-fan-houses-and-real-detours',fan_walk)]
rows=[fun().export(name)for name,fun in spec]
out={'scope':'Three independent local static generic transit and maintenance assemblies; no source placement, collision, operational machinery, or installation.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(D/'manifest.json').write_text(json.dumps(out,indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
