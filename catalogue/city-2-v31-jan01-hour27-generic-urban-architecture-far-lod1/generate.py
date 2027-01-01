"""Independently authored source-neutral large urban exterior assemblies, local metre-scale."""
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
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181}[kind]); n=192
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
    elif kind=='canvas':
        # Original periodic close weave and broad hand-stitched stripe, no external bitmap or repeated hard checker.
        warp=np.sin(u*49+.18*np.sin(v*3));weft=np.sin(v*51+.16*np.sin(u*2));weave=(warp+weft)*.45+.10*warp*weft
        broad=.15*np.sin(u*3)+.075*np.sin(u*6+.6*np.sin(v*.5))
        a=np.clip(.84+.11*bands+.09*broad+.035*weave-.055*np.maximum(0,directional-.22),.50,1.02)
        B=np.stack([a,a*.963,a*.895],axis=-1);height=.045*weave+.035*micro;rough=np.clip(.93+.04*bands,.84,1.)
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
        b=min(bevel,w*.19,l*.19);
        # Conservative far-only mesh LOD removes minute bevels, preserves all actual full component centers/extents and positions.
        if min(w,h,l)<.32 and max(w,h,l)<4.2: b=0.
        X=w/2;Z=l/2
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
    sides=max(8,min(sides,12)) if max(ra,rb)<=.30 else sides
    A,B,d,u,v=frame(A,B);P=[q+r*(math.cos(i*2*math.pi/sides)*u+math.sin(i*2*math.pi/sides)*v)for q,r in ((A,ra),(B,rb))for i in range(sides)];F=[list(range(sides)),list(range(sides,2*sides))]+[[i,(i+1)%sides,(i+1)%sides+sides,i+sides]for i in range(sides)];m.solid(role,P,F,mat)

def annular(m,role,A,B,inner,outer,mat,sides=48):
    assert 0<inner<outer
    sides=max(8,min(sides,12)) if outer<=.30 else sides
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

MAT.update({'tarred-hull-plank':((.15,.086,.044),.86,0,'wood'),'weathered-river-timber':((.32,.21,.13),.9,0,'wood'),'copper-green-painted-timber':((.12,.28,.22),.83,0,'wood'),'muted-saffron-painted-board':((.71,.44,.17),.79,0,'wood'),'washed-red-board':((.46,.135,.078),.85,0,'wood'),'undyed-canvas-roof':((.63,.55,.42),.91,0,'canvas'),'rusted-red-clay-tile':((.49,.18,.10),.83,0,'ceramic'),'sage-glazed-tile':((.15,.29,.22),.57,.02,'ceramic'),'warm-grey-stone':((.45,.43,.36),.92,0,'mineral'),'weathered-ochre-stone':((.56,.418,.28),.90,0,'mineral'),'heavy-oxide-steel':((.30,.11,.065),.78,.46,'metal'),'damp-charcoal-mineral':((.31,.30,.265),.96,0,'mineral'),'brass-lamp-reflector':((.63,.40,.17),.50,.48,'metal'),'frost-green-signal-lens':((.10,.68,.365),.33,.15,'glass'),'deep-red-signal-lens':((.68,.13,.055),.35,.16,'glass')})

def cross_deck(m,role,x0,x1,z0,z1,y,mat='weathered-river-timber',plankWidth=.30):
    # Physically separate broad deck frame and close-set boards, model-local construction only.
    m.box(role+' underframe',((x0+x1)/2,y-.25,(z0+z1)/2),(x1-x0,.30,z1-z0),'dark-walnut-timber',.035)
    n=max(1,round((x1-x0)/plankWidth));w=(x1-x0)/n
    for i in range(n):
     x=x0+(i+.5)*w; m.box(role+' separate wearing board',(x,y-.052,(z0+z1)/2),(w-.009,.104,z1-z0),mat,.006)

def flat_pontoon_hull(m,role,cx,cz,L,W,top,depth,mat):
    # Convex closed five-sided/chamfered flat-bottom displacement form with pronounced end slope (not a water simulation).
    p=[(-L*.50,-W*.28),(-L*.38,-W*.50),(L*.37,-W*.50),(L*.50,-W*.29),(L*.50,W*.29),(L*.37,W*.50),(-L*.38,W*.50),(-L*.50,W*.28)]
    v=[[cx+x*(.83 if k==0 else 1),y,cz+z*(.72 if k==0 else 1)]for k,y in enumerate((top-depth,top))for x,z in p];n=len(p);faces=[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n]for i in range(n)];m.solid(role,v,faces,mat)
    for sign in (-1,1):
     m.box(role+' long painted sheer side band',(cx,top-.20,cz+sign*(W*.50-.025)),(L*.75,.21,.105),'copper-green-painted-timber',.026)
     m.box(role+' long contrasting rub rail',(cx,top-.025,cz+sign*(W*.50+.012)),(L*.75,.11,.11),'dark-walnut-timber',.021)

def double_pitch_z(m,role,x0,x1,z0,z1,yEaves,yRidge,thick,mat):
    # Gable sloping in Z; two independently closed pitched half-roof volumes and continuous ridge cap.
    mid=(z0+z1)/2
    for a,b,Y0,Y1 in ((z0,mid,yEaves,yRidge),(mid,z1,yRidge,yEaves)):
      v=[(x0,Y0,a),(x1,Y0,a),(x1,Y1,b),(x0,Y1,b),(x0,Y0-thick,a),(x1,Y0-thick,a),(x1,Y1-thick,b),(x0,Y1-thick,b)]
      m.solid(role+' pitched panel',v,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
    m.box(role+' continuous ridge coping',((x0+x1)/2,yRidge+.025,mid),(x1-x0+.05,.13,.16),'dark-walnut-timber' if mat=='undyed-canvas-roof'else 'rusted-red-clay-tile',.025)

def floating_market():
    m=Model('linked-floating-market-pontoon-shelter-arcade');Y=1.37
    # Central accessible boardwalk pontoon, separate physical covered market boats on both sides, no fictive water surface.
    flat_pontoon_hull(m,'central long boarding pontoon hull',0,0,18.0,2.75,Y-.14,1.04,'tarred-hull-plank')
    cross_deck(m,'central boarding boardwalk',-8.6,8.6,-1.22,1.22,Y,'weathered-river-timber',.36)
    # Two larger floating shelter hulls offset along the public aisle, with real gap/plank gangways instead of fused solid mass.
    boats=[(-4.35,4.05,7.80,4.75,'washed-red-board','undyed-canvas-roof'),(4.05,4.05,7.15,4.75,'copper-green-painted-timber','sage-glazed-tile'),(.15,-4.15,11.05,4.90,'muted-saffron-painted-board','undyed-canvas-roof')]
    for i,(x,z,L,W,paint,roof) in enumerate(boats):
      flat_pontoon_hull(m,'independent large market boat hull',x,z,L,W,Y-.16,1.20,'tarred-hull-plank')
      # slightly inset genuine planked deck rectangle within hull chamfer profile.
      cross_deck(m,'open full shelter boat plank deck',x-L*.36,x+L*.36,z-W*.47,z+W*.47,Y,paint,.34)
      # broad open central market aisle, support columns on long outside edges only
      for k in (-1,0,1):
       xx=x+k*L*.29
       for side in (-1,1):
        zz=z+side*(W*.43);posts=[xx-.88,xx+.88] if k==0 and side==-math.copysign(1,z) else [xx]
        for pX in posts:
         m.box('covered market heavy wood corner support',(pX,Y+1.55,zz),(.21,3.06,.21),'dark-walnut-timber',.034)
         m.box('column lower iron socket',(pX,Y+.18,zz),(.30,.31,.31),'black-iron',.035)
         m.box('column broad carved crosshead',(pX,Y+2.87,zz),(.53,.23,.36),'aged-bronze',.029)
         m.beam('shelter beam end diagonal bracket',(pX-.37,Y+2.50,zz),(pX,Y+2.87,zz),.09,.12,'dark-walnut-timber')
      for side in (-1,1):m.box('market shelter continuous exposed eave beam',(x,Y+2.99,z+side*(W*.44)),(L*.79,.25,.25),'dark-walnut-timber',.045)
      for k in (-1,0,1):
       xx=x+k*L*.29;m.beam('market actual roof half-rafter',(xx,Y+3.05,z-W*.50),(xx,Y+3.75,z),.15,.14,'weathered-river-timber');m.beam('market actual roof half-rafter',(xx,Y+3.05,z+W*.50),(xx,Y+3.75,z),.15,.14,'weathered-river-timber')
      double_pitch_z(m,'market expansive opaque pitched covering',x-L*.42,x+L*.42,z-W*.53,z+W*.53,Y+3.15,Y+3.87,.135,roof)
      for c in np.linspace(x-L*.38,x+L*.38, max(5,round(L/.56))):
       for sign in (-1,1):m.beam('weathered roof seam rib',(c,Y+3.17,z+sign*W*.53),(c,Y+3.91,z),.051,.063,'weathered-river-timber' if roof=='undyed-canvas-roof' else 'oxidized-copper-green')
      # Small exterior decking side parapets with deliberate inner boarding opening; no stock replacement assertion.
      side=1 if z>0 else -1;zz=z+side*W*.435;m.rail((x-L*.32,zz),(x+L*.32,zz),Y,.93,'aged-bronze',.65)
      # Broad fixed two end counters are part of market architecture, not counted props, central route still free.
      for ss in (-1,1):
       cx=x+ss*L*.25;cz=z+side*W*.26
       m.box('shelter integrated heavy timber counter wall',(cx,Y+.50,cz),(L*.21,1.00,.65),'dark-walnut-timber',.055)
       m.box('counter continuous long working slab',(cx,Y+1.05,cz),(L*.24,.15,.82),'warm-lime-plaster',.035)
       for xx in (cx-L*.09,cx+L*.09):m.box('counter framing foot block',(xx,Y+.18,cz),(.15,.42,.71),'old-mahogany',.025)
    # Three separate pedestrian gangways contact the central pontoon and each market deck at actual same local level.
    for x,z,L,W,_,_ in boats:
      edge=1.22 if z>0 else -1.22;inner=z-math.copysign(W*.47,z);lo=min(edge,inner);hi=max(edge,inner)
      cross_deck(m,'open market boarding gangplank',x-.63,x+.63,lo,hi,Y,'weathered-river-timber',.24)
      for xx in (x-.64,x+.64):m.rail((xx,lo),(xx,hi),Y,.89,'deep-steel',.38)
    # The connecting walkway has end rails only where there is no access crossing the sides.
    # Entire walkway open ends; two visible short wood mooring posts outside foot passage.
    for x in (-8.44,8.44):
      for z in (-1.17,1.17):m.box('pontoon corner deep mooring bollard',(x,Y+.33,z),(.17,.68,.18),'dark-walnut-timber',.03)
    return m

def signal_gantry():
    m=Model('open-riveted-railway-signal-and-maintenance-gantry');y=8.05
    # Structural leg banks beyond a genuine broad empty rail underpass. No cabin/roof shell or working controls.
    for x in (-8.45,8.45):
      for z in (-1.64,1.64):
       m.box('signal structure stone machinery pier footing',(x,.34,z),(1.26,.68,1.18),'charcoal-basalt',.09)
       m.box('signal gantry thick tapered base shoe',(x,.82,z),(.85,.27,.83),'black-iron',.046)
       # Four independent wide angle columns with bracing within robust pier footprint.
       for a in (-.24,.24):
        for b in (-.24,.24):m.beam('built-up four-angle steel tower upright',(x+a,1.0,z+b),(x+a*.68,y-.28,z+b*.68),.14,.15,'heavy-oxide-steel')
       for j in range(6):
        l=1.00+j*1.13;h=l+1.10;d=.24-(j*.017)
        for zz in (z-d,z+d):m.beam('built-up tower diagonal steel web',(x-d,l,zz),(x+d,h,zz),.09,.105,'deep-steel')
        for xx in (x-d,x+d):m.beam('built-up tower diagonal side iron web',(xx,l,z+d),(xx,h,z-d),.085,.105,'deep-steel')
        m.box('square tower structural collar',(x,l+.03,z),(.58,.11,.58),'aged-bronze',.020)
      steel_i(m,'signal gantry transverse bearing frame',(x,y-.50,-1.89),(x,y-.50,1.89),.46,.52,'deep-steel')
      for z in (-1.64,1.64):m.box('heavy tower top girder bearing cap',(x,y-.14,z),(.74,.29,.80),'aged-bronze',.045)
    # Two long open deep truss chords, no wide pedestrian overcross structure: narrow maintenance access strip above actual tracks.
    for z in (-1.26,1.26):
      for h in (y-.24,y+1.18):steel_i(m,'main large riveted signal bridge chord',(-8.84,h,z),(8.84,h,z),.34,.43,'heavy-oxide-steel')
      xx=np.linspace(-8.66,8.66,10)
      for a,b in zip(xx[:-1],xx[1:]):
       m.beam('signal bridge deep vertical lattice post',(a,y-.21,z),(a,y+1.15,z),.14,.15,'deep-steel')
       m.beam('signal bridge heavy diagonal lattice web',(a,y-.17,z),(b,y+1.10,z),.16,.18,'worn-red-painted-iron')
       m.beam('signal bridge secondary opposite diagonal',(a,y+1.10,z),(b,y-.17,z),.13,.15,'deep-steel')
       for yq in (y-.14,y+1.08):
        m.box('bridge gusset mounting plate',(a,yq,z+.14),(.28,.28,.105),'oxide-russet',.025)
      for x in (8.66,):m.beam('bridge end lattice upright',(x,y-.21,z),(x,y+1.15,z),.14,.15,'deep-steel')
    for x in np.linspace(-8.64,8.64,10):steel_i(m,'signal bridge narrow deck crossframes',(x,y-.18,-1.55),(x,y-.18,1.55),.22,.28,'deep-steel')
    m.box('open narrow maintenance gangway flooring',(0,y-.06,0),(18.68,.12,1.18),'weathered-zinc',.025)
    m.rail((-9.31,-.57),(9.31,-.57),y,1.02,'aged-bronze',.63)
    m.rail((-8.77,.57),(8.77,.57),y,1.02,'aged-bronze',.63)
    # Three fixed hanging visual signal heads (decorative, not a functioning train-control system) occupying safe overhead space.
    for i,x in enumerate((-5.15,0.0,5.15)):
      steel_i(m,'signal head suspended mounting spreader',(x-.58,y-.39,0),(x+.58,y-.39,0),.18,.22,'deep-steel')
      m.box('large dark static rail direction indicator enclosure',(x,y-.94,0),(.56,1.01,.49),'black-iron',.08)
      for j,(yy,mat)in enumerate(((y-.70,'deep-red-signal-lens'),(y-1.13,'frost-green-signal-lens'))):
       # Independent raised lens rings with broad hoods; visual indicator only.
       annular(m,'indicator dark protective ring',(x,yy,.23),(x,yy,.30),.145,.20,'deep-steel',24)
       cylinder(m,'indicator opaque colored glass face',(x,yy,.27),(x,yy,.34),.143,.143,mat,24)
       m.box('indicator overhead sun-shield visor',(x,yy+.18,.40),(.43,.08,.39),'black-iron',.025)
      m.beam('signal head lower tie brace',(x-.41,y-.41,.03),(x,y-.57,0),.065,.08,'deep-steel')
    # End access deck and ladder frame outside rail corridor, no duplicated full-stair/bridge design.
    for side in (-1,1):
      x=side*9.10
      m.box('signal steel outer return standing pad',(x,y-.08,1.35),(1.12,.16,1.52),'weathered-zinc',.026)
      for ss in (-1,1):
       m.beam('outer pad under-deck angled support',(side*8.43,y-.65,1.53+ss*.18),(x,y-.24,1.82+ss*.18),.14,.18,'deep-steel')
       m.box('fixed tall ladder side stringer',(x+ss*.30,4.28,2.12),(.11,7.43,.13),'deep-steel',.018)
      for yy in np.arange(.62,y-.05,.32):m.box('fixed ladder individual rung',(x,yy,2.12),(.57,.05,.11),'aged-bronze',.008)
      for ss in (-1,1):m.beam('ladder support bracket',(x+ss*.29,.75,2.13),(side*8.69,.75,1.67),.08,.09,'deep-steel')
      m.rail((x+side*.53,.66),(x+side*.53,1.86),y,1.02,'aged-bronze',.50)
    return m

def blind_industrial_relief():
    m=Model('monumental-blind-industrial-tower-relief-and-crown-module');W=21.6;H=25.85
    # Source-neutral partial tower-side architectural module, backed solid; NO fabricated windows, working vents or full imaginary tower.
    m.box('deep continuous actual blind wall core',(0,(H+.06)*.5,-1.48),(W,H-.06,2.30),'warm-grey-stone',.13)
    m.box('massive battered base masonry plinth',(0,.61,-.05),(W+.65,1.22,1.92),'charcoal-basalt',.14)
    m.box('massive base bronze and dressed stone string course',(0,1.42,.05),(W+.34,.38,1.58),'weathered-ochre-stone',.068)
    # Recessed large panel families. Each remains an opaque wall: inner dark field is material, not opening.
    xs=(-8.12,-2.71,2.71,8.12);bands=((2.04,9.05),(9.68,16.50),(17.16,23.58))
    for j,(lo,hi) in enumerate(bands):
      for i,x in enumerate(xs):
       # Wide recess field panel inset into physical coarse wall core. Deliberate vertical bay hierarchy for far-view readability.
       color=['aged-white-lime','muted-ochre-render','warm-lime-plaster','slate-blue-render'][(i+(j if i==1 or i==3 else 0))%4]
       if j==2:color=['weathered-ochre-stone','warm-grey-stone','muted-ochre-render','warm-grey-stone'][i]
       m.box('large blind opaque mineral architectural recess field',(x,(lo+hi)/2,-.272),(4.98,hi-lo,.38),color,.085)
       # Darker central service-colored mineral inset still completely sealed behind. Compare with simple gray rectangle from distance.
       if (i+j)%2==0:m.box('recessed opaque vertical mineral inset',(x,(lo+hi)/2,-.035),(2.86,hi-lo-.72,.20),'damp-charcoal-mineral' if j==0 else 'slate-blue-render',.056)
       # Real geometric narrow raised vertical framing strips and horizontal end caps; no glass or cut.
       for s in (-1,1):
        m.box('deep raised bay peripheral molded relief',(x+s*2.23,(lo+hi)/2,.02),(.24,hi-lo-.18,.63),'weathered-ochre-stone',.065)
        m.box('dark bronze weather shedding outer reveal',(x+s*1.46,(lo+hi)/2,.12),(.105,hi-lo-.48,.14),'aged-bronze',.027)
       for yy in (lo+.16,hi-.16):m.box('bay continuous stone head return',(x,yy,.12),(4.37,.26,.58),'dressed-granite',.055)
       # Broad opaque fired ceramic lower service panels, relief only; diversified warm green/old brass, not fake windows.
       for k in range(3):
        q=x+(k-1)*1.28;m.box('solid deeply framed lower glazed stone panel',(q,lo+.74,.225),(1.05,.82,.17),['dark-green-tile','pale-teal-tile','fluted-tile'][(k+i+j)%3],.064)
        for sign in (-1,1):m.box('closed lower panel ceramic edge rib',(q+sign*.51,lo+.74,.32),(.085,.79,.10),'honey-sandstone',.022)
      # Course band separating floors; large color contrast reads existing enormous tower from another district.
      mid=hi+.26;m.box('full width deep structural stone floor transfer belt',(0,mid,.15),(W+.10,.46,1.19),'dressed-granite',.08)
      m.box('full width pulled-out copper drip line',(0,mid-.31,.55),(W+.04,.14,.19),'oxidized-copper-green',.035)
    for k,x in enumerate((-10.4,-5.42,0,5.42,10.4)):
      # Full height tapered/molded monumental vertical pier. Separate stone base/top take load visually.
      m.box('vertical tower buttress base shoe',(x,2.15,.05),(1.17,1.12,1.78),'charcoal-basalt',.13)
      for j,(lo,hi) in enumerate(bands):
       # True convex trapezoid XY silhouette with deep masonry extrusion, not pasted texture.
       poly=[(x-.52,lo+.13),(x+.52,lo+.13),(x+.40,hi-.18),(x-.40,hi-.18)]
       plate_xy(m,'tapered monumental facade pilaster',poly,-.09,.92,'honey-sandstone' if k%2==0 else 'weathered-ochre-stone')
       m.box('pilaster central rib',(x,(lo+hi)*.5,.93),(.235,hi-lo-.65,.19),'dressed-granite',.035)
       m.box('pilaster lower monumental foot head',(x,lo+.28,.51),(1.07,.43,1.12),'charcoal-basalt' if j==0 else 'dressed-granite',.052)
       m.box('pilaster upper carved cushion capital',(x,hi-.28,.51),(1.10,.37,1.14),'weathered-ochre-stone',.070)
      m.box('tower pilaster upper crown bearing stone',(x,24.02,.41),(1.27,.72,1.36),'honey-sandstone',.085)
    # Roof-line remaster module: bold light-to-dark architectural silhouette with no added tower footprint.
    m.box('tower broad upper projecting cornice',(0,24.60,.10),(W+.53,.64,1.67),'weathered-ochre-stone',.085)
    m.box('tower upper deep ceramic folded band',(0,25.10,.15),(W+.23,.31,1.34),'dark-green-tile',.07)
    for x in np.linspace(-10.15,10.15,25):m.box('repeated heavy crown stone corbel',(x,24.26,.72),(.29,.39,.49),'dressed-granite',.035)
    m.box('tower parapet opaque upper cap',(0,25.54,-.12),(W+.06,.59,1.28),'warm-grey-stone',.080)
    m.box('tower parapet metal weather coping',(0,25.89,-.13),(W+.18,.13,1.44),'oxidized-copper-green',.041)
    # Rear is intentional mounting plane: deep horizontal substrate relief only, not a second front facade.
    for y in (1.55,9.36,16.82,24.38):m.box('rear structural attaching stone key',(0,y,-2.68),(W-.13,.32,.23),'dressed-granite',.05)
    return m

def roof_islands():
    m=Model('three-stepped-occupied-roof-islands-and-open-roof-links');xs=(-7.0,0.0,7.0);heights=(4.0,5.78,7.56);W=5.66
    # Three independent existing-building-scale roof retrofit units, no full neighborhood or new skyline tower.
    for j,(x,H) in enumerate(zip(xs,heights)):
      # Closed lower architectural sheath with real rear roof terrace and large continuous flat deck.
      color=['muted-ochre-render','aged-white-lime','slate-blue-render'][j]
      # adjoining core and rear support form one continuous physically touching silhouette; no hidden duplicated faces
      m.box('roof island continuous foundation course',(x,.28,.0),(W+.12,.56,7.86),'dressed-granite',.075)
      m.box('roof island side walls blind substrate',(x,(H+.56)*.5,-1.01),(W,H-.56,4.48),color,.065)
      # True recessed front three-bay opening architecture in front of source-neutral solid backing. No actual room entry.
      for k in (-1,0,1):
       xx=x+k*1.72;m.box('front mineral window sill masonry',(xx,H-3.22,-3.62),(1.62,.71,.31),'honey-sandstone',.04)
       m.box('front mineral window upper lintel',(xx,H-1.40,-3.62),(1.62,.48,.31),'dressed-granite',.04)
       m.pane((xx-.62,-3.52),(xx+.62,-3.52),H-2.15,1.80,['charcoal-glazing','amber-reflected-glass','cool-reflected-glazing'][(k+j)%3],frame='dark-walnut-timber',mullions=1)
       for s in (-1,1):m.box('front thick vertical masonry window reveal',(xx+s*.73,H-2.13,-3.62),(.20,1.66,.36),color,.032)
       m.box('front projected stone water drip sill',(xx,H-3.04,-3.83),(1.42,.15,.39),'dressed-granite',.052)
      m.box('roof island long rear continuous actual open terrace deck',(x,H-.12,2.70),(W,.24,2.94),'old-concrete',.04)
      m.box('rear terrace supporting opening-free lower masonry',(x,(H+.32)*.5,2.70),(W,H-.80,2.94),color,.064)
      m.box('rear enclosed wall masonry upper horizontal roof plate',(x,H-.38,2.58),(W+.05,.18,2.74),'dressed-granite',.05)
      # Rear and side exterior facade are visually complete, not featureless gray boxes. Genuine recessed visual cladding around closed opaque panes.
      rear=4.17; floorYs=([1.67] if j==0 else [1.67,4.02] if j==1 else [1.67,3.71,5.73]);accent=['honey-sandstone','dressed-granite','weathered-ochre-stone'][j]
      for row,yy in enumerate(floorYs):
       for kk in (-1,0,1):
        xx=x+kk*1.73;gm=['charcoal-glazing','cool-reflected-glazing','amber-reflected-glass','smoked-blue-glazing'][(kk+row+j)%4]
        m.pane((xx-.56,rear+.067),(xx+.56,rear+.067),yy,1.25,gm,frame='dark-walnut-timber',mullions=1)
        m.box('rear individual stepped deep stone window sill',(xx,yy-.68,rear+.21),(1.38,.14,.43),accent,.043)
        for side in (-1,1):m.box('rear deep molded masonry window reveal',(xx+side*.66,yy,rear+.16),(.18,1.39,.32),color,.038)
        m.box('rear masonry window lintel course',(xx,yy+.70,rear+.18),(1.46,.18,.30),accent,.035)
       m.box('rear floor continuous shallow warm masonry belt',(x,yy-.91,rear+.072),(W-.11,.18,.17),accent,.03)
       for side in (-1,1):
        Xside=x+side*W/2;panec=Xside+side*.068
        for zz in (-1.81,0.16,2.42):
         m.pane((panec,zz-.55),(panec,zz+.55),yy,1.17,['charcoal-glazing','smoked-blue-glazing','cool-reflected-glazing'][(row+j)%3],frame='dark-walnut-timber',mullions=1)
         m.box('side masonry projected horizontal window sill',(Xside+side*.20,yy-.65,zz),(.39,.13,1.36),accent,.038)
         m.box('side window head weathering stone lintel',(Xside+side*.14,yy+.67,zz),(.31,.17,1.40),accent,.032)
         for sgn in (-1,1):m.box('side opening cladding narrow vertical reveal',(Xside+side*.13,yy,zz+sgn*.66),(.30,1.29,.18),color,.034)
      for side in (-1,1):
       m.box('rear front-facing corner attached vertical masonry pilaster',(x+side*(W/2-.13),H*.5,rear+.17),(.24,H-.78,.42),accent,.048)
       m.box('flanking side attached deep stone base course',(x+side*(W/2+.12),.49,.35),(.23,.36,7.47),'charcoal-basalt',.032)
      m.box('rear broad visible roof eave character band',(x,H-.32,rear+.12),(W-.05,.19,.25),'dark-green-tile',.045)
      # Sloped traditional roof occupies front only; rear terrace route width ~2.94m separate from slope.
      double_pitch_z(m,'weathered shallow gabled occupied roof',x-W*.56,x+W*.56,-3.95,1.16,H+.05,H+.94,.17,['rusted-red-clay-tile','sage-glazed-tile','rusted-red-clay-tile'][j])
      zmid=(-3.95+1.16)/2
      for xx in np.linspace(x-W*.51,x+W*.51,14):
       for s in (-1,1):
        end=-3.95 if s<0 else 1.16;m.beam('gabled roof long raised glazed tile channel rib',(xx,H+.10,end),(xx,H+.99,zmid),.095,.085,['terracotta','bottle-green-ceramic','terracotta'][j])
      for end in (-3.95,1.16):m.box('roof island front/rear aged fascia edge',(x,H-.022,end),(W+ .67,.21,.20),'dark-walnut-timber',.03)
      # Outer eave bracket cadence, large color bands and real open roof rails.
      for xx in (x-W*.42,x,x+W*.42):
       m.beam('front roof short timber eave bracket',(xx,H-.43,-3.60),(xx,H-.03,-3.92),.17,.19,'dark-walnut-timber')
      m.rail((x-W/2+.06,4.16),(x+W/2-.06,4.16),H,1.06,'aged-bronze',.70)
      # Side rails along roof terrace ends, exclude connecting stair lane near z2.83.
      for s in (-1,1):
       xx=x+s*W/2
       if (j==0 and s<0) or (j==2 and s>0):m.rail((xx,1.32),(xx,4.15),H,1.04,'deep-steel',.67)
       else:
        m.rail((xx,1.35),(xx,2.13),H,1.04,'deep-steel',.42)
        m.rail((xx,3.64),(xx,4.15),H,1.04,'deep-steel',.40)
      for xx in np.linspace(x-W*.45,x+W*.45,8):m.segment('rear terrace flush paving expansion seam',(xx,1.31),(xx,4.04),H+.008,.016,.04,'charcoal-basalt',.004)
    # Physically real short upper route links across gaps, rising over lower flat terrace then landing at precisely next edge.
    for i in range(2):
      x0=xs[i]+W/2-1.25;x1=xs[i+1]-W/2;H0=heights[i];H1=heights[i+1];stair_flight_x(m,x0,x1,H0,H1,2.87,1.37,10,role='open rooftop elevation bridge staircase',mat='dressed-granite')
      # Supporting beam beneath the gap is art-only and does not create a second roof platform.
      gx=(xs[i]+W/2+xs[i+1]-W/2)/2;m.beam('under rooftop link short bracket',(gx-.63,H0-.32,2.87),(gx+.58,H1-.52,2.87),.24,.34,'deep-steel')
    return m

def sunken_court():
    m=Model('rectangular-sunken-civic-court-and-open-stair-surround');upper=2.10;L=15.5;W=18.6;X=9.30
    # Continuous lower paved court and true separate upper terraces, broad straight stepped entrance through clear opening.
    m.box('lower sunken court solid wearing pavement',(0,-.20,.135),(12.5,.40,10.23),'old-concrete',.055)
    m.box('large underlying full stone civic foundation',(0,-.59,-.95),(W,.72,18.0),'charcoal-basalt',.13)
    for k in np.linspace(-6.05,6.05,11):m.segment('lower court flush stone paving joint',(k,-4.91),(k,5.11),.006,.014,.042,'warm-grey-stone',.004)
    # Hefty raised side edges around lowered open center; real masonry and usable upper walking plate.
    for s in (-1,1):
      x=s*7.70;m.box('sunken court substantial raised side terrace retaining mass',(x,.90,.05),(3.10,1.92,10.38),'dressed-granite',.08)
      m.box('raised side terrace continuous upper wearing plate',(x,1.98,.05),(3.10,.24,10.38),'old-concrete',.045)
      m.box('sunken court exposed inner deep stone coping drip ledge',(s*6.17,1.88,.05),(.33,.31,10.31),'weathered-ochre-stone',.058)
      # Inner retaining wall articulated into real thick piers and dark lower plinth; never inserts fake entrances.
      for z in (-4.44,-2.22,0.0,2.22,4.44):
       m.box('inner retaining stone vertical pier',(s*6.04,.91,z),(.45,1.82,.44),'honey-sandstone',.05)
       m.box('inner retaining pier low basalt foot',(s*6.02,.19,z),(.54,.44,.53),'charcoal-basalt',.048)
      m.box('upper terrace retaining plinth horizontal',(s*6.13,.37,.05),(.29,.34,10.28),'charcoal-basalt',.038)
      m.rail((s*9.22,-4.98),(s*9.22,5.07),upper,1.08,'oxidized-copper-green',.76)
      # Inner low railing, open at stair front but not outer side.
      m.rail((s*6.20,-4.80),(s*6.20,4.90),upper,1.01,'aged-bronze',.69)
      for z in np.linspace(-4.66,4.66,8):m.segment('side terrace flush wearing seam',(s*6.53,z),(s*9.05,z),upper+.006,.012,.04,'charcoal-basalt',.003)
    # Front upper landing spanning outside the broad central entry stairs, back terrace with integral civic screen.
    m.box('solid front high entrance landing',(0,1.82,-9.145),(W,.56,1.45),'dressed-granite',.06)
    m.box('front landing deep structural masonry bearing wall',(0,.655,-9.145),(W-.08,1.77,1.45),'dressed-granite',.085)
    m.box('rear full upper quarter terrace retaining mass',(0,.90,6.135),(W,1.92,1.79),'dressed-granite',.09)
    m.box('upper rear quarter terrace complete wearing coping',(0,1.98,6.135),(W,.24,1.79),'old-concrete',.055)
    for s in (-1,1):
      m.box('front upper terrace wing retaining mass',(s*5.87,.90,-6.78),(6.86,1.92,3.28),'dressed-granite',.085)
      m.box('front upper terrace wing wearing slab',(s*5.87,1.98,-6.78),(6.86,.24,3.28),'old-concrete',.047)
      m.rail((s*2.43,-8.40),(s*2.43,-5.14),upper,1.01,'aged-bronze',.65)
    # Twelve broad, separately closed actual stone treads descended from high landing into the open court.
    z0=-8.40;z1=-4.98;n=12
    for i in range(n):
     a=z0+(z1-z0)*i/n;b=z0+(z1-z0)*(i+1)/n;y=upper*(1-(i+1)/n)
     # Include support fill beneath the true wearing face, no unsupported floating top steps.
     m.box('sunken civic broad straight carved stair step',(0,(y-.24)/2,(a+b)/2),(4.73,y+.24,b-a-.005),'weathered-ochre-stone',.012)
     m.box('stair visible full-width granite nosing',(0,y+.012,b-.019),(4.68,.028,.041),'charcoal-basalt',.004)
    for x in (-2.30,2.30):
      for h in (.28,1.06):m.beam('sunken broad stair continuous sloping handrail',(x,upper+h,z0),(x,h,z1),.074,.082,'aged-bronze')
      for f in np.linspace(.06,.94,7):z=z0+(z1-z0)*f;y=upper*(1-f);m.box('sunken broad stair railing post',(x,y+.54,z),(.074,1.03,.074),'deep-steel',.012)
    # Distinctive tall opaque civic screen surround at back of the lower court, leaves side upper passage only. Structural screen, not active media.
    screen=4.92
    m.box('rear civic screen deep masonry structural wall',(0,2.20,screen),(10.92,4.28,.48),'aged-white-lime',.10)
    m.box('screen wall stone seated plinth',(0,.37,screen-.27),(11.22,.74,.38),'charcoal-basalt',.055)
    m.box('screen broad upper projecting stone beam',(0,4.30,screen-.03),(11.32,.49,.64),'weathered-ochre-stone',.08)
    m.box('screen upper green ceramic rain cap',(0,4.59,screen-.03),(11.48,.19,.76),'bottle-green-ceramic',.049)
    for x in (-5.22,-2.61,0,2.61,5.22):
     m.box('screen massive vertical framed masonry pilaster',(x,2.17,screen-.28),(.44,4.16,.64),'honey-sandstone',.068)
     m.box('screen pilaster small foot stone',(x,.62,screen-.31),(.57,.42,.74),'dressed-granite',.049)
    for x in (-3.915,-1.305,1.305,3.915):
     m.box('screen deep colored opaque relief inset',(x,2.62,screen-.267),(2.10,2.37,.10),'slate-blue-render',.07)
     for dy in (-.75,0,.75):m.box('screen inset geometric stone horizon strip',(x,2.62+dy,screen-.33),(1.96,.08,.12),'weathered-ochre-stone',.019)
     for s in (-1,1):m.box('screen decorative border vertical stone rib',(x+s*1.05,2.62,screen-.34),(.09,2.29,.13),'weathered-ochre-stone',.019)
    # Large exterior bowl structure visibly articulated from far, unlike a blank gray block. External additions stay outside the actual generic terrace route.
    for side in (-1,1):
      Xside=side*9.32
      m.box('outer extent continuous colored ceramic terrace fascia',(Xside,1.71,-.59),(.17,.28,15.06),'dark-green-tile',.038)
      m.box('outer extent heavy stone footing course',(Xside,.25,-.60),(.26,.42,15.04),'charcoal-basalt',.052)
      for z in (-8.02,-5.65,-3.27,-.88,1.50,3.89,6.27):
       m.box('outer broad medieval mineral buttress field rib',(Xside+side*.14,.91,z),(.39,1.70,.66),'weathered-ochre-stone',.064)
       m.box('outer heavy buttress coping block',(Xside+side*.135,1.81,z),(.48,.22,.78),'honey-sandstone',.044)
       m.box('outer bottom stone rib foot',(Xside+side*.20,.22,z),(.49,.30,.79),'dressed-granite',.047)
    for z in (-9.87,7.03):
      s=1 if z>0 else -1
      m.box('front/back exterior continuous colored quarter-court architectural belt',(0,1.75,z+s*.09),(W-.16,.28,.17),'bottle-green-ceramic',.037)
      for x in np.linspace(-8.38,8.38,8):
       m.box('front/back exterior substantial dressed mineral vertical rib',(x,.93,z+s*.14),(.54,1.67,.35),'weathered-ochre-stone',.058)
       m.box('front/back exterior rib head molding',(x,1.76,z+s*.18),(.67,.22,.38),'honey-sandstone',.039)
    # Rear face of screen is also an intentional civic surface, leaving upper rear circulation gap.
    for x in (-3.915,-1.305,1.305,3.915):
      m.box('screen rear shuttered opaque ceramic relief field',(x,2.65,screen+.267),(2.02,2.28,.11),'warm-grey-stone',.061)
      m.box('screen rear shallow dark linear civic panel',(x,2.59,screen+.334),(1.60,1.84,.08),'pale-teal-tile',.035)
      for dy in (-.53,.53):m.box('screen rear fine structural string course',(x,2.59+dy,screen+.388),(1.59,.07,.07),'weathered-ochre-stone',.013)
    # Fixed lower seating-wall structure across both side edges, continuous lower route between.
    for s in (-1,1):
      x=s*5.26;m.box('integrated raised stone side seating plinth',(x,.24,.45),(.55,.48,7.30),'dressed-granite',.058)
      m.box('integrated stone seating top block',(x,.53,.45),(.80,.14,7.37),'weathered-ochre-stone',.045)
    return m

if __name__=='__main__':
 import sys
 M=[floating_market,signal_gantry,blind_industrial_relief,roof_islands,sunken_court]
 ids=[0,1,2,3,4] if len(sys.argv)==1 else [int(sys.argv[1])]; rows=[export(M[i]())for i in ids];p=pathlib.Path(__file__).with_name('authoring-receipt.json');allnames=['linked-floating-market-pontoon-shelter-arcade.glb','open-riveted-railway-signal-and-maintenance-gantry.glb','monumental-blind-industrial-tower-relief-and-crown-module.glb','three-stepped-occupied-roof-islands-and-open-roof-links.glb','rectangular-sunken-civic-court-and-open-stair-surround.glb']
 if len(ids)==5:final=rows
 else:
  prev=json.loads(p.read_text())if p.exists()else[];lookup={r['file']:r for r in prev+rows};final=[lookup[n] for n in allnames if n in lookup]
 p.write_text(json.dumps(final,indent=2));print(json.dumps([{k:v for k,v in r.items()if k!='roles'}for r in rows],indent=2))
