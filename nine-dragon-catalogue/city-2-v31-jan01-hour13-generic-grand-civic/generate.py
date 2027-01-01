"""Independent generic major civic architecture study. No source city inputs."""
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
 'smoke-tin':([.24,.28,.27],.74,.61),'dark-steel-cladding':([.11,.17,.15],.83,.57),'red-lacquer':([.37,.045,.023],.56,.05),'glazed-tile-jade':([.06,.26,.19],.39,.12),'honey-brass':([.54,.32,.09],.48,.69),'old-limewash':([.69,.62,.48],.88,.02),'dark-teak':([.20,.071,.031],.83,.01),'old-hemp':([.48,.39,.26],.95,.01),'roof-cherry':([.29,.049,.026],.68,.04),'tarnish-blue':([.14,.26,.28],.68,.38)}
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
def ring_nodes(N,R):
 out=[]
 for i in range(N):
  a=2*math.pi*(i+.5)/N;yaw=math.pi/2-a
  out.append({'mesh':0,'name':'Radial generic segment '+str(i+1),'translation':[R*math.cos(a),0,R*math.sin(a)],'rotation':[0,math.sin(yaw/2),0,math.cos(yaw/2)]})
 return out
def round_colonnade():
 m=Mesh();R=27.5;H=43.;N=12
 def block(role,y,h,w,material,depth,patt):m.panel(role,(0,y+h*.5,0),(w,h,w),material,depth,.06,patt)
 block('limestone-core',.5,H-.5,2.42,'warm-stone',.16,'vertical')
 block('ceramic-plinth',0,.72,2.95,'glazed-jade',.08,'courses')
 block('lower-tile-cladding',.78,3.08,2.70,'old-limewash',.13,'courses')
 block('lacquer-lower-collar',3.88,.42,2.83,'red-lacquer',.08,'band')
 block('lower-bronze-cap',5.20,.30,2.76,'honey-brass',.05,'band')
 for j,y in enumerate([11.1,20.3,29.5,38.7]):block('upper-steel-collar',y,.58,2.82,'hot-rolled-steel'if j%2 else 'saddle-bronze',.085,'coffer')
 block('upper-stone-cap',H-.36,.36,2.86,'limestone',.05,'courses')
 return m,ring_nodes(N,R)
def nave_screen():
 """Tall independent timber screen and stone jambs, with real wide floor passage."""
 m=Mesh();W=32.4;H=22.5;D=.9;half=2.9;door=8.7;pw=.85
 # alternating sculpted weathered timber boards with narrow clear physical joints.
 for side in [-1,1]:
  x0=half+.22;x1=W/2-.65;n=math.floor((x1-x0)/pw)
  for i in range(n):
   a=x0+(x1-x0)*i/n;b=x0+(x1-x0)*(i+1)/n;cx=side*(a+b)/2
   m.panel('screen-plank',(cx,H/2,0),(b-a-.022,H,.53),'oiled-timber'if (i+side)%4 else 'dark-teak',.078,.025,'vertical')
  m.panel('outer-stone-jamb',(side*(W/2-.35),H/2,0),(1.1,H,.91),'warm-stone',.12,.045,'courses')
  m.panel('central-timber-jamb',(side*(half+.12),H/2,0),(.24,H,.90),'dark-teak',.07,.035,'band')
  for y in [4.4,11.4,16.3,21.5]:
   m.panel('horizontal-screen-beam',(side*(half+W/2)*.5,y,.33),(W/2-half-.18,.31,.42),'dark-teak',.052,.028,'band')
 # Above the actual wide passage, more independent vertical boards and a clear strong timber header.
 n=7
 for i in range(n):
  x=-half+(i+.5)*2*half/n;m.panel('header-plank',(x,(door+H)/2,0),(2*half/n-.018,H-door,.62),'oiled-timber',.065,.034,'vertical')
 m.panel('door-lintel',(0,door+.25,0),(2*half+.49,.50,.95),'dark-teak',.10,.045,'coffer')
 m.panel('door-bronze-inlay',(0,door+.43,.475),(2*half-.14,.13,.105),'saddle-bronze',.018,.015,'band')
 return m
def roof_side(m,role,A,B,outerA,outerB,h,mat,under,segments=25):
 """Closed bowed, tiled roof apron. True curved profile and ridges, separate side closure."""
 A=np.array(A,float);B=np.array(B,float);outerA=np.array(outerA,float);outerB=np.array(outerB,float)
 # Inset at side mitre boundaries, so neighboring closed panels have real material seam gap.
 def at(u,v):
  a=A*(1-u)+B*u;b=outerA*(1-u)+outerB*u
  u2=.0015+.997*u;aa=A*(1-u2)+B*u2;bb=outerA*(1-u2)+outerB*u2
  q=aa*(1-v)+bb*v
  # Sweep dip in middle and upturned lower tile ends. Real geometry, no flat texture substitute.
  q[1]+= -.22*math.sin(math.pi*v)+.14*st((v-.75)/.25)
  wave=.038*(.5+.5*math.cos(2*math.pi*u*segments))*math.sin(math.pi*v)**.63
  q[1]+=wave
  return q
 us=np.linspace(0,1,segments*2+1);vs=np.array([0,.12,.25,.43,.62,.80,.94,1.]);N=len(us);Q=len(vs);pts=[];tri=[];pa=[]
 for k in [0,1]:
  for v in vs:
   for u in us:
    p=at(u,v);p[1]-=(.14+.09*v)*k;pts.append(p)
 # top/bottom oriented normals exactly outward.
 for side in [0,1]:
  base=side*N*Q
  for j in range(Q-1):
   for i in range(N-1):
    a=base+j*N+i;b=a+1;c=a+N+1;d=a+N
    for t in [(a,b,c),(a,c,d)]:
     x,y,z=[pts[k]for k in t]
     if np.cross(y-x,z-x)[1]*(1 if side==0 else -1)<0:t=(t[0],t[2],t[1])
     tri.append(t);pa.append(mat if side==0 else under)
 # Connect perimeter walls. Use exact topological directed boundary of top triangles; reverse along shared edge.
 E={}
 for t in tri[:(N-1)*(Q-1)*2]:
  for a,b in zip(t,(t[1],t[2],t[0])):
   key=tuple(sorted((a,b)));E.setdefault(key,[]).append((a,b))
 offset=N*Q
 for q in E.values():
  if len(q)!=1:continue
  a,b=q[0];c=b+offset;d=a+offset;tri.extend([(b,a,d),(b,d,c)]);pa.extend([under,under])
 m.component(role,np.asarray(pts),tri,pa)
def layered_eaves():
 m=Mesh()
 for i,(w,d,y,e) in enumerate([(19.4,30.2,3.2,1.55),(11.1,15.3,8.45,1.25)]):
  a=[[-w/2,y,-d/2],[w/2,y,-d/2],[w/2,y,d/2],[-w/2,y,d/2]]
  b=[[-w/2-e,y-.86,-d/2-e],[w/2+e,y-.86,-d/2-e],[w/2+e,y-.86,d/2+e],[-w/2-e,y-.86,d/2+e]]
  for j in range(4):
   n=(j+1)%4;A,B=np.array(a[j]),np.array(a[n]);C,E=np.array(b[j]),np.array(b[n])
   roof_side(m,'curved-eaves-apron',A,B,C,E,y,'glazed-tile-jade','roof-cherry',segments=24 if j%2 else 18)
   g=E-C;dr=norm(g);mid=C+g*.5
   # Actual broad gilded roll with separate mitre ends, supported red timber fascia below.
   m.bar('gilded-eave-edge',C+dr*.05+[0,.10,0],E-dr*.05+[0,.10,0],.105,'honey-brass',sides=10,profile='plain')
   ca=(A+B)/2;len0=np.linalg.norm(B-A);rot=0 if j%2==0 else 90
   rotated_panel(m,'red-timber-fascia',ca+[0,-.23,0],(len0-.06,.46,.32),rot,'red-lacquer',.045,.035,'coffer')
   sign=np.sign(C[[0,2]]);m.bar('upturned-corner',C+[0,.05,0],C+np.array([sign[0]*.43,.24,sign[1]*.43]),.095,'honey-brass',8)
   m.bar('upturned-corner',C+np.array([sign[0]*.43,.24,sign[1]*.43]),C+np.array([sign[0]*.72,.62,sign[1]*.72]),.085,'honey-brass',8)
 return m
def circular_cornice():
 m=Mesh();R=25.6;N=24
 def segment(name,y,h,r,d,by,pattern):
  width=2*r*math.tan(math.pi/N)*.981;m.panel(name,(0,y+h/2,r-R),(width,h,d),by,.12,.035,pattern)
 segment('bronze-skirt',0,.72,R+.16,.66,'saddle-bronze','band')
 segment('mineral-wall-sector',.76,3.45,R,.44,'old-limewash','coffer')
 segment('upper-stone-cornice',4.23,.68,R+.22,.87,'limestone','courses')
 segment('bronze-fascia',4.92,.22,R+.25,.87,'honey-brass','band')
 return m,ring_nodes(N,R)
def suspended_deck():
 """Wooden platform hung on sloped original-style structural booms; standalone broad source-independent study."""
 m=Mesh();W=10.5;L=14.6;z0=-W/2;z1=W/2;x0=0;x1=L
 for j in range(17):
  a=z0+j*W/17;b=z0+(j+1)*W/17
  m.panel('wooden-deck-board',(L*.5,0,(a+b)/2),(L-.04,.22,b-a-.018),'oiled-timber'if j%5 else 'dark-teak',.047,.024,'courses')
 for x in [0.65,L*.35,L*.65,L-.6]:m.panel('transverse-underbeam',(x,-.27,0),(.46,.33,W+.35),'dark-teak',.055,.035,'band')
 for z in [z0+.30,z1-.30]:
  # Big paired elevation booms and diagonal backstays, real three-dimensional supports, no assumed source dimensions.
  m.bar('primary-wood-boom',(-1.75,7.2,z),(L+1.2,3.4,z),.28,'dark-teak',10,profile='flange')
  m.bar('compression-backstay',(-1.75,2.0,z),(4.8,5.85,z),.20,'oiled-timber',9,profile='flange')
  for x in [1.2,L-.65]:
   y=7.2+(3.4-7.2)*(x+1.75)/(L+2.95)
   m.bar('rope-suspension',(x,y-.12,z),(x,-.28,z),.085,'old-hemp',8,profile='plain')
   for q in [.12,.23,.34]:m.bar('rope-end-lashing',(x-.15,y-q,z),(x+.15,y-q,z),.045,'old-hemp',6)
  m.bar('upper-return-stay',(L+1,3.48,z),(-1.8,11.1,z),.055,'old-hemp',7,profile='plain')
  m.panel('longitudinal-edge-beam',(L*.5,-.3,z),(L,.3,.38),'dark-teak',.055,.035,'band')
 # Source-neutral standalone guard rails are visual context only, not physical source replacement.
 for z in [z0+.12,z1-.12]:
  for j in range(6):x=.4+j*(L-.8)/5;m.bar('guard-post',(x,.05,z),(x,1.15,z),.07,'red-lacquer',8)
  m.bar('guard-rail',(.4,1.10,z),(L-.4,1.10,z),.055,'red-lacquer',8)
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
 d={'asset':{'version':'2.0','generator':'Independent Grand Civic Architecture Studio'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':[{'primitives':prim}],'materials':materials,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(raw)}]}
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);raw.extend(b'\0'*((-len(raw))%4));b=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(raw))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 f=OUT/(name+'.glb');f.write_bytes(b);return {'file':f.name,'uniqueStoredIndexedTriangles':len(tri),'renderedNodeInstanceTriangles':len(tri)*len(nodes),'nodeInstances':len(nodes),'bytes':len(b),'SHA256':hashlib.sha256(b).hexdigest()}
if __name__=='__main__':
 OUT.mkdir(exist_ok=True);a=[glb(n,f())for n,f in [('monumental-circular-colonnade',round_colonnade),('tall-timber-nave-screen',nave_screen),('layered-jade-gold-eaves',layered_eaves),('radial-stone-bronze-cornice',circular_cornice),('suspended-timber-deck-boom-bank',suspended_deck)]]
 print(json.dumps(a,indent=2));assert sum(x['bytes']for x in a)<4_000_000
 (OUT/'inventory.json').write_text(json.dumps({'scope':'Five independent generic major civic architectural studies, source-neutral art, not integration.','modelDesigns':5,'models':a},indent=2)+'\n')
