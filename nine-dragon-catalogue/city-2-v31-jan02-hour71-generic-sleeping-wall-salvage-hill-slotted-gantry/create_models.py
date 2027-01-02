"""Three original static large architectural role models, independent local metres; no source geometry or placements."""
from pathlib import Path
import importlib.util, math, json, numpy as np
D=Path(__file__).resolve().parent
sp=importlib.util.spec_from_file_location('geometry_material_base',D/'geometry_material_base.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g);g.OUT=D/'models';g.OUT.mkdir(exist_ok=True)
Mesh=g.Mesh;beam=g.beam
for t in [
 ('sleep_wood',[.42,.29,.18],'wood',.85,0),('sleep_worn',[.60,.43,.26],'wood',.85,0),('sleep_black',[.29,.24,.18],'wood',.90,0),('sleep_cream',[.67,.61,.48],'cloth',.94,0),('sleep_olive',[.37,.44,.29],'cloth',.96,0),('sleep_indigo',[.26,.35,.44],'cloth',.94,0),('sleep_clay',[.52,.29,.24],'cloth',.95,0),('sleep_ocher',[.61,.45,.26],'cloth',.92,0),('sleep_brown',[.42,.31,.28],'cloth',.94,0),('sleep_copper',[.44,.35,.24],'iron',.66,.43),('sleep_iron',[.27,.29,.27],'iron',.8,.22),('sleep_mineral',[.57,.47,.34],'brick',.94,0),('sleep_wet',[.34,.36,.29],'mineral_fracture',.94,0),('sleep_floor',[.46,.40,.30],'limestone',.93,0),
 ('scrap_core',[.39,.26,.18],'mineral_fracture',.94,0),('scrap_silt',[.36,.33,.24],'soil',.93,0),('scrap_oxide',[.51,.29,.17],'iron',.84,.37),('scrap_iron',[.31,.31,.28],'iron',.81,.38),('scrap_steel',[.40,.42,.39],'iron',.77,.42),('scrap_dark',[.23,.24,.21],'iron',.86,.25),('scrap_forest',[.31,.43,.34],'iron',.77,.35),('scrap_ochre',[.65,.48,.20],'iron',.76,.28),('scrap_blue',[.31,.42,.49],'iron',.77,.29),('scrap_enamel',[.61,.58,.45],'iron',.76,.29),
 ('route_metal',[.42,.43,.39],'iron',.72,.5),('route_black',[.27,.31,.29],'iron',.76,.45),('route_oxide',[.45,.27,.17],'iron',.78,.43),('route_brass',[.63,.49,.25],'iron',.70,.35),('route_ochre',[.73,.48,.16],'iron',.75,.26),('route_green',[.27,.39,.34],'iron',.72,.36),('route_concrete',[.49,.41,.31],'shotcrete',.93,0),('route_dark_min',[.37,.38,.32],'wet',.90,0),('route_timber',[.42,.32,.21],'wood',.92,0)]:g.material(*t)

_base_builder=g.build_material
def rich_material(name,base,kind,rough=.88,metal=0.):
 if not name.startswith(('sleep_','scrap_','route_')) or kind not in {'iron','wood','cloth'}:
  return _base_builder(name,base,kind,rough,metal)
 N=g.N;seed=sum((i+5)*ord(t) for i,t in enumerate(name));u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
 coarse=g.periodic_noise(5,7,seed);mid=g.periodic_noise(18,23,seed+1);fine=g.periodic_noise(62,73,seed+2);long=g.periodic_noise(30,4,seed+3);micro=g.periodic_noise(87,93,seed+4)
 if kind=='iron':
  weather=g.smooth(np.clip((coarse*.45+mid*.55-.42)/.24,0,1));chips=g.smooth(np.clip((mid*.52+fine*.36+micro*.12-.55)/.16,0,1));rust=weather*(.28+.62*chips)
  if name in {'scrap_dark','scrap_iron','route_black','route_metal','sleep_iron'}:rust*=.55
  if name in {'scrap_oxide','route_oxide'}:rust=np.clip(.30+rust*.88,0,1)
  pig=.93+.14*(coarse-.5)+.17*(long-.5)+.12*(fine-.5)+.10*(micro-.5)
  rgb=np.asarray(base)[None,None,:]*pig[...,None]
  under=np.array([.34,.212,.128])[None,None,:]*(.75+.45*mid[...,None]+.14*fine[...,None])
  rgb=rgb*(1-rust[...,None])+under*rust[...,None]
  h=.025*(coarse-.5)+.028*(mid-.5)+.023*(fine-.5)-.024*chips
  M=np.clip(metal*(1-.53*rust),0,1);R=np.clip(rough-.03+.09*rust+.045*(fine-.5),.12,1)
 elif kind=='wood':
  grain=g.periodic_noise(52,5,seed+5);rings=g.periodic_noise(22,3,seed+6);chip=g.smooth(np.clip((coarse*.55+mid*.45-.54)/.25,0,1))
  pig=.91+.38*(grain-.5)+.20*(rings-.5)+.19*(coarse-.5)+.10*(fine-.5)-.16*chip
  rgb=np.asarray(base)[None,None,:]*pig[...,None]
  rgb*=1+chip[...,None]*np.array([.02,.01,-.08])
  h=.045*(grain-.5)+.03*(rings-.5)+.025*(fine-.5)-.018*chip;M=np.zeros_like(h);R=np.clip(rough+.04*grain,.12,1)
 else:
  weave=.5+.25*np.cos(2*np.pi*40*u)+.25*np.sin(2*np.pi*42*v);fold=.50+.5*np.sin(2*np.pi*(4*u+.16*np.sin(2*np.pi*v)))
  pig=.91+.19*(coarse-.5)+.12*(mid-.5)+.09*(weave-.5)+.07*(fold-.5)
  rgb=np.asarray(base)[None,None,:]*pig[...,None];h=.032*(mid-.5)+.015*(fold-.5)+.009*(weave-.5);M=np.zeros_like(h);R=np.full_like(h,rough)
 rgb=g.seam_regularize(rgb);h=g.seam_regularize(h);dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5
 normal=g.seam_regularize(np.stack([-dx*8,-dy*8,np.ones_like(h)],axis=-1));normal/=np.linalg.norm(normal,axis=2,keepdims=True);normal=normal*.5+.5
 ao=np.clip(.95+.10*(coarse-.5)-.06*(mid-.5),.79,1);orm=g.seam_regularize(np.stack([ao,R,M],axis=-1))
 g.MAT[name]={'base':g.png(rgb),'normal':g.png(normal),'orm':g.png(orm)}
 def sm(a):return [float(np.abs(a[:,0]-a[:,-1]).mean()),float(np.abs(a[0]-a[-1]).mean())]
 g.QA[name]={'baseRepeatSeamMean':sm(rgb),'normalRepeatSeamMean':sm(normal),'ormRepeatSeamMean':sm(orm),'size':[N,N]}
g.build_material=rich_material

def box(m,ma,x0,x1,y0,y1,z0,z1):
 if x1>x0 and y1>y0 and z1>z0:m.box(ma,[x0,y0,z0],[x1,y1,z1])

def oct_box(m,ma,x0,x1,y0,y1,z0,z1,r=.045):
 # Chamfered corners, bottom/top rings with inset for fabric/iron cast forms.
 r=min(r,(x1-x0)*.2,(z1-z0)*.2,(y1-y0)*.28)
 def ring(y,inset):
  a,b=x0+inset,x1-inset;c,d=z0+inset,z1-inset;q=max(.008,r-inset*.32)
  return np.array([[a+q,y,c],[b-q,y,c],[b,y,c+q],[b,y,d-q],[b-q,y,d],[a+q,y,d],[a,y,d-q],[a,y,c+q]])
 R=[ring(y0,r*.42),ring(y0+r*.55,0),ring(y1-r*.55,0),ring(y1,r*.42)]
 for i,(A,B) in enumerate(zip(R[:-1],R[1:])):
  mid=(A.mean(0)+B.mean(0))/2
  for k in range(8):l=(k+1)%8;m.quad(ma,A[k],A[l],B[l],B[k],(A[k]+A[l]+B[k]+B[l])/4-mid)
 for A,n in [(R[0],[0,-1,0]),(R[-1],[0,1,0])]:
  for k in range(8):m.tri(ma,A.mean(0),A[k],A[(k+1)%8],n)

def local(m,child,cx,cz,angle,dy=0):
 # Rigid Y rotation preserving indices; generic authored material coordinates stay local.
 g.orient_into(m,child,angle,cx,cz,dy)

def sleeping():
 m=Mesh();rng=np.random.default_rng(208);n=7;levels=9;dx=1.85;dy=1.19;X=n*dx/2;depth=1.26
 # Complete backing, structural perimeter frame, plinth and clear foreground route.
 box(m,'sleep_mineral',-X-.26,X+.26,-.34,levels*dy+.32,-.50,-.25)
 box(m,'sleep_wet',-X-.42,X+.42,-.37,.03,-.52,1.30)
 box(m,'sleep_floor',-X-.63,X+.63,-.19,0.,1.3,3.1)
 for k in range(n+1):
  x=-X+k*dx
  oct_box(m,'sleep_black',x-.075,x+.075,.02,levels*dy+.10,-.08,depth+.10,.035)
  oct_box(m,'sleep_worn',x-.095,x+.095,.06,levels*dy+.16,depth-.045,depth+.15,.036)
 for l in range(levels+1):
  y=l*dy
  box(m,'sleep_wood',-X-.11,X+.11,y,y+.095,-.13,depth+.05)
  box(m,'sleep_worn',-X-.10,X+.10,y+.02,y+.13,depth-.01,depth+.11)
 # Visible occupied and intentionally empty cells: heavy old mattresses, pillows, rolled blankets, hung privacy fabric.
 fabric=['sleep_indigo','sleep_olive','sleep_clay','sleep_ocher','sleep_brown']
 for l in range(levels):
  y=l*dy+.10
  for k in range(n):
   a=-X+k*dx+.11;b=a+dx-.22
   # slatted tongue-groove back and plank side detail vary by age.
   for z in [(-.22,-.18),(.04,.08)]:
    if (l+k)%4==0:box(m,'sleep_black',a,b,y+.02,y+dy-.18,*z)
   for off in [.02,.38,.75,1.10,1.45]:
    x=a+off
    box(m,'sleep_wood' if (k+int(off*100)+l)%3 else 'sleep_worn',x,min(x+.31,b),y-.035,y+.017,-.04,depth-.06)
   if (k*17+l*11)%13 in (2,9):continue
   # Low long mattress with substantial thickness, pillow to one side.
   mat=fabric[(k*3+l*2)%len(fabric)]
   oct_box(m,'sleep_cream',a+.055,b-.055,y+.014,y+.155,.05,depth-.13,.075)
   e=(k+l)%2
   if e:oct_box(m,'sleep_cream',a+.083,a+.46,y+.16,y+.33,.12,depth-.19,.065);a0,b0=a+.50,b-.08
   else:oct_box(m,'sleep_cream',b-.47,b-.08,y+.16,y+.33,.12,depth-.19,.065);a0,b0=a+.08,b-.51
   # Folded cloth with varied layers rather than identical flat blocks.
   w=(b0-a0)*(.86 if (k+l)%4 else .57);ox=a0 if e else b0-w
   oct_box(m,mat,ox,ox+w,y+.155,y+.23+(k%3)*.015,.077,depth-.155,.045)
   if (l*7+k)%5==0:
    for tr in range(3):
     q=ox+(tr+1)*.13
     if q+.075<ox+w:oct_box(m,mat,q,q+.06,y+.218,y+.257,.08,depth-.16,.024)
   # Vary privacy panel coverage: real geometry softly pleated and open gaps.
   if (k+2*l)%4 in (0,1):
    right=(k+l)%2;start=b-.49 if right else a+.02
    count=8+(k%3);width=.52+(l%3)*.09
    if right:start=b-width
    for r in range(count):
     x=start+r*width/count;z=depth-.008+.052*math.sin(r*1.3)
     oct_box(m,mat,x+.003,x+width/count-.002,y+.14+.048*math.sin(r*.8),y+dy-.16,z-.036,z+.036,.015)
   # fixed bronze housing; not emissive or light source
   if (k*3+l*5)%11==2:oct_box(m,'sleep_copper',b-.15,b-.055,y+.77,y+.89,depth+.035,depth+.115,.02)
 # Three usable open ladders only at structural bay seams, every rung anchored.
 for k in [1,3,5]:
  x=-X+k*dx
  for dx0 in [-.22,.22]:m.rod('sleep_wood',[x+dx0,.04,depth+.48],[x+dx0,levels*dy+.08,depth+.24],.037,8)
  for y in np.arange(.28,levels*dy,.31):
   z=depth+.48-(.24*y/(levels*dy));m.rod('sleep_worn',[x-.22,float(y),z],[x+.22,float(y),z],.027,8)
 # Darker weather strips at upper bearing and heavy posts base.
 for x in [-X,X]:
  oct_box(m,'sleep_wet',x-.16,x+.16,-.02,.40,-.20,depth+.10,.04)
 box(m,'sleep_black',-X-.13,X+.13,levels*dy+.09,levels*dy+.32,-.16,depth+.12)
 return m

def wheel_display(m,c,rad):
 # Closed trussed stationary commemorative iron rim, no working mechanism.
 c=np.asarray(c,float);n=32
 for z in [-.13,.13]:
  for i in range(n):
   a=2*math.pi*i/n;b=2*math.pi*(i+1)/n
   A=c+[rad*math.cos(a),rad*math.sin(a),z];B=c+[rad*math.cos(b),rad*math.sin(b),z]
   A=A*.997+B*.003;B=A*.003+B*.997
   m.rod('scrap_iron' if i%3 else 'scrap_oxide',A,B,.105,8)
 for i in range(8):
  a=i*math.pi/4
  for z in [-.09,.09]:
   A=c+[math.cos(a)*.25,math.sin(a)*.25,z];B=c+[math.cos(a)*(rad-.10),math.sin(a)*(rad-.10),z];beam(m,'scrap_oxide',A,B,.14,.11)
 m.rod('scrap_steel',c+[0,0,-.28],c+[0,0,.28],.30,16)

def salvage():
 m=Mesh();rng=np.random.default_rng(888);H=6.35;R=5.20;N=28
 # Continuous irregular excavated spoil core with mild natural variation, closed sectional rings.
 rings=[]
 for j in range(8):
  y=j*H/7;rr=R-(R-1.28)*(j/7)**.78
  rings.append(np.array([[rr*(1+.075*math.sin(i*.93+j*.84)+.036*math.cos(i*1.74-j*.8))*math.cos(i*2*math.pi/N),y,rr*(1+.065*math.cos(i*.71+j*.74)+.036*math.sin(i*1.4+j*.9))*math.sin(i*2*math.pi/N)]for i in range(N)]))
 for j,(A,B) in enumerate(zip(rings[:-1],rings[1:])):
  for i in range(N):
   k=(i+1)%N;normal=np.array([A[i,0]+A[k,0],.25,A[i,2]+A[k,2]])
   m.quad('scrap_core' if j>0 else 'scrap_silt',A[i],A[k],B[k],B[i],normal)
 for A,direction in [(rings[0],[0,-1,0]),(rings[-1],[0,1,0])]:
  for i in range(N):m.tri('scrap_core',A.mean(0),A[i],A[(i+1)%N],direction)
 # Large bent overlapping reclaimed plates and scrap sections meld into the mound, no tiny loose scattered props.
 mats=['scrap_oxide','scrap_iron','scrap_oxide','scrap_forest','scrap_steel','scrap_iron','scrap_dark','scrap_oxide','scrap_blue','scrap_ochre','scrap_enamel']
 for j in range(7):
  for i in range(24-j*2):
   n=24-j*2
   th=2*math.pi*(i/n+.10*j);y=(j+.25)*H/7+float(rng.uniform(-.11,.12));r=R-(R-1.28)*(y/H)**.81
   # Plate lies tilted roughly on the hillside with a low folded edge.
   c=np.array([(r+.18)*math.cos(th),y,(r+.18)*math.sin(th)]);t=np.array([-math.sin(th),0,math.cos(th)]);u=np.array([-math.cos(th)*.53,.86,-math.sin(th)*.53]);nrm=g.norm(np.cross(t,u));w=float(rng.uniform(.22,.58));l=float(rng.uniform(.32,.62));A=[c-t*w-u*l,c+t*w-u*l,c+t*w+u*l,c-t*w+u*l];B=[p+nrm*.08 for p in A];aa=np.array(A);bb=np.array(B)
   m.ring(mats[(i*7+j*3+i//3)%len(mats)],A,B,aa.mean(0),bb.mean(0))
   if (i+j)%4==0:
    beam(m,'scrap_iron',A[0]+nrm*.10,A[3]+nrm*.10,.095,.10)
 # Rich irregular weathered salvage accumulation, fixed reclaimed girders, rolled scrap bands, layered uneven panels.
 for j in range(6):
  n=20-j*2
  for i in range(n):
   a=(i+.37+j*.31)*2*math.pi/n;y=.26+j*1.02+float(rng.uniform(-.18,.28));r=R-(R-1.28)*(y/H)**.78
   c=np.array([(r+.27)*math.cos(a),y,(r+.27)*math.sin(a)]);t=np.array([-math.sin(a),0,math.cos(a)]);up=np.array([-math.cos(a)*.44,.89,-math.sin(a)*.44]);rad=np.array([math.cos(a),.0,math.sin(a)])
   p0=c-t*float(rng.uniform(.26,.48));p1=c+t*float(rng.uniform(.30,.59))+up*float(rng.uniform(-.20,.29))
   if (i+j)%5 in (0,1,2):
    beam(m,'scrap_oxide' if (i+j)%2 else 'scrap_iron',p0,p1,.115+float(rng.uniform(0,.09)),.11)
    if (i*3+j)%4==1:beam(m,'scrap_dark',p0+up*.11,p1+up*.12,.07,.07)
   elif (i+j)%5==3:
    m.rod('scrap_iron',c-up*.31,c+up*.48,.085,8)
    m.rod('scrap_oxide',c-up*.28,c-up*.12,.135,10)
   else:
    # Embedded broken circular pipe rim, complete watertight ring segments as static debris.
    nseg=12;rad0=.19+float(rng.uniform(.02,.07))
    for k in range(nseg):
     a0=k*2*math.pi/nseg;a1=(k+1)*2*math.pi/nseg
     A=c+(t*math.cos(a0)+up*math.sin(a0))*rad0;B=c+(t*math.cos(a1)+up*math.sin(a1))*rad0
     m.rod('scrap_dark',A*.998+B*.002,A*.002+B*.998,.045,7)
 # 10 distinct packed climbing steps around hillside. Generic supports and clear static tops; not stairs/engineering.
 a=-1.65
 for k in range(10):
  r=6.18-k*.405;h=.58+k*.605;x=r*math.cos(a);z=r*math.sin(a);child=Mesh()
  # Stack broad pressed scrap crates and recovered sheet-capped boxes below walking / standing face.
  layers=max(1,int(math.ceil(h/.62)))
  for j in range(layers):
   y0=h*j/layers;y1=h*(j+1)/layers;inset=.08+(j%3)*.035;ox=.022*math.sin(j+k);du=.90-inset
   ma=mats[(k*3+j+2)%len(mats)]
   oct_box(child,ma,-du+ox,du+ox,y0+.006,y1-.022,-du,du,.075)
   # visible compression bands across two faces of each packed bale
   for q in [-.49,.49]:
    box(child,'scrap_dark',q-.035,q+.035,y0+.013,y1-.016,-du-.025,-du+.011)
    box(child,'scrap_steel',q-.03,q+.03,y0+.013,y1-.016,du-.011,du+.028)
  oct_box(child,'scrap_iron' if k%3 else 'scrap_forest',-.91,.91,h-.072,h,-.87,.87,.032)
  local(m,child,x,z,math.pi/2-a)
  a+=1.97/max(r-.20,1.9)
 # Thick summit platform, independent iron plate, back-only support braces.
 m.rod('scrap_oxide',[0,H-.20,0],[0,H+.13,0],1.55,28)
 m.rod('scrap_steel',[0,H+.13,0],[0,H+.20,0],1.52,28)
 c=[0,H+1.57,1.04]
 wheel_display(m,c,1.30)
 for e in [-1,1]:
  beam(m,'scrap_ochre',[e*.93,H+.20,.78],[e*.48,H+2.37,1.30],.095,.13)
  oct_box(m,'scrap_iron',e*.95-.16,e*.95+.16,H+.20,H+.31,.58,1.22,.025)
 return m

def slotted():
 m=Mesh();L=29.;W=4.7;lo=-L/2;hi=L/2;slotcenters=[-8.,.0,8.];slotw=1.12
 cuts=[lo]+[v for c in slotcenters for v in [c-slotw*.5,c+slotw*.5]]+[hi]
 # Major lower runway, continuous paired deep girder web, real separated steel panels and open arm-grating bars.
 for x in [-W*.5+.35,W*.5-.35]:
  box(m,'route_black',x-.13,x+.13,-.66,-.13,lo,hi)
  for y in [-.66,-.16]:box(m,'route_oxide',x-.24,x+.24,y-.05,y+.04,lo,hi)
 for z0,z1 in zip(cuts[:-1],cuts[1:]):
  is_slot=any(abs((z0+z1)*.5-c)<.02 for c in slotcenters)
  if is_slot:
   for x in np.arange(-W/2+.045,W/2-.04,.16):
    box(m,'route_black',float(x)-.026,float(x)+.026,-.11,0,z0+.048,z1-.048)
   for z in [z0,z1]:box(m,'route_ochre',-W/2,W/2,-.09,.025,z-.048,z+.048)
  else:
   k=max(1,math.ceil((z1-z0)/1.32));tmp=np.linspace(z0,z1,k+1)
   for a,b in zip(tmp[:-1],tmp[1:]):
    for x0,x1 in [(-W/2,-.008),(.008,W/2)]:
     oct_box(m,'route_metal' if int(a*8)%4 else 'route_green',x0+.004,x1-.004,-.115,0,a+.006,b-.006,.017)
   # low raised side rails only outside the true open transverse slots.
   for e in [-1,1]:
    x=e*(W/2-.08)
    for y in [.52,1.04]:
     m.rod('route_green',[x,y,z0+.045],[x,y,z1-.045],.035,8)
    n=max(1,int((z1-z0)/1.4))
    for z in np.linspace(z0+.055,z1-.055,n+1):
     m.rod('route_green',[x,.00,float(z)],[x,1.04,float(z)],.04,8)
     box(m,'route_oxide',x-.09,x+.09,-.022,.066,z-.09,z+.09)
 # Fixed offset elevated maintenance catwalk above an independent side bearing frame. The original rotor and controls are excluded.
 cx=-9.5;GW=2.7;H=13.2
 for x in [cx-GW*.5+.13,cx+GW*.5-.13]:
  for t in [-.5,-.12]:box(m,'route_green',x-.095,x+.095,H+t,H+t+.085,lo+.2,hi-.2)
  box(m,'route_black',x-.05,x+.05,H-.44,H-.12,lo+.2,hi-.2)
 for z in np.arange(lo+.20,hi-.2,.19):
  box(m,'route_black',cx-GW/2+.07,cx+GW/2-.07,H-.08,H,float(z),min(float(z)+.052,hi-.2))
 for e in [-1,1]:
  x=cx+e*GW/2
  for y in [.52,1.05]:m.rod('route_green',[x,H+y,lo+.20],[x,H+y,hi-.2],.033,8)
  for z in np.linspace(lo+.24,hi-.24,22):
   m.rod('route_green',[x,H,float(z)],[x,H+1.05,float(z)],.037,8)
 for z in np.linspace(lo+.8,hi-.8,5):
  # outer load-bearing frame legs are beside runway, never in any grating / clear travel corridor.
  for x in [cx-GW*.5-.15,cx+GW*.5+.15]:
   oct_box(m,'route_concrete',x-.65,x+.65,-1.9,.10,z-.62,z+.62,.075)
   box(m,'route_green',x-.23,x+.23,.06,H-.12,z-.21,z+.21)
   for y in [2.7,5.3,7.9,10.5]:
    oct_box(m,'route_oxide',x-.28,x+.28,y-.12,y+.12,z-.26,z+.26,.035)
   for e in [-1,1]:
    beam(m,'route_oxide',[x+e*.20,.10,z-.20],[x+e*.20,H-.14,z-.20],.065,.075)
  beam(m,'route_green',[cx-GW*.65,H-.37,z],[cx+GW*.65,H-.37,z],.23,.25)
  beam(m,'route_oxide',[cx-GW*.5-.15,H-2.15,z],[cx-.1,H-.40,z],.105,.12)
  beam(m,'route_oxide',[cx+GW*.5+.15,H-2.15,z],[cx+.1,H-.40,z],.105,.12)
 for x in [cx-GW*.5-.15,cx+GW*.5+.15]:
  zz=np.linspace(lo+.8,hi-.8,5)
  for a,b in zip(zz[:-1],zz[1:]):
   for yy in [2.2,6.0,9.8]:
    beam(m,'route_green',[x,yy,a],[x,yy,b],.105,.13)
    beam(m,'route_oxide',[x,yy,a],[x,yy+3.25,b],.115,.13)
    beam(m,'route_oxide',[x,yy,b],[x,yy+3.25,a],.095,.11)
 # Main runway side supports at regular non-slot locations.
 for z in [-12.,-4.,4.,12.]:
  for x in [-W/2+.30,W/2-.30]:
   oct_box(m,'route_dark_min',x-.42,x+.42,-1.9,-.37,z-.46,z+.46,.055)
  beam(m,'route_oxide',[-W/2+.26,-.66,z],[W/2-.26,-.66,z],.24,.24)
 return m
spec=[('nine-tier-occupied-timber-sleeping-bank-with-privacy-folds-and-fixed-ladder-lines',sleeping),('radial-reclaimed-industrial-hill-with-ascending-packed-steps-and-fixed-summit-rim',salvage),('long-triple-slotted-steel-runway-with-offset-elevated-service-grating',slotted)]
rows=[f().export(n)for n,f in spec]
out={'scope':'Three independently authored generic static major environment assemblies in independent local metres. No source geometry, source fit, source collision, functional machinery, route activation or game install.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(D/'manifest.json').write_text(json.dumps(out,indent=2)+chr(10));(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+chr(10));print([(r['file'],r['triangles'],r['bytes'])for r in rows])
