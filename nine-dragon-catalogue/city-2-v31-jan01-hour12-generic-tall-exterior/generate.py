"""Independent generic tall exterior architecture studies. No city inputs."""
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
 'smoke-tin':([.24,.28,.27],.74,.61),'dark-steel-cladding':([.11,.17,.15],.83,.57)}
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
def mast():
 m=Mesh(); H=36.;ys=np.linspace(.7,H,9);w=lambda y:4.5-3.15*y/H
 def at(k,y):a=[(-1,-1),(1,-1),(1,1),(-1,1)][k%4];return [a[0]*w(y),y,a[1]*w(y)]
 for k in range(4):
  A,B=at(k,.65),at(k,H)
  m.panel('footing',(A[0],.4,A[2]),(2.55,.8,2.55),'warm-stone',.04,.09,'courses')
  m.bar('primary-chord',A,B,.56,'aged-red-oxide',sides=4,profile='flange')
  for j in range(len(ys)-1):
   a,b=ys[j:j+2];A=np.array(at(k,b));B=np.array(at(k+1,b));d=norm(B-A);m.bar('cross-tie',A+.035*d,B-.035*d,.15,'oxide-ochre',sides=8)
   A=np.array(at(k,a));B=np.array(at(k+1,b));d=norm(B-A);m.bar('diagonal-brace',A+.035*d,B-.035*d,.11,'hot-rolled-steel',sides=6,profile='slim')
   A=np.array(at(k+1,a));B=np.array(at(k,b));d=norm(B-A);m.bar('diagonal-brace',A+.035*d,B-.035*d,.11,'hot-rolled-steel',sides=6,profile='slim')
 return m
def hanging():
 m=Mesh();w=8.4;h=4.6;out=5.8
 for x in [-w/2,w/2]:
  m.bar('suspension-upright',(x,-1,out),(x,4*h+2,out),.19,'aged-red-oxide',sides=10)
  for j in range(4):
   y=j*h;m.bar('cantilever-chord',(x,y,0),(x,y,out),.17,'oxide-ochre',8)
   m.bar('cantilever-diagonal',(x,y-(3.1 if j==0 else 1.8),0),(x,y,out*.72),.14,'hot-rolled-steel',8)
 for j in range(4):
  y=j*h;m.bar('outer-cross-tie',(-w/2,y,out),(w/2,y,out),.17,'aged-red-oxide',8)
  m.panel('wall-side-bearing',(0,y,0),(w,.22,.36),'hot-rolled-steel',.022,.025,'band')
  if j%2==0:m.bar('inner-cross-tie',(-w/2,y,out*.45),(w/2,y,out*.45),.11,'hot-rolled-steel',6)
 return m
def ward():
 m=Mesh();w=13.4;half=4.1;h=14.8;spring=6.5;rise=4.1
 for sign in [-1,1]:
  cw=(w/2-half);x=sign*(half+cw/2)
  m.panel('pier',(x,h/2,0),(cw,h,2.3),'limestone',.16,.065,'courses')
  m.panel('pier-plinth',(x,.57,0),(cw+.1,1.15,2.45),'glazed-jade',.06,.065,'band')
  m.panel('pier-cornice',(x,h-.54,0),(cw+.16,1.08,2.48),'warm-stone',.09,.08,'coffer')
 # Complete carved arch with void; 14 voussoirs and spandrel mass above, true openings remain geometry.
 for j in range(14):
  a=j*math.pi/14+.003;b=(j+1)*math.pi/14-.003
  L=lambda t:(-half*math.cos(t),spring+rise*math.sin(t))
  O=lambda t:(-(half+.75)*math.cos(t),spring+(rise+.78)*math.sin(t))
  aa,bb=L(a),L(b);cc,dd=O(b),O(a)
  # q CCW in XY. Wedge face intrinsically sculpted inward.
  m.wedge('arch-voussoir',[aa,bb,cc,dd],2.4,'glazed-jade'if j%4==1 else 'warm-stone',.09)
  # fill top with true independent arch geometry, not a false sealed wall
  m.wedge('upper-spandrel',[dd,cc,(cc[0],h),(dd[0],h)],2.09,'limestone',.13)
 return m
def foundry():
 m=Mesh();H=21.;Z=27.;W=21.5
 for x in [-W/2,W/2]:
  for z in [-Z/2,-Z/6,Z/6,Z/2]:
   # Independent industrial I-section.
   for k in [-.32,.32]:m.panel('column-flange',(x,H/2,z+k),(.62,H,.11),'hot-rolled-steel',.03,.022,'band')
   m.panel('column-web',(x,H/2,z),(.13,H,.53),'aged-red-oxide',.017,.014,'vertical')
   m.panel('column-footing',(x,.33,z),(1.35,.66,1.35),'warm-stone',.06,.03,'courses')
  for yy,hh in [(7,5),(18.5,3.8)]:
   for j in range(6):
    z=-Z/2+(j+.5)*Z/6;m.panel('cladding',(x,yy,z),(.22,hh,Z/6-.04),'smoke-tin'if j%3 else 'dark-steel-cladding',.035,.019,'corrugated')
 for z in [-Z/2,-Z/6,Z/6,Z/2]:
  for y in [H,H-2.6]:m.bar('roof-truss-chord',(-W/2,y,z),(W/2,y,z),.19,'hot-rolled-steel',sides=4)
  for i in range(10):
   a=-W/2+i*W/10;b=a+W/10;m.bar('roof-truss-lattice',(a,H-(2.6 if i%2 else 0),z),(b,H-(0 if i%2 else 2.6),z),.095,'aged-red-oxide',6)
 return m
def bridge():
 m=Mesh();l=30.;h=7.
 for side in [-1,1]:
  z=side*5.2
  m.panel('upper-stone-fascia',(0,h-.55,z),(l,1.1,.74),'limestone',.12,.07,'courses')
  m.panel('upper-bronze-edge',(0,h-1.24,z),(l,.28,.68),'saddle-bronze',.07,.045,'band')
  m.panel('lower-stone-spine',(0,.42,z),(l,.84,.76),'warm-stone',.095,.05,'coffer')
  for i in range(8):
   x=-l*.47+i*l*.94/7;m.panel('bridge-stone-rib',(x,(h-1.35+.75)/2,z),(.74,h-2.10,.67),'aged-plaster',.1,.052,'vertical')
 return m
def glb(name,m):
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
 d={'asset':{'version':'2.0','generator':'Independent Exterior Architecture Studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'primitives':prim}],'materials':materials,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(raw)}]}
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);raw.extend(b'\0'*((-len(raw))%4));b=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(raw))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 f=OUT/(name+'.glb');f.write_bytes(b);return {'file':f.name,'triangles':len(tri),'bytes':len(b),'SHA256':hashlib.sha256(b).hexdigest()}
if __name__=='__main__':
 OUT.mkdir(exist_ok=True);a=[glb(n,f())for n,f in [('tapered-four-leg-oxide-mast',mast),('four-deck-suspension-bracket-bank',hanging),('carved-elliptical-stone-arch',ward),('riveted-industrial-hall-frame',foundry),('stone-ribbed-bridge-fascia-bank',bridge)]]
 print(json.dumps(a,indent=2));assert sum(x['bytes']for x in a)<4_000_000
 (OUT/'inventory.json').write_text(json.dumps({'scope':'Five independent generic architectural studies; no original source references or integration.','modelDesigns':5,'models':a},indent=2)+'\n')
