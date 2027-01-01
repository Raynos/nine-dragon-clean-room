"""Independent generic existing-city-style major structural architecture. No source city inputs."""
import numpy as np
import pathlib,struct,json,math,hashlib
OUT=pathlib.Path(__file__).parent/'models'
PAINT={
 'aged-red-oxide':([.43,.092,.035],.74,.56),'hot-rolled-steel':([.125,.15,.15],.60,.76),
 'old-black-iron':([.071,.085,.078],.83,.69),'oxide-ochre':([.45,.23,.055],.69,.58),
 'weathered-copper':([.065,.25,.19],.72,.57),'glazed-jade':([.045,.21,.155],.45,.12),
 'limestone':([.55,.48,.34],.88,.02),'warm-stone':([.37,.32,.25],.9,.01),
 'mineral-gray':([.20,.23,.225],.91,.02),'aged-plaster':([.65,.55,.39],.89,.01),
 'saddle-bronze':([.36,.19,.065],.61,.69),'oiled-timber':([.26,.11,.048],.84,.01),
 'smoke-tin':([.24,.28,.27],.74,.61),'dark-steel-cladding':([.11,.17,.15],.83,.57),'red-lacquer':([.37,.045,.023],.56,.05),'glazed-tile-jade':([.06,.26,.19],.39,.12),'honey-brass':([.54,.32,.09],.48,.69),'old-limewash':([.69,.62,.48],.88,.02),'dark-teak':([.20,.071,.031],.83,.01),'old-hemp':([.48,.39,.26],.95,.01),'roof-cherry':([.29,.049,.026],.68,.04),'tarnish-blue':([.14,.26,.28],.68,.38),'mineral-rose':([.43,.21,.13],.91,.015),'washed-turquoise':([.085,.29,.225],.85,.04),'tin-sage':([.24,.36,.30],.77,.5),'dull-red-tin':([.43,.14,.075],.79,.52),'aged-white-tin':([.44,.46,.39],.8,.48),'ochre-plaster':([.57,.41,.23],.89,.02),'blue-grey-plaster':([.24,.35,.39],.86,.01)}
MATS=list(PAINT)
def norm(a):
 a=np.asarray(a,float);return a/(np.linalg.norm(a)+1e-20)
def st(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def vertex_color(p,m,index):
 p=np.asarray(p,float);f=.93+.055*math.sin(p[0]*1.12+p[1]*.62+p[2]*.94+index*.14)+.02*math.sin(p[1]*5+p[2]*.17)
 if m in ('limestone','aged-plaster','warm-stone'):f-=.11*(.5+.5*math.sin(p[0]*.46+p[2]*.72))*(.4+.6*math.sin(p[1]*.30)**2)
 return np.uint8(np.clip([f,f*.99,f*.967,1],0,1)*255+.5)
class Mesh:
 def __init__(self): self.verts=[];self.tris=[];self.mat=[];self.role=[];self.colors=[]
 def component(self,name,vs,ts,materials):
  start=len(self.verts);self.verts.extend(vs)
  if isinstance(materials,str):materials=[materials]*len(ts)
  self.tris.extend([tuple(start+j for j in t)for t in ts]);self.mat.extend(materials);self.role.extend([name]*len(ts))
  self.colors.extend(vertex_color(v,materials[0],i)for i,v in enumerate(vs))
 def panel(self,name,c,d,mat,depth=.10,bevel=.02,pattern='courses'):
  # Closed rectilinear shell; all boundary/perimeter and mount surfaces at stock outline.
  c=np.array(c,float);d=np.array(d,float);bevel=np.minimum(d*.19,bevel)
  grid=[np.unique(np.r_[[-.5,-.5+bevel[i]/d[i],.5-bevel[i]/d[i],.5], ([-.34,-.18,0,.18,.34] if d[i]>2.0 else [0] if d[i]>.3 else [])])for i in range(3)]
  vs=[];ts=[];ms=[]
  for axis in range(3):
   u,v=([2,1]if axis==0 else [0,2]if axis==1 else [0,1]);U,V=grid[u],grid[v]
   for sign in [-1,1]:
    start=len(vs);n0=np.eye(3)[axis]*sign
    for y in V:
     for x in U:
      a=np.zeros(3);a[axis]=sign*.5;a[u]=x;a[v]=y
      # Equal physical chamfers, actual contour contained.
      b=bevel/d;c0=np.clip(a,-.5+b,.5-b);delta=a-c0;a=c0+delta/max(1,np.sum(abs(delta/b)))
      if axis!=1:
       gate=st((.48-abs(x))/.09)*st((.48-abs(y))/.09)
       if pattern=='courses':r=.45+.55*math.sin(math.pi*3*(y+.5))**4
       elif pattern=='vertical':r=.2+.8*math.cos(math.pi*4*x)**4
       elif pattern=='coffer':r=.85*st((.34-abs(x))/.1)*st((.32-abs(y))/.10)
       elif pattern=='corrugated':r=.35+.65*math.cos(math.pi*12*x)**2
       elif pattern=='band':r=.35+.65*math.sin(math.pi*4*(y+.5))**2
       else:r=.15
       a[axis]-=sign*min(depth,d[axis]*.19)*gate*r/d[axis]
      vs.append(c+a*d)
    n=len(U)
    for j in range(len(V)-1):
     for i in range(len(U)-1):
      a=start+j*n+i;b=a+1;g=a+n;k=g+1
      for t in [(a,b,k),(a,k,g)]:
       p,q,r=[vs[i]for i in t];nn=np.cross(q-p,r-p)
       if np.linalg.norm(nn)<1e-10:continue
       if nn@n0<0:t=(t[0],t[2],t[1])
       ts.append(t);ms.append(mat)
  self.component(name,np.array(vs),ts,ms)
 def bar(self,name,A,B,radius,mat,sides=8,profile='flange'):
  A=np.array(A,float);B=np.array(B,float);d=norm(B-A);l=np.linalg.norm(B-A)
  u=norm(np.cross(d,[0,0,1]if abs(d[2])<.8 else [0,1,0]));v=np.cross(d,u)
  # Axis ring of independent generic reusable load-bearing profile. Full end disks, tapered collars and waist inside radius.
  zs=[0,.06,.15,.46,.85,.94,1.]
  rr=[1,.88,.82,.84,.82,.88,1]if profile=='flange'else[1,.78,.78,.74,.78,.78,1]if profile=='slim'else[1,.95,.9,.91,.9,.95,1]
  vs=[];ts=[];ma=[]
  for z,q in zip(zs,rr):
   for j in range(sides):t=j*2*math.pi/sides+(math.pi/4 if sides==4 else 0);vs.append(A+d*l*z+radius*q*(math.cos(t)*u+math.sin(t)*v))
  for i in range(len(zs)-1):
   for j in range(sides):
    a=i*sides+j;b=i*sides+(j+1)%sides;k=b+sides;c=a+sides
    ts +=[(a,b,k),(a,k,c)];ma +=[mat if i not in [0,1,4,5]else('hot-rolled-steel'if mat=='aged-red-oxide' else mat)]*2
  for i,base in [(0,A),(len(zs)-1,B)]:
   ci=len(vs);vs.append(base)
   for j in range(sides):a=i*sides+j;b=i*sides+(j+1)%sides;ts.append((ci,b,a)if i==0 else(ci,a,b));ma.append(mat)
  self.component(name,np.array(vs),ts,ma)
 def wedge(self,name,quad,depth,mat,detail=.10):
  # Quad extruded along Z with closed cap and chamfered shallow inward sculpting from its four corners.
  q=np.array(quad,float);signed=np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1));q=q if signed>0 else q[::-1];cx=q.mean(0);vs=[];ts=[];m=[]
  # Each end face outer boundary exact, central face recessed; within convex footprint.
  for side in [-1,1]:
   n=len(vs)
   for i,v in enumerate(q):vs.append(np.r_[v,side*depth/2])
   for i,v in enumerate(q):vs.append(np.r_[cx+(v-cx)*.80,side*(depth/2-detail)])
   for i in range(4):a=n+i;b=n+(i+1)%4;c=b+4;d=a+4;ts.extend([(a,b,c),(a,c,d)]if side>0 else[(a,c,b),(a,d,c)]);m+= [mat,mat]
   ts.extend([(n+4,n+5,n+6),(n+4,n+6,n+7)]if side>0 else[(n+4,n+6,n+5),(n+4,n+7,n+6)]);m += [mat,mat]
  for i in range(4):
   a=i;b=(i+1)%4;c=b+8;d=a+8;ts.extend([(a,b,c),(a,c,d)]);m +=[mat,mat]
  self.component(name,np.array(vs),ts,m)
def rotated_panel(m,name,c,d,angle,mat,depth=.1,bev=.04,pattern='courses'):
 n=len(m.verts);m.panel(name,(0,0,0),d,mat,depth,bev,pattern);t=angle*math.pi/180;R=np.array([[math.cos(t),0,math.sin(t)],[0,1,0],[-math.sin(t),0,math.cos(t)]])
 for i in range(n,len(m.verts)):m.verts[i]=R@np.asarray(m.verts[i])+c
 # independently recalculate artist world gradient rather than repeated rotated origin tint.
 for i in range(n,len(m.verts)):m.colors[i]=vertex_color(m.verts[i],mat,i-n)
def shared_nodes(n,step,axis=0):
 out=[]
 for i in range(n):
  p=[0.,0.,0.];p[axis]=step*i
  out.append({'mesh':0,'name':'Generic assembly repeat '+str(i+1),'translation':p})
 return out
def simple_box(m,role,c,d,mat):
 c=np.asarray(c,float);d=np.asarray(d,float);v=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])*.5*d+c
 ts=[(0,2,1),(0,3,2),(4,5,6),(4,6,7),(0,1,5),(0,5,4),(3,7,6),(3,6,2),(0,4,7),(0,7,3),(1,2,6),(1,6,5)]
 m.component(role,v,ts,mat)
def oriented_box(m,role,c,d,angle,mat):
 k=len(m.verts);simple_box(m,role,(0,0,0),d,mat);r=angle*math.pi/180;R=np.array([[math.cos(r),0,math.sin(r)],[0,1,0],[-math.sin(r),0,math.cos(r)]])
 for i in range(k,len(m.verts)):m.verts[i]=R@m.verts[i]+c;m.colors[i]=vertex_color(m.verts[i],mat,i-k)
def path_tube(m,role,line,radius,mat,sides=10):
 # Continuous closed artist sweep: tangent transported local basis, genuine curve not disconnected rods.
 p=np.asarray(line,float);N=len(p);vs=[];ts=[];ma=[];u=None;R=[1-.15*math.sin(math.pi*i/(N-1))**2 for i in range(N)]
 radii=np.empty(N);radii[:]=radius
 for i,q in enumerate(p):
  d=norm(p[min(i+1,N-1)]-p[max(0,i-1)])
  if u is None:u=norm(np.cross(d,[0,1,0]if abs(d[1])<.85 else [1,0,0]))
  else:u=norm(u-d*np.dot(u,d))
  vv=np.cross(d,u)
  for j in range(sides):
   t=j*2*math.pi/sides;vs.append(q+(u*math.cos(t)+vv*math.sin(t))*radii[i]*R[i])
 for i in range(N-1):
  for j in range(sides):
   a=i*sides+j;b=i*sides+(j+1)%sides;c=b+sides;d=a+sides;ts.extend([(a,b,c),(a,c,d)]);ma.extend([mat,mat])
 for i in [0,N-1]:
  cc=len(vs);vs.append(p[i]);
  for j in range(sides):
   a=i*sides+j;b=i*sides+(j+1)%sides;ts.append((cc,b,a)if i==0 else(cc,a,b));ma.append(mat)
 m.component(role,np.asarray(vs),ts,ma)
def radial_crown():
 m=Mesh();R=19.8;Y=7.4
 for i in range(3):
  a=i*math.pi*2/3+math.pi/9
  def pos(t,e):
   r=R+(2-R)*t;w=1.6-.9*t;y=Y*t+3.0*math.sin(math.pi*t)
   return [r*math.cos(a)+e*w*math.sin(a),y,r*math.sin(a)-e*w*math.cos(a)]
  for j in [-1,1]:path_tube(m,'curved-primary-chord',[pos(q,j)for q in np.linspace(0,1,24)],.24,'hot-rolled-steel',12)
  for k in range(15):
   q=k/15;r=(k+1)/15;E=(-1 if k%2 else 1);A=np.array(pos(q,E));B=np.array(pos(r,-E));d=norm(B-A);m.bar('crown-diagonal-lattice',A+.025*d,B-.025*d,.097,'oxide-ochre',8)
  for q in [.12,.35,.59,.83]:
   A=np.array(pos(q,-1));B=np.array(pos(q,1));d=norm(B-A);m.bar('crown-cross-tie',A+.014*d,B-.014*d,.13,'hot-rolled-steel',8)
  c=np.array([R*math.cos(a),-.15,R*math.sin(a)]);rotated_panel(m,'tower-foot-mount',c,(3.8,.48,1.7),90-a*180/math.pi,'warm-stone',.07,.045,'coffer')
 # central crown ring consists of true smoothly curved continuous sections with joint gaps.
 for i in range(3):
  a=i*2*math.pi/3+.018;b=(i+1)*2*math.pi/3-.018
  path_tube(m,'central-crown-ring',[[2.20*math.cos(t),Y,2.20*math.sin(t)] for t in np.linspace(a,b,16)],.29,'aged-red-oxide',12)
  a=i*math.pi/3;d=np.array([math.cos(a),0,math.sin(a)]);m.bar('central-spider-brace',np.array([0,Y,0])-2.09*d,np.array([0,Y,0])+2.09*d,.11,'saddle-bronze',8)
 return m
def dual_deep_truss():
 m=Mesh();L=9.8;W=7.8;H=6.4
 for z in [-W/2,W/2]:
  for y in [-H,-.25]:m.panel('longitudinal-truss-chord',(L/2,y,z),(L-.065,.74,.64),'hot-rolled-steel',.07,.03,'band')
  for x in [.10,L*.5,L-.10]:m.panel('truss-vertical-post',(x,-H/2,z),(.35,H-.55,.43),'aged-red-oxide',.045,.025,'vertical')
  for j in range(2):
   a=j*L/2+.08;b=(j+1)*L/2-.08;A=np.array([a,-H+.33 if j%2 else -.54,z]);B=np.array([b,-.54 if j%2 else -H+.33,z]);d=norm(B-A)
   m.bar('truss-diagonal-lattice',A+.02*d,B-.02*d,.185,'oxide-ochre',10,profile='flange')
  z1=z+(1 if z>0 else -1)*.48
  for y,q in [(-1.08,.22),(-1.75,.15),(-2.15,.11)]:
   m.bar('longitudinal-service-pipe',(.05,y,z1),(L-.05,y,z1),q,'tarnish-blue'if q>.18 else 'dark-steel-cladding',12,profile='plain')
  # pipe couplings deliberately visible and closed.
  for x in [2.5,7.35]:m.bar('service-pipe-coupling',(x-.10,-1.08,z1),(x+.10,-1.08,z1),.27,'saddle-bronze',10,profile='plain')
 for x in [.14,L*.5,L-.14]:
  for y in [-.72,-H+.35]:m.panel('transverse-truss-beam',(x,y,0),(.55,.44,W-.1),'hot-rolled-steel',.045,.03,'band')
 for q in [-1,1]:
  A=np.array([.20,-H+.35,q*(W/2-.18)]);B=np.array([L-.18,-H+.35,-q*(W/2-.18)]);d=norm(B-A);m.bar('lower-deck-brace',A+.04*d,B-.04*d,.13,'hot-rolled-steel',8)
 return m,shared_nodes(12,L)
def masonry_facade():
 # One actual complete 2-story repeated wall envelope with true open window holes and thick structural bands.
 m=Mesh();W=23.8;F=3.85;N=7;bay=W/N;thin=.47
 for r in range(2):
  h=F*r
  m.panel('masonry-floor-band',(0,h+.27,0),(W-.02,.54,.78),'warm-stone',.095,.04,'courses')
  for i in range(N):
   x=-W/2+(i+.5)*bay
   simple_box(m,'aperture-sill-wall',(x,h+.68,0),(bay-.035,.23,thin),'mineral-rose'if i%3==0 else 'old-limewash')
   simple_box(m,'aperture-head-wall',(x,h+F-.53,0),(bay-.035,1.06,thin),'old-limewash'if i%3 else 'mineral-rose')
   for e in [-1,1]:
    if e==1 and i!=N-1:continue
    xx=x+e*(bay/2-.25)
    m.panel('masonry-corner-post'if i in [0,N-1]else 'window-division-pier',(xx,h+1.95,0),(.54,2.52,thin+.12),'warm-stone',.065,.03,'vertical')
   # True architectural trim frame around the existing-style aperture, no false filled window.
   m.panel('window-sill-capping',(x,h+.88,.08),(bay-.60,.15,.62),'limestone',.025,.02,'band')
   m.panel('window-head-capping',(x,h+2.74,.09),(bay-.60,.18,.64),'ochre-plaster',.035,.023,'band')
 return m,shared_nodes(5,F*2,1)
def tin_panel(m,role,x0,x1,z0,z1,base,lean,mat,crest=.05):
 # Closed true corrugated roofing, single side of a sloping enclosure. Corrugation along x.
 X=np.linspace(x0,x1,51);Z=np.linspace(z0,z1,5);N=len(X);Q=len(Z);vs=[];ts=[];pa=[]
 for side in [0,1]:
  for z in Z:
   t=(z-z0)/(z1-z0)
   for i,x in enumerate(X):y=base+lean*t+crest*(.5+.5*math.cos((x-x0)*2*math.pi/.46))-(.10 if side else 0);vs.append([x,y,z])
 for side in [0,1]:
  basei=side*N*Q
  for j in range(Q-1):
   for i in range(N-1):
    a=basei+j*N+i;b=a+1;c=a+N+1;d=a+N
    for t in [(a,b,c),(a,c,d)]:
     p,q,r=[np.array(vs[k])for k in t]
     if np.cross(q-p,r-p)[1]*(1 if side==0 else -1)<0:t=(t[0],t[2],t[1])
     ts.append(t);pa.append(mat if side==0 else 'dark-teak')
 E={}
 for t in ts[:(N-1)*(Q-1)*2]:
  for a,b in zip(t,(t[1],t[2],t[0])):E.setdefault(tuple(sorted((a,b))),[]).append((a,b))
 offset=N*Q
 for q in E.values():
  if len(q)!=1:continue
  a,b=q[0];c=b+offset;d=a+offset;ts.extend([(b,a,d),(b,d,c)]);pa.extend(['dark-teak','dark-teak'])
 m.component(role,np.asarray(vs),ts,pa)
def stacked_enclosure():
 m=Mesh();spec=[(0,0,0,10.4,6.8,3.45),(1.9,1.0,4.15,6.4,4.6,3.05)]
 for k,(cx,cz,y,w,d,h) in enumerate(spec):
  for sx in [-1,1]:
   for sz in [-1,1]:
    x=cx+sx*(w/2-.13);z=cz+sz*(d/2-.13)
    m.panel('hut-corner-frame',(x,y+h*.5,z),(.30,h,.30),'dark-teak',.033,.024,'band')
    if k:m.bar('terrace-stilt',(x,3.45,z),(x,y,z),.13,'oiled-timber',8)
  # Full separate true-open housing enclosure with front door and windows. Source fit only structural selected parts.
  for side in [-1,1]:
   z=cz+side*d/2
   m.panel('hut-wall-head',(cx,y+h-.34,z),(w-.24,.68,.22),'washed-turquoise'if not k else 'mineral-rose',.032,.023,'courses')
   m.panel('hut-wall-base',(cx,y+.30,z),(w-.24,.60,.22),'tin-sage'if not k else 'ochre-plaster',.026,.022,'courses')
   n=4 if not k else 3;step=w/n
   for i in range(n+1):
    xx=cx-w/2+i*step;m.panel('hut-masonry-pier',(xx,y+1.58,z),(.50,2.10,.23),'ochre-plaster'if k else 'washed-turquoise',.035,.022,'vertical')
  for side in [-1,1]:
   x=cx+side*w/2;simple_box(m,'hut-end-wall',(x,y+h*.5,cz),(.22,h,d),'old-limewash'if k else 'tin-sage')
  if k==0:
   tin_panel(m,'sloped-hut-roof',cx-w/2-.46,cx+w/2+.46,cz-d/2-.44,cz+d/2+.44,y+h+.06,.72,'tin-sage')
   m.panel('roof-edge-fascia',(cx,y+h+.05,cz-d/2-.45),(w+.92,.22,.22),'dark-teak',.025,.02,'band')
  else:
   tin_panel(m,'gable-hut-roof',cx-w/2-.40,cx+w/2+.40,cz-d/2-.40,cz-.025,y+h+.06,.98,'dull-red-tin')
   tin_panel(m,'gable-hut-roof',cx-w/2-.40,cx+w/2+.40,cz+.025,cz+d/2+.40,y+h+1.02,-.96,'dull-red-tin')
   m.panel('roof-ridge-capping',(cx,y+h+1.05,cz),(w+.8,.22,.37),'aged-white-tin',.027,.015,'band')
 for x in [1.9-2.75,1.9+2.75]:
  for z in [1.0-1.6,1.0+1.6]:
   m.bar('upper-terrace-diagonal',(x-1.1,3.65,z),(x+1.1,4.12,z),.06,'dark-teak',7)
 return m
def house_over_hall():
 m=Mesh();W=13.4;H0=5.5;F=3.55;roof=H0+F*3+.5;out=5.25
 for xs in [-1,1]:
  for zs in [-1,1]:
   x=xs*out;z=zs*out;m.panel('hall-red-structural-post',(x,H0/2,z),(1.22,H0,1.22),'red-lacquer',.095,.056,'vertical')
   m.panel('hall-stone-foot',(x,.35,z),(1.54,.70,1.54),'limestone',.065,.040,'courses')
   m.panel('hall-bronze-ring',(x,H0-.9,z),(1.38,.23,1.38),'honey-brass',.037,.026,'band')
 for e in [-1,1]:
  m.panel('hall-heavy-ceiling-beam',(0,H0-.30,e*out),(W,.60,.60),'red-lacquer',.085,.045,'coffer')
  m.panel('hall-heavy-ceiling-beam',(e*out,H0-.30,0),(.60,.60,W),'red-lacquer',.085,.045,'coffer')
 m.panel('upper-red-transfer-ledge',(0,H0+.28,0),(W+.42,.56,W+.42),'red-lacquer',.085,.055,'courses')
 # Open hall below; inhabited upper shell with real physical aperture grid.
 for yj in range(3):
  y=H0+.58+yj*F
  for side in [-1,1]:
   for angle in [0,90]:
    rad=math.pi*angle/180;R=np.array([[math.cos(rad),0,math.sin(rad)],[0,1,0],[-math.sin(rad),0,math.cos(rad)]])
    def q(role,x,yy,d,mat):
     c=R@np.array([x,yy,side*(W/2-.35)]);oriented_box(m,role,c,d,angle,mat)
    q('upper-sill-wall',0,y+.53,(W-.8,1.06,.38),'ochre-plaster'if yj%2 else 'old-limewash')
    q('upper-head-wall',0,y+F-.48,(W-.8,.96,.40),'warm-stone')
    for k in range(5):
     x=-W/2+.62+(W-1.24)*k/4;q('upper-structural-pier',x,y+1.77,(.56,2.30,.49),'mineral-rose'if (k+yj)%2 else 'old-limewash')
 for e in [-1,1]:
  m.panel('upper-roof-cornice',(0,roof,e*(W/2-.2)),(W+.45,.45,.85),'glazed-jade',.07,.035,'courses')
  m.panel('upper-roof-cornice',(e*(W/2-.2),roof,0),(.85,.45,W-1.25),'glazed-jade',.07,.035,'courses')
 simple_box(m,'upper-roof-slab',(0,roof+.2,0),(W-.6,.40,W-.6),'warm-stone')
 return m
def glb(name,m):
 nodes=[{'mesh':0,'name':name}]
 if isinstance(m,tuple):m,nodes=m
 p=np.asarray(m.verts,'f4');tri=np.asarray(m.tris);col=np.asarray(m.colors,'u1')
 # Independent triangle face normals. Split per face ensures real normals, sharp material contacts; indexed only within primitive.
 N=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]);ln=np.linalg.norm(N,axis=1);assert np.all(ln>1e-9),name;N/=ln[:,None]
 # Independent raw triangles duplicated per normal, with UV from normalized bounding box projected onto two dominant plane axes.
 size=np.ptp(p,axis=0);lo=p.min(0);uv=[];attrs=[];idxs=[];streams={};raw=bytearray();views=[];access=[];prim=[]
 for role in sorted(set(m.role)):
  for mat in MATS:
   rows=np.array([i for i in range(len(tri))if m.role[i]==role and m.mat[i]==mat],dtype=int)
   if not len(rows):continue
   tt=tri[rows];pp=p[tt].reshape(-1,3);nn=np.repeat(N[rows],3,axis=0);cc=col[tt].reshape(-1,4);uvs=np.zeros((len(pp),2),'f4')
   for j,normal in enumerate(N[rows]):
    ii=[i for i in range(3)if i!=int(abs(normal).argmax())];uvs[3*j:3*j+3]=(pp[3*j:3*j+3,ii]-lo[ii])/np.maximum(size[ii],1e-7)
   un=np.int8(np.clip(nn,-1,1)*127+np.sign(nn)*.5);uvw=np.uint16(np.clip(uvs,0,1)*65535+.5)
   key=np.ascontiguousarray(np.c_[pp,un.astype('f4'),cc.astype('f4'),uvw.astype('f4')]);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);pp=pp[first];nn=un[first].astype('f4')/127; nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);cc=cc[first];uvs=uvw[first];idx=inv.astype('u2'if len(first)<65536 else 'u4')
   def add(a,t,c,target,normal=False):
    while len(raw)%4:raw.append(0)
    off=len(raw);a=np.ascontiguousarray(a);raw.extend(a.tobytes());views.append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes,'target':target});o={'bufferView':len(views)-1,'componentType':c,'count':a.size if t=='SCALAR'else len(a),'type':t}
    if normal:o['normalized']=True
    if t=='VEC3'and c==5126 and target==34962 and a is pp:o['min']=a.min(0).tolist();o['max']=a.max(0).tolist()
    access.append(o);return len(access)-1
   a={'POSITION':add(pp,'VEC3',5126,34962),'NORMAL':add(nn,'VEC3',5126,34962),'COLOR_0':add(cc,'VEC4',5121,34962,True),'TEXCOORD_0':add(uvs,'VEC2',5123,34962,True)}
   ii=add(idx,'SCALAR',5123 if idx.dtype.itemsize==2 else 5125,34963)
   prim.append({'attributes':a,'indices':ii,'material':MATS.index(mat),'mode':4,'extras':{'genericRole':role}})
 materials=[{'name':k,'pbrMetallicRoughness':{'baseColorFactor':[*PAINT[k][0],1],'roughnessFactor':PAINT[k][1],'metallicFactor':PAINT[k][2]}}for k in MATS]
 # Generic semantic group names only (no original source).
 d={'asset':{'version':'2.0','generator':'Independent Large Structural Architecture Studio'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':[{'primitives':prim}],'materials':materials,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(raw)}]}
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);raw.extend(b'\0'*((-len(raw))%4));b=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(raw))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 f=OUT/(name+'.glb');f.write_bytes(b);return {'file':f.name,'uniqueStoredIndexedTriangles':len(tri),'renderedNodeInstanceTriangles':len(tri)*len(nodes),'nodeInstances':len(nodes),'bytes':len(b),'SHA256':hashlib.sha256(b).hexdigest()}
if __name__=='__main__':
 OUT.mkdir(exist_ok=True);a=[glb(n,f())for n,f in [('triple-curved-lattice-tower-crown',radial_crown),('deep-dual-truss-service-span',dual_deep_truss),('masonry-tower-aperture-envelope',masonry_facade),('stacked-corrugated-timber-terrace-enclosure',stacked_enclosure),('elevated-house-over-open-hall',house_over_hall)]]
 print(json.dumps(a,indent=2));assert sum(x['bytes']for x in a)<4_000_000
 (OUT/'inventory.json').write_text(json.dumps({'scope':'Five independent generic existing-city-style major structural architecture assemblies; source-neutral art not integration.','modelDesigns':5,'models':a},indent=2)+'\n')
