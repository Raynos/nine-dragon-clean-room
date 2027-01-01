"""Independent source-neutral architecture for five transport/civil structures. All dimensions authored in metres."""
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

def aerial_departure():
    m=Model('fixed-aerial-transit-headframe-and-boarding-saddle')
    # Broad stationary landing and independent fixed tower feet; the empty forward end is the route.
    for x in (-3.35,3.35):
     for z in (-3.72,3.72):
      chamfer_box(m,'masonry tower foundation shoe',(x,.35,z),(1.78,.70,1.78),'dark-wet-stone',.12)
      chamfer_box(m,'dressed bearing pedestal',(x,1.03,z),(1.24,.68,1.24),'sandstone',.09)
      a=(x,1.38,z);b=(x*.81,10.6,z*.92);steel_i(m,'tapered major tower leg',a,b,.52,.80,'vermilion-painted-steel')
      chamfer_box(m,'tower leg steel base plate',(x,1.41,z),(.95,.15,.95),'black-iron',.03)
      for dx in (-.36,.36):
       for dz in (-.36,.36):cylinder(m,'anchor nut',(x+dx,1.50,z+dz),(x+dx,1.61,z+dz),.068,.068,'black-iron',6)
    # Independently load-bearing steel crossbraces; setbacks avoid duplicate faces at crossing joints.
    for x in (-1,1):
     for y0,y1 in ((1.7,4.1),(4.2,7.4),(7.6,10.0)):
      ua=3.35-(3.35-2.71)*(y0-1.38)/9.22;ub=3.35-(3.35-2.71)*(y1-1.38)/9.22
      za=3.72*(1-.08*(y0-1.38)/9.22);zb=3.72*(1-.08*(y1-1.38)/9.22)
      for sign in (-1,1):m.beam('exposed tapered side X-brace',(x*(ua+.025*sign),y0,-sign*za),(x*(ub+.025*sign),y1,sign*zb),.27,.23,'jade-painted-steel')
     for y in (4.0,7.35,10.25):
      xx=x*(3.35-(3.35-2.71)*(y-1.38)/9.22);z=3.72*(1-.08*(y-1.38)/9.22);steel_i(m,'headframe side collector girder',(xx,y,-z),(xx,y,z),.40,.48,'jade-painted-steel')
    for z in (-3.56,3.56):steel_i(m,'tower overhead transverse headbeam',(-2.82,10.40,z),(2.82,10.40,z),.60,.75,'vermilion-painted-steel')
    # A visual only fixed sheave bank; no moving cabin or source cable.
    for z in (-1.87,1.87):
     for x in (-1.13,1.13):
      m.box('shaft bearing block',(x,10.55,z),(.72,.74,.74),'jade-painted-steel',.09)
     sheave(m,'large fixed aerial return wheel',(0,10.81,z),(1,0,0),1.32,.53,'aged-bronze')
     cylinder(m,'continuous pulley axle',(-1.54,10.81,z),(1.54,10.81,z),.19,.19,'black-iron',20)
     for x in (-1.50,1.50):cylinder(m,'shaft end collar',(x-.06,10.81,z),(x+.06,10.81,z),.29,.29,'rough-rust-cast-iron',20)
    for x in (-1.55,1.55):steel_i(m,'pulley bearing longitudinal beam',(x,10.03,-3.5),(x,10.03,3.5),.43,.55,'deep-steel')
    # Boarding saddle is flat and deliberately has an open north end and access to the rear.
    m.box('fixed public boarding landing',(0,3.35,-.75),(5.55,.42,11.05),'old-concrete',.06)
    for i in range(26):
     z=-6.04+i*.414;m.box('worn loadbearing boarding planks',(0,3.586,z),(5.43,.067,.397),'old-mahogany',.006)
    for x in (-2.78,2.78):
     steel_i(m,'long stair landing side girder',(x,3.03,-6.25),(x,3.03,4.72),.35,.53,'deep-steel')
     m.rail((x,-6.12),(x,4.53),3.63,1.1,'vermilion-painted-steel',.56)
     m.box('boarding platform exposed safety edge',(x,3.735,3.55),(.17,.18,1.82),'yellow-safety-metal',.02)
    # Raised rear waiting cover, geometrically independent of the front boarding opening.
    for x in (-2.14,2.14):
     for z in (-5.48,-2.10):
      chamfer_box(m,'waiting shelter column plinth',(x,3.88,z),(.53,.49,.53),'sandstone',.045)
      m.box('waiting shelter framed post',(x,5.28,z),(.28,2.60,.28),'vermilion-painted-steel',.02)
    steel_i(m,'rear waiting canopy ridge beam',(0,7.07,-6.08),(0,7.07,-1.63),.28,.40,'aged-bronze')
    for z in (-5.55,-3.86,-2.15):
     for x in (-2.67,2.67):m.beam('sloping waiting canopy exposed rafter',(0,6.94,z),(x,6.35,z),.20,.25,'old-mahogany')
    for a,b,y0,y1 in ((-2.73,0,6.46,7.25),(0,2.73,7.25,6.46)):
     pitched_sheet(m,'independent ribbed canopy roof panel',a,b,-6.16,-1.40,y0,y1,.085,'jade-painted-steel')
     for x in np.linspace(a+.08,b-.08,15):
      y=y0+(y1-y0)*(x-a)/(b-a);m.beam('freestanding canopy raised metal standing seam',(x,y+.055,-6.14),(x,y+.055,-1.42),.045,.070,'weathered-zinc')
    for z in (-5.12,-2.75):decorative_lamp(m,(0,6.82,z))
    return m

def rail_crossing():
    m=Model('open-track-overcross-and-steel-stair-tower')
    # Central clear rail envelope: no track mesh or new route. Long platform deck at 6.76m, supports well outside clear corridor.
    m.box('overtrack clear-span passenger bridge deck',(0,6.59,0),(21.0,.34,3.05),'old-concrete',.045)
    for x in np.linspace(-10.22,10.22,42):
     m.box('worn crossing tread timber plank',(x,6.80,0),(.472,.077,2.96),'old-mahogany',.007)
    for x in (-7.6,7.6):
     for z in (-1.22,1.22):
      chamfer_box(m,'four structural portal foot shoes',(x,.35,z),(1.83,.70,1.73),'dark-wet-stone',.13)
      chamfer_box(m,'granite pier plinth',(x,.87,z),(1.54,.43,1.49),'sandstone',.065)
      m.box('weathered cast bridge compression pier',(x,3.19,z),(1.12,4.3,1.14),'old-concrete',.09)
      for y in (1.42,2.98,4.70):chamfer_box(m,'capped pier dressed stone bands',(x,y,z),(1.29,.18,1.25),'ivory-glazed-stone',.026)
      chamfer_box(m,'large tapered bridge pier capital',(x,5.61,z),(1.54,.66,1.49),'sandstone',.095)
     steel_i(m,'transverse track bridge transfer crossbeam',(x,6.0,-2),(x,6.0,2),.62,.68,'black-iron')
    for z in (-1.37,1.37):
     steel_i(m,'primary web clear-span tracking bridge girder',(-10.47,6.16,z),(10.47,6.16,z),.47,.76,'jade-painted-steel')
     # True open stair landing and refuge apertures along the positive-Z bridge edge.
     if z<0:m.rail((-10.36,z),(10.36,z),6.85,1.13,'aged-bronze',.54)
     else:m.rail((-7.88,z),(9.04,z),6.85,1.13,'aged-bronze',.54)
     for x in np.linspace(-10,10,9):
      plate_xy(m,'arched crossing girder vertical stiffener',[(x-.07,5.86),(x+.07,5.86),(x+.07,6.49),(x-.07,6.49)],z-.27,z+.27,'blue-green-patina')
    # One actual external straight stair (not the earlier switchback ramp) and landing, at the sheltered left side.
    cx=-9.10;za=1.57;zb=12.92;n=34;run=(zb-za)/n;rise=6.76/n;stepWidth=2.25
    for i in range(n):
     z=zb-(i+.5)*run;y=(i+1)*rise
     m.box('external stair open metal tread',(cx,y-.055,z),(stepWidth,.13,run*.94),'deep-steel',.018)
     m.box('raised mineral anti-slip nosing',(cx,y+.018,z+run*.375),(stepWidth-.08,.025,.055),'yellow-safety-metal',.006)
     for x in (cx-stepWidth*.45,cx+stepWidth*.45):
      m.beam('stair tread side support angle',(x,y-.14,z-run*.42),(x,y-.14,z+run*.42),.10,.11,'vermilion-painted-steel')
    for e in (-1,1):
     x=cx+e*(stepWidth*.5-.035);m.beam('deep stair outer inclined stringer',(x,.185,zb),(x,6.55,za),.34,.38,'jade-painted-steel')
     m.beam('continuous inclined stair handrail',(x,1.06,zb),(x,7.82,za),.087,.09,'aged-bronze')
     m.beam('continuous middle stair rail',(x,.40,zb),(x,7.16,za),.065,.071,'deep-steel')
     for i in range(0,n,2):
      z=zb-i*run;y=i*rise;m.box('stair guard vertical post',(x,y+.55,z),(.07,1.1,.07),'deep-steel',.008)
    for z in (4.2,8.4):
     h=(zb-z)/(zb-za)*6.76-.28
     for x in (cx-.97,cx+.97):
      chamfer_box(m,'stair tower small footing',(x,.17,z),(.72,.34,.72),'sandstone',.05);steel_i(m,'stair tower loadbearing leg',(x,.34,z),(x,h,z),.24,.34,'vermilion-painted-steel')
     m.beam('stair tower transverse coupling brace',(cx-.97,.55,z-.022),(cx+.97,max(.68,h-.18),z-.022),.17,.18,'vermilion-painted-steel')
     m.beam('stair tower transverse coupling brace',(cx+.97,.55,z+.022),(cx-.97,max(.68,h-.18),z+.022),.17,.18,'vermilion-painted-steel')
    m.box('lower public stair rest landing',(cx,.13,13.55),(3.20,.26,1.7),'old-concrete',.04)
    # East deck endpoint has a distinct standing refuge with open front and back, no fake doorway into track.
    # Adjacent separate deck, no duplicate same-plane slab. Its southern edge joins the existing deck edge.
    m.box('overcross side refuge extension',(10.02,6.59,2.30),(2.0,.34,1.55),'sandstone',.05)
    m.rail((9.03,3.02),(10.91,3.02),6.80,1.10,'aged-bronze',.49)
    m.rail((9.03,1.63),(9.03,2.91),6.80,1.10,'aged-bronze',.49)
    m.rail((10.91,1.63),(10.91,2.91),6.80,1.10,'aged-bronze',.49)
    for x in (-5,5):
     m.box('crossing tall fixed lamp column',(x,8.1,-1.00),(.19,2.54,.19),'jade-painted-steel',.024)
     m.beam('outward crossing lamp bracket',(x,9.31,-1),(x,9.45,-.35),.075,.09,'deep-steel');decorative_lamp(m,(x,9.43,-.35))
    return m

def industrial_wheel():
    m=Model('industrial-cast-wheel-bearing-portal-and-headrace')
    # Massive industrial portal clear surrounding wheel. Independent actual effect: heavy masonry, cast metal and guardable maintenance access.
    for x in (-6.20,6.20):
     chamfer_box(m,'masonry plinth flared foundation',(x,.42,0),(3.3,.84,7.1),'dark-wet-stone',.14)
     chamfer_box(m,'solid bearing tower pedestal',(x,1.35,.03),(2.80,1.04,6.65),'sandstone',.11)
     m.box('weathered industrial stone portal pier',(x,6.60,0),(2.24,9.56,6.08),'old-concrete',.12)
     for i,y in enumerate((2.4,4.2,6.0,7.8,9.6,11.2)):
      chamfer_box(m,'massive stone structural pier belt',(x,y,0),(2.48,.26,6.28),'sandstone',.05)
      # deep teal ceramic panels on visible outer face, no opening or source fixture.
      m.box('mineral damp stone vertical texture fascia',(x,y+.68,3.07),(1.66,1.05,.10),'dark-wet-stone' if i<2 else 'warm-lime-plaster',.025)
     chamfer_box(m,'portal cap heavy bearing block',(x,11.78,0),(2.93,.86,6.73),'ivory-glazed-stone',.11)
    # Portal masonry upper head with octagonal metal support visible below it.
    chamfer_box(m,'massive headrace portal lintel',(0,12.58,0),(14.72,1.06,6.44),'sandstone',.12)
    for z in (-3.12,3.12):
     steel_i(m,'industrial transverse bearing gantry beam',(-6.1,11.92,z),(6.1,11.92,z),.61,.74,'black-iron')
    # Huge industrial cast wheel, fixed visual preview not animated machinery.
    C=np.array([0,6.45,0.]);r=4.86;D=1.85
    for z in (-D/2,D/2):
     annular(m,'closed industrial cast outer wheel ring',C+[0,0,z-.17],C+[0,0,z+.17],r-.46,r,'rough-rust-cast-iron',64)
     annular(m,'deep inner wheel bearing rim',C+[0,0,z-.11],C+[0,0,z+.11],r-1.02,r-.80,'black-iron',64)
     cylinder(m,'machined bearing rim hub',C+[0,0,z-.25],C+[0,0,z+.25],.77,.77,'aged-bronze',36)
     for i in range(12):
      a=i*math.tau/12;n=np.array([math.cos(a),math.sin(a),0.]);p=C+n*.57+[0,0,z];q=C+n*(r-.33)+[0,0,z]
      steel_i(m,'tapered industrial cast radial spoke',p,q,.36,.31,'black-iron')
      m.beam('wheel radial stiffener',C+n*1.03+[0,0,z+.19],C+n*(r-.77)+[0,0,z+.19],.13,.17,'rough-rust-cast-iron')
      for t in (.48,.91):
       P=p+(q-p)*t;flange_bolts(m,'small industrial cast spoke fasteners',P+[0,0,.2],(0,0,1),.14,3,.035)
    # Real broad wheel buckets: structural angled iron vanes occupy actual wheel rim depth.
    for i in range(28):
     a=i*math.tau/28;n=np.array([math.cos(a),math.sin(a),0.]);t=np.array([-math.sin(a),math.cos(a),0.]);p=C+n*(r-.51)
     A=p-n*.19-t*.28;B=p+n*.29+t*.20;th=.10
     m.solid('true angled cast bucket vane',[(A[0]-t[0]*th,A[1]-t[1]*th,-D*.43),(B[0]-t[0]*th,B[1]-t[1]*th,-D*.43),(B[0]+t[0]*th,B[1]+t[1]*th,-D*.43),(A[0]+t[0]*th,A[1]+t[1]*th,-D*.43),(A[0]-t[0]*th,A[1]-t[1]*th,D*.43),(B[0]-t[0]*th,B[1]-t[1]*th,D*.43),(B[0]+t[0]*th,B[1]+t[1]*th,D*.43),(A[0]+t[0]*th,A[1]+t[1]*th,D*.43)],[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'rough-rust-cast-iron' if i%4 else 'blue-green-patina')
    cylinder(m,'long wheel axle read from both bearings',(0,6.45,-2.75),(0,6.45,2.75),.38,.38,'black-iron',36)
    for z in (-2.68,2.68):
     chamfer_box(m,'bearing pedestal shaft housing',(0,6.19,z),(1.37,1.36,1.27),'jade-painted-steel',.08)
     flange_bolts(m,'industrial bearing housing fasteners',(0,6.45,z+math.copysign(.65,z)),(0,0,math.copysign(1,z)),.49,6,.06,'aged-bronze')
     # Bearing support from narrow base and lateral structural cross bracing, not a closed wall over the wheel.
     chamfer_box(m,'central shaft support shoe',(0,.30,z),(1.90,.60,1.82),'dark-wet-stone',.10)
     steel_i(m,'central bearing trestle post',(-.49,.60,z),(-.49,5.59,z),.36,.58,'deep-steel')
     steel_i(m,'central bearing trestle post',(.49,.60,z),(.49,5.59,z),.36,.58,'deep-steel')
     for y in (1.03,2.73,4.43):
      m.beam('bearing exposed narrow crossbrace',(-.49,y,z-.025),(.49,y+1.46,z-.025),.19,.19,'rough-rust-cast-iron')
      m.beam('bearing exposed narrow crossbrace',(.49,y,z+.025),(-.49,y+1.46,z+.025),.19,.19,'rough-rust-cast-iron')
    # Headrace service gallery and guarded upper inspection deck remain physically open.
    m.box('upper original-style machine inspection walk',(0,13.37,0),(13.8,.46,4.2),'old-concrete',.06)
    for z in (-2.04,2.04):m.rail((-6.70,z),(6.70,z),13.64,1.08,'aged-bronze',.62)
    return m

def cargo_landing():
    m=Model('covered-cargo-transfer-quay-cantilever-loading-bay')
    # Broad fixed masonry quay on the bank, with exposed wide route and no moving cage.
    for x in (-8.8,-4.4,0,4.4,8.8):
     chamfer_box(m,'stepped broad quay foot masonry block',(x,.43,-2.72),(3.73,.86,4.15),'dark-wet-stone',.12)
     chamfer_box(m,'industrial quay pier plinth',(x,1.05,-2.90),(2.55,.66,3.25),'sandstone',.08)
     m.box('weathered loadbearing quay counterfort',(x,2.28,-3.05),(1.75,1.81,2.50),'old-concrete',.10)
     # Cantilevered diagonal deep support carries landing out from the quay wall.
     steel_i(m,'projecting quay loading bracket',(x,1.32,-2.28),(x,3.62,2.85),.41,.60,'vermilion-painted-steel')
     steel_i(m,'horizontal cantilever quay bearing',(x,3.66,-3.58),(x,3.66,3.5),.45,.62,'deep-steel')
     for z in (-3.28,3.20):chamfer_box(m,'quay landing bearing cast iron shoe',(x,3.87,z),(.86,.22,.66),'black-iron',.048)
    m.box('continuous broad loading quay structural deck',(0,3.95,-.18),(22.10,.52,8.30),'old-concrete',.075)
    # Individual mineral tile panels read from high angle with coherent worn warm/beige colors.
    for i,x in enumerate(np.linspace(-10.5,10.5,16)):
     for j,z in enumerate(np.linspace(-3.87,3.50,5)):
      m.box('fixed large-format loading deck tile',(x,4.240,z),(1.35,.07,1.77),'ivory-glazed-stone' if (i+2*j)%7 else 'sandstone',.012)
    # Continuous cargo loading lane at front; open central loading aperture, guarded ends.
    for a,b in [((-10.91,3.95),(-5.38,3.95)),((5.38,3.95),(10.91,3.95)),((-10.96,-3.9),(-10.96,3.92)),((10.96,-3.9),(10.96,3.92))]:
     m.rail(a,b,4.27,1.09,'aged-bronze',.58)
    m.box('open loading lower threshold bumper',(0,4.17,4.02),(10.72,.30,.24),'black-iron',.045)
    # A real open-sided roofed loading zone. Four tall masonry rear supports and deep steel cantilever beams,
    # front edge entirely unsupported for cargo transfer. No repeated shed envelope.
    for x in (-8.91,-3.05,3.05,8.91):
     chamfer_box(m,'rear stone column major footing',(x,4.58,-3.31),(1.12,.65,1.16),'sandstone',.08)
     m.box('rear loading shade tall column',(x,6.85,-3.31),(.69,4.04,.75),'jade-painted-steel',.05)
     chamfer_box(m,'rear loading column capital',(x,8.89,-3.31),(.93,.36,.91),'aged-bronze',.05)
     steel_i(m,'overhead cantilever roof loadbeam',(x,8.73,-3.80),(x,8.35,2.70),.42,.56,'vermilion-painted-steel')
     m.beam('underroof cantilever haunch',(x,7.18,-3.28),(x,8.35,1.26),.27,.29,'deep-steel')
     for z in (-3.58,2.60):
      m.box('roof girder bolted bearing flange',(x,8.62,z),(.76,.35,.60),'black-iron',.028)
    for z,y in [(-3.78,8.91),(-1.68,8.80),(.45,8.65),(2.66,8.49)]:
     steel_i(m,'continuous roof longitudinal beam',(-10.76,y,z),(10.76,y,z),.32,.45,'deep-steel')
    # Individual long oxidized metal roof ribs, clear horizontal profile; closed thin plate, no coplanar overlap.
    for i in range(24):
     x=-10.68+i*.89;Y0=9.12;Y1=8.70;z0=-4.12;z1=3.03;w=.868
     V=[(x-w/2,Y0,z0),(x+w/2,Y0,z0),(x+w/2,Y1,z1),(x-w/2,Y1,z1),(x-w/2,Y0-.09,z0),(x+w/2,Y0-.09,z0),(x+w/2,Y1-.09,z1),(x-w/2,Y1-.09,z1)]
     m.solid('segmented weathered sloping loading roof panel',V,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'jade-painted-steel' if i%8 else 'weathered-zinc')
     m.beam('raised corrugated roof ridge seam',(x+w/2+.005,Y0+.043,z0),(x+w/2+.005,Y1+.043,z1),.045,.070,'weathered-zinc')
    cylinder(m,'long open roof front rainwater gutter',(-10.97,8.54,3.03),(10.97,8.54,3.03),.12,.12,'blue-green-patina',18)
    for x in (-9.15,9.15):tube_path(m,'fixed rainwater fall pipe',( (x,8.52,3.05),(x,8.45,2.88),(x,8.30,2.72),(x,7.90,2.70),(x,4.45,2.70)),.087,'blue-green-patina',14)
    for x in (-6,0,6):decorative_lamp(m,(x,8.28,1.35))
    return m

def service_spine():
    m=Model('cliff-fixed-heavy-utility-collector-and-bracket-spine')
    # A generic freestanding source-neutral mounting architecture. Source retaining wall stays separate.
    # Massive columns, two distinct racks and open conduit routing create a city-scale vertical silhouette.
    for x in (-8.8,-4.4,0,4.4,8.8):
     chamfer_box(m,'retaining service spine masonry anchor foot',(x,.44,-2.5),(2.06,.88,2.26),'dark-wet-stone',.13)
     m.box('tall utility anchor column',(x,6.46,-2.50),(1.11,11.15,1.32),'old-concrete',.09)
     for y in (1.4,4.5,7.5,10.5):
      chamfer_box(m,'structural anchor pier limestone belt',(x,y,-2.50),(1.35,.28,1.56),'sandstone',.045)
     for y in (4.8,10.0):
      chamfer_box(m,'source-neutral mounting plate and service bracket footing',(x,y-.30,-1.75),(1.40,.83,.23),'black-iron',.05)
      steel_i(m,'deep cantilever service bracket horizontal arm',(x,y,-1.78),(x,y,2.86),.37,.43,'vermilion-painted-steel')
      steel_i(m,'deep cantilever service bracket compression strut',(x,y-2.36,-1.78),(x,y-.08,2.44),.29,.36,'jade-painted-steel')
      for z in (.0,2.32):chamfer_box(m,'bracket member heavy bearing plate',(x,y+.23,z),(.64,.20,.64),'black-iron',.027)
    # Portal tie members do not close the spaces behind any conduit; visible multi-pipe structure is independent.
    for z in (-2.02,2.54):
     for y in (4.72,9.92):
      steel_i(m,'long utility collector bank boundary girder',(-10.25,y,z),(10.25,y,z),.38,.49,'deep-steel')
    # Four large lower conduits and three independent upper conductors, with actual large turn elbows.
    lower=[(-.70,.43,'weathered-zinc'),(.45,.44,'blue-green-patina'),(1.56,.35,'oxide-russet'),(2.40,.21,'deep-steel')]
    upper=[(-.92,.50,'petrol-blue-metal'),(.43,.42,'jade-painted-steel'),(1.68,.33,'aged-bronze')]
    def pipebank(bank,y):
     for k,(z,r,mat) in enumerate(bank):
      # Avoid fictitious source connections: visible run ends with independently authored service coupling and cap.
      if mat not in MAT:mat='jade-painted-steel'
      x0=-10.05;x1=10.05;yy=y+.47+r
      cylinder(m,'long continuous large-diameter utility conduit',(x0,yy,z),(x1,yy,z),r,r,mat,24)
      for x in (-9.74,-5.0,0,5.0,9.74):
       annular(m,'rolled conduit pipe coupling flange',(x-.085,yy,z),(x+.085,yy,z),r*.91,r+.105,'rough-rust-cast-iron' if k==2 else 'deep-steel',24)
       if x in (-9.74,9.74):flange_bolts(m,'large diameter coupling flange bolt',(x+.096,yy,z),(1,0,0),r+.055,8,.037,'aged-bronze')
      for x in (-8.8,-4.4,0,4.4,8.8):
       # Actual open saddle supports under each pipe, no fake embedded wall.
       m.box('conduit bracket rectangular bearing mount',(x,y+.23,z),(.44,.21,r*1.55),'black-iron',.034)
       annular(m,'individual pipe saddle collar',(x-.15,yy,z),(x+.15,yy,z),r*.99,r+.05,'black-iron',24)
      # Alternating outlet bends connect to separate vertical stand conduits along the outer edge.
      side=-1 if k%2==0 else 1;xe=x0 if side<0 else x1;turn=1 if y>8 else -1;rad=1.02 if r<.4 else 1.32
      points=[(xe,yy,z)]
      for a in np.linspace(.13,math.pi/2,11):
       points.append((xe+side*rad*math.sin(a),yy+turn*rad*(1-math.cos(a)),z))
      points.extend([(xe+side*rad,yy+turn*(rad+1.40),z),(xe+side*rad,yy+turn*(rad+1.57),z)])
      tube_path(m,'true ninety degree large utility elbow',points,r,mat,20)
      end=np.array(points[-1]);a=np.array([0,turn,0]);annular(m,'outlet terminal maintenance flange',end-a*.15,end+a*.01,r*.90,r+.10,'black-iron',24)
    pipebank(lower,4.83);pipebank(upper,10.06)
    # Separate narrow lower service landing without pretending existing route collision or access.
    m.box('open utility inspection strip',(0,4.10,3.25),(20.4,.28,1.85),'weathered-zinc',.045)
    m.rail((-10,4.12),(10,4.12),4.29,1.07,'aged-bronze',.62)
    for x in (-8.82,-4.4,0,4.4,8.82):
     m.beam('inspection strip separate underside bracket',(x,3.91,3.82),(x,3.5,1.72),.20,.26,'deep-steel')
    return m

if __name__=='__main__':
    import sys
    M=[aerial_departure,rail_crossing,industrial_wheel,cargo_landing,service_spine]
    if len(sys.argv)>1: M=[M[int(sys.argv[1])]]
    rows=[export(f())for f in M]
    if len(M)==5:pathlib.Path(__file__).with_name('authoring-receipt.json').write_text(json.dumps(rows,indent=2))
    else:
     p=pathlib.Path(__file__).with_name('authoring-receipt.json');prior=json.loads(p.read_text()) if p.exists() else []
     prior=[r for r in prior if r['file']!=rows[0]['file']]+rows;p.write_text(json.dumps(prior,indent=2))
    print(json.dumps([{k:v for k,v in r.items()if k!='roles'}for r in rows],indent=2))
