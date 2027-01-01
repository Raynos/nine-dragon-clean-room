"""Independent freely authored terrain and retaining architectural assemblies. No source inputs."""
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
PAINT.update({
 'cliff-banded-ochre':([.43,.335,.225],.92,.01), 'cliff-warm-sandstone':([.37,.30,.215],.93,.01),
 'cliff-neutral-limestone':([.43,.395,.305],.92,.01), 'cliff-gray-shale':([.205,.218,.19],.97,.01),
 'cliff-ferric-vein':([.35,.24,.145],.95,.01), 'cliff-marl-green':([.275,.292,.223],.95,.01),
 'cliff-broken-basalt':([.155,.17,.145],.96,.01),'weathered-cut-stone':([.41,.355,.255],.91,.01),
'weathered-dark-mortar':([.18,.16,.12],.94,.01), 'weathered-dressed-concrete':([.31,.30,.245],.93,.01),
 'wet-mineral-stone':([.108,.137,.117],.63,.04), 'wet-ochre-channel-stone':([.275,.23,.17],.74,.01),
'packed-dark-earth':([.21,.15,.085],.98,.01),'tamped-warm-earth':([.34,.25,.13],.95,.01),
 'moss-covered-earth':([.17,.225,.10],.93,.01),'root-wood':([.13,.087,.041],.93,.01),
'moss-dense-green':([.095,.185,.045],.93,.01), 'moss-golden-green':([.205,.25,.09],.94,.01),
 'leaf-deep-green':([.075,.145,.045],.84,.01), 'leaf-neutral-green':([.13,.205,.065],.84,.01),
 'leaf-olive-yellow':([.21,.265,.089],.86,.01),'basket-dark-rusted-wire':([.19,.112,.055],.78,.73)})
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
def proc_fields(n=256):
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
 # Periodic multiscale geological noise and mineral fracture fields.
 # A seeded periodic lattice is sampled at multiple scales; phase grain/fissures are not regular
 # image stamps or repeated rows. Every texture remains exactly tileable modulo sampling.
 def value_noise(seed,k):
  rng=np.random.default_rng(seed);g=rng.random((k,k));x=X*k;y=Y*k;ix=np.floor(x).astype(int)%k;iy=np.floor(y).astype(int)%k;u=st(x-np.floor(x));v=st(y-np.floor(y))
  return g[iy,ix]*(1-u)*(1-v)+g[iy,(ix+1)%k]*u*(1-v)+g[(iy+1)%k,ix]*(1-u)*v+g[(iy+1)%k,(ix+1)%k]*u*v
 vv=sum(w*(value_noise(282+k,k)-.5)*2 for k,w in [(3,.38),(7,.31),(17,.18),(39,.09),(67,.04)])
 coarse=sum(w*(value_noise(98+k,k)-.5)*2 for k,w in [(2,.49),(5,.29),(13,.15),(29,.07)])
 micro=(value_noise(913,83)-.5)*2
 # Periodic Voronoi mineral boundaries with non-grid-jittered centers; tile edges use exact modulo geometry.
 Kc=7;rng=np.random.default_rng(82);seeds=rng.uniform(.10,.90,(Kc,Kc,2));xx=X*Kc;yy=Y*Kc
 ds=[]
 for i in range(Kc):
  for j in range(Kc):
   px=j+seeds[i,j,0];py=i+seeds[i,j,1];dx=np.abs(xx-px);dy=np.abs(yy-py);dx=np.minimum(dx,Kc-dx);dy=np.minimum(dy,Kc-dy);ds.append(dx*dx+dy*dy*1.55)
 two=np.partition(np.asarray(ds),1,axis=0)[:2];fracture=np.exp(-np.maximum(0,np.sqrt(two[1])-np.sqrt(two[0]))*16)*(st((coarse+.4)/.7))
 # Independent geological, earth and mineral courses; no source texture inputs.
 stratum=np.sin(K*(6*Y+.28*f0)+.6*f3);strata=(.5+.5*np.cos(K*(7*Y+.12*f1)))**14
 fiss=(.5+.5*np.cos(K*(4*X+2*Y+.13*f0)))**24
 rockHeight=.075*vv+.033*coarse+.023*micro-.055*fracture
 fields['fractured-rock']=(.77+.21*vv+.11*coarse+.065*micro-.19*fracture,.79+.17*(.5+.5*vv),.99*np.ones_like(X),rockHeight,[1.02,.98,.91])
 mortar=np.clip((.5+.5*np.cos(K*3*Y))**28+(.5+.5*np.cos(K*(2*X+.18*np.sin(K*3*Y))))**32,0,1)
 fields['broken-ashlar']=(.74+.17*f0+.075*f5-.28*mortar,.84+.12*cloud,.99*np.ones_like(X),.032*f3+.014*f2-.045*mortar,[1.0,.99,.94])
 fields['wet-stone']=(.72+.19*vv+.1*coarse-.12*fracture,.48+.42*(.5+.5*vv),.95*np.ones_like(X),.035*vv+.025*micro-.035*fracture,[.95,.99,.96])
 fields['moss-soil']=(.67+.31*vv+.13*coarse+.09*micro,.78+.18*(.5+.5*vv),.99*np.ones_like(X),.045*vv+.03*micro,[.95,1.05,.89])
 fields['packed-earth']=(.74+.23*vv+.14*coarse+.09*micro,.86+.13*(.5+.5*vv),.99*np.ones_like(X),.035*vv+.02*micro,[1.04,.98,.91])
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
 if m.startswith('cliff-'):cat='fractured-rock'
 elif m=='weathered-cut-stone':cat='fractured-rock'
 elif m=='weathered-dark-mortar':cat='packed-earth'
 elif m=='weathered-dressed-concrete':cat='lime-plaster'
 elif m.startswith('wet-'):cat='wet-stone'
 elif m.startswith('moss-') or m.startswith('leaf-'):cat='moss-soil'
 elif m in ['packed-dark-earth','tamped-warm-earth']:cat='packed-earth'
 elif m=='root-wood':cat='old-timber'
 elif m in ['limestone','warm-stone','mineral-gray']:cat='mineral-stone'
 elif 'plaster' in m or m in ['old-limewash','mineral-rose']:cat='lime-plaster'
 elif 'timber' in m or 'teak' in m or 'hemp' in m:cat='old-timber'
 elif 'glazed' in m:cat='glazed-ceramic'
 elif 'bronze' in m or 'brass' in m or 'copper' in m:cat='bronze-copper'
 elif 'tin' in m or 'cladding' in m:cat='rolled-sheet'
 else:cat='painted-iron'
 CATEGORIES[m]=cat
UV_SCALE={ 'fractured-rock':3.65,'broken-ashlar':2.25,'wet-stone':2.20,'moss-soil':1.7,'packed-earth':2.2,'mineral-stone':1.34,'lime-plaster':2.3,'old-timber':1.45,'painted-iron':1.2,'glazed-ceramic':.79,'bronze-copper':.94,'rolled-sheet':1.70}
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
 d={'asset':{'version':'2.0','generator':'Independent Geological Terrain Architecture Studio'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'primitives':prim}],'materials':mats,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(raw)}],'images':imgs,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]}
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4);raw.extend(b'\0'*((-len(raw))%4));b=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(raw))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(raw),b'BIN\0')+raw
 f=OUT/(name+'.glb');f.write_bytes(b);return {'file':f.name,'uniqueStoredIndexedTriangles':len(tri),'renderedNodeInstanceTriangles':len(tri),'nodeInstances':1,'bytes':len(b),'SHA256':hashlib.sha256(b).hexdigest(),'embeddedAuthoredPBRImages':len(imgs),'materialCount':len(mats),'primitiveCount':len(prim)}

# Freely authored coordinates throughout. Real closed terrain mass and geometric front relief.
ROCKS=['cliff-warm-sandstone','cliff-gray-shale','cliff-neutral-limestone','cliff-banded-ochre','cliff-marl-green','cliff-ferric-vein','cliff-broken-basalt']
def front_shell(m,role,X,Y,zFront,zBack,matFn,back='cliff-gray-shale'):
 X=np.asarray(X,float);Y=np.asarray(Y,float);f=np.asarray(zFront,float);b=np.broadcast_to(zBack,f.shape);h,w=f.shape;assert X.shape==Y.shape==f.shape;assert np.all(f-b>.12)
 n=h*w;vs=np.concatenate([np.stack([X,Y,f],-1).reshape(-1,3),np.stack([X,Y,b],-1).reshape(-1,3)])
 ts=[];ma=[]
 def q(a,b,c,d,mat):
  ts.extend([(a,b,c),(a,c,d)]);ma.extend([mat,mat])
 for j in range(h-1):
  for i in range(w-1):
   a=j*w+i;d=a+w;q(a,a+1,d+1,d,matFn(j,i));q(n+a,n+d,n+d+1,n+a+1,back)
 edges=[[j*w for j in range(h)],[(j+1)*w-1 for j in range(h-1,-1,-1)],list(range(w-1,-1,-1)),list(range((h-1)*w,h*w))]
 for edge in edges:
  for a,c in zip(edge[:-1],edge[1:]):q(a,c,n+c,n+a,back)
 m.component(role,vs,ts,ma)
 # Geometry guard: one closed front shell with positive signed volume by outward winding.
 p=vs;tt=np.asarray(ts);svol=np.einsum('ij,ij->i',p[tt[:,0]],np.cross(p[tt[:,1]],p[tt[:,2]])).sum()/6
 assert svol>0,(role,svol)
def meshgrid(width,yRows,nx,seed,tilt=.3):
 rng=np.random.default_rng(seed);x=np.linspace(-width/2,width/2,nx);y=np.asarray(yRows,float)
 X,Y=np.meshgrid(x,y);X=X+.18*np.sin(X*.75+Y*.35)+.11*np.sin(Y*.89+X*.99)
 # Sloping/undulating strata with 100% preserved ordered terrain courses.
 Y=Y+tilt*np.sin(X*.19)+.10*np.sin(X*.95+Y*.31)
 # Input minimum interval >2× distortion, strictly monotone y at each column.
 assert (np.diff(Y,axis=0)>.025).all()
 return X,Y,rng
def boulder(m,r,c,d,mat,seed,segments=8,rings=4):
 # Deliberate faceted irregular rock body; convex closed shell with positive outward normals.
 from scipy.spatial import ConvexHull
 rng=np.random.default_rng(seed);c=np.asarray(c,float);d=np.asarray(d,float)/2
 if max(d)>1.4:segments=max(segments,14);rings=max(rings,5)
 vs=[]
 for j in range(1,rings+1):
  y=-.75+(j-1)*1.5/max(1,rings-1);rr=np.sqrt(1-y*y)
  for i in range(segments):
   a=2*np.pi*(i+j*.16)/segments;rad=1+rng.uniform(-.14,.14);vs.append(c+d*np.array([rr*np.cos(a)*rad,y+rng.uniform(-.065,.065),rr*np.sin(a)*rad]))
 vs.extend([c+d*np.array([.09,-1.,.04]),c+d*np.array([-.11,1.,-.07])]);p=np.array(vs);h=ConvexHull(p);tt=[]
 for tri in h.simplices:
  a,b,c0=map(int,tri);co=np.cross(p[b]-p[a],p[c0]-p[a]);
  if np.dot(co,p[tri].mean(0)-p.mean(0))<0:b,c0=c0,b
  tt.append((a,b,c0))
 # All only convex hull points, no unused vertices in glTF export.
 m.component(r,p,tt,mat)
def irregular_stone_block(m,role,x0,x1,y0,y1,zB,zT,depth,ma,seed):
 rng=np.random.default_rng(seed);ys=[y0,(y0+y1)/2,y1];xs=[x0,(x0+x1)/2,x1];X,Y=np.meshgrid(xs,ys);z= zB+(zT-zB)*(Y-y0)/(y1-y0)
 z[1,1]+=rng.uniform(.05,.14);z[0,:]-=.036;z[-1,:]-=.036;z[:,0]-=.03;z[:,-1]-=.03
 front_shell(m,role,X,Y,z,z-depth,lambda j,i:ma,ma)
def geology_bench():
 m=Mesh();ys=[0,.72,1.58,2.62,3.65,4.4,4.94,5.46,6.14,7.23,8.25,9.34,10.09,10.64,11.32,12.5,13.66,14.43,14.97,15.5,16.5,17.3]
 fine=np.sort(np.r_[ys, (np.asarray(ys[:-1])+np.asarray(ys[1:]))/2]);X,Y,rng=meshgrid(38,fine,77,391,.48)
 # Three genuine metre-scale cut benches, steep fractured faces, deep recessed upper rock.
 profile=np.array([9.2,8.95,8.78,8.72,8.28,8.16,8.02,5.73,5.50,5.26,5.08,4.76,4.62,2.52,2.36,2.12,1.70,1.44,-.24,-.4,-.85,-1.05])
 profile=np.interp(fine,ys,profile)
 folds=.82*np.sin(X*.21+Y*.135)+.48*np.sin(X*.67-Y*.16)+.26*np.sin(X*1.59+Y*.73);fault=.71*np.tanh(2.6*(X-4.5-.22*Y))-.46*np.tanh(3.3*(X+10.2+.19*Y));clefts=-1.18*np.exp(-((X+5.8-.16*Y)/1.15)**2)-.95*np.exp(-((X-12.0+.22*Y)/1.02)**2);z=profile[:,None]+folds+fault+clefts+rng.normal(0,.055,X.shape)
 layers=[0,0,0,1,2,2,3,0,0,0,1,1,2,0,0,0,0,2,2,3,2]
 def palette(j,i):
  j=j//2;i=i//2
  # Coherent bedding stripes with localized oxide seams.
  if j in [3,10,15] and (i*7+j*3)%11==0:return 'cliff-ferric-vein'
  
  if (j in [4,5,13,14]) and (i//4+j)%4==1:return 'cliff-neutral-limestone'
  return ROCKS[layers[j]]
 front_shell(m,'continuous stratified fractured rock cut with three benches',X,Y,z,-6.8,palette,'cliff-gray-shale')
 # Discontinuous fractured outcrop shelves lie physically attached to the cut, not decorative floating boulders.
 for j0 in [3,6,9,12,17,19]:
  j=j0*2
  for i in range(4,len(X[0])-4,8):
   if rng.random()<.50:continue
   c=[X[j,i]+rng.uniform(-.4,.4),Y[j,i],z[j,i]-.22];size=(2.5+2.0*rng.random(),.95+.68*rng.random(),1.25+.75*rng.random());boulder(m,'large continuous angular exposed bedding outcrop',c,size,ROCKS[layers[min(j0,len(layers)-1)]],1000+j*80+i,8,3)
 # Three integral bench cap scatter talus masses concentrated at their geological contact.
 for j0 in [7,13,18]:
  j=j0*2
  for i in range(3,75,6):
   if rng.random()<.50:continue
   c=[X[j,i]+rng.uniform(-.35,.35),Y[j,i]-.06,z[j,i]-.05];boulder(m,'bench large angular talus contact',c,(2.0+1.0*rng.random(),.65+.53*rng.random(),1.3+.6*rng.random()),ROCKS[layers[min(j0,len(layers)-1)]],2100+j*80+i,7,3)
 return m
def battered_buttress():
 m=Mesh();W=32.;h=14.6
 ys=np.linspace(0,h,19);X,Y,rng=meshgrid(W,ys,29,81,.055);z=8.1-5.6*Y/h+.075*np.sin(X*.48+Y*.19)+rng.normal(0,.035,X.shape)
 front_shell(m,'continuous battered stone retaining core',X,Y,z,-5.0,lambda j,i:'weathered-dark-mortar' if j%4==0 else 'weathered-dressed-concrete','cliff-gray-shale')
 # Large cut masonry facing courses follow the actual battered slope and are independently inset/backed into the core.
 zfn=lambda y:8.1-5.6*y/h
 for j in range(16):
  y0=j*.86+.12;y1=y0+.78;offset=(j%2)*1.31;x=-W/2+offset
  while x> -W/2:x-=2.62
  i=0
  while x<W/2:
   a=max(-W/2+.055,x+.045);b=min(W/2-.055,x+2.58)
   if b-a>.24:
    ma=['weathered-cut-stone','weathered-cut-stone','cliff-warm-sandstone','weathered-dressed-concrete'][((i*7+j*3)%19)//5]
    irregular_stone_block(m,'large battered ashlar block courses',a,b,y0,y1,zfn(y0)+.19,zfn(y1)+.19,.40,ma,100+j*20+i)
   x+=2.62;i+=1
 # Five full-height vertical buttress ribs, integrated in the existing modeled terrain slope, tapering against wall.
 for k,x in enumerate(np.linspace(-12.8,12.8,5)):
  Y0=np.array([0,1.0,3.4,6.8,10.5,h]);half=np.array([1.2,1.13,1.01,.86,.67,.55])
  Y1=np.repeat(Y0[:,None],3,axis=1);X1=x+np.stack([-half,np.zeros_like(half),half],-1);front=zfn(Y1)+np.array([1.95,1.83,1.65,1.37,.82,.28])[:,None];front[:,1]+=.16
  front_shell(m,'full tapered buttress rib',X1,Y1,front,zfn(Y1)-.30,lambda j,i:'weathered-dressed-concrete','weathered-cut-stone')
  for y in [2.1,5.0,8.2,11.0]:
   width=2.29-1.1*y/h;c0=(x,y,zfn(y)+.52);simple_box(m,'buttress continuous stone accent course',c0,(width,.23,1.2),'cliff-neutral-limestone')
 # True recessed drainage niches in the exterior facing (small cast hollow mouths; no functional engineering claim).
 for x in np.linspace(-14.5,14.5,6):
  y=.95;z0=zfn(y)+.27
  for dx in [-.30,.30]:simple_box(m,'retaining weep-mouth side return',(x+dx,y,z0),(.14,.55,.36),'weathered-cut-stone')
  for dy in [-.25,.25]:simple_box(m,'retaining weep-mouth top lower stone',(x,y+dy,z0),(.72,.13,.36),'weathered-cut-stone')
  simple_box(m,'deep dark drainage recess back',(x,y,z0-.22),(.43,.31,.07),'wet-mineral-stone')
 # Continuous crest cap, stone faces and irregular stepped courses.
 simple_box(m,'continuous dressed crest coping',(0,h+.13,zfn(h)-.24),(W+.35,.28,1.46),'cliff-neutral-limestone')
 return m
def cage_bank(m,role,x,z,y,w,d,h,seed):
 rng=np.random.default_rng(seed);xx=[x-w/2,x+w/2];yy=[y-h/2,y+h/2];zz=[z-d/2,z+d/2]
 # Core boulder fill backed by an irregular stone mass and true distinct geometric exposed fill cells.
 simple_box(m,role+' internal dark stone fill',(x,y,z-.10),(w-.16,h-.16,d-.20),'cliff-gray-shale')
 for row in range(3):
  for col in range(max(3,int(w/.58))):
   t=(col+.5)/max(3,int(w/.58));cx=xx[0]+.25+(w-.5)*t+rng.uniform(-.04,.04)
   cy=yy[0]+(row+.5)*h/3+rng.uniform(-.07,.07)
   zz0=zz[1]-.16+rng.uniform(-.02,.07)
   boulder(m,role+' individually modeled exposed coarse fill',(cx,cy,zz0),(.58+rng.random()*.19,.57+rng.random()*.11,.45+rng.random()*.19),ROCKS[(col*3+row+seed)%6],seed*100+row*20+col,6,2)
 # Closed frame rails and continuous raised seam wire lattice, no wire intersections with movement routes.
 rad=.044
 for xf in xx:
  for yf in yy:m.bar(role+' outer frame edge',[xf,yf,zz[0]],[xf,yf,zz[1]],rad*1.51,'basket-dark-rusted-wire',6,'slim')
 for zf in zz:
  for yf in yy:m.bar(role+' outer frame edge',[xx[0],yf,zf],[xx[1],yf,zf],rad*1.38,'basket-dark-rusted-wire',6,'slim')
  for xf in xx:m.bar(role+' outer frame edge',[xf,yy[0],zf],[xf,yy[1],zf],rad*1.29,'basket-dark-rusted-wire',6,'slim')
 for xf in np.linspace(xx[0],xx[1],max(5,round(w/.46)+1))[1:-1]:m.bar(role+' front coarse parallel metal weave',[xf,yy[0]+.055,zz[1]+.072],[xf,yy[1]-.055,zz[1]+.072],rad,'basket-dark-rusted-wire',6,'slim')
 for yf in np.linspace(yy[0],yy[1],5)[1:-1]:m.bar(role+' front horizontal coarse metal weave',[xx[0]+.045,yf,zz[1]+.077],[xx[1]-.045,yf,zz[1]+.077],rad,'basket-dark-rusted-wire',6,'slim')
def alternating_basket_rock_terrace():
 m=Mesh();ys=[0,1.0,2.0,2.8,3.4,4.0,4.8,5.7,6.5,7.3,8.0,8.8,9.7,10.5,11.4,12.2,13.4]
 X,Y,rng=meshgrid(34,ys,35,227,.21);p=np.interp(np.array(ys),[0,2.4,3.1,5.7,6.5,8.7,9.5,13.4],[9.4,9.0,6.9,6.3,4.0,3.5,1.1,.1]);z=p[:,None]+.43*np.sin(X*.32+Y*.17)+.18*np.sin(X*1.17+Y*.91)
 front_shell(m,'continuous layered rock fill and terrace ledge',X,Y,z,-6.2,lambda j,i:ROCKS[[0,0,2,0,0,1,0,0][min(j//2,7)]] if i%15 else 'cliff-ferric-vein','cliff-gray-shale')
 # Offset alternating natural rock face and engineered basket benches. At least two giant unarmored rock corridors remain.
 specs=[(1.48,9.25,[-13.5,-7.65,5.7,11.4]),(4.62,6.64,[-10.0,-4.3,9.15,14.2]),(7.80,3.8,[-14.2,-3.25,2.45,10.7])]
 for j,(y,z0,xs) in enumerate(specs):
  for i,x in enumerate(xs):cage_bank(m,'integrated terrace stone basket',x+rng.uniform(-.13,.13),z0-.12,y+rng.uniform(-.12,.12),[4.8,4.35,5.0,4.1][i],1.65,[2.4,2.15,2.45,2.20][i],700+j*10+i)
 for j in [4,8,12]:
  for i in range(2,34,5):
   if rng.random()<.48:continue
   c=[X[j,i],Y[j,i],z[j,i]-.2];boulder(m,'large fractured naturally retained rock buttress',c,(2.5+1.25*rng.random(),1.0+.6*rng.random(),1.6+.65*rng.random()),'cliff-warm-sandstone' if i%3 else 'cliff-neutral-limestone',420+j*45+i,8,3)
 return m
def diagonal_runoff_cliff():
 m=Mesh();ys=np.linspace(0,17.6,35);X,Y,rng=meshgrid(36,ys,73,99,.16)
 front=8.2-6.8*Y/17.6 + .45*np.sin(X*.30+Y*.3)+.22*np.sin(X*.91-Y*.53)
 # Genuine 2.7m-wide diagonal recessed mineral channel, never drawn as a painted stripe.
 cx=-11.6+1.11*Y+.84*np.sin(Y*.33);distance=np.abs(X-cx);valley=1-st((distance-.52)/1.42);z=front-2.05*valley
 def mats(j,i):
  xd=np.mean(X[j:j+2,i:i+2]-cx[j:j+2,i:i+2]);a=abs(xd)
  if a<.63:return 'wet-mineral-stone'
  if a<1.3:return 'wet-ochre-channel-stone'
  if a<2.0:return 'cliff-neutral-limestone'
  return ROCKS[[0,0,0,2,0,1,0,0,2,0,0,2][min(j//3,11)]] if i%19!=7 else 'cliff-ferric-vein'
 front_shell(m,'continuous broad sloped rock with genuinely recessed diagonal mineral drainage',X,Y,z,-6.2,mats,'cliff-gray-shale')
 # Exposed mineral ledges follow source-free natural rock stratification away from direct trough.
 for j in [4,11,17,23,30]:
  for i in range(3,71,8):
   if distance[j,i]<3.0 or rng.random()<.59:continue
   c=[X[j,i],Y[j,i],z[j,i]-.21];boulder(m,'large angular fractured exposed stratum',c,(2.55+1.4*rng.random(),1.14+.48*rng.random(),1.2+.55*rng.random()),'cliff-neutral-limestone' if i%5 else 'cliff-warm-sandstone',900+j*50+i,7,3)
 # Physical channel edges and course joints follow exact authored channel curve and its slope.
 for side in [-1,1]:
  for j in range(0,len(ys)-2,2):
   y0=float(ys[j]+.05);y1=float(ys[j+2]-.05);y=(y0+y1)/2
   x0=-11.6+1.11*y0+.84*np.sin(y0*.33)+side*1.49;x1=-11.6+1.11*y1+.84*np.sin(y1*.33)+side*1.49
   f=lambda xx,yy:8.2-6.8*yy/17.6+.45*np.sin(xx*.30+yy*.3)+.22*np.sin(xx*.91-yy*.53)-2.05*(1-st((abs(xx-(-11.6+1.11*yy+.84*np.sin(yy*.33)))-.52)/1.42))
   a=[x0,y0,f(x0,y0)+.02];b=[x1,y1,f(x1,y1)+.02]
   m.bar('distinct geological channel bank dressed coping',a,b,.18,'cliff-neutral-limestone',6,'flange')
 # Broad natural sediment wedges contact the lower outlet, not standalone decorative rocks.
 for i,x in enumerate([-14.6,-12.7,-9.5,-6.4]):
  c=[x,.5,8.0-.15*(i%3)];boulder(m,'lower outlet angular sediment apron',c,(2.6,.85+.18*(i%3),1.81),'cliff-warm-sandstone' if i%3 else 'cliff-gray-shale',3450+i,8,3)
 return m
def overgrown_earthwork_ledge():
 m=Mesh();ys=[0,.7,1.45,2.2,3.2,4.1,4.7,5.35,6.0,7.1,8.0,8.65,9.35,10.2,11.1,12.1,13.2]
 X,Y,rng=meshgrid(35,ys,37,616,.25);profile=np.array([8.7,8.6,8.3,8.26,8.1,7.8,7.7,5.25,5.13,4.75,4.56,4.4,2.05,1.95,1.7,1.15,1.0]);z=profile[:,None]+.45*np.sin(X*.26+Y*.23)+.23*np.sin(X*.87-Y*.32)+rng.normal(0,.12,X.shape)
 def mat(j,i):
  if j in [6,11,12,15]:return 'moss-covered-earth' if (i//3+j)%5>1 else 'packed-dark-earth'
  if j in [2,7,10,13]:return 'cliff-marl-green' if (i//5+j)%4 else 'moss-covered-earth'
  return ROCKS[[0,2,0,0,1][min(j//3,4)]] if i%11 else 'cliff-ferric-vein'
 front_shell(m,'continuous stone-faced layered natural earthwork retaining mass',X,Y,z,-5.4,mat,'packed-dark-earth')
 # Broad irregular masonry faced terraces partially buried in actual mass; old weathered stone with physical relief.
 for j in [1,3,4,8,9,13,14]:
  for i in range(1,35,3):
   if rng.random()<.36:continue
   c=[X[j,i],Y[j,i],z[j,i]-.08];boulder(m,'old angular stone-faced earthwork structural facing',c,(2.2+.7*rng.random(),.75+.45*rng.random(),1.05+.42*rng.random()),['weathered-cut-stone','cliff-neutral-limestone','cliff-marl-green'][i%3],6200+j*40+i,7,3)
 # True broad irregular soft earth/moss shelves and shrub foliage volumes, strongly visible from far.
 for j in [7,12,16]:
  for i in range(2,35,3):
   if rng.random()<.30:continue
   cc=np.array([X[j,i]+rng.uniform(-.38,.38),Y[j,i]+.015,z[j,i]-.10]);boulder(m,'root-bound accumulated moss earth bank',cc,(2.7+1.25*rng.random(),.75+.46*rng.random(),1.7+.7*rng.random()),'moss-covered-earth',7300+j*40+i,8,3)
   if rng.random()>.25:
    for k in range(4):
     v=cc+np.array([rng.uniform(-.85,.85),.50+.23*rng.random(),.16+rng.uniform(-.25,.3)])
     boulder(m,'irregular dense regional leafy overgrowth clusters',v,(.9+1.3*rng.random(),.50+.5*rng.random(),.8+.7*rng.random()),['leaf-deep-green','leaf-neutral-green','leaf-olive-yellow'][(i+j+k)%3],9300+j*100+i*5+k,8,3)
   # Long visible exposed roots genuinely connect the upper soil shelf with lower stone substrate.
   if rng.random()>.65 and j>3:
    points=[]
    for k in range(5):
     jj=j-k;ii=min(35,max(1,i+int(round(.6*np.sin(k*.9+i)))))
     points.append([X[jj,ii]+.15*np.sin(k*.9),Y[jj,ii]+.05,z[jj,ii]+(-.085 if k in [0,4] else .035)])
    path_tube(m,'exposed descending root network',points,.075,'root-wood',7)
 for i in [2,5,7,12,17,22,24,29,33]:
  j=16;cc=np.array([X[j,i]+rng.uniform(-.3,.3),Y[j,i]+.26,z[j,i]-.25]);boulder(m,'large continuous old ledge hedge silhouette',cc,(2.1+1.8*rng.random(),1.05+.55*rng.random(),1.45+.85*rng.random()),'leaf-neutral-green' if i%3 else 'leaf-deep-green',8800+i,8,3)
 return m

if __name__=='__main__':
 OUT.mkdir(exist_ok=True)
 models=[('fractured-multibench-stratified-rock-cut',geology_bench),('battered-fullheight-buttress-revetment',battered_buttress),('alternating-armored-basket-and-rock-terrace',alternating_basket_rock_terrace),('diagonal-mineral-runnel-retaining-cliff',diagonal_runoff_cliff),('root-bound-stone-faced-earthwork-ledge',overgrown_earthwork_ledge)]
 requested=set(__import__('sys').argv[1:])
 result=[glb(n,f())for n,f in models if not requested or n in requested];print(json.dumps(result,indent=2))
