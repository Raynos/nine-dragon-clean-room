"""Five original large architectural retrofit art assets. No source world geometry, coords, data, names, or textures are imported; only independently authored generic helper functions reused."""
import pathlib,json,struct,hashlib,collections,math,io,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import ConvexHull
D=pathlib.Path(__file__).parent;OUT=D/'models';OUT.mkdir(exist_ok=True);N=128
def h(b):return hashlib.sha256(b).hexdigest()
def png(a):
 b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,'PNG',optimize=True);return b.getvalue()
def noise(seed,scale):
 rng=np.random.default_rng(seed);f=gaussian_filter(rng.random((N,N)),scale,mode='wrap');return np.clip(.5+.14*(f-f.mean())/max(f.std(),.0001),0,1)
def make_texture(name,kind,base):
 seed=int(h(name.encode())[:8],16);g=noise(seed,6);m=noise(seed+1,2);f=noise(seed+2,.55);x,y=np.meshgrid(np.arange(N)/N,np.arange(N)/N);j=np.zeros((N,N));height=(m-.5)*.018+(f-.5)*.009
 base=np.array(base)
 c=base[None,None,:]*(.93+.20*(g-.5)+.18*(m-.5)+.10*(f-.5))[...,None]
 if kind in ('plaster','concrete'):
  dark=np.clip((.7*g+.3*m-.51)*2.2,0,.72);sp=np.clip((m-.53)*2,0,.14)+np.clip((f-.58)*.4,0,.1)
  c*= (1-.40*dark-.23*sp)[...,None];height+=.016*(g-.5)+.018*(f>.79)
  if kind=='concrete':
   j=np.maximum(np.exp(-((np.minimum(x%(.5),.5-x%(.5)))/.012)**2),np.exp(-((np.minimum(y%(.5),.5-y%(.5)))/.009)**2))
   c*=1-.24*j[...,None];height-=.015*j
 elif kind in ('metal','steel','tin','tank','door'):
  # Fine paint loss and water rust irregular but no unphysical bright rust fill.
  rust=np.clip((.40*g+.36*m+.24*f-.48)*2.2,0,.64);c=c*(1-rust[...,None]*.66)+np.array([.34,.16,.065])*rust[...,None]*.66
  if kind in ('tin','door'):
   w=np.minimum(x%.25,.25-x%.25);ridge=np.exp(-(w/.016)**2);lap=np.exp(-(np.minimum(y%.5,.5-y%.5)/.012)**2);c*= (1-.21*lap+.15*ridge)[...,None];height+=.028*ridge-.013*lap
  elif kind=='tank':
   w=np.minimum(y%.5,.5-y%.5);seam=np.exp(-(w/.014)**2);c*= (1-.25*seam)[...,None];height+=.014*seam
  height+=.015*m+.006*(f>.86)
 elif kind=='wood':
  grain=noise(seed+9,1.4);plank=np.exp(-(np.minimum(x%.25,.25-x%.25)/.009)**2);c*=(.92+.22*(grain-.5)-.32*plank)[...,None];height-=.019*plank
 elif kind=='canvas':
  w=np.sin(x*np.pi*2*8)**2+.5*np.sin(y*np.pi*2*11)**2;c*= (1-.12*w+.15*(g-.5))[...,None]
  fold=np.exp(-((abs(x-.5))/.035)**2);l=np.exp(-(np.minimum(y,.999-y)/.018)**2);c*= (1-.19*fold-.22*l)[...,None];height+=.014*fold+.007*w
 elif kind=='tile':
  # Scaled ceramic shingles, slightly staggered overlapping rows; mottled old glaze.
  row=(y*5).astype(int);u=(x*8+row%2*.5)%1;v=(y*5)%1
  seam=np.exp(-(np.minimum(u,1-u)/.07)**2);lap=np.exp(-(np.minimum(v,1-v)/.07)**2);barrel=np.sin(u*np.pi)
  c*= (.86+.24*barrel-.23*lap-.20*seam+.12*(m-.5))[...,None];height+=.045*barrel-.028*lap
 elif kind=='brass':
  c*= (1-.27*(g>.60))[...,None]
 # Image normal from periodic slope, no outward geometry on a source walkable cap.
 dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*3.5;dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*3.5
 nr=np.stack([-dx,-dy,np.ones_like(dx)],-1);nr/=np.linalg.norm(nr,axis=-1,keepdims=True)
 return png(c),png(nr*.5+.5)
MATERIALS={}
def mat(name,kind,base,rough=.87,metal=0):
 if name not in MATERIALS:MATERIALS[name]=(kind,base,rough,metal,make_texture(name,kind,base))
 return name
def write_model(m,path):
 data=bytearray();views=[];acc=[];nodes=[];meshes=[];mats=[];textures=[];images=[];matIndex={};triangles=0
 def add(b,target=None):
  data.extend(b'\0'*((-len(data))%4));v={'buffer':0,'byteOffset':len(data),'byteLength':len(b)};data.extend(b)
  if target:v['target']=target
  views.append(v);return len(views)-1
 def attr(a,typ):
  a=np.asarray(a,dtype='<f4');v={'bufferView':add(a.tobytes(),34962),'componentType':5126,'count':len(a),'type':typ}
  if typ=='VEC3':v.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  acc.append(v);return len(acc)-1
 def material(ma):
  if ma in matIndex:return matIndex[ma]
  kind,base,rough,metal,texs=MATERIALS[ma];p={'baseColorFactor':[1,1,1,1],'roughnessFactor':rough,'metallicFactor':metal};v={'name':ma,'pbrMetallicRoughness':p}
  # GLB generic original procedural PBR texture only. No actual source textures, camera, coordinates or identities embedded.
  for i,img in enumerate(texs):
   images.append({'bufferView':add(img),'mimeType':'image/png'});textures.append({'source':len(images)-1,'sampler':0})
   if i==0:p['baseColorTexture']={'index':len(textures)-1}
   else:v['normalTexture']={'index':len(textures)-1,'scale':.78}
  mats.append(v);matIndex[ma]=len(mats)-1;return matIndex[ma]
 for node in m.nodes:
  by=collections.defaultdict(list)
  for ma,t in node['tri']:by[ma].append(t);triangles+=1
  p=[]
  for ma,L in by.items():
   V,I=np.unique(np.concatenate(L),axis=0,return_inverse=True);I=I.astype('<u2' if len(V)<65536 else '<u4')
   acc.append({'bufferView':add(I.tobytes(),34963),'componentType':5123 if I.dtype.itemsize==2 else 5125,'count':len(I),'type':'SCALAR','min':[int(I.min())],'max':[int(I.max())]});idx=len(acc)-1
   p.append({'attributes':{'POSITION':attr(V[:,:3],'VEC3'),'NORMAL':attr(V[:,3:6],'VEC3'),'TEXCOORD_0':attr(V[:,6:],'VEC2')},'indices':idx,'material':material(ma),'mode':4})
  meshes.append({'name':node['label'],'primitives':p});nodes.append({'name':node['label'],'mesh':len(meshes)-1})
 doc={'asset':{'version':'2.0','generator':'Original rooftop architectural art model'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':mats,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'buffers':[{'byteLength':len(data)}],'bufferViews':views,'accessors':acc}
 js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4);data.extend(b'\0'*((-len(data))%4));raw=struct.pack('<IIIII',0x46546c67,2,12+8+len(js)+8+len(data),len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data;path.write_bytes(raw)
 return {'file':path.name,'bytes':len(raw),'sha256':h(raw),'triangles':triangles,'nodes':len(nodes),'materials':len(mats)}
def unit(x):return x/np.linalg.norm(x)
def frame(direction):
 d=unit(np.asarray(direction,float));e=unit(np.cross(d,[0,1,0] if abs(d[1])<.92 else [1,0,0]));f=np.cross(d,e);return e,f
class Model:
 def __init__(self,name):self.name=name;self.nodes=[];self.new(name)
 def new(self,label):self.nodes.append({'label':label,'tri':[]})
 def tri(self,T,m,uv=None,aim=None,normals=None):
  T=np.asarray(T,float);nn=np.cross(T[1]-T[0],T[2]-T[0]);l=np.linalg.norm(nn)
  if l<1e-10:return
  if aim is not None and np.dot(nn,aim)<0:T=T[[0,2,1]];nn=-nn;uv=None if uv is None else np.asarray(uv)[[0,2,1]];normals=None if normals is None else np.asarray(normals)[[0,2,1]]
  nn=nn/l
  if uv is None:
   ax=np.argmax(abs(nn));other=[i for i in range(3)if i!=ax];uv=T[:,other]/(.8 if m in ('ochre-cloth','screen-fabric') else 1.1)
  self.nodes[-1]['tri'].append((m,np.column_stack([T,np.tile(nn,(3,1)) if normals is None else normals,uv]).astype('<f4')))
 def face(self,Q,m,aim=None,uv=None,normals=None):
  Q=np.asarray(Q);self.tri(Q[[0,1,2]],m,None if uv is None else np.asarray(uv)[[0,1,2]],aim,None if normals is None else np.asarray(normals)[[0,1,2]]);self.tri(Q[[0,2,3]],m,None if uv is None else np.asarray(uv)[[0,2,3]],aim,None if normals is None else np.asarray(normals)[[0,2,3]])
 def box(self,c,d,m,rot=0):
  c=np.asarray(c,float);h=np.asarray(d,float)/2;a=np.radians(rot);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
  for ax in range(3):
   oth=[k for k in range(3) if k!=ax]
   for sg in [-1,1]:
    Q=np.zeros((4,3));Q[:,ax]=sg*h[ax];Q[:,oth]=np.array([[-h[oth[0]],-h[oth[1]]],[h[oth[0]],-h[oth[1]]],[h[oth[0]],h[oth[1]]],[-h[oth[0]],h[oth[1]]]])
    n=np.eye(3)[ax]*sg;self.face(Q@R.T+c,m,n@R.T)
 def beam(self,A,B,w,d,m):
  A=np.asarray(A,float);B=np.asarray(B,float);e,f=frame(B-A);Q=np.array([A+e*w*.5+f*d*.5,A-e*w*.5+f*d*.5,A-e*w*.5-f*d*.5,A+e*w*.5-f*d*.5]);R=Q+(B-A)
  for j in range(4):k=(j+1)%4;self.face([Q[j],Q[k],R[k],R[j]],m,(Q[j]+Q[k])*.5-A)
  self.face(Q,m,A-B);self.face(R,m,B-A)
 def tube(self,points,radii,m,n=12,capped=True):
  P=np.asarray(points,float);rad=np.broadcast_to(radii,(len(P),));Q=[];N=[]
  for i,p in enumerate(P):
   d=unit(P[min(i+1,len(P)-1)]-P[max(i-1,0)]);e,f=frame(d);R=np.array([p+rad[i]*(np.cos(a)*e+np.sin(a)*f) for a in np.linspace(0,2*np.pi,n,endpoint=False)]);Q.append(R);N.append(d)
  for i in range(len(Q)-1):
   for j in range(n):
    k=(j+1)%n;a,b=Q[i][j],Q[i][k];c,d=Q[i+1][k],Q[i+1][j];self.face([a,b,c,d],m,(a+b+c+d)/4-(P[i]+P[i+1])/2,[[j/n*3,i],[k/n*3,i],[k/n*3,i+1],[j/n*3,i+1]],[unit(a-P[i]),unit(b-P[i]),unit(c-P[i+1]),unit(d-P[i+1])])
  if capped:
   for i,sg in [(0,-1),(-1,1)]:
    for j in range(n):self.tri([P[i],Q[i][j],Q[i][(j+1)%n]],m,aim=N[i]*sg)
 def lathe(self,c,profile,mats,n=48):
  c=np.asarray(c,float);Q=[np.array([c+[r*np.cos(a),y,r*np.sin(a)]for a in np.linspace(0,2*np.pi,n,endpoint=False)]) for y,r in profile]
  NN=[]
  for i,(y,r) in enumerate(profile):
   lo=profile[max(0,i-1)];hi=profile[min(len(profile)-1,i+1)];dy=hi[0]-lo[0];dr=hi[1]-lo[1];NN.append(np.array([unit([dy*np.cos(a),-dr,dy*np.sin(a)])for a in np.linspace(0,2*np.pi,n,endpoint=False)]))
  for i in range(len(Q)-1):
   ma=mats[i] if isinstance(mats,list) else mats
   for j in range(n):
    k=(j+1)%n;A,B=Q[i][j],Q[i][k];C,E=Q[i+1][k],Q[i+1][j];out=(A+B+C+E)/4-c;out[1]=0
    self.face([A,B,C,E],ma,out,[[j/n*6,profile[i][0]],[k/n*6,profile[i][0]],[k/n*6,profile[i+1][0]],[j/n*6,profile[i+1][0]]],[NN[i][j],NN[i][k],NN[i+1][k],NN[i+1][j]])
  for t,sg in [(0,-1),(-1,1)]:
   mid=c+[0,profile[t][0],0]
   for j in range(n):self.tri([mid,Q[t][j],Q[t][(j+1)%n]],mats[t-1] if isinstance(mats,list) else mats,aim=[0,sg,0])
 def band(self,p,r,high,m,n=16):
  self.tube([np.asarray(p)-[0,high*.5,0],np.asarray(p)+[0,high*.5,0]],r,m,n)
 def rod(self,A,B,r,m,n=10):self.tube([A,B],r,m,n)
 def bounds(self):
  V=np.concatenate([t[:,:3] for node in self.nodes for _,t in node['tri']]);return [V.min(0).tolist(),V.max(0).tolist()]
def chamfer(m,c,d,b,material,rot=0):
 c=np.asarray(c,float);h=np.asarray(d,float)/2;b=min(b,float(h.min()*.46));q=[]
 for i in range(3):
  v=h-b;v=v.copy();v[i]=h[i]
  for s in range(8):q.append(v*np.array([1 if (s>>j)&1 else -1 for j in range(3)]))
 Q=np.asarray(q);H=ConvexHull(Q);a=np.radians(rot);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);P=Q@R.T+c
 for t in H.simplices:m.tri(P[t],material,aim=P[t].mean(0)-c)
def prism(m,a,b,w,d,ch,material,axis=[0,0,1]):
 a,b=np.asarray(a,float),np.asarray(b,float);u=unit(b-a);f=np.asarray(axis,float);f-=u*np.dot(u,f);f=unit(f);e=unit(np.cross(u,f));W=w/2;Z=d/2;v=min(ch,W*.7,Z*.7)
 Q=np.array([[-W+v,-Z],[W-v,-Z],[W,-Z+v],[W,Z-v],[W-v,Z],[-W+v,Z],[-W,Z-v],[-W,-Z+v]])
 P=a+Q[:,0,None]*e+Q[:,1,None]*f;R=b+Q[:,0,None]*e+Q[:,1,None]*f
 for i in range(8):j=(i+1)%8;m.face([P[i],P[j],R[j],R[i]],material,(P[i]+P[j])/2-a)
 for i in range(1,7):m.tri([P[0],P[i],P[i+1]],material,aim=-u);m.tri([R[0],R[i],R[i+1]],material,aim=u)
def arc(m,r,theta0,theta1,y0,y1,depth,bevel,material,segments=22,baseZ=0):
 # Closed chamfered curved architectural ring profile, no end caps over its intended empty bays.
 D=depth/2;H=(y1-y0)/2;C=(y0+y1)/2;b=min(bevel,D*.6,H*.6);P=np.array([[-D+b,-H],[D-b,-H],[D,-H+b],[D,H-b],[D-b,H],[-D+b,H],[-D,H-b],[-D,-H+b]])
 theta=np.linspace(theta0,theta1,segments+1);rings=np.array([np.stack([(r+P[:,0])*np.sin(t),C+P[:,1],(r+P[:,0])*np.cos(t)-baseZ],axis=1)for t in theta]);
 for i in range(segments):
  t=(theta[i]+theta[i+1])/2;mid=np.array([r*np.sin(t),C,r*np.cos(t)-baseZ]);a=rings[i];c=rings[i+1]
  for k in range(8):j=(k+1)%8;m.face([a[k],a[j],c[j],c[k]],material,(a[k]+a[j]+c[k]+c[j])*.25-mid)
 for i,s in [(0,-1),(-1,1)]:
  t=theta[i];Q=rings[i];aim=np.array([np.cos(t),0,-np.sin(t)])*s
  for k in range(1,7):m.tri([Q[0],Q[k],Q[k+1]],material,aim=aim)# Purposefully mineral-rich tones, independently baked seamless procedural maps; not generic grey boxes.
palette={'ochre-sandstone':('plaster',(.72,.48,.25),.9,0),'copper-sandstone':('plaster',(.53,.34,.21),.92,0),'cream-lime':('plaster',(.78,.68,.49),.89,0),'jade-glaze':('tile',(.24,.50,.38),.78,.07),'oxide-ceramic':('tile',(.64,.28,.16),.83,.04),'deep-teal':('metal',(.19,.39,.37),.8,.34),'warm-iron':('steel',(.28,.23,.18),.83,.46),'russet-brick':('plaster',(.59,.28,.18),.92,0),'green-mineral':('concrete',(.37,.47,.36),.92,0),'smoke-stone':('concrete',(.37,.36,.31),.94,0),'aged-red-wood':('wood',(.46,.20,.12),.85,0),'gold-timber':('wood',(.59,.43,.24),.85,0),'dark-timber':('wood',(.27,.18,.105),.91,0),'blue-enamel':('metal',(.27,.40,.55),.78,.30),'brass-oxide':('brass',(.51,.38,.20),.75,.48),'light-stone':('plaster',(.75,.66,.52),.88,0),'black-oxide':('steel',(.20,.24,.22),.82,.5)}
for name,p in palette.items():mat(name,*p)
# Each model built as thin exterior architectural attachment, true open volume, not a new skyline tower.
# Profile solid in local XY plane, extruded along Z. Concave ring sectors composed of closed convex four-sided wedges.
def polyprism(m,xy,z0,z1,ma):
 q=np.asarray([[a,b,z0]for a,b in xy],float);r=q.copy();r[:,2]=z1;c=(q.mean(0)+r.mean(0))/2
 for j in range(1,len(q)-1):m.tri([q[0],q[j],q[j+1]],ma,aim=[0,0,-1]);m.tri([r[0],r[j],r[j+1]],ma,aim=[0,0,1])
 for j in range(len(q)):
  k=(j+1)%len(q);m.face([q[j],q[k],r[k],r[j]],ma,(q[j]+q[k]+r[k]+r[j])/4-c)
def arch(m,x,spring,r,thick,z0,z1,mas,steps=18):
 for j in range(steps):
  a=math.pi*j/steps;b=math.pi*(j+1)/steps
  xy=[(x+r*math.cos(a),spring+r*math.sin(a)),(x+(r+thick)*math.cos(a),spring+(r+thick)*math.sin(a)),(x+(r+thick)*math.cos(b),spring+(r+thick)*math.sin(b)),(x+r*math.cos(b),spring+r*math.sin(b))]
  # tiny joints in the voussoirs, not full coplanar coincident end caps
  mid=np.mean(xy,axis=0);xy=[mid+(np.array(v)-mid)*.986 for v in xy];polyprism(m,xy,z0,z1,mas[j%len(mas)])
def transform(m,angle,shift):
 a=np.radians(angle);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
 for node in m.nodes:
  for k,(ma,t) in enumerate(node['tri']):
   p=t.copy();p[:,:3]=t[:,:3]@R.T+shift;p[:,3:6]=t[:,3:6]@R.T;node['tri'][k]=(ma,p)
def merge(m,other):m.nodes[0]['tri'].extend(other.nodes[0]['tri'])
models=[]
# 1. Genuine chamfered corner three-face façade with two-storey tall masonry arch and four upper living floors; wide solid piers, no backing/fake glass.
m=Model('Chamfered corner brick arcade and four upper window levels')
for angle,W,shift,repeat in [(-45,6.5,[0,0,0],2),(-90,10.6,[-2.2981,0,-7.6281],3),(0,10.6,[7.6281,0,2.2981],3)]:
 # Discrete facades assembled in declared corner panel system. Return surfaces intentionally overlap only at corner butt joints, no closed building shell.
 a=Model('Masonry corner facade actor');span=W/repeat; xs=np.linspace(-W/2,W/2,repeat+1)
 for j,x in enumerate(xs):
  chamfer(a,[x,2.48,-.12],[.58,4.95,.92],.055,'russet-brick');chamfer(a,[x,.32,.04],[.84,.64,1.08],.07,'smoke-stone');chamfer(a,[x,3.00,.40],[.75,.25,.27],.035,'cream-lime')
  for k in range(4):
   y=6.1+k*3.5;chamfer(a,[x,y+1.34,-.055],[.52,2.68,.68],.05,'ochre-sandstone' if (k+j)%3 else 'copper-sandstone');chamfer(a,[x,y+1.34,.38],[.23,2.58,.16],.025,'cream-lime')
 for j in range(repeat):
  x=(xs[j]+xs[j+1])/2;rad=(span-.91)/2;arch(a,x,2.99,rad,.32,-.33,.49,['russet-brick','copper-sandstone','russet-brick','ochre-sandstone'],18)
  # top edge into continuous deep sill, solid only ABOVE arch apex.
  chamfer(a,[x,5.38,.035],[span-.10,.23,.85],.035,'cream-lime')
  for k in range(4):
   y=6.1+k*3.5;chamfer(a,[x,y+.31,-.12],[span-.48,.62,.65],.055,'russet-brick' if k%2==0 else 'ochre-sandstone');chamfer(a,[x,y+.62,.48],[span-.22,.17,.36],.035,'jade-glaze');
   chamfer(a,[x,y+3.02,-.06],[span-.41,.56,.72],.04,'cream-lime');
   # twin masonry jambs bound a real open window, not filled behind.
   for sg in [-1,1]:
    chamfer(a,[x+sg*(span*.35),y+1.78,.22],[.22,2.31,.47],.03,'copper-sandstone');chamfer(a,[x+sg*(span*.35),y+1.78,.505],[.072,2.23,.10],.012,'oxide-ceramic')
   chamfer(a,[x,y+1.78,-.035],[.13,2.36,.30],.025,'aged-red-wood')
 for y in [5.73,9.62,13.12,16.62,20.12]:
  chamfer(a,[0,y,.06],[W+.11,.20,.83],.032,'cream-lime');chamfer(a,[0,y-.13,.36],[W+.15,.07,.42],.017,'deep-teal')
 transform(a,angle,shift);merge(m,a)
models.append(('three-face-chamfered-masonry-corner-arcade',m,{'trueOpenArchBays':8,'upperWindowBayGroups':32,'noFullBuildingShell':True}))
# 2. Tall tall articulated industrial gable wall and real sawtooth clerestory openings. Roof mounting faces only, no solid deck blocking existing access.
m=Model('Shallow sawtooth glazed-industrial clerestory facade frame');W=20;Dpth=6;bay=5;xs=np.linspace(-W/2,W/2,5)
for j,x in enumerate(xs):
 chamfer(m,[x,2.7,0],[.51,5.4,.82],.05,'green-mineral');chamfer(m,[x,2.7,.51],[.23,5.35,.22],.03,'jade-glaze');
 for y in [.48,2.60,5.21]:chamfer(m,[x,y,.42],[.72,.21,.65],.035,'cream-lime')
for j in range(4):
 x=(xs[j]+xs[j+1])/2;left,right=xs[j],xs[j+1]; high=8.9+.12*(j%2); low=5.42
 chamfer(m,[x,.46,-.11],[bay-.48,.90,.70],.05,'russet-brick');chamfer(m,[x,4.92,0],[bay-.38,.38,.81],.05,'green-mineral');
 # bay's open vertical window divided by slender painted iron mullions, broad separate lower band.
 for u in [x-bay*.25,x,x+bay*.25]:
  chamfer(m,[u,2.84,-.02],[.105,3.71,.22],.015,'deep-teal');
 for y in [2.25,3.59]:chamfer(m,[x,y,.03],[bay-.58,.11,.23],.018,'warm-iron')
 # Distinct sawtooth rising profile, high glazing vertical fall but no simulated glass; diagonal and upright frame.
 for z in [0,-Dpth]:
  prism(m,[left,low,z],[right,high,z],.32,.40,.039,'warm-iron');prism(m,[right,high,z],[right,low,z],.29,.38,.04,'deep-teal');prism(m,[left+.018,low,z],[right-.018,low,z],.23,.30,.034,'black-oxide')
 for f in [.25,.50,.75]:
  xx=left+(right-left)*f; yy=low+(high-low)*f
  m.beam([xx,low+.12,0],[xx,yy-.10,0],.11,.20,'jade-glaze')
 for y in [low+1.02,low+2.10]:
  xx=left+(right-left)*(y-low)/(high-low);m.beam([xx+.11,y,0],[right-.16,y,0],.11,.16,'black-oxide')
 # Shallow roof strip panels behind upper frame and clear central clerestory; real corrugated silhouette from distance.
 for k in range(8):
  f0=(k+.035)/8;f1=(k+.965)/8; x0=left+f0*bay;x1=left+f1*bay;y0=low+f0*(high-low);y1=low+f1*(high-low)
  # A continuous but independently jointed roof slope, not merely a sparse skeleton. True vertical clerestory faces remain open.
  roofmat=['deep-teal','deep-teal','jade-glaze','blue-enamel'][(j+k//3)%4]
  polyprism(m,[(x0,y0+.07),(x1,y1+.07),(x1,y1+.23),(x0,y0+.23)],-Dpth+.05,-.50,roofmat)
  prism(m,[x0,y0+.09,-5.8],[x1,y1+.09,-5.8],.28,.38,.035,'oxide-ceramic' if (j+k)%3==0 else 'deep-teal')
  prism(m,[x0,y0+.07,-.65],[x0,y0+.07,-5.8],.12,.10,.02,'blue-enamel',axis=[1,0,0])
 for end in ([left,right] if j==0 else [right]):
  m.beam([end,low,0],[end,low,-Dpth],.25,.32,'cream-lime')
models.append(('sawtooth-industrial-daylight-clerestory-frame',m,{'trueOpenLowerBays':4,'trueOpenSawtoothClerestoryBays':4,'noGlazingNoFullWalkDeck':True}))
# 3. Six-floor two-color ventilation/service exterior. Broad pierced tall ceramic bands alternating recessed empty equipment panels, not a copied wall.
m=Model('Multilevel glazed ceramic ventilation service wall');W=16;H=22;xs=np.linspace(-W/2,W/2,7)
for j,x in enumerate(xs):
 for k in range(6):
  y=(k+.5)*H/6;chamfer(m,[x,y,-.13],[.43,H/6-.035,.65],.047,'cream-lime' if j%3 else 'green-mineral');chamfer(m,[x,y,.33],[.18,H/6-.045,.17],.027,'deep-teal')
for k in range(7):
 y=k*H/6;chamfer(m,[0,y,.08],[W+.22,.30,.76],.046,'ochre-sandstone' if k%2 else 'jade-glaze');chamfer(m,[0,y-.11,.46],[W+.28,.10,.27],.018,'copper-sandstone')
for j in range(6):
 x=(xs[j]+xs[j+1])/2;span=xs[j+1]-xs[j]
 for k in range(6):
  y=k*H/6
  if (j+2*k)%4==0:
   # large empty rectangular service gap, lintel and side sill only; no backing wall.
   chamfer(m,[x,y+.48,.17],[span-.45,.52,.62],.056,'smoke-stone');chamfer(m,[x,y+.75,.58],[span-.34,.12,.24],.028,'oxide-ceramic');continue
  # Patterned inclined open blade screen, honeyed clay / jade / deep blue. Blade profiles leave 0.22m true ventilation slots.
  ma=['jade-glaze','jade-glaze','cream-lime','blue-enamel','deep-teal','oxide-ceramic'][j];ma='green-mineral' if (j*3+k)%11==7 else ma
  for i in range(7):
   yy=y+.47+i*.426;z=.13+.06*((i+k)%2)
   # cross section y/z tilted: each closed louver is independent orientation and does not seal.
   prism(m,[x-span*.39,yy,z],[x+span*.39,yy+.04,z+.13],.19,.33,.045,ma,axis=[0,.55,1])
   if i in (1,5):prism(m,[x-span*.39,yy+.11,z+.16],[x+span*.39,yy+.15,z+.29],.041,.055,.010,'warm-iron',axis=[0,.55,1])
  for sg in [-1,1]:chamfer(m,[x+sg*span*.43,y+1.83,.10],[.09,3.33,.19],.016,'deep-teal')
for x in xs[[0,-1]]:chamfer(m,[x,H*.5,-.16],[.65,H,.91],.058,'smoke-stone')
models.append(('six-storey-open-ceramic-ventilation-service-facade',m,{'independentVentilationPanels':27,'largeServiceGaps':9,'noBackingOrOriginalApertureFitClaim':True}))
# 4. Long tiered hillside wall dressing. Five tall retaining bay arcatures with stone quoins, plinths, diagonal buttress profiles, no fake windows.
m=Model('Stepped massive hillside retaining revetment arcade');xs=np.linspace(-13,13,6);depth=1.4
for j in range(5):
 left,right=xs[j],xs[j+1];x=(left+right)/2;rise=8.25+j*.84;low=j*.30;spring=rise-2.13;rad=(right-left-1.38)/2
 # Deep opaque stone web deliberately structural, no original aperture asserted; concave arc recess from separated band components.
 chamfer(m,[x,low+.47,-.06],[right-left-.04,.94,depth],.067,'smoke-stone');chamfer(m,[x,low+1.10,.71],[right-left-.05,.27,.30],.035,'green-mineral');
 for side,xx in enumerate([left+.39,right-.39]):
  polyprism(m,[(xx-.47,low+.92),(xx+.47,low+.92),(xx+.36,spring),(xx-.36,spring)],-.55,.64,'ochre-sandstone')
  for hh in np.arange(low+1.48,spring-.25,.8):chamfer(m,[xx,hh,.73],[.81,.14,.18],.019,'copper-sandstone')
 # Arch true opening/recess volume; outer buttress depth and ornamental arch stringer.
 arch(m,x,spring,rad,.48,-.57,.81,['cream-lime','copper-sandstone','ochre-sandstone'],22)
 chamfer(m,[x,rise+.32,-.035],[right-left-.035,.54,1.55],.055,'cream-lime');chamfer(m,[x,rise+.19,.77],[right-left+.01,.19,.35],.028,'jade-glaze');
 # Solid recessed back panel set 0.75m behind front, not a window aperture. Region remains open to shadows but marks structural mass.
 backma=['green-mineral','smoke-stone','copper-sandstone','green-mineral','ochre-sandstone'][j]
 chamfer(m,[x,(spring+low+1.1)*.5,-.64],[right-left-1.65,spring-low-1.10,.25],.035,backma)
 # Behind the projecting arch, a genuinely opaque retaining mass, not a new opening. Recess preserves foreground structural silhouette.
 rr=rad-.07;xy=[(x-rr,spring-.025),(x+rr,spring-.025)]+[(x+rr*math.cos(t),spring+rr*math.sin(t)) for t in np.linspace(.015,math.pi-.015,24)]
 polyprism(m,xy,-.79,-.55,backma)
 for xi in [left+.32,right-.32]:
  polyprism(m,[(xi-.35,low+.16),(xi+.35,low+.16),(xi+.23,rise+.06),(xi-.23,rise+.06)],.67,1.27,'copper-sandstone')
  chamfer(m,[xi,low+.50,1.20],[.91,.72,.46],.06,'smoke-stone');chamfer(m,[xi,rise-.12,1.16],[.83,.22,.37],.04,'cream-lime')
 # Color rhythm independent giant masonry apron supports contemporary city retaining surfaces; no invented tower form.
 for hh in np.arange(low+1.15,spring-.25,.87):
  chamfer(m,[x,hh,-.48],[right-left-1.67,.045,.12],.01,'smoke-stone')
models.append(('five-bay-stepped-hillside-revetment-buttress-wall',m,{'deepArchedRecesses':5,'notAReplacementForSourceAperture':True,'noNewFreeStandingBuilding':True}))
# 5. Narrow timber and mineral tiered exterior verandah attachment, steep roof ridges and actual continuous walkway gaps, two transverse wings separated by central open volume.
m=Model('Double wing tiered timber and mineral street terrace frontage');X=7.8;W=6.8
for side in [-1,1]:
 x0=side*4.50;xs=np.linspace(x0-W/2,x0+W/2,4)
 for k in range(3):
  y=k*3.55;dep=2.65-k*.32;back=-dep*.45;front=dep*.55
  for j,x in enumerate(xs):
   for z in [back,front]:
    chamfer(m,[x,y+1.56,z],[.27,3.12,.31],.033,'aged-red-wood');chamfer(m,[x,y+.13,z],[.45,.25,.43],.035,'green-mineral');chamfer(m,[x,y+2.91,z],[.41,.24,.43],.036,'gold-timber')
    if z==front:
     for sg in [-1,1]:
      xx=x+sg*.57
      if xs[0]-.01<xx<xs[-1]+.01:prism(m,[x,y+2.49,z],[xx,y+2.92,z],.14,.16,.028,'dark-timber')
   m.beam([x,y+3.12,back],[x,y+3.12,front],.26,.29,'dark-timber')
  # Open terrace deck perimeter only; no covering central pedestrian lane or source floor geometry.
  for z in [back,front]:
   chamfer(m,[x0,y+.23,z],[W+.25,.29,.39],.043,'jade-glaze');chamfer(m,[x0,y+3.12,z],[W+.35,.34,.43],.04,'gold-timber')
  for j in range(3):
   x=(xs[j]+xs[j+1])/2;span=xs[j+1]-xs[j]
   for dx in np.linspace(-span*.38,span*.38,5):
    chamfer(m,[x+dx,y+.72,front],[.10,.80,.13],.016,'aged-red-wood')
   chamfer(m,[x,y+1.14,front],[span-.29,.15,.24],.023,'dark-timber');
  # Each independent upper shade blade declines outward by a real steep gable and overlaps eave, no flat facade cap.
  roofY=y+3.20
  for j in range(14):
   xx=x0-W*.5+(j+.5)*W/14; ridge=[xx,roofY+.51,back-.09]; eave=[xx,roofY-.08,front+.55]
   prism(m,ridge,eave,W/14*.91,.19,.046,'oxide-ceramic' if (j+k)%4 else 'jade-glaze',axis=[1,0,0])
  chamfer(m,[x0,roofY-.03,front+.54],[W+.44,.19,.29],.04,'dark-timber')
 # Individual decorative foundation corners remain low, open corridor width2.2m throughout all storeys.
 for z in [-1.45,1.45]:chamfer(m,[x0,.17,z],[W+.44,.34,.47],.055,'smoke-stone')
models.append(('split-wing-three-storey-timber-terrace-frontage',m,{'openMiddleCorridorNominalM':2.2,'twoIndependentTerraceWings':True,'noExistingWalkDeckOrSourceFitClaim':True}))
report=[]
for name,m,notes in models:
 r=write_model(m,OUT/(name+'.glb'));lo,hi=m.bounds();r.update({'minLocal':lo,'maxLocal':hi,**notes,'canonicalDesign':True});report.append(r);print(name,r['triangles'],r['bytes'],flush=True)
(D/'model-manifest.json').write_text(json.dumps({'scope':'Five independently authored modular architecture models; no source-specific placements or installation.','models':report},indent=2)+'\n')
print('TOTAL',sum(r['triangles'] for r in report),sum(r['bytes'] for r in report))
