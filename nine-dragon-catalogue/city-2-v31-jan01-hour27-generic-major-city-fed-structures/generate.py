"""Independently authored source-neutral large city structural assemblies. Local dimensions in metres."""
import math,struct,json,hashlib,io,pathlib,collections
import numpy as np
from PIL import Image
OUT=pathlib.Path(__file__).parent/'models'; OUT.mkdir(exist_ok=True)
# Linear factors, physically distinct surfaces. Images are periodic multiplicative grain.
MAT={
 'warm-lime-plaster':((.62,.49,.31),.88,.0,'mineral'),'sandstone':((.43,.35,.23),.92,.0,'mineral'),
 'dark-brick':((1.,1.,1.),.91,.0,'brick'),'quiet-mortar':((.48,.41,.30),.91,.0,'mineral'),
 'old-concrete':((.38,.39,.33),.91,.0,'mineral'),'cream-ceramic':((.69,.60,.42),.65,.0,'ceramic'),
 'bottle-green-ceramic':((.042,.22,.145),.52,.04,'ceramic'),'oxide-russet':((.43,.12,.045),.72,.37,'metal'),
 'aged-bronze':((.28,.16,.066),.65,.52,'metal'),'weathered-zinc':((.31,.37,.33),.69,.48,'metal'),
 'deep-steel':((.061,.089,.086),.66,.53,'metal'),'petrol-blue-metal':((.055,.19,.25),.62,.38,'metal'),
 'old-mahogany':((.22,.095,.037),.84,.0,'wood'),'charcoal-glazing':((.065,.114,.129),.27,.22,'glass'),
 'cool-reflected-glazing':((.13,.24,.265),.22,.18,'glass'),'smoked-blue-glazing':((.13,.174,.205),.29,.16,'glass'),
 'ivory-blind':((.64,.57,.42),.86,0,'wood'),'terracotta':((.45,.16,.07),.82,0,'mineral'),
 'vermilion-painted-steel':((.54,.16,.079),.72,.38,'metal'),'jade-painted-steel':((.12,.32,.245),.72,.44,'metal'),'ivory-glazed-stone':((.73,.65,.50),.82,0,'mineral'),'yellow-safety-metal':((.72,.43,.075),.70,.32,'metal'),'black-iron':((.084,.10,.094),.70,.76,'metal'),'rough-rust-cast-iron':((.36,.13,.066),.78,.68,'metal'),'blue-green-patina':((.08,.34,.30),.72,.36,'metal'),'dark-wet-stone':((.23,.26,.23),.85,0,'mineral'),'fluted-tile':((.65,.52,.32),.69,0,'ceramic'),'warm-paused-lamp':((.84,.65,.33),.44,0,'glass'),'riveted-slate':((.18,.23,.22),.74,.42,'metal')}

# Periodic source-neutral weather textures, color + tangent-space relief + roughness/metalness.
# Every map starts from independently seeded local procedural data, no external image assets.
def material_maps(kind):
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139}[kind]); n=192
    y,x=np.mgrid[:n,:n]; u=x/n*2*np.pi; v=y/n*2*np.pi
    bands=np.zeros((n,n)); micro=np.zeros_like(bands); directional=np.zeros_like(bands)
    for k in range(14):
        bands+=np.sin(u*rng.integers(1,10)+v*rng.integers(-9,10)+rng.uniform(0,2*np.pi))/(k+2)
        micro+=np.sin(u*rng.integers(16,71)+v*rng.integers(-61,61)+rng.uniform(0,2*np.pi))/(k+2)
        directional+=np.sin(u*rng.integers(4,40)+v*rng.integers(-2,3)+rng.uniform(0,2*np.pi))/(k+2)
    nse=rng.normal(0,1,bands.shape); height=np.zeros_like(bands);rough=np.ones_like(bands);metal=np.ones_like(bands);B=None
    if kind=='brick':
        row=(y//(n/8)).astype(int);yy=(y/(n/8))%1;xx=(x/(n/6)+row*.5)%1;cc=np.floor(x/(n/6)+row*.5).astype(int)%6
        colors=np.empty((8,6,3))
        for i in range(8):
            for j in range(6):
                t=rng.uniform(.69,1.15);colors[i,j]=[.34*t,.115*t,.052*t]
        edge=np.minimum(np.minimum(xx,1-xx)*n/6,np.minimum(yy,1-yy)*n/8)
        m=np.clip((edge-.9)/1.6,0,1);m=m*m*(3-2*m);mortar=np.array([.175,.17,.151]);B=mortar*(1-m[:,:,None])+colors[row,cc]*(1+.22*bands[:,:,None]+.075*micro[:,:,None])*m[:,:,None]
        B*=1-.13*np.exp(-((edge-1.6)/1.2)**2)[:,:,None];height=m*.63+.09*micro+.045*nse;rough=.92+.04*bands
    elif kind=='mineral':
        wash=np.maximum(0,bands*.65+.27*directional-.27);pit=np.maximum(0,-micro-.18)
        a=np.clip(.84+.16*bands-.19*wash-.075*pit+.024*nse,.39,1.05);B=np.stack([a,a*.985,a*.951],-1);height=.07*bands-.18*pit+.085*micro+.035*nse;rough=np.clip(.93+.08*bands,.72,1)
    elif kind=='metal':
        crack=np.clip((bands*.66+.23*directional+.09*micro-.20)*3,0,1);fleck=np.maximum(0,micro-.63)
        a=np.clip(.86+.19*bands-.23*crack-.09*fleck+.018*nse,.38,1.02)
        B=np.stack([a*(1+.11*crack),a*(1-.18*crack),a*(1-.30*crack)],-1);height=.055*micro-.16*crack-.065*fleck;rough=np.clip(.75+.21*crack+.055*micro,.48,1);metal=np.clip(.95-.51*crack,.35,1)
    elif kind=='wood':
        grain=.44*np.sin(u*31+.62*np.sin(v*2))+.13*np.sin(u*53+.38*np.sin(v))+directional*.23+.15*bands
        seams=np.clip((np.abs(np.sin(u*3))-.985)*66,0,1)
        a=np.clip(.86+.20*grain-.26*seams+.018*nse,.43,1.02);B=np.stack([a,a*.976,a*.936],-1);height=.09*grain-.25*seams+.035*micro;rough=np.clip(.84+.12*grain,.61,.99)
    elif kind=='ceramic':
        xj=np.abs(np.sin(u*3));yj=np.abs(np.sin(v*4));joint=np.maximum(np.clip((xj-.986)*66,0,1),np.clip((yj-.986)*66,0,1))
        a=np.clip(.91+.085*bands+.035*micro-.21*joint,.49,1.04);B=np.stack([a,a*.993,a*.966],-1);height=.025*bands-.22*joint+.018*micro;rough=np.clip(.72+.16*joint+.07*bands,.43,.94)
    elif kind=='glass':
        a=np.clip(.82+.17*np.sin(v+.25*np.sin(u))+.08*np.sin(v*2-.35*np.sin(u*3))+.025*bands,.50,1.04);B=np.stack([a*.975,a,a*1.04],-1);height=.006*bands;rough=np.clip(.72+.19*bands,.48,.98)
    # Derivatives wrap periodically; glTF tangent convention (+X texture U, +Y texture V).
    du=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))/2;dv=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))/2
    strength=2.5 if kind in ('brick','mineral') else 2.0
    norm=np.stack([-du*strength,-dv*strength,np.ones_like(du)],-1);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    albedo=np.uint8(np.clip(B,0,1)**(1/2.2)*255+.5);normal=np.uint8(np.clip(norm*.5+.5,0,1)*255+.5);orm=np.uint8(np.clip(np.stack([np.ones_like(rough),rough,metal],-1),0,1)*255+.5)
    def enc(a):
        b=io.BytesIO();Image.fromarray(a,'RGB').save(b,format='PNG',optimize=True);return b.getvalue()
    return enc(albedo),enc(normal),enc(orm)

def unit(x):
    x=np.array(x,float);return x/np.linalg.norm(x)
class Model:
    def __init__(self,name):self.name=name;self.parts=[]
    def solid(self,role,vs,faces,mat):
        v=np.asarray(vs,float); center=np.mean(v,axis=0); tri=[]
        for face in faces:
            for i in range(1,len(face)-1):
                t=[face[0],face[i],face[i+1]];a,b,c=v[t];n=np.cross(b-a,c-a)
                if np.dot(n,(a+b+c)/3-center)<0:t[1],t[2]=t[2],t[1]
                assert np.linalg.norm(n)>1e-9,(role,t)
                tri.append(tuple(t))
        edges=collections.Counter(tuple(sorted((t[i],t[(i+1)%3]))) for t in tri for i in range(3));assert set(edges.values())=={2},role
        vol=sum(np.dot(v[a],np.cross(v[b],v[c])) for a,b,c in tri)/6;assert vol>1e-9,(role,vol)
        self.parts.append((role,v,tri,mat,vol))
    def prism(self,role,p,y0,y1,mat):
        p=np.asarray(p,float);n=len(p);vs=[[x,y,z]for y in (y0,y1)for x,z in p];faces=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)]
        self.solid(role,vs,faces,mat)
    def concave_prism(self,role,p,y0,y1,mat):
        # Ear-clip an actual simple concave union outline, preserving boundary edges.
        q=np.asarray(p,float);n=len(q);area=np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1));assert abs(area)>1e-7
        if area<0:q=q[::-1]
        def cross2(a,b,c):u=b-a;v=c-a;return u[0]*v[1]-u[1]*v[0]
        remaining=list(range(n));caps=[]
        while len(remaining)>3:
            found=False
            for j,b in enumerate(remaining):
                a=remaining[j-1];c=remaining[(j+1)%len(remaining)]
                if cross2(q[a],q[b],q[c])<=1e-9:continue
                if any(min(cross2(q[a],q[b],q[k]),cross2(q[b],q[c],q[k]),cross2(q[c],q[a],q[k]))>=-1e-9 for k in remaining if k not in (a,b,c)):continue
                caps.append((a,b,c));remaining.pop(j);found=True;break
            assert found, (role,remaining)
        caps.append(tuple(remaining));v=np.array([[x,y,z] for y in (y0,y1) for x,z in q]);tri=[]
        for a,b,c in caps:tri.extend([(a,b,c),(a+n,c+n,b+n)])
        for a in range(n):
            b=(a+1)%n;tri.extend([(a,a+n,b+n),(a,b+n,b)])
        edges=collections.Counter(tuple(sorted((t[i],t[(i+1)%3]))) for t in tri for i in range(3));assert set(edges.values())=={2}
        for t in tri:
            a,b,c=v[list(t)];assert np.linalg.norm(np.cross(b-a,c-a))>1e-9
        vol=sum(np.dot(v[a],np.cross(v[b],v[c])) for a,b,c in tri)/6;assert vol>1e-9
        assert abs(vol-abs(area)*.5*(y1-y0))<1e-7
        self.parts.append((role,v,tri,mat,vol))
    def box(self,role,c,d,mat,bevel=.035,angle=0):
        x,y,z=c;w,h,l=d;assert min(d)>0
        b=min(bevel,w*.19,l*.19);X=w/2;Z=l/2
        p=[[-X+b,-Z],[X-b,-Z],[X,-Z+b],[X,Z-b],[X-b,Z],[-X+b,Z],[-X,Z-b],[-X,-Z+b]] if b>1e-5 else [[-X,-Z],[X,-Z],[X,Z],[-X,Z]]
        cs=math.cos(angle);sn=math.sin(angle);p=[(x+a*cs-b*sn,z+a*sn+b*cs)for a,b in p];self.prism(role,p,y-h/2,y+h/2,mat)
    def beam(self,role,a,b,w,d,mat):
        a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);v=unit(np.cross(u,[0,1,0] if abs(u[1])<.9 else [0,0,1]));t=np.cross(u,v);vs=[p+s*v*w/2+r*t*d/2 for p in (a,b) for s,r in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        self.solid(role,vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
    def segment(self,role,a,b,y,h,d,mat,bevel=.025):
        x,z=a;X,Z=b;self.box(role,((x+X)/2,y,(z+Z)/2),(math.hypot(X-x,Z-z),h,d),mat,bevel,math.atan2(Z-z,X-x))
    def pane(self,a,b,y,h,glass='charcoal-glazing',frame='deep-steel',mullions=1):
        a=np.asarray(a,float);b=np.asarray(b,float);u=(b-a);L=np.linalg.norm(u);u/=L
        assert L>.24 and h>.3
        self.segment('recessed glass pane',a+u*.075,b-u*.075,y,h-.15,.045,glass,.005)
        for yy in (y-h/2,y+h/2):self.segment('glazing rails',a,b,yy,.10,.13,frame,.009)
        for k in range(mullions+2):
            p=a+u*L*k/(mullions+1);self.segment('window mullion',p-u*.045,p+u*.045,y,h,.13,frame,.004)
        if h>2.1:self.segment('window transom',a,b,y+.45*h/2,.075,.115,frame,.006)
    def window_wall(self,x0,x1,y0,y1,z,mat,window_count,glass='charcoal-glazing',depth=.35):
        # A true modular wall with open window holes and inset solid glass panels.
        H=y1-y0;W=x1-x0; sill=.72;win_h=H-1.44;wy=y0+sill+win_h/2
        self.box('masonry sill course',((x0+x1)/2,y0+sill/2,z),(W,sill,depth),mat)
        self.box('masonry lintel course',((x0+x1)/2,y1-.36,z),(W,.72,depth),mat)
        bay=W/window_count
        for i in range(window_count):
            x=x0+(i+.5)*bay; left=x-bay*.35;right=x+bay*.35
            self.box('masonry reveal',(x-bay*.425,wy,z),(bay*.15,win_h,depth),mat)
            self.box('masonry reveal',(x+bay*.425,wy,z),(bay*.15,win_h,depth),mat)
            self.pane((left,z+.03),(right,z+.03),wy,win_h-.12,glass,mullions=1)
            self.segment('projected sill',(left-.08,z+.15),(right+.08,z+.15),wy-win_h/2-.045,.13,.32,'sandstone')
    def rail(self,a,b,y,height=1.06,mat='aged-bronze',spacing=.55):
        a=np.asarray(a,float);b=np.asarray(b,float);u=b-a;L=np.linalg.norm(u);u/=L
        self.segment('balcony upper handrail',a,b,y+height,.08,.105,mat)
        self.segment('balcony lower rail',a,b,y+.19,.07,.085,mat)
        for i in range(int(L/spacing)+1):
            p=a+u*L*i/max(1,int(L/spacing));self.box('balcony baluster',(p[0],y+height/2,p[1]),(.065,height,.065),mat,.008)
        for p in (a,b):self.box('balcony newel',(p[0],y+height/2,p[1]),(.135,height,.135),mat,.02)

def export(m):
 # Each material primitive is contiguous, explicit normals/UVs/vertex tint. Components separately proved watertight above.
 by=collections.defaultdict(lambda:[[],[],[],[]]);allv=[]
 for pidx,(role,v,tri,material,vol) in enumerate(m.parts):
  allv.extend(v);data=by[material]
  for face in tri:
   pts=v[list(face)];normal=unit(np.cross(pts[1]-pts[0],pts[2]-pts[0]));axis=int(np.argmax(abs(normal)));axes=[0,2] if axis==1 else [2,1] if axis==0 else [0,1]
   for p in pts:
    data[0].append(p);data[1].append(normal);data[2].append(p[axes]/(1.55 if MAT[material][3] in ('mineral','brick') else 2.75 if MAT[material][3]=='glass' else 1.10))
    f=.92+.04*math.sin(p[0]*.59+p[2]*.71+p[1]*.3)+.028*math.sin(1.7*p[1]+pidx*.04)
    if MAT[material][3] in ('mineral','brick'):f-=.17*math.sin(p[0]*.66+p[1]*.11+p[2]*.17)**2+.055*math.sin(p[1]*.45)**2
    data[3].append([f,min(1,f*.992),min(1,f*.974),1])
 blob=bytearray();views=[];acc=[];materials=[];primitives=[];imgs=[];textures=[];texindices={}
 def append(raw,target=None):
  while len(blob)%4:blob.append(0)
  off=len(blob);blob.extend(raw);v={'buffer':0,'byteOffset':off,'byteLength':len(raw)}
  if target:v['target']=target
  views.append(v);return len(views)-1
 def accessor(v,ct,tp,count,minmax=None):
  a={'bufferView':v,'componentType':ct,'count':count,'type':tp}
  if minmax:a['min'],a['max']=minmax
  acc.append(a);return len(acc)-1
 for name,items in sorted(by.items()):
  factor,rough,metal,t=MAT[name]
  if t not in texindices:
   base=len(textures)
   for data in material_maps(t):
    v=append(data);imgs.append({'bufferView':v,'mimeType':'image/png'});textures.append({'sampler':0,'source':len(imgs)-1})
   texindices[t]=base
  b=texindices[t];mat={'name':name,'pbrMetallicRoughness':{'baseColorFactor':[*factor,1], 'baseColorTexture':{'index':b},'metallicRoughnessTexture':{'index':b+2},'metallicFactor':metal,'roughnessFactor':rough},'normalTexture':{'index':b+1,'scale':.25 if t=='glass' else .72},'doubleSided':False,'alphaMode':'OPAQUE'};materials.append(mat)
  P,N,U,C=[np.asarray(a,np.float32)for a in items];count=len(P)
  assert count%3==0
  # Index exact duplicate position+normal+UV+color to save space, preserve flat shading vertices.
  packed=np.column_stack((P,N,U,C));unique,idx=np.unique(packed,return_inverse=True,axis=0);P,N,U,C=unique[:,:3],unique[:,3:6],unique[:,6:8],unique[:,8:12]
  attrs={}
  for sem,array,tp in [('POSITION',P,'VEC3'),('NORMAL',N,'VEC3'),('TEXCOORD_0',U,'VEC2'),('COLOR_0',C,'VEC4')]:
   v=append(np.asarray(array,'<f4').tobytes(),34962);attrs[sem]=accessor(v,5126,tp,len(array),[array.min(0).tolist(),array.max(0).tolist()]if sem=='POSITION'else None)
  typ='<u2' if len(P)<65536 else '<u4';data=idx.astype(typ);v=append(data.tobytes(),34963);ia=accessor(v,5123 if typ=='<u2'else 5125,'SCALAR',len(data),[[int(data.min())],[int(data.max())]])
  primitives.append({'attributes':attrs,'indices':ia,'material':len(materials)-1,'mode':4})
 gltf={'asset':{'version':'2.0','generator':'Modular architecture mesh authoring'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':m.name}],'meshes':[{'name':m.name,'primitives':primitives}],'materials':materials,'textures':textures,'images':imgs,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
 j=json.dumps(gltf,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob.extend(b'\0'*((-len(blob))%4));raw=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob
 path=OUT/(m.name+'.glb');path.write_bytes(raw);v=np.array(allv);return {'file':path.name,'sha256':hashlib.sha256(raw).hexdigest(),'components':len(m.parts),'componentClosedPositiveVolume':True,'triangles':sum(len(p[2])for p in m.parts),'materialPrimitives':len(primitives),'bounds':[v.min(0).tolist(),v.max(0).tolist()],'bytes':len(raw),'roles':dict(collections.Counter(p[0]for p in m.parts))}


def _closed(m,role,vertices,tri,mat):
    """Directed manifold for bent/annular shapes with unambiguous topological outward winding."""
    v=np.asarray(vertices,float);t=[tuple(q) for q in tri]
    e=collections.Counter(tuple(sorted((q[i],q[(i+1)%3])))for q in t for i in range(3));assert set(e.values())=={2},role
    directed=collections.Counter((q[i],q[(i+1)%3])for q in t for i in range(3));assert all(directed[(a,b)]==directed[(b,a)]==1 for a,b in e),role
    area=np.linalg.norm(np.cross(v[np.array(t)[:,1]]-v[np.array(t)[:,0]],v[np.array(t)[:,2]]-v[np.array(t)[:,0]]),axis=1);assert area.min()>1e-9,role
    vol=sum(np.dot(v[a],np.cross(v[b],v[c])) for a,b,c in t)/6
    if vol<0:t=[(a,c,b)for a,b,c in t];vol=-vol
    assert vol>1e-9,(role,vol);m.parts.append((role,v,t,mat,vol))

def chamfer_box(m,role,c,d,mat,b=.075):
    h=np.array(d,float)/2;c=np.array(c,float);b=min(b,min(h)*.38);V=[];Ix={};F=[]
    for sx in (-1,1):
     for sy in (-1,1):
      for sz in (-1,1):
       S=(sx,sy,sz)
       for axis in range(3):
        p=(h-b)*S;p[axis]=h[axis]*S[axis];Ix[(S,axis)]=len(V);V.append(c+p)
    for axis in range(3):
     other=[j for j in range(3) if j!=axis]
     for sign in (-1,1):
      f=[]
      for a,z in [(-1,-1),(1,-1),(1,1),(-1,1)]:
       S=[0]*3;S[axis]=sign;S[other[0]]=a;S[other[1]]=z;f.append(Ix[(tuple(S),axis)])
      F.append(f)
    for ai in range(3):
     for aj in range(ai+1,3):
      ak=3-ai-aj
      for a in (-1,1):
       for b0 in (-1,1):
        q=[]
        for s,k in [(-1,ai),(1,ai),(1,aj),(-1,aj)]:
         S=[0]*3;S[ai]=a;S[aj]=b0;S[ak]=s;q.append(Ix[(tuple(S),k)])
        F.append(q)
    for S in Ix:
     sign,axis=S
     if axis==0:F.append([Ix[(sign,k)]for k in range(3)])
    m.solid(role,V,F,mat)

def frame(a,b):
    A=np.asarray(a,float);B=np.asarray(b,float);d=unit(B-A);u=unit(np.cross(d,[0,1,0]if abs(d[1])<.9 else [0,0,1]));v=np.cross(d,u);return A,B,d,u,v

def cylinder(m,role,A,B,ra,rb,mat,sides=24):
    A,B,d,u,v=frame(A,B);P=[q+r*(math.cos(i*2*math.pi/sides)*u+math.sin(i*2*math.pi/sides)*v)for q,r in ((A,ra),(B,rb))for i in range(sides)];F=[list(range(sides)),list(range(sides,2*sides))]+[[i,(i+1)%sides,(i+1)%sides+sides,i+sides]for i in range(sides)];m.solid(role,P,F,mat)

def annular(m,role,A,B,inner,outer,mat,sides=48):
    assert 0<inner<outer
    A,B,d,u,v=frame(A,B);N=sides
    P=[q+r*(math.cos(i*2*math.pi/N)*u+math.sin(i*2*math.pi/N)*v)for q,r in ((A,outer),(A,inner),(B,outer),(B,inner))for i in range(N)];F=[]
    for i in range(N):
     j=(i+1)%N
     F.extend([(i,j,2*N+j),(i,2*N+j,2*N+i),(N+i,3*N+j,N+j),(N+i,3*N+i,3*N+j),
        (i,N+j,j),(i,N+i,N+j),(2*N+i,2*N+j,3*N+j),(2*N+i,3*N+j,3*N+i)])
    _closed(m,role,P,F,mat)

def tube_path(m,role,points,radius,mat,sides=16):
    P=np.asarray(points,float);n=len(P);assert n>=2;D=[]
    for i in range(n):
     d=unit(P[1]-P[0]) if i==0 else unit(P[-1]-P[-2]) if i==n-1 else unit(unit(P[i]-P[i-1])+unit(P[i+1]-P[i]));D.append(d)
    u=unit(np.cross(D[0],[0,1,0]if abs(D[0][1])<.9 else [0,0,1]));V=[];F=[]
    for p,d in zip(P,D):
     u=unit(u-d*np.dot(u,d));v=np.cross(d,u)
     V.extend([p+radius*(math.cos(2*math.pi*j/sides)*u+math.sin(2*math.pi*j/sides)*v) for j in range(sides)])
    for i in range(n-1):
     for j in range(sides):
      a=i*sides+j;b=i*sides+(j+1)%sides;c=(i+1)*sides+(j+1)%sides;d=(i+1)*sides+j
      F.extend([(a,b,c),(a,c,d)])
    start=len(V);V.append(P[0]);end=len(V);V.append(P[-1])
    for j in range(sides):
     k=(j+1)%sides;F.extend([(start,k,j),(end,(n-1)*sides+j,(n-1)*sides+k)])
    _closed(m,role,V,F,mat)

def plate_xy(m,role,points,z0,z1,mat):
    """Convex face in XY extruded along Z."""
    p=np.asarray(points,float);n=len(p);v=[(x,y,z)for z in (z0,z1)for x,y in p];f=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n]for i in range(n)];m.solid(role,v,f,mat)

def flange_bolts(m,role,center,normal,radius,count,head=.06,mat='black-iron'):
    c=np.asarray(center,float);d=unit(normal);u=unit(np.cross(d,[0,1,0]if abs(d[1])<.9 else [0,0,1]));v=np.cross(d,u)
    for i in range(count):
     q=c+radius*(math.cos(2*math.pi*i/count)*u+math.sin(2*math.pi*i/count)*v);cylinder(m,role,q,q+d*.09,head,head,mat,6)

def steel_i(m,role,a,b,w,d,mat='deep-steel'):
    A,B,u,v,t=frame(a,b); # u=member axis, v and t cross-section.
    web=w*.16;flange=d*.18
    m.beam(role+' web',A,B,web,d-flange*.65,mat)
    for sign in (-1,1):
     q=t*sign*(d-flange)/2
     m.beam(role+' flange',A+q,B+q,w,flange,mat)

def pitched_sheet(m,role,x0,x1,z0,z1,y0,y1,thick,mat):
    v=[(x0,y0,z0),(x1,y1,z0),(x1,y1,z1),(x0,y0,z1),(x0,y0-thick,z0),(x1,y1-thick,z0),(x1,y1-thick,z1),(x0,y0-thick,z1)]
    m.solid(role,v,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)

def sheave(m,role,C,axis,r,w,mat='black-iron'):
    c=np.asarray(C,float);a=unit(axis);u=unit(np.cross(a,[0,1,0]if abs(a[1])<.9 else [0,0,1]));v=np.cross(a,u)
    # Genuine hollow central opening and twin machined flange rings around a continuous rope groove.
    annular(m,role+' main rope groove',c-a*w*.34,c+a*w*.34,r*.70,r*.92,'deep-steel',40)
    for e in (-1,1):
     annular(m,role+' flange ring',c+a*e*w*.49-a*.05,c+a*e*w*.49+a*.05,r*.70,r,mat,40)
    cylinder(m,role+' axle sleeve',c-a*w*.85,c+a*w*.85,r*.23,r*.23,'aged-bronze',24)
    for i in range(10):
     n=u*math.cos(i*math.tau/10)+v*math.sin(i*math.tau/10)
     m.beam(role+' cast radial spoke',c+n*r*.17,c+n*r*.74,r*.115,w*.46,mat)

def decorative_lamp(m,c,side=1):
    x,y,z=c;cylinder(m,'fixed ceiling lantern stem',(x,y,z),(x,y-.20,z),.04,.04,'deep-steel',10)
    cylinder(m,'lamphouse cap',(x,y-.28,z),(x,y-.20,z),.19,.095,'aged-bronze',16)
    cylinder(m,'frosted lantern silk glass',(x,y-.57,z),(x,y-.29,z),.14,.14,'warm-paused-lamp',18)
    cylinder(m,'lamphouse lower rim',(x,y-.60,z),(x,y-.57,z),.16,.16,'aged-bronze',16)
    for i in range(6):
     a=i*math.tau/6;cylinder(m,'lamp exterior cage bar',(x+.147*math.cos(a),y-.57,z+.147*math.sin(a)),(x+.147*math.cos(a),y-.28,z+.147*math.sin(a)),.014,.014,'deep-steel',6)

# More distinct mineral colors used at architectural scale, no outside textures or source data.
MAT.update({'honey-sandstone':((.59,.43,.23),.89,0,'mineral'),'slate-blue-render':((.24,.34,.37),.90,0,'mineral'),'oxidized-copper-green':((.10,.29,.242),.66,.48,'metal'),'muted-ochre-render':((.63,.47,.26),.9,0,'mineral'),'charcoal-basalt':((.20,.25,.24),.97,0,'mineral'),'aged-white-lime':((.74,.73,.59),.96,0,'mineral'),'dark-green-tile':((.038,.153,.122),.54,.03,'ceramic'),'pale-teal-tile':((.20,.43,.38),.61,.02,'ceramic'),'deep-wine-wood':((.26,.07,.035),.87,.0,'wood'),'dark-walnut-timber':((.15,.091,.052),.88,0,'wood'),'amber-reflected-glass':((.33,.26,.145),.35,.10,'glass'),'worn-red-painted-iron':((.38,.10,.058),.75,.54,'metal'),'dressed-granite':((.42,.43,.39),.87,0,'mineral')})

def stair_flight_x(m,x0,x1,y0,y1,z,w,stepn,role='public stair',mat='old-concrete',rails=True):
    """Real closed treads, two continuous structural stringers, sloping twin rail bars; local dimensions only."""
    d=(x1-x0)/stepn;rise=(y1-y0)/stepn
    for i in range(stepn):
      a=x0+i*d;b=a+d;yt=y0+(i+1)*rise
      m.box(role+' individual solid step',((a+b)/2,yt-.10,z),(abs(d)-.006,.20,w-.018),mat,.018)
      m.box(role+' exposed tread nosing',((b if d>0 else a)-math.copysign(.018,d),yt+.018,z),(.045,.036,w-.046),'honey-sandstone',.006)
    for zz in (z-w*.39,z+w*.39):steel_i(m,role+' load bearing stringer',(x0,y0-.31,zz),(x1,y1-.31,zz),.29,.41,'deep-steel')
    if rails:
      for zz in (z-w*.5+.065,z+w*.5-.065):
        for h in (.24,1.02):m.beam(role+' continuous handrail',(x0,y0+h,zz),(x1,y1+h,zz),.068,.075,'aged-bronze')
        for f in np.linspace(.04,.96,stepn//3+1):
          xx=x0+(x1-x0)*f;yy=y0+(y1-y0)*f
          m.box(role+' sloped rail upright',(xx,yy+.53,zz),(.065,1.02,.069),'deep-steel',.010)

def rail_poly(m,path,y,mat='deep-steel',height=1.05):
    # Single node posts per shared bend, independent rails end precisely at shared post.
    for a,b in zip(path[:-1],path[1:]):
      a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);L=np.linalg.norm(b-a)
      for h in (.19,height):m.segment('route continuous bent guardrail',a,b,y+h,.072,.095,mat,.016)
      n=max(1,math.ceil(L/.78))
      for i in range(1,n):
       x,z=a+(b-a)*i/n;m.box('route intermediate guardrail post',(x,y+height*.5,z),(.067,height,.067),mat,.010)
    for x,z in path:m.box('route unique guardrail bend/newel',(x,y+height*.5,z),(.139,height,.139),mat,.019)

def panel_door(m,x,y,z,width=1.12,h=2.05,mat='dark-walnut-timber'):
    # The visual closed panel is recessed behind masonry jambs (not an interactable portal).
    m.box('recessed entrance leaf',(x,y+h/2,z),(width-.22,h-.16,.095),mat,.018)
    for sign in (-1,1):m.box('entrance vertical frame',(x+sign*(width/2-.04),y+h/2,z+.027),(.075,h,.16),'aged-bronze',.013)
    m.box('entrance frame head',(x,y+h-.042,z+.028),(width,.084,.16),'aged-bronze',.012)
    for k in (-1,1):m.box('entrance panel routed inlay',(x,y+h*.48+k*.42,z+.055),(width-.33,.055,.025),'old-mahogany',.005)
    cylinder(m,'flush door handle',(x+width*.25,y+1.05,z+.055),(x+width*.25,y+1.05,z+.135),.035,.035,'aged-bronze',10)

def cliff_home_stair():
    m=Model('stacked-cliff-dwelling-landing-and-switchback-stair')
    levels=(0,3.80,7.60,11.40); W=13.0; xMin=-6.5;xMax=6.5;back=-4.15;front=-1.05
    # Rear four inhabited floor plates and actual exposed masonry courses, rather than empty façade fragments.
    m.box('weathered lower continuous stepped foundation',(0,-.56,-2.49),(13.65,.96,4.00),'charcoal-basalt',.11)
    for j,y in enumerate(levels):
      m.box('continuous dwelling floor plate',(0,y-.14,-2.57),(13.0,.28,3.15),'dressed-granite',.05)
      m.box('outward gallery continuous walkway slab',(0,y-.15,-.1725),(13.05,.30,1.645),'old-concrete',.045)
      for x in (-6.15,6.15):m.box('stair landing square turning deck',(x,y-.15,2.175),(1.72,.30,3.05),'sandstone',.045)
      if j<3:
        col=['muted-ochre-render','slate-blue-render','aged-white-lime'][j]
        # Rear wall and endwalls exact full thickness, differentiated masonry tones.
        m.box('continuous rear occupied dwelling mass',(0,y+1.75,back),(13.0,3.3,.34),col,.04)
        for s in (-1,1):m.box('thick end lateral house masonry',(s*6.33,y+1.75,-2.59),(.34,3.30,2.82),'dark-brick'if(j+s)%2==0 else col,.04)
        # Four bay groups, alternating closed door and deeply recessed weathered glazing.
        for i,xc in enumerate((-4.88,-1.63,1.62,4.87)):
          material=[col,'dark-brick','warm-lime-plaster',col][i]
          m.box('front window-side plinth band',(xc+.62,y+.28,front),(1.92,.56,.30),'charcoal-basalt' if j==0 else 'dressed-granite',.035)
          m.box('top row wall head',(xc,y+3.18,front),(3.21,.34,.30),material,.035)
          # 1.02 actual door visual and 1.28 actual framed glazing open masonry apertures, not fake painted grids.
          dx=xc-.84; wx=xc+.56; doorW=1.08; windowW=1.24
          # door region starts at floor above plinth in facade but visual panel lower covers plinth, so split plinth physically below actual glazed side only.
          panel_door(m,dx,y+.09,front-.068,doorW,2.26,['deep-wine-wood','old-mahogany','jade-painted-steel','dark-walnut-timber'][(i+j)%4])
          m.box('door side narrow pilaster',(xc-1.46,y+1.76,front),(.30,2.33,.32),material,.026)
          m.box('central between entrance and window reveal',(xc-.17,y+1.78,front),(.28,2.37,.34),material,.026)
          m.box('right thick masonry window reveal',(xc+1.40,y+1.78,front),(.42,2.35,.34),material,.027)
          m.box('entrance upper transom masonry',(dx,y+2.66,front),(1.08,.60,.31),material,.027)
          m.box('window lower sill masonry',(wx,y+.86,front),(1.22,.64,.31),material,.027)
          m.box('window upper lintel masonry',(wx,y+2.76,front),(1.22,.44,.31),material,.028)
          m.pane((wx-.62,front-.062),(wx+.62,front-.062),y+1.88,1.34,['charcoal-glazing','cool-reflected-glazing','amber-reflected-glass','smoked-blue-glazing'][(i+j)%4],mullions=1)
          m.box('projected carved window sill',(wx,y+1.16,front+.22),(1.42,.135,.34),'honey-sandstone',.035)
          if (i+j)%2==0:
           m.box('individual small iron awning suspension roof',(xc,y+2.91,front+.30),(2.87,.12,.76),'oxidized-copper-green',.02)
           for xa in (xc-1.1,xc+1.1):m.beam('awning cantilever diagonal',(xa,y+2.6,front+.05),(xa,y+2.89,front+.61),.07,.08,'deep-steel')
        # Continuous building scale structural support vertical division with old masonry bases and caps.
        for xa in (-6.46,-3.25,0,3.25,6.46):
          m.box('prominent thick vertical house pier',(xa,y+1.62,front+.18),(.26,3.22,.49),'honey-sandstone'if j!=1 else 'dressed-granite',.05)
          m.box('pier foot block',(xa,y+.17,front+.19),(.38,.38,.58),'charcoal-basalt',.04)
        m.box('house roof and projecting eave',(0,y+3.49,-2.48),(13.42,.23,3.64),'dark-green-tile',.035)
        m.box('upper terrace copper drip line',(0,y+3.55,front+.13),(13.47,.13,.14),'oxidized-copper-green',.018)
      # Gallery rail middle, staircase landing endpoints remain open in generic geometry.
      m.rail((-5.21,.65),(5.21,.65),y,1.07,'aged-bronze',.82)
      for s in (-1,1):
        rail_poly(m,[(s*6.95,.67),(s*6.95,3.72),(s*5.42,3.72)],y,'deep-steel',1.09)
        if j>0:
         steel_i(m,'ledge landing outer column',(s*6.61,.0,3.42),(s*6.61,levels[-1]+.04,3.42),.30,.42,'deep-steel') if j==1 else None
         m.beam('stair deck masonry anchored brace',(s*6.37,y-.23,2.93),(s*6.37,y-1.18,.45),.24,.25,'worn-red-painted-iron')
    for i in range(3):
      a,b=(-5.29,5.29)if i%2==0 else(5.29,-5.29)
      stair_flight_x(m,a,b,levels[i],levels[i+1],1.41 if i%2==0 else 2.91,1.36,22,role='exterior inhabited switchback staircase',mat='dressed-granite')
    return m

def iron_ledge_street():
    m=Model('three-tier-outward-riveted-ledgestreet-skeleton');W=20.0;levels=(3.75,8.15,12.55);xs=(-9.65,-4.825,0,4.825,9.65)
    # Four storey butted masonry/iron anchor spine at the cliff side, broad actual thick structural plinth.
    m.box('anchored deep stone plinth',(0,.46,-2.63),(20.5,.92,2.02),'charcoal-basalt',.12)
    for x in xs:
      m.box('large rear mineral anchoring pier',(x,7.68,-2.70),(.95,15.2,1.2),'dressed-granite',.085)
      for y in (1.0,4.35,8.75,13.06,15.06):m.box('anchor pier broad cap band',(x,y,-2.64),(1.17,.31,1.38),'honey-sandstone',.05)
    for i,(a,b) in enumerate(zip(xs[:-1],xs[1:])):
      # Solid weathered masonry between anchor members, alternating deep set ventilation panels.
      m.box('rear wide tall masonry field',((a+b)/2,7.74,-3.09),(b-a-1.0,14.82,.42),['slate-blue-render','dark-brick','aged-white-lime','dark-brick'][i],.055)
      # Louver apertures as physical framed recessed panels mounted above original floor slab line.
      for j,y in enumerate(levels):
        x=(a+b)/2; m.box('deep inset ventilation timber back plate',(x,y+1.56,-2.81),(b-a-1.55,1.75,.14),'black-iron',.037)
        for k in range(12):m.beam('weathered steel angled ventilation blade',(x-(b-a-1.69)/2,y+.86+k*.115,-2.7),(x+(b-a-1.69)/2,y+.86+k*.115,-2.7),.085,.07,'weathered-zinc')
        for xq in (x-(b-a-1.45)/2,x+(b-a-1.45)/2):m.box('ventilation end steel angle frame',(xq,y+1.52,-2.57),(.11,1.65,.13),'worn-red-painted-iron',.02)
    # Each independent open street grade: steel/stone underside, full long open walk, substantial outer chord beyond clear path.
    for j,y in enumerate(levels):
      m.box('long clear ledge street wearing slab',(0,y-.17,-.15),(20.1,.34,4.18),'old-concrete',.05)
      m.box('deep visible tiled ledge fascia',(0,y-.32,2.08),(20.13,.46,.31),'dark-green-tile' if j%2==0 else 'oxide-russet',.038)
      steel_i(m,'continuous outer longitudinal street support chord',(-10.09,y-.58,2.31),(10.09,y-.58,2.31),.51,.74,'worn-red-painted-iron')
      steel_i(m,'continuous rear longitudinal street bearing chord',(-10.09,y-.57,-2.20),(10.09,y-.57,-2.20),.43,.60,'deep-steel')
      for x in xs:
        steel_i(m,'full depth street joist',(x,y-.53,-2.22),(x,y-.53,2.1),.32,.48,'deep-steel')
        m.box('cliff wall giant bracket mounting pad',(x,y-1.12,-2.18),(.69,1.9,.30),'black-iron',.055)
        for sign in (-1,1):
         xx=x+sign*.16;steel_i(m,'diagonal ledge cantilever triangulation',(xx,y-2.30,-2.03),(xx,y-.51,1.92),.26,.39,'worn-red-painted-iron')
        m.box('large outer bracket gusset',(x,y-.83,2.13),(.58,.60,.62),'oxide-russet',.045)
        # Visible riveting at coarse cadence, not a separate tiny asset.
        for k in (-.19,.19):
         for h in (-.34,.34):cylinder(m,'giant bracket bearing rivet',(x+k,y-1.05+h,-1.99),(x+k,y-1.05+h,-1.88),.064,.064,'aged-bronze',8)
      m.rail((-9.93,1.87),(9.93,1.87),y,1.10,'aged-bronze',.75)
      # Work-flanking outer structure leaves both ends open, no false contact collision or route installation claim.
      for x in (-9.78,-4.89,0,4.89,9.78):
        if j<2:
          steel_i(m,'outer exposed slender tall support post',(x,y+.09,2.31),(x,levels[j+1]-.63,2.31),.27,.34,'deep-steel')
    # Two distinct high transverse headframe beams, silhouette from adjacent city views.
    for x in (-9.65,9.65):
      steel_i(m,'upper headframe outer roof-height pivot column',(x,12.60,2.31),(x,15.49,2.31),.30,.40,'deep-steel')
      steel_i(m,'upper headframe cliff-to-edge transverse member',(x,15.52,-2.37),(x,15.52,2.53),.38,.55,'worn-red-painted-iron')
      steel_i(m,'upper headframe clear sloping bracing',(x,15.05,-2.22),(x,15.52,2.52),.22,.29,'deep-steel')
    return m

def elevated_hoist_hall():
    m=Model('elevated-open-service-hall-and-overhead-transfer-gantry');L=17.0;Wx=8.6
    # Main foundation and six major load-bearing corner/side columns, open lower passage and upper central loaded bay.
    for x in (-7.0,0.0,7.0):
      for z in (-3.47,3.47):
        m.box('elevated hall pier square footing',(x,.34,z),(1.64,.68,1.58),'charcoal-basalt',.09)
        chamfer_box(m,'deep reinforced rounded hall support shaft',(x,2.0,z),(1.05,3.08,1.07),'dressed-granite',.15)
        m.box('wide support pier transfer plate',(x,3.53,z),(1.48,.35,1.50),'black-iron',.045)
        m.box('support upper mineral corbel',(x,3.85,z),(2.1,.28,1.68),'honey-sandstone',.06)
    m.box('elevated hall thick complete deck',(0,4.11,0),(17.10,.63,8.90),'old-concrete',.07)
    for z in (-4.35,4.35):
      m.box('deck broad oxidized structural fascia',(0,4.03,z),(17.27,.56,.31),'dark-green-tile',.04)
      for x in (-7.0,0.0,7.0):steel_i(m,'separated hall deck trim longitudinal section',(x-1.6,3.75,z),(x+1.60,3.75,z),.22,.30,'deep-steel')
    # Deep brick half walls under tall glazing and six substantial steel upper shafts, aisle remains open.
    for x in (-7.95,-3.95,0,3.95,7.95):
      for z in (-4.00,4.00):
        steel_i(m,'upper industrial hall column',(x,4.44,z),(x,9.17,z),.36,.45,'worn-red-painted-iron')
        m.box('column masonry sill plinth',(x,4.725,z),(.65,.58,.65),'dressed-granite',.05)
        m.box('column top decorative square jacket',(x,8.62,z),(.54,.42,.52),'oxide-russet',.04)
    # Rear facade continuous masonry spandrel, clear clerestory; front center bays open with waist-high railing at outer ends only.
    for i,(a,b) in enumerate(zip((-7.85,-3.85,.10,4.05),(-4.05,-.10,3.85,7.85))):
      w=b-a;c=(a+b)/2
      m.box('rear glazed industrial lower brick course',(c,5.36,-4.06),(w,1.80,.34),'dark-brick',.038)
      m.box('rear lower tiled wear plinth',(c,4.69,-3.82),(w,.43,.10),'pale-teal-tile',.017)
      m.box('rear shallow pressed top spandrel',(c,8.60,-4.06),(w,.52,.34),'muted-ochre-render',.04)
      m.pane((a+.07,-4.04),(b-.07,-4.04),7.12,2.27,['cool-reflected-glazing','amber-reflected-glass','charcoal-glazing','smoked-blue-glazing'][i],mullions=2)
      if i in (0,3):
       m.box('front paired wide brick base spandrel',(c,5.00,4.02),(w,1.07,.34),'dark-brick',.04)
       m.rail((a+.06,4.16),(b-.06,4.16),5.50,.76,'oxidized-copper-green',.70)
      # Roof truss roof open reveal across true deep span.
    # End rear quarters framed, central transfer aisle with open portal x end directly traversable.
    for x in (-7.92,7.92):
      for z in (-3.333,3.333):
       m.box('end pier deep masonry warmth',(x,6.8,z),(.46,4.72,1.14),'warm-lime-plaster',.055)
       m.box('end service quarter broad upper pane',(x,7.19,z*.63),(.070,1.95,.92),'charcoal-glazing',.02)
      steel_i(m,'large end head lintel',(x,8.74,-3.84),(x,8.74,3.84),.44,.54,'deep-steel')
    # Roof span frame, main handrail suspended trolley exchange supports (no fake animated machine).
    for x in (-7.8,-3.9,0,3.9,7.8):
      steel_i(m,'roof full-span transverse beam',(x,9.09,-4.28),(x,9.09,4.28),.34,.52,'deep-steel')
      for z in (-3.78,3.78):steel_i(m,'roof triangulation',(x,9.18,z),(x,9.82,0),.19,.27,'worn-red-painted-iron')
    for z in (-2.78,2.78):
      steel_i(m,'main trolley structural transfer girder',(-8.24,8.22,z),(8.24,8.22,z),.48,.64,'worn-red-painted-iron')
      m.box('main true metal travel rail', (0,7.93,z),(16.34,.14,.18),'black-iron',.02)
      for x in (-7.75,-3.9,0,3.9,7.75):m.beam('elevated longitudinal girder overhead hanger',(x,8.62,z),(x,9.04,z),.19,.24,'deep-steel')
    # Cross trolley fixed raised structural chassis, not a separate gimmick; symmetrical tracks physically open below.
    for x in (-1.55,1.55):steel_i(m,'transverse suspended trolley crossframe',(x,7.73,-2.78),(x,7.73,2.78),.27,.49,'deep-steel')
    for z in (-2.78,2.78):
      for x in (-1.55,1.55):cylinder(m,'wheel seated structural trolley collar',(x-.11,7.97,z),(x+.11,7.97,z),.20,.20,'aged-bronze',16)
    m.box('enameled heavy hoist overhead carriage',(0,7.25,0),(2.98,.64,2.03),'jade-painted-steel',.10)
    for x in (-.95,.95):cylinder(m,'overhead gear enclosure bearing',(x,7.0,-.62),(x,7.0,.62),.25,.25,'black-iron',20)
    # Pitched shallow roof halves and separate central raised ventilator clerestory, open beyond roof edge.
    pitched_sheet(m,'left weathered roof pitch',-8.63,8.63,-4.42,-.94,9.48,9.48,.16,'weathered-zinc')
    pitched_sheet(m,'right weathered roof pitch',-8.63,8.63,.94,4.42,9.48,9.48,.16,'weathered-zinc')
    for x in np.linspace(-8.3,8.3,15):
      m.box('roof visible standing seam strip',(x,9.58,-2.68),(.067,.08,3.46),'oxidized-copper-green',.012);m.box('roof visible standing seam strip',(x,9.58,2.68),(.067,.08,3.46),'oxidized-copper-green',.012)
    for x in (-8,-4,0,4,8):
      m.box('ventilator upper clerestory post',(x,9.89,0),(.20,.82,2.08),'deep-steel',.03)
    m.box('raised continuous central ventilator cap',(0,10.35,0),(17.18,.15,2.36),'oxidized-copper-green',.035)
    for z in (-.98,.98):
      for x in np.linspace(-7.8,7.8,14):m.box('clerestory vertical upper ventilation blade',(x,9.88,z),(.12,.64,.095),'weathered-zinc',.017)
    return m

def tower_foot_prom():
    m=Model('chamfered-tower-foot-maintenance-promenade-corner');y=7.35
    # True open L-shaped circulation deck with polygonal chamfer, independent local orientation.
    inside=[(-8.4,.05),(2.32,.05),(4.02,1.75),(4.02,10.2)]
    outside=[(-8.4,-3.16),(3.73,-3.16),(7.24,.35),(7.24,10.2)]
    outline=inside+outside[::-1];m.concave_prism('one exact continuous open turning deck polygon',outline,y-.50,y,'old-concrete')
    # Thick but subdued underside perimeter structural members outside walk volume, no false tower silhouette.
    for path,mat in [(inside,'charcoal-basalt'),(outside,'oxidized-copper-green')]:
      for a,b in zip(path[:-1],path[1:]):
        A=np.asarray(a,float);B=np.asarray(b,float);u=unit(B-A);m.segment('promenade continuous deep edge fascia',A+u*.035,B-u*.035,y-.30,.43,.25,mat,.028)
    for path in (inside,outside):rail_poly(m,path,y,'aged-bronze'if path is outside else 'deep-steel',1.11)
    # Tower-facing massive anchor ribs at three straight sections and two around the return.
    mounts=[((-6.4,.03),(-6.4,-2.86)),((-1.05,.03),(-1.05,-2.86)),((2.60,.40),(4.63,-1.65)),((3.82,5.42),(6.99,5.42)),((3.82,9.11),(6.99,9.11))]
    for i,(inner,outer) in enumerate(mounts):
     ix,iz=inner;ox,oz=outer;A=np.array([ix,y-.52,iz]);B=np.array([ox,y-.52,oz]);rad=np.array([ox-ix,0,oz-iz]);rad=unit(rad);across=np.array([rad[2],0,-rad[0]])
     # Deep masonry/patina mounting pier at tower inner interface: not a full tower itself.
     postCenter=np.array([ix,y-3.85,iz])-rad*.27;ang=math.atan2(across[2],across[0]);
     m.box('heavy tower attachment buttress',(postCenter[0],postCenter[1],postCenter[2]),(1.17,6.70,.96),'honey-sandstone' if i%2==0 else 'dressed-granite',.085,ang)
     for dy in (-.46,-2.85,-5.52):
      cp=np.array([ix,y+dy,iz])-rad*.34;m.box('attachment thick bearing collar',cp,(1.38,.32,1.12),'charcoal-basalt',.05,ang)
     steel_i(m,'radial promenade full depth lateral bearing girder',A,B,.44,.56,'worn-red-painted-iron')
     # Full triangular cantilever with duplicate broad gusset and separate diagonal load path, route above unchanged.
     for sign in (-1,1):
      d=across*sign*.22;steel_i(m,'double steel underside diagonal cantilever',np.array([ix,y-2.82,iz])+d,B+d,.23,.40,'deep-steel')
     m.box('outer promenade gusset bearing block',(B[0],B[1]-.17,B[2]),(.51,.49,.52),'oxide-russet',.05,ang)
     # Copper bolt caps and physical gasket, broad design detail associated with mounting only.
     for sign in (-1,1):
      for dy in (-1.14,-1.55):
       c=np.array([ix,y+dy,iz])+across*sign*.36+rad*.18;cylinder(m,'anchor exposed large bolt head',c,c+rad*.10,.077,.077,'aged-bronze',8)
     # Paving expansion joint at each actual structural bay; very thin, no false collisions.
     a=np.array(inner);b=np.array(outer);m.segment('stone paving flush narrow expansion joint',a,b,y+.009,.018,.06,'charcoal-basalt',.003)
    # Visibly continuous masonry support band beneath the inner edge, anchored as a local large structural component.
    for j,(a,b) in enumerate(zip(inside[:-1],inside[1:])):
      A=np.asarray(a,float);B=np.asarray(b,float);u=unit(B-A);L=np.linalg.norm(B-A)
      if L<1.1:continue
      m.segment('deep inner stone transfer fascia',A+u*.06,B-u*.06,y-1.58,1.62,.74,'dressed-granite',.06)
      m.segment('inner architectural coursing spread',A+u*.17,B-u*.17,y-2.45+j*.012,.22,.92,'honey-sandstone',.05)
    # Inner return side pedestal and uninterrupted open ends; light structural trim only, no added building.
    for a,b in zip(outside[:-1],outside[1:]):
      p=np.array(a);q=np.array(b);u=unit(q-p);N=max(1,int(np.linalg.norm(q-p)/1.4));
      for t in np.linspace(.08,.92,N):
       c=p+(q-p)*t;m.segment('below-deck outer weather drip rib',c-u*.33,c+u*.33,y-.61,.075,.14,'dark-green-tile',.012)
    return m

def ledge_gallery():
    MAT.update({'damp-lower-ashlar':((.39,.34,.26),.93,0,'mineral'),'weathered-warm-ashlar':((.49,.40,.29),.94,0,'mineral'),'quiet-tawny-ashlar':((.51,.425,.31),.91,0,'mineral'),'pale-mineral-ashlar':((.56,.47,.35),.90,0,'mineral')})
    m=Model('buttressed-stone-quarryside-elevated-ledge-gallery');W=19.2;y=10.15;xs=(-8.65,-4.325,0,4.325,8.65)
    # Massive primary retaining footwall carried above natural substrate, independent measured local envelope.
    m.box('continuous dressed quarry plinth',(0,.46,-2.28),(19.50,.92,3.26),'charcoal-basalt',.13)
    m.box('thick rear lower stone support wall',(0,4.76,-2.66),(18.95,8.65,1.45),'dressed-granite',.09)
    # Articulated broad recesses between genuine heavy tapered stone buttresses, not decorative window panels.
    for x in xs:
      # Tapered convex geometry in YZ extruded along X, with genuine full-depth foot at bottom and long crown ledge support.
      side=[(-2.20,.68),(1.78,.68),(1.78,3.02),(1.18,5.82),(.54,8.35),(3.63,9.60),(-2.20,9.60)]
      # stair-shaped corbel cross section is concave; build separate convex structural stages with shared seams.
      def plate_yz(role,poly,x0,x1,mat):
       v=[(x,yq,zq)for x in(x0,x1)for zq,yq in poly];n=len(poly);m.solid(role,v,[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n]for i in range(n)],mat)
      plate_yz('lower tapered quarry stone buttress',[(-2.10,.70),(1.68,.70),(1.68,3.0),(1.18,5.83),(-2.10,5.83)],x-.60,x+.60,'honey-sandstone')
      plate_yz('upper tapered stone bracket bearing',[(-2.10,5.83),(1.18,5.83),(.54,8.32),(-2.10,8.32)],x-.48,x+.48,'dressed-granite')
      plate_yz('massive upper outward corbel support',[(-2.10,8.32),(.54,8.32),(3.69,9.60),(-2.10,9.60)],x-.57,x+.57,'honey-sandstone')
      m.box('deep buttress lower foot course',(x,.90,.0),(1.42,.44,4.02),'charcoal-basalt',.065)
      # heavy visible stone band transitions set back onto faces without hiding load bearing profile.
      for hy,z0,z1,width in ((3.05,-2.1,1.59,1.35),(5.83,-2.1,1.16,1.21),(8.32,-2.1,.51,1.13),(9.55,-2.1,3.67,1.42)):
       m.box('projected dressed stone buttress course band',(x,hy,(z0+z1-.03)/2),(width,.19,z1-z0+.03),'charcoal-basalt' if hy==3.05 else 'dressed-granite',.035)
      for sign in (-1,1):
       steel_i(m,'over-ledged buttress secondary aged iron vertical brace',(x+sign*.44,6.44,.89),(x+sign*.44,9.36,3.19),.15,.22,'worn-red-painted-iron')
    for i,(a,b) in enumerate(zip(xs[:-1],xs[1:])):
      # true recessed lower wall areas, big separate sandstone blocks set visible against darker structural core.
      Span=b-a-1.25;cx=(a+b)/2
      for j in range(9):
       z=-1.89;yy=.96+(j+.5)*.87
       # Strong irregular dressed courses, height uniform enough to read from far; separated by visible real joints.
       n=3+(j%2==0);ws=np.array([1+.18*math.sin((i+1)*3.5+j*1.17+k*2.21)for k in range(n)]);ws*=Span/ws.sum();cursor=cx-Span/2
       for k,w in enumerate(ws):
        q=cursor+w/2;mat= ['damp-lower-ashlar','weathered-warm-ashlar','quiet-tawny-ashlar'][(i+k)%3] if j<2 else ['weathered-warm-ashlar','quiet-tawny-ashlar','honey-sandstone','weathered-warm-ashlar','pale-mineral-ashlar'][(i+j+k)%5];m.box('recessed individually dressed broad quarry stone face',(q,yy,z),(w-.023,.845,.16),mat,.042);cursor+=w
      m.box('upper full span recessed wall head',(cx,8.77,-1.91),(Span,.53,.28),'dressed-granite',.05)
    m.box('thick continuous upper terrace wearing deck',(0,y-.31,.67),(19.42,.62,6.20),'old-concrete',.07)
    m.box('massive projected front ledge mineral cornice',(0,y-.40,3.82),(19.57,.51,.42),'honey-sandstone',.06)
    m.box('prominent terracotta beneath-cornice course',(0,y-.69,3.79),(19.56,.17,.45),'terracotta',.031)
    # Entire terrace is a continuous 2.6m exposed public walk, rear understated structural low parapet and dressed top coping.
    m.box('rear edge thick continuous quarry parapet',(0,y+.35,-2.15),(19.36,.70,.60),'dressed-granite',.05)
    m.box('rear edge generous stone coping',(0,y+.78,-2.15),(19.43,.16,.68),'honey-sandstone',.045)
    for x in xs:
      m.box('front terrace spaced parapet stone pier',(x,y+.49,3.56),(.73,.98,.66),'honey-sandstone',.07)
      m.box('front terrace pier chamfered coping',(x,y+1.04,3.56),(.86,.14,.78),'dressed-granite',.04)
    for a,b in zip(xs[:-1],xs[1:]):m.rail((a+.38,3.56),(b-.38,3.56),y+.07,1.0,'oxidized-copper-green',.62)
    # Paving seam layout well away from openings / walk remains flat. No new gameplay validation.
    for x in np.linspace(-9.1,9.1,12):m.segment('flush narrow wearing deck expansion joint',(x,-1.65),(x,3.03),y+.007,.014,.045,'charcoal-basalt',.004)
    return m

if __name__=='__main__':
 import sys
 M=[cliff_home_stair,iron_ledge_street,elevated_hoist_hall,tower_foot_prom,ledge_gallery]
 if len(sys.argv)>1:M=[M[int(sys.argv[1])]]
 rows=[export(f())for f in M]
 p=pathlib.Path(__file__).with_name('authoring-receipt.json')
 if len(M)==5:p.write_text(json.dumps(rows,indent=2))
 else:
  prior=json.loads(p.read_text())if p.exists()else[];lookup={r['file']:r for r in prior+rows};order=[f().name+'.glb'for f in [cliff_home_stair,iron_ledge_street,elevated_hoist_hall,tower_foot_prom,ledge_gallery]];p.write_text(json.dumps([lookup[x]for x in order if x in lookup],indent=2))
 print(json.dumps([{k:v for k,v in r.items()if k!='roles'}for r in rows],indent=2))
