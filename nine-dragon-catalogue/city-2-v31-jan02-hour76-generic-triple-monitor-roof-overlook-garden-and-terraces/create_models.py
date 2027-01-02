"""Independent source-neutral architectural art: four generic building-role modules, in metres."""
from generic_mesh_pbr import Mesh,material,OUT,QA,beam,footing,norm
import numpy as np, math, json
from pathlib import Path
from math import pi,sin,cos
for args in [
 ('tar',[.17,.23,.23],'rainwall',.91,0),('warmroof',[.44,.36,.25],'corrugated',.82,.3),('greenroof',[.27,.40,.36],'corrugated',.68,.48),('leadroof',[.37,.41,.42],'corrugated',.77,.4),('iron',[.25,.28,.28],'iron',.72,.65),('rust',[.41,.235,.14],'iron',.73,.55),('cream',[.68,.65,.52],'cloth',.93,0),('saffron',[.66,.26,.10],'cloth',.93,0),('dark',[.17,.18,.15],'iron',.91,.12),('bronze',[.55,.39,.19],'iron',.65,.6),
 ('limestone',[.67,.65,.54],'limestone',.94,0),('sandstone',[.57,.49,.36],'limestone',.91,0),('pavement',[.49,.48,.40],'stone',.91,0),('deepjade',[.24,.38,.31],'glazed_tile',.68,0),('mutedgreen',[.31,.43,.36],'moss',.90,0),('masonry',[.45,.45,.35],'rainwall',.96,0),('whitewash',[.77,.73,.62],'limestone',.94,0),('stoneedge',[.57,.56,.45],'limestone',.92,0),('redwood',[.52,.15,.095],'wood',.91,0),('brownwood',[.42,.275,.17],'wood',.90,0),('woodlight',[.57,.42,.25],'wood',.90,0),('woodgrey',[.43,.39,.28],'wood',.92,0),('mossdark',[.22,.30,.15],'moss',.93,0),('mosslight',[.36,.42,.19],'foliage',.94,0),('rope',[.54,.42,.25],'cloth',.95,0),('anchor',[.32,.31,.27],'iron',.77,.45),('gold',[.58,.42,.24],'iron',.72,.42)
]:material(*args)

def B(m,q,x0,x1,y0,y1,z0,z1):
 assert x1>x0 and y1>y0 and z1>z0,(q,x0,x1,y0,y1,z0,z1)
 m.box(q,[x0,y0,z0],[x1,y1,z1])
def R(m,q,a,b,r,n=8,r2=None):m.rod(q,a,b,r,n,r2)
def prism(m,q,p0,p1):
 a=np.asarray(p0,float);b=np.asarray(p1,float)
 m.ring(q,a,b,a.mean(0),b.mean(0))
def slope_strip(m,q,x0,x1,z0,z1,y0,y1,t=.07):
 a=np.array([[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]]);b=a+np.array([0,t,0])
 prism(m,q,a,b)
def sweep_rect(m,q,points,width,depth):
 P=np.asarray(points,float);R=[]
 for k,p in enumerate(P):
  d=norm(P[min(k+1,len(P)-1)]-P[max(0,k-1)])
  a=norm(np.cross(d,[0,0,1])) if abs(d[2])<.97 else norm(np.cross(d,[0,1,0]))
  b=norm(np.cross(d,a))
  R.append(np.array([p+i*a*width/2+j*b*depth/2 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]))
 for k in range(len(R)-1):
  A,C=R[k:k+2];mid=(P[k]+P[k+1])/2
  for i in range(4):
   j=(i+1)%4; m.quad(q,A[i],A[j],C[j],C[i],(A[i]+A[j]+C[j]+C[i])/4-mid)
 m.quad(q,*R[0],P[0]-P[1]);m.quad(q,*R[-1],P[-1]-P[-2])
def ringband(m,q,r0,r1,y0,y1,side,n=16):
 a=(side+.0)*2*pi/n;b=(side+1)*2*pi/n
 # Each wedge sector is closed independently, tiny real joints; inner radius 0 handled by fan prism
 a+=.0006;b-=.0006
 if r0<=0:
  p0=[[0,y0,0],[r1*cos(a),y0,r1*sin(a)],[r1*cos(b),y0,r1*sin(b)]]
 else:p0=[[r0*cos(a),y0,r0*sin(a)],[r1*cos(a),y0,r1*sin(a)],[r1*cos(b),y0,r1*sin(b)],[r0*cos(b),y0,r0*sin(b)]]
 p1=[[x,y1,z]for x,_,z in p0]
 prism(m,q,p0,p1)
def coped_leg(m,x,z,y0,y1,wide=.3,base='masonry'):
 B(m,base,x-wide/2,x+wide/2,y0,y1,z-wide/2,z+wide/2)

def monitor_roof():
 m=Mesh();X=12.;Z=2.8
 B(m,'tar',-X,X,-.6,-.1,-Z,Z)
 slope_strip(m,'tar',-X,X,-Z+.03,Z-.03,-.005,-.025,.035)
 # roof deck, independent transverse panels and drainage scuppers, slight eaves slope
 for k in range(16):
  a=-X+k*1.5+.012;b=a+1.476;mat=['tar','leadroof','greenroof','tar'][0 if k%7 else (k//7)%4]
  slope_strip(m,mat,a,b,-Z+.03,Z-.03,.025,.005,.045)
 for side in [-1,1]:
  z=side*(Z-.06);B(m,'iron',-X-.08,X+.08,-.14,.025,z-.065,z+.065)
  B(m,'rust',-X-.11,X+.11,-.27,-.18,z-.08,z+.08)
  for x in np.linspace(-X+.4,X-.5,15):
   B(m,'anchor',x-.075,x+.075,-.44,-.18,z-.09,z+.09)
   R(m,'bronze',[x,-.23,z+side*.10],[x,-.23,z+side*.14],.026,6)
  for x in [-10.7,-2.3,6.4,11.2]:
   # gutter off-edge, not route obstruction
   R(m,'rust',[x,-.18,z+side*.12],[x,-.51,z+side*.12],.072,9)
 for j,x in enumerate([-7.9,.05,7.8]):
  w=3.85+.15*(j%2);d=2.08;z=-.35;h=.91;xa=x-w/2;xb=x+w/2;za=z-d/2;zb=z+d/2
  B(m,'masonry',xa-.085,xb+.085,.041,.21,za-.085,zb+.085)
  # backing of each louver and the sealed short sides, not a black opaque cube
  B(m,'dark',xa+.14,xb-.14,.21,h+.03,za+.17,zb-.17)
  for xx in [xa,xb-.12]:
   B(m,'greenroof',xx,xx+.12,.21,h+.10,za,zb)
  for side in [-1,1]:
   zz=z+side*d/2
   for xx in [xa+.08,x,xb-.08]:
    B(m,'iron',xx-.055,xx+.055,.22,h+.1,zz-.08,zz+.08)
   for k in range(5):
    y=.24+k*.14
    a=zz-side*.08;b=zz+side*.045
    # bevel shaped sloped louver blade
    slope_strip(m,'greenroof'if (k+j)%4 else 'leadroof',xa+.075,xb-.075,min(a,b),max(a,b),y if side>0 else y+.04,y+.04 if side>0 else y,.045)
   B(m,'rust',xa,xb,.19,.24,zz-.075,zz+.075)
  # pitched broad overlapping hood and rib seams, visible rear
  for k in range(8):
   x0=xa-.19+(w+.38)*k/8;x1=xa-.19+(w+.38)*(k+1)/8-.012
   for iz,(a,b,y0,y1) in enumerate([(za-.2,z,h+.13,h+.25),(z,zb+.2,h+.25,h+.13)]):
    slope_strip(m,['leadroof','greenroof','warmroof'][(k+j)%3==0 and 2 or 1],x0,x1,a,b,y0,y1,.047)
   for zz,yy in [(za-.2,h+.18),(zb+.2,h+.18)]:
    R(m,'iron',[x0,yy,zz],[x1,yy,zz],.028,6)
  for xx in [xa+.25,xb-.25]:
   R(m,'rust',[xx,h+.19,za-.2],[xx,h+.31,z],.022,7);R(m,'rust',[xx,h+.31,z],[xx,h+.19,zb+.2],.022,7)
  # Fixed scenic windsock on central plate; each taper is closed, striped, no simulated motion.
  y=h+.32;B(m,'iron',x-.18,x+.18,y-.06,y+.06,z-.18,z+.18);R(m,'iron',[x,y,z],[x,2.54,z],.035,10)
  az=[-.24,.12,.39][j];a=np.array([x,2.54,z]);b=a+np.array([.14,0,0])
  R(m,'bronze',a,b,.07,10)
  for k in range(5):
   t=k/5;u=(k+1)/5;f=lambda v:a+np.array([.14+1.07*v*cos(az),-.25*v*v,1.07*v*sin(az)])
   p,q=f(t),f(u);R(m,'saffron'if k%2==0 else 'cream',p,q,.127-.075*t,10,.127-.075*u)
 return m

def round_lookout():
 m=Mesh();n=16;rad=11.15
 # full solid round floor under paved mineral band, visually distinct skirt and underside
 for i in range(n):
  for A,Bb,Y0,Y1,mat in [(0,rad,-.59,-.08,'masonry'),(0,3.5,-.077,.02,'pavement'),(3.51,4.0,-.077,.02,'limestone'),(4.01,7.78,-.077,.02,'sandstone'),(7.79,8.27,-.077,.02,'limestone'),(8.28,rad-.14,-.077,.02,'pavement'),(rad-.15,rad+.02,-.93,-.10,'limestone'),(rad-.24,rad+.12,-1.02,-.84,'stoneedge')]:
   ringband(m,mat,A,Bb,Y0,Y1,i,n)
  # damp seam edge broad fascia decoration keyed to panel
  a=(i+.03)*2*pi/n;b=(i+.97)*2*pi/n;r=rad+.07
  p=[r*cos(a),-.60,r*sin(a)];q=[r*cos(b),-.60,r*sin(b)]
  beam(m,'deepjade',p,q,.091,.075,guide=(0,1,0))
  # perimeter access sector left open in raised edge rail. No central objects or collision logic.
  if i in (1,2,3,4,5,6): continue
  p=np.array([rad*cos(a),.08,rad*sin(a)]);q=np.array([rad*cos(b),.08,rad*sin(b)])
  D=q-p
  for t in [0,.2,.4,.6,.8,1]:
   c=p+D*t
   x,y,z=c;coped_leg(m,x,z,.02,.94,.12,'stoneedge' if t in (0,1) else 'deepjade')
  beam(m,'redwood',p+[0,.82,0],q+[0,.82,0],.13,.13,guide=(0,1,0))
 # five visible ribs sweeping up from low shared rear alignment under platform, actual continuous closed sweep
 for k in range(5):
  z=-8.4+4.0*k;x0=11.0;z0=z*.8;x1=-math.sqrt(max(0,(rad-.8)**2-z*z));z1=z
  P=[]
  for t in np.linspace(0,1,15):
   P.append([x0+(x1-x0)*t,-8.55+7.54*sin(t*pi/2)**.83,z0+(z1-z0)*t])
  sweep_rect(m,'stoneedge',P,.68,.72)
  # column-like pointed mounting root and cap under floor
  x,y,z=P[0];footing(m,'masonry',x,z,1.2,1.18,y-.6,y+.25,.82)
  x,y,z=P[-1];B(m,'limestone',x-.56,x+.56,y-.18,-.58,z-.56,z+.56)
  # narrow jade fascia tracing rib, mounted to outer sides only at root collars and contact
  for t in (0.31,.61,.91):
   j=min(13,int(t*14));p=P[j];q=P[j+1];beam(m,'deepjade',p,q,.73,.73)
 return m

def coped_garden_wall():
 m=Mesh();X=16.5;z=2.9;H=2.8
 # freestanding wall over existing long garden roof, low planting strips and promenade; no pool
 for i in range(11):
  xa=-X+i*3.;xb=xa+3;B(m,'whitewash',xa+.007,xb-.007,0,H-.22,z-.16,z+.16)
  # material body broad mineral tone, no fake paint-grid
  if i%2==0:B(m,'stoneedge',xa+.015,xb-.015,.04,.31,z-.195,z+.195)
 for x in np.linspace(-X,X,8):
  B(m,'limestone',x-.15,x+.15,0,H-.06,z-.26,z+.26)
  B(m,'stoneedge',x-.19,x+.19,.05,.26,z-.30,z+.30)
 # true dual sloped jade tiled cap covering wall, exposed side and front
 for i in range(110):
  xa=-X-.23+i*(33.46/110);xb=xa+33.46/110-.007
  for a,b,y0,y1 in [(z-.40,z,H-.11,H+.12),(z,z+.40,H+.12,H-.11)]:
   slope_strip(m,'deepjade',xa,xb,a,b,y0,y1,.072)
   if i%2==0:R(m,'deepjade',[xa+.025,y0+.09,a],[xa+.025,y1+.09,b],.036,7)
  if i%2==0:R(m,'deepjade',[xa,H+.20,z],[xb+.012,H+.20,z],.075,8)
 for x in [-X-.2,X+.2]:
  B(m,'redwood',x-.07,x+.07,H-.21,H-.04,z-.42,z+.42)
 # route paving below wall and at ends, no transverse obstruction
 B(m,'masonry',-X,X,-.17,-.045,-2.02,.55)
 B(m,'sandstone',-X,X,-.15,-.011,.55,3.15)
 for j in range(3):
  for i in range(26):
   xa=-X+i*33/26+.012;xb=-X+(i+1)*33/26-.012
   B(m,'pavement'if(i+j)%4 else 'sandstone',xa,xb,-.095,.00,-2.0+j*.85,-2.0+(j+1)*.85-.025)
 # separated planter strips, deliberate gaps
 rng=np.random.default_rng(176)
 for i,(xa,xb) in enumerate([(-15.8,-7.0),(-2.7,8.7),(11.5,15.7)]):
  B(m,'masonry',xa,xb,-.07,.33,1.05,2.43)
  B(m,'mossdark',xa+.08,xb-.08,.33,.40,1.14,2.34)
  for xx in np.arange(xa+.23,xb-.08,.43):
   c=[xx,.46,1.77];m.sphere('mossdark'if rng.random()<.6 else 'mosslight',c,[.37,.24,.53],rng,n=8,rows=5,rough=.11)
   for a in range(2):
    m.sphere('mosslight',[xx+rng.uniform(-.22,.22),.60+rng.uniform(-.07,.07),1.77+rng.uniform(-.29,.29)],[.22,.15,.22],rng,n=6,rows=4,rough=.14)
 # climbing foliage on wall, broad organic clusters hung at coped top, clearly separate hedge
 for ix,(xc,drop,span) in enumerate([(-12.8,2.0,2.8),(-4.5,2.1,2.3),(3.4,1.3,2.0),(9.8,2.0,2.6),(14.7,1.4,1.8)]):
  for k in range(13):
   t=k/12;x=xc+(t-.5)*span+rng.uniform(-.13,.13);length=drop*(.30+.70*cos((t-.5)*pi))*rng.uniform(.67,1.11)
   def vine(v):return [x+.10*sin(v*6+ix+k)+.06*v,H-.04-length*v,z-.22-.05*sin(v*3+ix+k)]
   for seg in range(5):R(m,'brownwood',vine(seg/5),vine((seg+1)/5),.013,5)
   for l in range(max(3,int(length/.14))):
    u=(l+.45)/max(3,int(length/.14));p=vine(u);p[0]+=rng.uniform(-.11,.11);p[1]+=rng.uniform(-.095,.09);p[2]-=rng.uniform(.025,.10)
    m.sphere('mossdark'if rng.random()<.55 else 'mosslight',p,[rng.uniform(.088,.18),rng.uniform(.06,.13),rng.uniform(.025,.061)],rng,n=6,rows=3,rough=.19)
 return m

def hanging_terraces():
 m=Mesh();W=4.8;D=4.65;levels=[0,5.9,11.8,17.7,29.5]
 for i,Y in enumerate(levels):
  x0=-i*.32;front=x0+W;z0=-D/2;z1=D/2
  # root anchorage plate not a fictional full cliff. Art kit supplied with existing cliff behind it.
  for z in [-1.65,1.65]:
   B(m,'anchor',x0-.11,x0+.06,Y-.44,Y+.31,z-.26,z+.26)
   B(m,'anchor',x0-.14,x0+.07,Y-2.36,Y-1.80,z-.25,z+.25)
   for yy in [Y-.27,Y+.18,Y-2.17,Y-1.91]:
    R(m,'bronze',[x0-.15,yy,z],[x0-.20,yy,z],.055,7)
   beam(m,'brownwood',[x0+.02,Y-2.08,z],[front-.25,Y-.29,z],.22,.23)
   B(m,'anchor',x0-.01,x0+.16,Y-2.24,Y-1.94,z-.14,z+.14)
  for x in [x0+.24,x0+2.32,front-.20]:
   B(m,'brownwood',x-.095,x+.095,Y-.33,Y-.08,z0-.08,z1+.08)
  for k in range(20):
   z=z0+k*D/20+.008;B(m,['woodlight','woodgrey','brownwood'][(k+i)%5==0 and 1 or ((k+i)%9==0 and 2 or 0)],x0+.045,front+(.005 if k%3 else .035),Y-.08,Y-.007,z,z+D/20-.016)
  # under edge stringer and mild brass/iron joinery visible near
  for xx in [x0+.06,front-.06]:
   B(m,'brownwood',xx-.07,xx+.07,Y-.19,Y-.07,z0,z1)
   for z in [-1.6,0,1.6]:B(m,'anchor',xx-.105,xx+.105,Y-.22,Y-.17,z-.09,z+.09)
  # free gate bottom/upper on outer rail; end rail only one side per plan, other end connects adjacent houses 
  def rail(a,b,skip_first=False):
   a=np.array(a,float);b=np.array(b,float);v=b-a;length=np.linalg.norm(v)
   k=max(1,round(length/.91))
   for j in range(1 if skip_first else 0,k+1):
    P=a+v*j/k;x,y,z=P;R(m,'brownwood',P-[0,.01,0],P+[0,1.02,0],.056,8)
    for up in [.88,.94]:R(m,'rope',P+[0,up,0],P+[0,up+.045,0],.067,7)
   beam(m,'woodgrey',a+[0,.96,0],b+[0,.96,0],.095,.095)
   # sagged ropes per bay with closed cylindrical segment sections
   for j in range(k):
    p=a+v*j/k;q=a+v*(j+1)/k
    mid=(p+q)/2+[0,.48,0];R(m,'rope',p+[0,.53,0],mid,.025,7);R(m,'rope',mid,q+[0,.53,0],.025,7)
  # rails at outer front and right short end; two existing style approach gaps held open
  if i in (0,4):
   gate0=-.63 if i==0 else -.70;gate1=.84 if i==0 else .77
   rail([front-.05,Y,z0+.09],[front-.05,Y,gate0]);rail([front-.05,Y,gate1],[front-.05,Y,z1-.09])
  else:rail([front-.05,Y,z0+.09],[front-.05,Y,z1-.09])
  rail([front-.05,Y,z1-.09],[x0+.40,Y,z1-.09],skip_first=True)
  # storage/drying bench strip attached to inner bracket, keeps outer access free (not separate count).
  if i<3:
   for z in [-1.70,-.80]:
    B(m,'brownwood',x0+.14,x0+.21,Y,Y+.73,z-.055,z+.055)
    B(m,'brownwood',x0+.87,x0+.94,Y,Y+.73,z-.055,z+.055)
   for z in np.linspace(-1.77,-.70,7):B(m,'woodgrey',x0+.10,x0+.98,Y+.73,Y+.79,z-.04,z+.035)
 return m

items=[
('long-painted-industrial-rooftop-triple-louver-monitor-and-wind-indicator-bank',monitor_roof),
('sixteen-sided-civic-overlook-platform-and-five-rising-underdeck-ribs',round_lookout),
('long-jade-coped-limewash-roof-garden-wall-with-planting-bays-and-clear-promenade',coped_garden_wall),
('five-staggered-bracketed-timber-roofside-terraces-with-two-open-approach-gates',hanging_terraces)
]
rows=[f().export(n) for n,f in items]
report={'scope':'Four independently authored architectural static model designs in generic local metres, no original source meshes, exact dimensions, addresses, placement or gameplay integration. Renderable art only. The final assembly requires the existing supporting wall or rock at its anchor shoes.','distinctDesignFamilies':4,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(OUT.parent/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
print(json.dumps(report,indent=2))
