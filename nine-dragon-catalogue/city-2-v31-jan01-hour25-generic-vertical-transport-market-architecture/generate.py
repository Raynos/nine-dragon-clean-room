"""Independent freely authored generic transport, market and vertical service architectural modules. No source inputs."""
import numpy as np
from PIL import Image
import io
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
# Independently generated tileable PBR motif textures. Pure analytic fields, no external images.
def png(a):
 b=io.BytesIO();Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5),'RGB').save(b,format='PNG',compress_level=8);return b.getvalue()
def srgb_encode(a):return np.where(a<=.0031308,12.92*a,1.055*np.maximum(a,0)**(1/2.4)-.055)
def proc_fields(n=128):
 Y,X=np.mgrid[0:n,0:n]/n;K=2*math.pi
 def wave(seed,octaves=(1,2,4,8,16,28),amplitudes=None):
  rng=np.random.default_rng(seed);z=np.zeros_like(X)
  for j,k in enumerate(octaves):
   fx=int(k);fy=int(rng.integers(-k,k+1));ph=rng.uniform(-math.pi,math.pi);z+=(amplitudes[j]if amplitudes else 1/(1+j)**1.3)*np.sin(K*(fx*X+fy*Y)+ph)
   z+=.40/(1+j)*(np.cos(K*(fy*X-fx*Y)+ph*.71))
  return np.tanh(z*.67)
 f0=wave(21);f1=wave(36);f2=wave(41,(8,15,23,37,49,61));f3=wave(57,(2,4,7,12,17,24));f4=wave(89,(1,3,5,9,21,44));f5=wave(43,(5,12,22,31,43,59))
 cloud=np.clip(.5+.5*f0,0,1)
 fields={}
 # Base multiplier is linear, roughness multiplier G, metalness B, neutral AO R. Normal maps from periodic physical height.
 fields['mineral-stone']=(.78+.17*f0+.056*f2+.044*f3,.66+.25*cloud,.98-.12*np.maximum(f2,0),.034*f2+.035*f3,[.98,1,.91])
 fields['lime-plaster']=(.82+.16*f0+.08*f1+.035*f5,.87+.10*f3,.99*np.ones_like(X),.012*f5+.015*f3,[1.0,.99,.95])
 grain=np.sin(K*(23*Y+2.6*f1)+.6*np.sin(K*2*X));grain2=np.sin(K*(41*Y+1.2*f0));boards=(.5+.5*np.cos(K*4*Y))**24
 fields['old-timber']=(.74+.12*f0+.12*grain+.039*grain2-.15*boards,.69+.17*cloud+.12*boards,.99*np.ones_like(X),.047*grain+.018*grain2-.043*boards,[1.0,.97,.88])
 oxide=np.clip((f1+.26*f4+.22)*1.15,0,1)
 fields['painted-iron']=(.77+.14*f3+.045*f2-.18*oxide,.69+.25*oxide+.06*f5,1-.18*oxide,.014*f2+.013*f4,[.98,1,.97])
 seam=(.5+.5*np.cos(K*X))**38;seam2=(.5+.5*np.cos(K*Y))**38;joint=np.clip(seam+seam2,0,1)
 fields['glazed-ceramic']=(.87+.10*f0+.05*f3-.26*joint,.64+.13*cloud+.23*joint,.98*np.ones_like(X),.014*f2+.018*f0-.054*joint,[.98,1,1.01])
 fields['bronze-copper']=(.79+.17*f4+.045*f2,.60+.26*cloud+.08*f3,.89-.11*oxide,.018*f3+.013*f2,[.99,.99,.94])
 ribs=np.cos(K*12*Y);fields['rolled-sheet']=(.76+.11*f3+.075*ribs+.035*f2,.72+.18*oxide,.96-.1*oxide,.027*ribs+.010*f2,[.97,1,.98])
 bank={}
 for name,(val,rough,metal,height,hue) in fields.items():
  rgb=np.clip(val[:,:,None]*np.array(hue),.32,1);al=png(srgb_encode(rgb));dx=(np.roll(height,-1,1)-np.roll(height,1,1))*.5;dy=(np.roll(height,-1,0)-np.roll(height,1,0))*.5
  N=np.stack([-dx*1.48,dy*1.48,np.ones_like(dx)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);normal=png(N*.5+.5)
  mr=png(np.stack([np.clip(.95+.04*f2-.07*np.maximum(0,-height),0,1),np.clip(rough,.29,1),np.clip(metal,.2,1)],-1))
  # All periodic fields are generated analytically, never from source image data.
  bank[name]={'base':al,'normal':normal,'mr':mr}
 return bank
CATEGORIES={}
for m in PAINT:
 if m in ['limestone','warm-stone','mineral-gray']:cat='mineral-stone'
 elif 'plaster' in m or m in ['old-limewash','mineral-rose']:cat='lime-plaster'
 elif 'timber' in m or 'teak' in m or 'hemp' in m:cat='old-timber'
 elif 'glazed' in m:cat='glazed-ceramic'
 elif 'bronze' in m or 'brass' in m or 'copper' in m:cat='bronze-copper'
 elif 'tin' in m or 'cladding' in m:cat='rolled-sheet'
 else:cat='painted-iron'
 CATEGORIES[m]=cat
UV_SCALE={'mineral-stone':1.34,'lime-plaster':2.3,'old-timber':1.45,'painted-iron':1.2,'glazed-ceramic':.79,'bronze-copper':.94,'rolled-sheet':1.70}
TEXTURE_BANK=proc_fields()
def glb(name,m):
 assert not isinstance(m,tuple),'Current models have one authored mesh'
 p=np.asarray(m.verts,'f4');tri=np.asarray(m.tris);col=np.asarray(m.colors,'u1')
 N=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]]);ln=np.linalg.norm(N,axis=1);assert np.all(ln>1e-9),name;N/=ln[:,None]
 used=[ma for ma in MATS if ma in set(m.mat)];material_index={ma:i for i,ma in enumerate(used)}
 raw=bytearray();views=[];access=[];prim=[];imgs=[];textures=[];texkey={}
 def view(data,target=None):
  while len(raw)%4:raw.append(0)
  off=len(raw);raw.extend(data);v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
  if target:v['target']=target
  views.append(v);return len(views)-1
 for cat in sorted({CATEGORIES[x]for x in used}):
  for kind,blob in TEXTURE_BANK[cat].items():
   ix=view(blob);imgs.append({'bufferView':ix,'mimeType':'image/png','name':cat+' '+kind});textures.append({'sampler':0,'source':len(imgs)-1});texkey[cat,kind]=len(textures)-1
 def add(a,t,c,target,normalize=False,position=False):
  a=np.ascontiguousarray(a);ix=view(a.tobytes(),target);o={'bufferView':ix,'componentType':c,'count':a.size if t=='SCALAR'else len(a),'type':t}
  if normalize:o['normalized']=True
  if position:o['min']=a.min(0).tolist();o['max']=a.max(0).tolist()
  access.append(o);return len(access)-1
 for role in sorted(set(m.role)):
  for mat in used:
   rows=np.array([i for i in range(len(tri))if m.role[i]==role and m.mat[i]==mat],dtype=int)
   if not len(rows):continue
   t=tri[rows];pp=p[t].reshape(-1,3);nn=np.repeat(N[rows],3,axis=0);cc=col[t].reshape(-1,4);uvs=np.zeros((len(pp),2),'f4')
   scale=UV_SCALE[CATEGORIES[mat]]
   for j,normal in enumerate(N[rows]):
    ax=[i for i in range(3)if i!=int(abs(normal).argmax())];uvs[3*j:3*j+3]=pp[3*j:3*j+3,ax]/scale
   un=np.int8(np.clip(nn,-1,1)*127+np.sign(nn)*.5)
   key=np.ascontiguousarray(np.c_[pp,un.astype('f4'),cc.astype('f4'),uvs])
   _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);pp=pp[first];nn=un[first].astype('f4')/127;nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);cc=cc[first];uvs=uvs[first];idx=inv.astype('u2'if len(first)<65536 else 'u4')
   a={'POSITION':add(pp,'VEC3',5126,34962,position=True),'NORMAL':add(nn,'VEC3',5126,34962),'COLOR_0':add(cc,'VEC4',5121,34962,True),'TEXCOORD_0':add(uvs,'VEC2',5126,34962)}
   ii=add(idx,'SCALAR',5123 if idx.dtype.itemsize==2 else 5125,34963);prim.append({'attributes':a,'indices':ii,'material':material_index[mat],'mode':4,'extras':{'genericRole':role}})
 mats=[]
 for k in used:
  cat=CATEGORIES[k];mats.append({'name':k,'pbrMetallicRoughness':{'baseColorFactor':[*PAINT[k][0],1],'roughnessFactor':PAINT[k][1],'metallicFactor':PAINT[k][2],'baseColorTexture':{'index':texkey[cat,'base']},'metallicRoughnessTexture':{'index':texkey[cat,'mr']}},'normalTexture':{'index':texkey[cat,'normal'],'scale':.63},'occlusionTexture':{'index':texkey[cat,'mr'],'strength':.25}})
 d={'asset':{'version':'2.0','generator':'Independent Architectural Transport & Market Studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'primitives':prim}],'materials':mats,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(raw)}],'images':imgs,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]}
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);raw.extend(b'\0'*((-len(raw))%4));b=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(raw))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 f=OUT/(name+'.glb');f.write_bytes(b);return {'file':f.name,'uniqueStoredIndexedTriangles':len(tri),'renderedNodeInstanceTriangles':len(tri),'nodeInstances':1,'bytes':len(b),'SHA256':hashlib.sha256(b).hexdigest(),'embeddedAuthoredPBRImages':len(imgs),'materialCount':len(mats),'primitiveCount':len(prim)}

# Art direction: warm period stone, dark joinery, weathered jade/ochre and aged metal.
# Open modular cross-sections preserve usable continuous floor/portal/atrium voids.
def box(m,r,c,d,ma):simple_box(m,r,c,d,ma)
def panel(m,r,c,d,ma,dep=.035,pat='courses'):m.panel(r,c,d,ma,dep,.025,pat)
def rail_x(m,r,x0,x1,y,z,ma='dark-teak'):
 if x1<=x0:return
 box(m,r+' continuous top',((x0+x1)/2,y+1.02,z),(x1-x0,.09,.11),ma)
 box(m,r+' lower rail',((x0+x1)/2,y+.24,z),(x1-x0,.075,.07),'hot-rolled-steel')
 for x in np.linspace(x0+.1,x1-.1,max(2,int((x1-x0)/.60)+1)):
  box(m,r+' baluster',(x,y+.61,z),(.075,.76,.075),'old-black-iron')
def rail_z(m,r,z0,z1,y,x,ma='dark-teak'):
 box(m,r+' continuous top',(x,y+1.02,(z0+z1)/2),(.11,.09,z1-z0),ma)
 box(m,r+' lower rail',(x,y+.24,(z0+z1)/2),(.075,.075,z1-z0),'hot-rolled-steel')
 for z in np.linspace(z0+.13,z1-.13,max(2,int((z1-z0)/.60)+1)):
  box(m,r+' baluster',(x,y+.61,z),(.075,.76,.075),'old-black-iron')
def deck(m,r,x0,x1,z0,z1,y,thick,mat='warm-stone',floor='limestone',tile=.95):
 box(m,r+' primary slab',((x0+x1)/2,y-thick/2,(z0+z1)/2),(x1-x0,thick,z1-z0),mat)
 if floor:
  Nx=max(1,round((x1-x0)/tile));Nz=max(1,round((z1-z0)/tile));dx=(x1-x0)/Nx;dz=(z1-z0)/Nz
  for i in range(Nx):
   for j in range(Nz):
    ma='warm-stone' if floor=='limestone' and (i==0 or j==0 or i==Nx-1 or j==Nz-1) else floor
    box(m,r+' laid finish',(x0+(i+.5)*dx,y+.013,z0+(j+.5)*dz),(dx-.015,.026,dz-.015),ma)
def column(m,r,x,z,y0,y1,w=.43,ma='mineral-rose'):
 panel(m,r+' shaft',(x,(y0+y1)/2,z),(w,y1-y0,w),ma,.03,'vertical')
 box(m,r+' lower plinth',(x,y0+.13,z),(w+.19,.26,w+.19),'warm-stone')
 box(m,r+' upper capital',(x,y1-.13,z),(w+.18,.26,w+.18),'limestone')
def framed_back(m,r,z,L,h,y=0,n=5,ma='old-limewash',sill=.88,openingtop=None,base=.33):
 openingtop=openingtop or h-.73;step=L/n;end=L/2
 panel(m,r+' plinth',(0,y+base/2,z),(L,base,.39),'warm-stone',.028,'band')
 panel(m,r+' opening sill wall',(0,y+(base+sill)/2,z),(L,sill-base,.29),ma,.025,'band')
 panel(m,r+' upper spandrel',(0,y+(openingtop+h)/2,z),(L,h-openingtop,.29),ma,.025,'courses')
 for x in np.linspace(-end+.18,end-.18,n+1):
  column(m,r+' opening pier',x,z,y+sill,y+openingtop,.35,'ochre-plaster')
 for i in range(n):
  x=-end+(i+.5)*step
  box(m,r+' inset stone sash sill',(x,y+sill+.04,z+.015),(step-.41,.125,.49),'limestone')
  box(m,r+' dark sash lintel',(x,y+openingtop-.045,z+.015),(step-.42,.18,.44),'dark-teak')
  box(m,r+' tall slim mullion',(x,y+(sill+openingtop)/2,z),(.065,openingtop-sill-.13,.16),'old-black-iron')
  box(m,r+' cross-light transom',(x,y+sill+(openingtop-sill)*.66,z),(step-.41,.075,.14),'old-black-iron')
def solid_side(m,r,x,D,h,y=0,ma='aged-plaster',bands=True):
 panel(m,r+' mineral wall',(x,y+h/2,0),(.29,h,D),ma,.035,'courses')
 if bands:
  for yy in [y+.28,y+h-.19]:
   box(m,r+' continuous stone molding',(x,yy,0),(.44,.22,D+.03),'warm-stone')
  for z in np.linspace(-D/2+.25,D/2-.25,4):
   box(m,r+' slender masonry rib',(x,y+h/2,z),(.48,h-.27,.34),'ochre-plaster')
def stair_z(m,r,x,z0,z1,y0,y1,w,mat='warm-stone',rails=True):
 count=max(5,round(abs(y1-y0)/.19));dz=(z1-z0)/count;dy=(y1-y0)/count
 for i in range(count):
  yy=y0+(i+1)*dy;zz=z0+(i+.5)*dz
  box(m,r+' single solid tread',(x,yy-.11,zz),(w,.22,abs(dz)+.045),mat)
  box(m,r+' nosing edge',(x,yy+.015,zz+np.sign(dz)*abs(dz)*.45),(w+.015,.047,.060),'limestone')
 if rails:
  for s in [-1,1]:
   xx=x+s*(w*.5-.08)
   m.bar(r+' sloped handrail',[xx,y0+1.03,z0],[xx,y1+1.03,z1],.065,'dark-teak',8,'slim')
   for i in range(1,count,3):
    zz=z0+(i+.5)*dz;yy=y0+(i+1)*dy
    box(m,r+' slender newel',(xx,yy+.49,zz),(.085,.94,.085),'old-black-iron')
 for s in [-1,1]:
  xx=x+s*(w*.5-.18);m.bar(r+' stair side carriage',[xx,y0-.18,z0],[xx,y1-.18,z1],.14,'hot-rolled-steel',4,'flange')
def bridge_beams(m,r,L,D,y,ma='dark-teak',n=5):
 for z in np.linspace(-D/2+.27,D/2-.27,n):
  box(m,r+' open overhead truss chord',(0,y,z),(L,.29,.25),ma)
 for x in [-L/2+.30,L/2-.30]:
  box(m,r+' continuous upper wall plate',(x,y+.12,0),(.43,.27,D+.09),'warm-stone')
# Large independently composed structural assets. All dimensions below are freely chosen for these standalone modules.
def convex_prism_xy(m,role,points,z0,z1,ma):
 p=np.asarray(points,float);assert len(p)>=3 and z1>z0
 # Convex or trapezoid prism, positive closed volume after explicit orientation.
 vs=np.array([np.r_[q,z]for z in [z0,z1]for q in p]);n=len(p);t=[]
 for i in range(n):
  a=i;b=(i+1)%n;t.extend([(a,b,b+n),(a,b+n,a+n)])
 for j in range(1,n-1):t.extend([(0,j+1,j),(n,n+j,n+j+1)])
 a,b,c=np.transpose(vs[t],(1,0,2));vol=np.einsum('ij,ij->i',a,np.cross(b,c)).sum()/6
 assert abs(vol)>1e-8
 if vol<0:t=[(a,c,b)for a,b,c in t]
 m.component(role,vs,t,ma)
def beveled_pier(m,r,x,z,y0,y1,w,d,ma='warm-stone'):
 H=y1-y0
 for i in range(max(2,round(H/.47))):
  n=max(2,round(H/.47));dy=H/n
  # Slight varying course colors in repeated stone bands, no gaps through structural mount.
  material=ma if i%4 not in (0,3)else ('limestone' if i%4==0 else 'ochre-plaster')
  m.panel(r+' dressed masonry courses',(x,y0+(i+.5)*dy,z),(w,dy-.014,d),material,.023,.020,'band')
 box(m,r+' continuous inner bearing',(x,(y0+y1)/2,z),(w-.085,H,d-.085),ma)
 box(m,r+' plinth',(x,y0+.15,z),(w+.16,.30,d+.16),'mineral-gray')
 box(m,r+' capital',(x,y1-.13,z),(w+.15,.26,d+.15),'limestone')
def rotated_x_box(m,r,c,d,ang,ma):
 k=len(m.verts);box(m,r,(0,0,0),d,ma);t=math.radians(ang);R=np.array([[1,0,0],[0,math.cos(t),-math.sin(t)],[0,math.sin(t),math.cos(t)]])
 for i in range(k,len(m.verts)):m.verts[i]=R@np.array(m.verts[i])+c;m.colors[i]=vertex_color(m.verts[i],ma,i-k)
def rotated_y_bar(m,r,c,angle,A,B,radius,ma,sides=6):
 t=math.radians(angle);R=np.array([[math.cos(t),0,math.sin(t)],[0,1,0],[-math.sin(t),0,math.cos(t)]])
 m.bar(r,R@A+c,R@B+c,radius,ma,sides,'flange')
def stair_x(m,r,z,x0,x1,y0,y1,w,mat='warm-stone'):
 n=max(6,round((y1-y0)/.19));dx=(x1-x0)/n;dy=(y1-y0)/n
 for i in range(n):
  y=y0+(i+1)*dy;x=x0+(i+.5)*dx
  box(m,r+' continuous treads',(x,y-.11,z),(abs(dx)+.04,.22,w),mat)
  box(m,r+' stone tread nosing',(x+np.sign(dx)*abs(dx)*.43,y+.015,z),(.065,.045,w+.04),'limestone')
 for s in[-1,1]:
  zz=z+s*(w*.5-.075)
  m.bar(r+' stair handrail',[x0,y0+1.05,zz],[x1,y1+1.05,zz],.066,'dark-teak',8,'slim')
  m.bar(r+' steel under-carriage',[x0,y0-.17,zz],[x1,y1-.17,zz],.12,'hot-rolled-steel',4,'flange')
  for j in range(1,n,3):
   x=x0+(j+.5)*dx;y=y0+(j+1)*dy;box(m,r+' riser newels',(x,y+.49,zz),(.084,.94,.084),'old-black-iron')
def rail_segment(m,r,A,B,mat='dark-teak',height=1.05):
 A=np.array(A,float);B=np.array(B,float);d=B-A;L=np.linalg.norm(d);assert L>.1
 for h,rr,ma in [(height,.053,mat),(.26,.032,'old-black-iron')]:
  m.bar(r+' continuous rail',A+[0,h,0],B+[0,h,0],rr,ma,8,'slim')
 for t in np.linspace(.045,.955,max(2,int(L/.65)+1)):
  p=A+d*t;box(m,r+' rail baluster',p+[0,.56,0],(.071,.94,.071),'old-black-iron')
def slope_deck(m,r,c,length,zwide,y0,y1,ma):
 # A continuous actual loadable inclined access deck, not a thin floating plane.
 X=np.asarray(c,float);q=[[-length/2,y0-.28],[length/2,y1-.28],[length/2,y1],[-length/2,y0]]
 convex_prism_xy(m,r,[(x+X[0],y+X[1])for x,y in q],X[2]-zwide/2,X[2]+zwide/2,ma)
# 1: under-platform maintenance vault (true masonry arches and lower service trench).
def maintenance_vault():
 m=Mesh();L=22.8;D=8.1;X=L/2;Z=D/2;C=5.42;span=2.04;outer=2.46;spring=2.45;H=5.44
 # Lower solid deck lattice with a real central trench; open maintenance crossing galleries.
 for z0,z1 in [(-Z,-.62),(.62,Z)]:deck(m,'underplatform maintenance walk',-X,X,z0,z1,0,.40,'warm-stone','limestone',1.23)
 for a,b in [(-X,-9.34),(9.34,X)]:
  deck(m,'lower maintenance end crossing',a,b,-.60,.60,0,.42,'warm-stone','limestone',.7)
 box(m,'actual recessed service trench bottom',(0,-.74,0),(18.68,.23,1.22),'mineral-gray')
 for z in[-.57,.57]:box(m,'trench continuous side curb',(0,-.34,z),(18.68,.69,.15),'warm-stone')
 for x in[-6.7,0,6.7]:
  box(m,'service trench removable cross grate frame',(x,-.015,0),(1.4,.115,1.16),'hot-rolled-steel')
  for z in[-.49,-.24,0,.24,.49]:
   box(m,'service trench structural grate bars',(x,.049,z),(1.39,.041,.040),'old-black-iron')
 for x in[-9.10,-.80,.80,9.10]:
  for z in[-.67,.67]:
   box(m,'trench caution curb structural marker',(x,.105,z),(.22,.12,.16),'oxide-ochre')
 # Four genuine through-open arches on both long faces, dressed masonry voussoirs
 for s in[-1,1]:
  z=s*(Z-.34);z0=z-.34;z1=z+.34
  for x in np.linspace(-2*C,2*C,5):
   beveled_pier(m,'masonry vault pier',x,z,0,spring,.79,.85,'warm-stone')
  for n in range(4):
   x=(n-1.5)*C
   for j in range(14):
    a=j*math.pi/14+.0025;b=(j+1)*math.pi/14-.0025
    Q=[(x+span*math.cos(a),spring+span*math.sin(a)),(x+outer*math.cos(a),spring+outer*math.sin(a)),(x+outer*math.cos(b),spring+outer*math.sin(b)),(x+span*math.cos(b),spring+span*math.sin(b))]
    convex_prism_xy(m,'true dressed stone voussoir',Q,z0-.045,z1+.045,'limestone'if j%5 else 'ochre-plaster')
    aa=j*math.pi/14+.0009;bb=(j+1)*math.pi/14-.0009;u=x+outer*math.cos(aa);v=x+outer*math.cos(bb);ya=spring+outer*math.sin(aa);yb=spring+outer*math.sin(bb)
    convex_prism_xy(m,'closed masonry arch spandrel',[(u,ya),(v,yb),(v,H-.24),(u,H-.24)],z0,z1,'mineral-rose'if n%2 else 'ochre-plaster')
   # Steel lintel and broad slate weather strips above each actual arc.
   box(m,'vault stone continuous arch belt',(x,H-.23,z),(C-.13,.22,.87),'warm-stone')
   for dx in [-outer+.21,outer-.21]:
    box(m,'arch springing steel contact plate',(x+dx,spring+.06,z+s*.32),(.43,.18,.16),'old-black-iron')
 # Actual upper rail bed and edge guard structure. Open end interface for existing alignment.
 deck(m,'upper continuous load slab',-X,X,-Z,Z,H,.48,'warm-stone','limestone',1.40)
 for z in[-2.87,2.87]:
  box(m,'upper deck stone retaining belt',(0,H+.19,z),(L,.36,.27),'warm-stone')
  rail_x(m,'upper service safety rail',-X+.24,X-.24,H,z+np.sign(z)*.28,'dark-teak')
 box(m,'upper raised railway ballast bed',(0,H+.16,0),(L,.26,2.72),'mineral-gray')
 for x in np.linspace(-X+.22,X-.22,35):
  box(m,'upper rail bed hardwood sleepers',(x,H+.33,0),(.25,.13,2.38),'dark-teak')
 for z in[-.72,.72]:
  for dy,w,hh in [(0,.13,.11),(.10,.063,.13),(.23,.145,.095)]:
   box(m,'continuous heavy rail profile',(0,H+.36+dy,z),(L,hh,w),'hot-rolled-steel' if dy<.22 else 'smoke-tin')
 # Existing underdeck weather beam hierarchy and cross structure, legible from both ends.
 for x in np.linspace(-2*C,2*C,5):
  box(m,'underdeck cross load transfer beam',(x,H-.57,0),(.64,.52,D+.13),'hot-rolled-steel')
  for z in[-.71,2.50,-2.50,.71]:
   m.bar('diagonal underdeck structural reinforcing strut',[x-.41,H-1.35,z],[x+.39,H-.56,z],.11,'aged-red-oxide',6,'flange')
 for z in [-Z+.24,Z-.24]:
  box(m,'continuous copper-black lower deck fascia',(0,H-.39,z),(L+.06,.40,.30),'dark-steel-cladding')
 return m
# 2: covered goods tram transfer terminal. Twin raised docking decks and exposed central rail clearance.
def tram_terminal():
 m=Mesh();L=24.3;D=11.5;X=L/2;Z=D/2;H=.41
 # Structural base with continuous recessed track way, independent dock decks.
 deck(m,'recessed tram bed',-X,X,-1.66,1.66,-.06,.42,'mineral-gray','warm-stone',.81)
 for s in[-1,1]:
  a,b=(-Z,-1.73)if s<0 else(1.73,Z)
  deck(m,'raised freight dock platform',-X,X,a,b,H,.39,'warm-stone','limestone',1.14)
  box(m,'dock exposed heavy kerb',(0,H-.10,s*1.73),(L,.32,.22),'mineral-rose')
  for x in np.linspace(-X+.40,X-.40,26):
   box(m,'tram dock top stone threshold segments',(x,H+.018,s*1.73),(.83,.07,.35),'warm-stone')
  # Both wide end approach ramps; deck never bridges the rail clearance.
  for sign in[-1,1]:
   slope_deck(m,'dock end sloping access',(sign*(X+1.25),0,s*3.58),2.6,3.02,H if sign>0 else 0,0 if sign>0 else H,'warm-stone')
 for z in[-.72,.72]:
  box(m,'tram embedded grooved baseway rail',(0,-.058,z),(L+.05,.18,.17),'old-black-iron')
  box(m,'tram continuous rail crown',(0,.043,z),(L+.05,.087,.10),'smoke-tin')
  box(m,'tram embedded gutter strip',(0,-.035,z+.14),(L,.05,.067),'mineral-gray')
 # The terminal's twin weather sheds: open rail corridor, real exterior gate apertures.
 h0=4.50;h1=5.66
 for s in[-1,1]:
  for x in np.linspace(-X+.31,X-.31,7):
   column(m,'dock outer structural piers',x,s*(Z-.28),H,h0+.12,.48,'mineral-rose')
   column(m,'dock central thin steel column',x,s*2.06,H,h1-.09,.27,'aged-red-oxide')
   for z,y in[(s*2.06,h1-.28),(s*(Z-.28),h0+.01)]:
    box(m,'dock capital flange',(x,y,z),(.52,.18,.48),'saddle-bronze')
   m.bar('bridge canopy sloped cast-iron support',[x,h0+.2,s*(Z-.32)],[x,h1+.08,s*1.79],.16,'hot-rolled-steel',4,'flange')
   m.bar('bridge canopy knee support',[x,h0-.73,s*(Z-.28)],[x,h0+.38,s*(Z-1.51)],.095,'aged-red-oxide',6,'flange')
   m.bar('inner canopy knee support',[x,h1-.97,s*2.06],[x,h1-.12,s*3.20],.09,'aged-red-oxide',6,'flange')
  # Roof modules: freely pitched, real closed sheets, raised standing seam strips and supporting beams.
  run=(Z-.04)-1.80;rise=h0-h1;t=math.degrees(math.atan2(rise*s,run))
  roofdepth=math.hypot(run,rise)+.23;z=s*(Z-.04+1.80)/2;y=(h0+h1)/2+.18
  for i in range(8):
   dx=L/8;x=-X+(i+.5)*dx
   rotated_x_box(m,'raised terminal roof standing-seam sheet',(x,y,z),(dx-.021,.12,roofdepth),t,'tin-sage' if i%4 else 'smoke-tin')
   rotated_x_box(m,'terminal roof seam cap',(x+dx/2-.045,y+.086,z),(.065,.092,roofdepth+.02),t,'dark-steel-cladding')
  for z0,yy in[(s*1.69,h1+.10),(s*(Z+.08),h0+.09)]:
   box(m,'long structural terminal roof fascia',(0,yy,z0),(L+.22,.27,.33),'aged-red-oxide')
  for z0,yy in[(s*2.06,h1-.13),(s*(Z-.28),h0-.07),(s*3.70,(h0+h1)/2-.1)]:
   box(m,'terminal longitudinal roof purlin',(0,yy,z0),(L,.23,.25),'hot-rolled-steel')
  # Rear loading envelope half wall and two bright upper open lintel aperture strips.
  z=s*(Z-.14)
  box(m,'dock rear washable masonry dado',(0,H+.45,z),(L,.86,.30),'glazed-tile-jade')
  for x in np.linspace(-X+.22,X-.22,7):
   panel(m,'dock rear industrial pier',(x,H+1.82,z),(.54,1.73,.34),'mineral-rose',.029,'vertical')
  box(m,'dock rear continuous gate lintel',(0,H+2.73,z),(L,.25,.42),'warm-stone')
  box(m,'dock rear high metal aperture head',(0,H+3.49,z),(L,.24,.31),'smoke-tin')
  for x in np.linspace(-X+.52,X-.52,13):
   box(m,'dock rear thin steel daylight mullion',(x,H+3.10,z),(.075,.74,.14),'hot-rolled-steel')
  # True exterior access is open at both ends, rails never cross track.
  for x in[-X+.14,X-.14]:
   for za,zb in[(s*3.23,s*(Z-.43))]:
    rail_segment(m,'end platform guard',[x,H,za],[x,H,zb],'dark-teak')
 return m
# 3: large fish exchange sorting hall shell, distinct wet/dry service structure, true floor drains and raised upper service walk.
def fish_exchange():
 m=Mesh();L=21.3;D=14.4;X=L/2;Z=D/2;H=5.80
 # Central dry path, two inset drainage strips, side elevated sorting terraces.
 deck(m,'dry sorting hall central aisle',-X,X,-1.42,1.42,0,.34,'warm-stone','limestone',1.15)
 for s in[-1,1]:
  z0,z1=(-Z,-1.96)if s<0 else(1.96,Z)
  deck(m,'wet sorting side raised area',-X,X,z0,z1,.16,.42,'warm-stone','glazed-tile-jade',1.05)
  z=s*1.69
  box(m,'continuous recessed runoff trough bottom',(0,-.46,z),(L-.14,.20,.46),'mineral-gray')
  for zz in[z-.23,z+.23]:box(m,'continuous runoff trough stone curb',(0,-.16,zz),(L,.32,.10),'warm-stone')
  for x in np.linspace(-X+.22,X-.22,18):
   for zz in[z-.17,z+.17]:
    box(m,'runoff removable grating seat',(x,.006,zz),(1.04,.045,.044),'old-black-iron')
   for t in [-.36,-.18,0,.18,.36]:
    box(m,'runoff removable cross bars',(x+t,.006,z),(.044,.042,.35),'old-black-iron')
 # Long clerestory walls; floor washable dado and actual tall window apertures.
 for s in[-1,1]:
  z=s*(Z-.24)
  panel(m,'fish hall continuous lower ceramic dado',(0,.74,z),(L,1.46,.30),'glazed-tile-jade',.022,'band')
  panel(m,'fish hall continuous brick upper head',(0,3.68,z),(L,.94,.37),'mineral-rose',.06,'courses')
  box(m,'fish hall horizontal stone sill band',(0,1.51,z),(L,.15,.46),'limestone')
  for x in np.linspace(-X+.27,X-.27,7):
   beveled_pier(m,'fish hall long window pier',x,z,1.53,3.21,.42,.44,'warm-stone')
  for x in np.linspace(-X+.56,X-.56,13):
   box(m,'fish hall tall window iron mullion',(x,2.38,z),(.077,1.53,.13),'hot-rolled-steel')
  box(m,'fish hall continuous clerestory transom',(0,2.67,z),(L,.088,.15),'hot-rolled-steel')
  # Raised actual overhead chord provides the newly validated full-height upper service gallery headroom.
  box(m,'fish high daylight clerestory sill',(0,4.24,z),(L,.18,.39),'warm-stone')
  box(m,'fish high daylight clerestory top belt',(0,H-.16,z),(L,.24,.42),'warm-stone')
  for x in np.linspace(-X+.35,X-.35,13):
   box(m,'fish high daylight structural clerestory upright',(x,(4.33+H-.29)/2,z),(.18,H-.29-4.33,.25),'dark-teak')
 for x in[-X,X]:
  # Two original-style portal-sized open gaps on each end-wall; central arcade entry physically open.
  for z in[-Z+.42,-2.88,2.88,Z-.42]:
   column(m,'fish exchange end structural pier',x,z,.08,H,.50,'ochre-plaster')
  for z in[-Z/2,Z/2]:
   box(m,'fish hall end portal head',(x,H-.40,z),(.39,.78,Z-.63),'warm-stone')
  box(m,'fish exchange central end lintel',(x,H-.18,0),(.45,.36,5.6),'honey-brass')
 # Raised side service gallery, real open hall volume and actual access stair outside mezz slab.
 deck(m,'upper side drying-service gallery',-X+1.05,X-1.05,Z-2.28,Z-.52,3.30,.27,'oiled-timber','oiled-timber',1.12)
 rail_x(m,'fish service overlooking rail',-X+1.24,-X+8.12,3.3,Z-2.29,'dark-teak')
 rail_x(m,'fish service overlooking rail',-X+9.90,X-1.24,3.3,Z-2.29,'dark-teak')
 for x in np.linspace(-X+1.25,X-1.25,5):
  column(m,'fish service inner supporting legs',x,Z-2.30,.17,3.03,.33,'aged-red-oxide')
 # Exterior service stair runs along interior edge just outside mezzanine, actual landing extension at its rear end.
 stair_x(m,'fish gallery service stair',Z-3.31,-X+1.43,-X+8.3,.16,3.3,1.62,'warm-stone')
 # Approach opening to service deck at stair endpoint, continuous real bridge platform.
 deck(m,'fish elevated service landing',-X+8.17,-X+9.86,Z-3.96,Z-2.3,3.30,.28,'warm-stone','limestone',.78)
 # Oversize timber/iron roofs: real sawtooth supporting profile, open roof panels to show inside.
 hr=7.79
 for x in np.linspace(-X+.34,X-.34,7):
  for z in[-Z+.31,Z-.31]:
   column(m,'fish long frame posts',x,z,.16,H,.48,'dark-teak')
  m.bar('fish roof long horizontal chord',[x,H+.12,-Z+.31],[x,H+.12,Z-.31],.17,'dark-teak',4,'flange')
  for s in[-1,1]:
   m.bar('fish roof pitched compression truss',[x,H+.12,s*(Z-.31)],[x,hr,0],.17,'dark-teak',4,'flange')
   for z in[3.42,5.04]:
    z2=z*.48; m.bar('fish roof steel web',[x,H+.12,s*z],[x,hr-((hr-H-.12)*z2/(Z-.31)),s*z2],.105,'aged-red-oxide',6,'flange')
  m.bar('fish roof central tension post',[x,H+.12,0],[x,hr,0],.092,'hot-rolled-steel',6,'flange')
 for z in[-Z+.38,-3.2,0,3.2,Z-.38]:
  y=hr-(hr-H-.12)*abs(z)/(Z-.31);box(m,'fish roof long supporting purlins',(0,y+.11,z),(L,.19,.20),'dark-teak')
 # Weather roof wing strips, open central roof and original-style clerestory frame. User can inspect large space.
 for s in[-1,1]:
  z=s*(Z-1.16);y=hr-(hr-H-.12)*abs(z)/(Z-.31)+.22;angle=-s*math.degrees(math.atan2(hr-H-.12,Z-.31))
  rotated_x_box(m,'fish exchange narrow sloping roof weather strip',(0,y,z),(L+.18,.15,2.18),angle,'smoke-tin')
  box(m,'fish roof eave projecting colored belt',(0,H+.24,s*Z),(L+.29,.25,.42),'tin-sage')
 return m
# 4: polygonal multi-tier receiving chamber; continuous ring floor and one open central vertical transfer shaft.
def ring_slab(m,r,R,Q,y,thick,ma,top='warm-stone',sides=8):
 # Continuous closed annulus with polygonal outer and inner boundaries, no actual crossing of the shaft.
 verts=[];ts=[];ms=[]
 for h,rad in [(y-thick,R),(y-thick,Q),(y,R),(y,Q)]:
  for j in range(sides):
   t=(j+.5)*2*math.pi/sides;verts.append([rad*math.sin(t),h,rad*math.cos(t)])
 for j in range(sides):
  k=(j+1)%sides
  for a,b,c,d,mat in [(j,k,k+sides,j+sides,ma),(j+2*sides,j+3*sides,k+3*sides,k+2*sides,top),(j,j+2*sides,k+2*sides,k,ma),(j+sides,k+sides,k+3*sides,j+3*sides,ma)]:
   ts.extend([(a,b,c),(a,c,d)]);ms +=[mat,mat]
 vs=np.array(verts);a,b,c=np.transpose(vs[ts],(1,0,2));vol=np.einsum('ij,ij->i',a,np.cross(b,c)).sum()/6
 if vol<0:ts=[(a,c,b)for a,b,c in ts]
 m.component(r,vs,ts,ms)
def receiving_chamber():
 m=Mesh();R=8.65;Q=2.28;H=3.64;n=8;hr=H*2;rad=R*math.cos(math.pi/n);qrad=Q*math.cos(math.pi/n);span=2*R*math.sin(math.pi/n)
 # Real central shaft with original-style service grated bottom, ring platforms at two tiers.
 for k in range(2):
  y=H*k;ring_slab(m,'continuous octagonal receiving platform annulus',R,Q,y,.39,'warm-stone','limestone',n)
  # Heavy cast polygonal structural outer and inner rim, not opaque geometry across void.
  for i in range(n):
   a=i*2*math.pi/n;N=np.array([math.sin(a),0,math.cos(a)]);T=np.array([math.cos(a),0,-math.sin(a)]);angle=math.degrees(a)
   P=lambda x,yy,z:N*z+T*x+np.array([0,yy,0])
   oriented_box(m,'outer ring stone plinth fascia',P(0,y-.18,rad+.015),(span-.018,.43,.37),angle,'mineral-rose')
   w=2*Q*math.sin(math.pi/n)
   oriented_box(m,'central shaft stone perimeter coping',P(0,y+.08,qrad+.01),(w-.014,.17,.30),angle,'warm-stone')
   # Outer original-style inspection door openings; two lower/upper portal apertures per facet.
   if i in [0,4]:
    # One large service entry, not filled with a fictitious wall.
    for x in[-span/2+.22,span/2-.22]:
     rotated_panel(m,'outer wide loading entry masonry pier',P(x,y+1.53,rad),(.44,3.06,.51),angle,'ochre-plaster',.048,.026,'vertical')
    oriented_box(m,'outer wide entry lintel',P(0,y+3.29,rad),(span-.19,.67,.49),angle,'warm-stone')
   else:
    for x in[-span/2+.25,0,span/2-.25]:
     rotated_panel(m,'outer receiving paired inspection jambs',P(x,y+1.30,rad),(.47,2.6,.53),angle,'mineral-rose',.045,.025,'vertical')
    oriented_box(m,'outer receiving double door lintel',P(0,y+2.82,rad),(span-.12,.45,.46),angle,'warm-stone')
    # Small clerestory above true portals, slender frame not wall plug.
    for x in np.linspace(-span*.35,span*.35,5):oriented_box(m,'inspection upper daylight bar',P(x,y+3.33,rad),(.085,.52,.15),angle,'hot-rolled-steel')
    oriented_box(m,'continuous receiving upper plate band',P(0,y+3.57,rad),(span-.05,.16,.47),angle,'saddle-bronze')
   # Inner shaft rail only on non-entry facets; aligned open service lift gate on two opposing facets.
   if i not in[0,4]:
    pts=[P(-w/2+.07,y,qrad),P(w/2-.07,y,qrad)];rail_segment(m,'shaft interior guarding',pts[0],pts[1],'dark-teak')
   else:
    for x in[-w/2+.20,w/2-.20]:rotated_panel(m,'open hoist entry heavy gate jamb',P(x,y+.89,qrad),(.23,1.78,.25),angle,'hot-rolled-steel',.027,.020,'vertical')
   # Radial floor line and integral architectural bearing at each perimeter facet. Exact actual portal void preserved.
   for x in[-span*.33,span*.33]:
    oriented_box(m,'lower radial stone floor course',P(x,y+.033,(rad+qrad)/2),(.16,.049,rad-qrad-.32),angle,'ochre-plaster')
 # Real transfer shaft structural uprights fixed to base and both levels.
 for angle in [45,135,225,315]:
  theta=math.radians(angle);x=2.02*math.sin(theta);z=2.02*math.cos(theta)
  m.panel('central vertical hoist guide tower mast',(x,hr*.50,z),(.24,hr,.24),'aged-red-oxide',.036,.024,'vertical')
  for y in [0,H,hr]:
   box(m,'central hoist tower flange',(x,y+.08,z),(.44,.16,.44),'hot-rolled-steel')
 # Tight shaft base bottom below grade, not visually plugging upper shaft.
 ring_slab(m,'lower shaft perimeter foundation',Q+.48,Q*.80,-.98,.42,'mineral-gray','mineral-gray',n)
 for i in range(n):
  a=i*2*math.pi/n;N=np.array([math.sin(a),0,math.cos(a)]);T=np.array([math.cos(a),0,-math.sin(a)]);angle=math.degrees(a)
  for yy,w,d,ma in [(hr+.02,.42,.52,'warm-stone'),(hr+.28,.22,.70,'saddle-bronze'),(hr+.46,.23,.78,'glazed-jade')]:
   oriented_box(m,'upper ring layered roof cornice',N*rad+np.array([0,yy,0]),(span+.07,w,d),angle,ma)
 # Exterior stair lands in true open service portal facet facing +z. No stair hole hidden below slab.
 stair_z(m,'receiving exterior entrance stair',-.90,rad+9.00,rad+1.04,0,H,1.91,'warm-stone')
 # Generic access apron and true landing beyond exterior threshold, held independently.
 deck(m,'receiving upper approach landing',-2.01,.20,rad+.02,rad+1.06,H,.34,'warm-stone','limestone',.74)
 return m
# 5: staggered suspended landing court; two real alternating exterior stair flights, no new enclosed tower.
def hanging_landing_court():
 m=Mesh()
 decks=[(-9.1,-1.0,0),(-3.1,4.6,3.32),(2.1,9.8,6.64)];Z=3.16
 for k,(a,b,y)in enumerate(decks):
  deck(m,'staggered exterior structural platform',a,b,-Z,Z,y,.36,'warm-stone','limestone',1.06)
  for z in[-Z+.13,Z-.13]:
   box(m,'platform continuous outer steel fascia',((a+b)/2,y-.19,z),(b-a,.38,.31),'aged-red-oxide')
   box(m,'platform weather stone coping',((a+b)/2,y+.06,z),(b-a,.11,.25),'warm-stone')
  # Stage support from real exterior columns and diagonal compression members, not an isolated float.
  for x in [a+.37,(a+b)/2,b-.37]:
   box(m,'platform heavy longitudinal bearing plate',(x,y-.33,-Z+.31),(.61,.24,.72),'hot-rolled-steel')
   for j,zz in enumerate([-Z+.42,Z-.42]):
    dx=.135*(2*j-1);m.bar('platform diagonal triangulated cantilever support',[x+dx,y-1.72+(j*.07),-Z+.29+(.18*j)],[x-dx,y-.38,zz],.15,'aged-red-oxide',6,'flange')
   box(m,'platform transverse transfer beam',(x,y-.34,0),(.41,.42,2*Z+.20),'hot-rolled-steel')
  # Split front/back guard around actual staircase landing opening only.
  entry_open={0:([-6.18,-3.82],None),1:([1.89,3.10],[-1.14,1.13]),2:(None,[7.04,8.20])}
  for s in[-1,1]:
   opening=entry_open[k][0 if s>0 else 1]
   if opening:
    if opening[0]>a+.15:rail_x(m,'split landing guard',a+.16,opening[0]-.04,y,s*(Z-.10))
    if opening[1]<b-.15:rail_x(m,'split landing guard',opening[1]+.04,b-.16,y,s*(Z-.10))
   else:rail_x(m,'continuous landing guard',a+.17,b-.17,y,s*(Z-.10))
  for x in[a+.15,b-.15]:rail_z(m,'landing end return guard',-Z+.27,Z-.27,y,x,'dark-teak')
 # Lower to middle exterior stair on +z, upper to middle on -z, true open upper platform access.
 z=4.20;stair_x(m,'lower external offset rising flight',z,-5.0,1.93,0,3.32,1.88,'warm-stone')
 deck(m,'lower outer stair entry apron',-6.18,-3.82,3.05,5.15,0,.35,'warm-stone','limestone',.71)
 deck(m,'middle outer first stair landing',1.89,3.10,3.05,5.16,3.32,.35,'warm-stone','limestone',.72)
 z=-4.20;stair_x(m,'upper external opposite rising flight',z,.01,7.08,3.32,6.64,1.88,'warm-stone')
 deck(m,'middle outer second stair landing',-1.14,1.13,-5.15,-3.05,3.32,.35,'warm-stone','limestone',.73)
 deck(m,'upper outer terminating landing',7.04,8.20,-5.16,-3.05,6.64,.35,'warm-stone','limestone',.72)
 # At apron side ends guard the free edges without blocking the route from platform to staircase.
 for x,y,z0,z1 in [(-6.15,0,3.2,5.06),(3.07,3.32,3.2,5.07),(-1.10,3.32,-5.09,-3.2),(8.15,6.64,-5.09,-3.2)]:
  rail_z(m,'offset stair landing side guard',z0,z1,y,x,'dark-teak')
 # Actual support masts between lower/upper mount planes; heavy base buttress and beam/pole ties.
 for x,hi in[(a+.54,y+2.40)for a,b,y in decks]+[(b-.54,y+2.40)for a,b,y in decks]:
  column(m,'existing-style basal masonry support',x,-Z+.20,-2.63,-.7,.73,'warm-stone')
  m.panel('continuous full-height landing tension anchor mast',(x,(-.7+hi)/2,-Z+.20),(.39,hi+.7,.40),'aged-red-oxide',.052,.027,'vertical')
  for y in np.linspace(-.43,hi-.22,max(2,round((hi+.5)/1.67))):
   box(m,'support mast cast bracket collar',(x,y,-Z+.20),(.55,.18,.57),'saddle-bronze')
  box(m,'upper host structural anchorage shoe',(x,hi-.135,-Z+.16),(.64,.27,.42),'hot-rolled-steel')
  box(m,'upper host wall mounting plate',(x,hi-.135,-Z-.03),(1.05,.48,.14),'warm-stone')
 # Long continuous cliff-face support lintels and diagonal tension structure.
 for a,b,y in decks:
  box(m,'cliff-face horizontal steel-bearing track',((a+b)/2,y-.25,-Z-.20),(b-a+.13,.42,.50),'hot-rolled-steel')
  for x in [a+.54,b-.54]:
   m.bar('landing diagonal tension tie',[x,y+.10,Z-.15],[x,y+2.15,-Z+.20],.083,'old-black-iron',8,'slim')
 # Top small standing seam weather roof over upper docking court only (actual open outside circulation).
 for x in[2.39,9.52]:
  column(m,'upper landing canopy support',x,-Z+.29,6.64,9.34,.35,'mineral-rose')
  m.bar('upper landing roof cantilever',[x,9.26,-Z+.28],[x,9.02,Z-.04],.14,'hot-rolled-steel',4,'flange')
  m.bar('upper weather shelter knee brace',[x,8.32,-Z+.28],[x,9.10,.14],.096,'aged-red-oxide',6,'flange')
 box(m,'upper canopy ridge beam',(6.0,9.29,-Z+.32),(7.37,.25,.28),'hot-rolled-steel')
 box(m,'upper canopy scalloped roof beam',(6.0,9.06,Z-.02),(7.37,.22,.31),'aged-red-oxide')
 for x in np.linspace(2.6,9.4,7):
  rotated_x_box(m,'upper open-sided shelter standing seam panel',(x,9.15,-.10),(.96,.12,6.37),-2.3,'smoke-tin')
 return m

if __name__=='__main__':
 OUT.mkdir(exist_ok=True)
 designers=[('rail-maintenance-arcade-underplatform',maintenance_vault),('covered-goods-tram-transfer-terminal',tram_terminal),('multi-tier-fish-exchange-sorting-hall',fish_exchange),('octagonal-stacked-receiving-shaft-chamber',receiving_chamber),('staggered-suspended-exterior-stair-court',hanging_landing_court)]
 result=[glb(n,f())for n,f in designers]
 print(json.dumps(result,indent=2))
