"""Independently authored source-neutral large industrial structural and service assemblies, local metre-scale."""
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
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181,'stone-course':233,'concrete-formwork':257,'patinated-panel':271}[kind]); n=256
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
    elif kind=='stone-course':
        row=np.floor(y/(n/5)).astype(int);yy=(y/(n/5))%1;xx=(x/(n/3)+row*.5)%1
        edge=np.minimum(np.minimum(xx,1-xx)*n/3,np.minimum(yy,1-yy)*n/5);joint=np.clip((edge-.8)/1.7,0,1);joint=joint*joint*(3-2*joint)
        stone=np.clip(.88+.17*bands+.045*micro-.062*np.maximum(0,directional-.25)+.026*nse,.46,1.07)
        mortar=np.array([.49,.47,.42]);B=mortar*(1-joint[:,:,None])+np.stack([stone,stone*.969,stone*.902],axis=-1)*joint[:,:,None]
        height=joint*.43+.06*micro+.045*nse;rough=np.clip(.86+.08*bands+.07*(1-joint),.74,1)
    elif kind=='concrete-formwork':
        # Wide construction courses, mineral leakage at the board returns, quiet concrete.
        course=np.abs(np.sin(v*2));form=np.clip((course-.978)*41,0,1);stain=np.maximum(0,directional*.76+bands*.52-.32)
        stone=np.clip(.87+.14*bands-.19*stain-.065*form+.020*nse,.48,1.05)
        B=np.stack([stone,stone*.973,stone*.933],-1);height=.075*micro-.18*form-.08*stain+.025*nse;rough=np.clip(.87+.09*stain+.06*form,.7,1)
    elif kind=='patinated-panel':
        oxide=np.clip((bands*.62+directional*.27+.14*micro-.13)*2.5,0,1);vertical=np.clip((np.abs(np.sin(u*2))-.986)*62,0,1)
        a=np.clip(.90+.14*bands-.20*oxide-.13*vertical+.012*nse,.41,1.02)
        B=np.stack([a*(1-.22*oxide),a*(1-.035*oxide),a*(1-.11*oxide)],-1);height=.06*micro-.08*oxide-.19*vertical;rough=np.clip(.57+.25*oxide+.06*vertical,.47,.91);metal=np.clip(.93-.41*oxide,.45,1)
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
    strength=2.5 if kind in ('brick','mineral','stone-course','concrete-formwork') else 2.0
    norm=np.stack([-du*strength,-dv*strength,np.ones_like(du)],-1);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    albedo=np.uint8(np.clip(B,0,1)**(1/2.2)*255+.5);normal=np.uint8(np.clip(norm*.5+.5,0,1)*255+.5);orm=np.uint8(np.clip(np.stack([np.ones_like(rough),rough,metal],-1),0,1)*255+.5)
    # Re phase periodic mortar/stone tiles as an exact three-channel cyclic shift. This
    # preserves every original map texel and aligns base color, normal and ORM; the repeat
    # boundary is placed at an ordinary lower-gradient texel before packing.
    if kind in ('brick','stone-course','mineral','ceramic','metal','wood','glass','canvas','concrete-formwork','patinated-panel'):
        A=[albedo,normal,orm]
        shifts=[]
        for axis in (0,1):
            ratios=[]
            for q in A:
                q=q.astype(np.float64)/255.0
                diff=np.mean(abs(q-np.roll(q,1,axis=axis)),axis=(1-axis,2))
                ratios.append(diff/max(float(diff.mean()),1/255))
            score=np.max(np.stack(ratios),axis=0)
            shifts.append(-int(np.argmin(score)))
        albedo,normal,orm=[np.roll(a,tuple(shifts),axis=(0,1))for a in A]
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
        b=min(bevel,w*.19,l*.19);b=0 if bevel<=.035 and min(w,h,l)<=.40 else b;X=w/2;Z=l/2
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
    data[0].append(p);data[1].append(normal);data[2].append(p[axes]/(2.1 if MAT[material][3] in ('brick','stone-course') else 3.4 if MAT[material][3] in ('mineral','concrete-formwork') else 3.5 if MAT[material][3]=='glass' else 2.0 if MAT[material][3]=='patinated-panel' else 1.3))
    f=.92+.04*math.sin(p[0]*.59+p[2]*.71+p[1]*.3)+.028*math.sin(1.7*p[1]+pidx*.04)
    if MAT[material][3] in ('mineral','brick','stone-course','concrete-formwork'):f-=.17*math.sin(p[0]*.66+p[1]*.11+p[2]*.17)**2+.055*math.sin(p[1]*.45)**2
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
    m.beam(role+' web',A,B,web,d-flange*2,mat)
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

# Architecture-specific physically distinct embedded PBR material roles.
MAT.update({
 'warm-cast-concrete':((.48,.43,.34),.91,0,'concrete-formwork'),
 'dark-cast-concrete':((.27,.30,.28),.94,0,'concrete-formwork'),
 'ivory-cast-stone':((.68,.61,.46),.87,0,'concrete-formwork'),
 'brown-dressed-masonry':((.52,.36,.21),.89,0,'stone-course'),
 'warm-dressed-limestone':((.70,.57,.38),.89,0,'stone-course'),
 'dark-blue-gray-dressed-stone':((.33,.40,.40),.91,0,'stone-course'),
 'ochre-brick-course':((1.05,.78,.52),.90,0,'brick'),
 'russet-brick-course':((1.11,.92,.70),.93,0,'brick'),
 'turquoise-patinated-panel':((.08,.31,.30),.57,.50,'patinated-panel'),
 'copper-patinated-panel':((.43,.22,.088),.64,.57,'patinated-panel'),
 'dark-blue-patinated-panel':((.075,.15,.22),.59,.52,'patinated-panel'),
 'sage-patinated-panel':((.14,.27,.20),.66,.51,'patinated-panel'),
 'golden-patinated-panel':((.43,.27,.105),.67,.42,'patinated-panel'),
 'deep-sky-blue-reflection':((.075,.17,.235),.22,.16,'glass'),
 'dark-jade-glass-reflection':((.075,.19,.18),.26,.15,'glass'),
 'ambered-glass-reflection':((.24,.19,.12),.31,.10,'glass'),
 'oxide-iron-heavy':((.34,.11,.047),.75,.52,'metal'),
 'dark-blue-grey-fabric':((.12,.18,.22),.90,0,'canvas'),
})
# glTF normalized base color factors must stay in unit domain.
for k,(a,b,c,d) in list(MAT.items()):MAT[k]=(tuple(min(1,max(0,x)) for x in a),b,c,d)

def tapered_prism(m,role,center0,center1,dimensions0,dimensions1,mat,bevel=.25):
    # Slanted architectural mass with actual tapered cross-section and bevel corners.
    A=np.array(center0,float);B=np.array(center1,float)
    def ring(C,w,d):
      X,Z=w/2,d/2;q=min(bevel,.2*X,.2*Z)
      return [C+[x,0,z]for x,z in [(-X+q,-Z),(X-q,-Z),(X,-Z+q),(X,Z-q),(X-q,Z),(-X+q,Z),(-X,Z-q),(-X,-Z+q)]]
    v=ring(A,*dimensions0)+ring(B,*dimensions1);F=[list(range(8)),list(range(8,16))]+[[i,(i+1)%8,(i+1)%8+8,i+8]for i in range(8)]
    m.solid(role,v,F,mat)

def tapered_member(m,role,a,b,dimensions0,dimensions1,mat):
    A,B,u,v,t=frame(a,b)
    points=[p+v*sg*w*.5+t*sy*d*.5 for p,(w,d)in ((A,dimensions0),(B,dimensions1)) for sg,sy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    m.solid(role,points,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
def segment_local(m,role,a,b,offset,y,h,width,mat,bevel=.02):
    A=np.array(a,float);B=np.array(b,float);u=unit(B-A);n=np.array([-u[1],u[0]]);m.segment(role,A+n*offset,B+n*offset,y,h,width,mat,bevel)
def panel_segment(m,a,b,y0,y1,count,wallmat,glassset,depth=.55,offsetSign=1,wideOpened=.56):
    # Window openings are actual separate wall pieces, never stamped dark squares on a closed face.
    A=np.asarray(a,float);B=np.asarray(b,float);D=B-A;L=np.linalg.norm(D);u=D/L;n=np.array([-u[1],u[0]])*offsetSign
    sill=.74;lintel=.62;H=y1-y0;sillTop=y0+sill;head=y1-lintel;bay=L/count
    m.segment('continuous structural opaque sill band',A,B,y0+sill/2,sill,depth,wallmat,.032)
    m.segment('continuous structural opaque lintel band',A,B,y1-lintel/2,lintel,depth,wallmat,.030)
    holes=[]
    for i in range(count):
      l=i*bay+bay*(1-wideOpened)/2;r=(i+1)*bay-bay*(1-wideOpened)/2;holes.append((l,r))
    gap=[(0,holes[0][0])]+[(holes[i][1],holes[i+1][0])for i in range(count-1)]+[(holes[-1][1],L)]
    for q,r in gap:
      m.segment('actual solid inter-window masonry pier',A+u*q,A+u*r,(sillTop+head)/2,head-sillTop,depth,wallmat,.026)
    for i,(q,r) in enumerate(holes):
      q0=A+u*q;r0=A+u*r;center=(sillTop+head)/2;ww=r-q
      # Recessed actual opaque PBR glazing with explicit frame and dark reveal perimeter.
      p=q0-n*.06;v=r0-n*.06
      m.pane(p,v,center,head-sillTop-.11,glassset[i%len(glassset)],'dark-blue-patinated-panel',1 if i%3 else 2)
      for pos,e in ((q0,1),(r0,-1)):
       m.segment('projecting dressed window jamb',pos-u*.045+n*(depth/2+.045),pos+u*.048+n*(depth/2+.045),center,head-sillTop+.06,.14,'warm-dressed-limestone',.012)
      m.segment('wide masonry architectural sill',q0-u*.075+n*(depth/2+.08),r0+u*.075+n*(depth/2+.08),sillTop-.025,.18,.29,'warm-dressed-limestone',.018)
      m.segment('stone projected architectural lintel',q0-u*.075+n*(depth/2+.075),r0+u*.075+n*(depth/2+.075),head+.02,.15,.23,'ivory-cast-stone',.022)
    return [(A+u*(q+r)/2, (sillTop+head)/2) for q,r in holes]


# All architecture is independent source-neutral local dimensions and geometry.
MAT.update({
 'coal-fired-red-brick':((.82,.58,.41),.95,0,'brick'),
 'burnt-dark-iron':((.23,.125,.078),.79,.63,'metal'),
 'dark-ceramic-exhaust':((.25,.15,.115),.82,.08,'ceramic'),
 'hemp-lash':((.59,.49,.31),.89,0,'canvas'),
 'rust-red-ceramic-duct':((.49,.18,.073),.80,.17,'ceramic'),
 'weathered-turquoise-painted-wood':((.12,.29,.24),.86,0,'wood'),
 'damp-thick-brick':((.91,.65,.44),.91,0,'brick'),
 'graphite-blue-iron':((.10,.15,.19),.68,.56,'metal'),
})
def taper_tube(m,role,A,B,innerA,outerA,innerB,outerB,mat,sides=24):
    A,B,d,u,v=frame(A,B);N=sides
    assert 0<innerA<outerA and 0<innerB<outerB
    P=[q+r*(math.cos(i*math.tau/N)*u+math.sin(i*math.tau/N)*v)for q,r in ((A,outerA),(A,innerA),(B,outerB),(B,innerB))for i in range(N)];F=[]
    for i in range(N):
      j=(i+1)%N
      F.extend([(i,j,2*N+j),(i,2*N+j,2*N+i),(N+i,3*N+j,N+j),(N+i,3*N+i,3*N+j),(i,N+j,j),(i,N+i,N+j),(2*N+i,2*N+j,3*N+j),(2*N+i,3*N+j,3*N+i)])
    _closed(m,role,P,F,mat)
def lash(m,role,center,width,thickness=.043,turns=3):
    x,y,z=center;r=width*.68
    for k in range(turns):
      q=y+(k-(turns-1)/2)*thickness*1.5
      N=24;M=8;V=[];F=[]
      for j in range(N):
       a=j*math.tau/N;ca=math.cos(a);sa=math.sin(a)
       for h in range(M):
        b=h*math.tau/M;R=r+thickness*math.cos(b);V.append((x+R*ca,q+.009*sa+thickness*math.sin(b),z+R*sa))
      for j in range(N):
       for h in range(M):
        aa=j*M+h;bb=((j+1)%N)*M+h;cc=((j+1)%N)*M+(h+1)%M;dd=j*M+(h+1)%M
        F.extend(((aa,bb,cc),(aa,cc,dd)))
      _closed(m,role,V,F,'hemp-lash')
def arc_point(r,a):return np.array([r*math.sin(a),r*math.cos(a)])
def arc_wedge(m,role,r0,r1,a0,a1,y0,y1,mat,n=4):
    # A true hollow curved annular segment, exact strip boundary without box overlap.
    theta=np.linspace(a0,a1,n+1)
    p=[tuple(arc_point(r1,a)) for a in theta]+[tuple(arc_point(r0,a))for a in theta[::-1]]
    m.concave_prism(role,p,y0,y1,mat)

# Independent source-neutral new structural assemblies. No original game dimensions or positions.
MAT.update({
 'teal-oxide-runway-steel':((.075,.255,.22),.63,.49,'patinated-panel'),
 'yellow-aged-rail-iron':((.56,.31,.055),.72,.45,'metal'),
 'dark-mill-cast-metal':((.105,.11,.095),.74,.66,'metal'),
 'dull-rolling-brick':((.90,.68,.46),.91,0,'brick'),
 'warm-light-worn-mineral':((.69,.57,.42),.89,0,'concrete-formwork'),
 'jade-masonry-ceramic':((.087,.27,.18),.54,.02,'ceramic'),
 'deep-well-iron-door':((.075,.15,.125),.68,.55,'patinated-panel'),
 'ochre-recessed-stone':((.61,.43,.23),.89,0,'stone-course'),
 'boat-oiled-wood':((.25,.12,.045),.86,0,'wood'),
 'boat-aged-timber':((.47,.32,.17),.87,0,'wood'),
 'rope-tar-dark-wood':((.17,.085,.04),.88,0,'wood'),
 'red-oxide-stay-metal':((.41,.105,.05),.70,.5,'metal'),
})
# Original independent large structural art, generic local metres, no source addresses.
MAT.update({'heritage-blue-frame':((.075,.17,.23),.64,.48,'patinated-panel'),'dark-teal-structural-iron':((.075,.22,.175),.68,.51,'patinated-panel'),'weathered-lime-stone':((.64,.53,.37),.9,0,'stone-course'),'masonry-wine':((.43,.21,.13),.88,0,'brick'),'dark-aged-oak':((.26,.135,.072),.87,0,'wood'),'slate-roof-cladding':((.18,.27,.27),.68,.2,'patinated-panel'),'old-burnished-gold':((.38,.23,.09),.68,.52,'metal')})

# New independently authored architectural art families, local coordinates/metres only.
MAT.update({'moss-slate-ceramic':((.085,.235,.195),.66,.05,'ceramic'),
 'iron-red-terracotta':((.39,.125,.065),.86,0,'concrete-formwork'),
 'honey-worn-limestone':((.64,.46,.27),.9,0,'stone-course'),
 'tawny-pressed-brick':((.98,.82,.65),.90,0,'brick'),
 'dark-verdigris-iron':((.07,.20,.17),.68,.55,'patinated-panel'),
 'aged-ochre-painted-iron':((.38,.21,.065),.73,.47,'metal'),
 'ice-blue-ceramic':((.19,.34,.37),.63,.02,'ceramic'),
 'charred-brown-brick':((.36,.27,.19),.87,0,'brick')})

# Independently designed source-neutral architectural art, local coordinate system only.
MAT.update({'warm-tile-deep-ochre':((.54,.33,.16),.84,0,'ceramic'), 'deep-blue-black-iron':((.071,.135,.175),.65,.55,'patinated-panel'), 'patina-green-glazed-ceramic':((.14,.34,.24),.58,.04,'ceramic'), 'burnt-umber-masonry':((.81,.42,.24),.9,0,'brick'), 'cream-clinic-mineral':((.72,.65,.47),.86,0,'stone-course'), 'aged-ivory-render':((.67,.65,.48),.89,0,'concrete-formwork'), 'cadmium-oxidized-iron':((.40,.15,.08),.72,.42,'metal'), 'warm-red-oxide-stone':((.65,.37,.18),.89,0,'stone-course')})

def staggered_transfer_frame():
 m=Model('offset-transverse-undertrack-multi-span-floor-bearing-frame')
 # Independent large partial elevated support bearing platform; unequal width cantilever.
 for x,h,W in [(-9.2,4.6,13.0),(-3.25,4.82,13.0),(3.1,5.05,15.3),(9.35,4.72,15.3)]:
  for s in (-1,1):
   z=s*(W/2-.68) + (.80 if x>0 else 0)
   m.box('lower solid dressed masonry bearing pedestal',(x,h-3.48,z),(1.94,1.65,1.9),'dark-wet-stone',.10)
   tapered_prism(m,'deep tapered stone pier head',(x,h-2.69,z),(x,4.18,z),(1.58,1.60),(1.05,1.07),'honey-worn-limestone',.08)
   m.box('heavy broad exposed stone seat',(x,4.39,z),(1.65,.50,1.65),'weathered-lime-stone',.055)
   m.box('aged red-brown transverse bearing shoe',(x,4.76,z),(1.27,.28,1.42),'cadmium-oxidized-iron',.035)
  lo=-W/2+.68+(.80 if x>0 else 0);hi=W/2-.68+(.8 if x>0 else 0)
  for y,w in [(5.22,.74),(7.48,.61)]:steel_i(m,'continuous transverse transfer chord',(x,y,lo),(x,y,hi),.65,w,'dark-verdigris-iron' if y<6 else 'deep-blue-black-iron')
  N=8
  for i in range(N):
   a=lo+(hi-lo)*i/N;b=lo+(hi-lo)*(i+1)/N
   m.beam('open alternating diagonal transfer web',(x+(.035 if i%2 else -.035),5.43 if i%2==0 else 7.22,a),(x+(.035 if i%2 else -.035),7.22 if i%2==0 else 5.43,b),.28,.37,'cadmium-oxidized-iron')
   m.box('mechanical visible splice seat',(x,6.37,a),(.42,1.94,.23),'dark-verdigris-iron',.025)
  m.box('upper transfer band cap',(x,7.83,(hi+lo)/2),(.87,.30,hi-lo+.65),'weathered-lime-stone',.04)
 for z in (-4.8,0,4.8):
  for h in (7.51,8.12):steel_i(m,'continuous main raised longitudinal bearing',(-10.35,h,z),(10.35,h,z),(.61 if h<8 else .66),.63,'dark-verdigris-iron')
  for x in (-9.2,-3.25,3.1,9.35):m.box('deep longitudinal transfer gusset at cross frame',(x,7.90,z),(.95,.55,.79),'aged-ochre-painted-iron',.04)
 m.box('wide main raised service platform',(0,8.41,0),(21.6,.50,10.6),'dark-blue-gray-dressed-stone',.05)
 m.box('asymmetrically extended upper platform side wing',(4.15,8.42,6.15),(13.2,.44,3.1),'honey-worn-limestone',.035)
 for x in np.linspace(-10.0,10.0,21):m.box('main weathered upper deck panel',(x,8.69,0),(.975,.09,10.35),'honey-worn-limestone' if int(x)%6 else 'weathered-lime-stone',.014)
 m.rail((-10.45,-5.15),(10.45,-5.15),8.73,1.08,'aged-ochre-painted-iron',1.1)
 rail_poly(m,[(-10.45,5.15),(-2.48,5.15),(-2.48,7.53),(10.45,7.53)],8.69,'aged-ochre-painted-iron',1.08)
 return m

def two_level_dispatch_crossing():
 m=Model('sheltered-upper-crossing-with-empty-underhung-carrier-track-frame')
 L=23.5;Z=2.42;Y=5.75
 for x in (-10.9,-7.1,-3.6,0,3.6,7.1,10.9):
  for s in (-1,1):
   z=s*Z
   m.box('lower fixed suspension bearing column shoe',(x,Y-.40,z),(.82,.53,.84),'weathered-lime-stone',.05)
   m.box('long partial-height outer structural iron post',(x,Y+1.58,z),(.27,3.36,.31),'cadmium-oxidized-iron',.035)
   m.box('upper wooden brace capital',(x,Y+3.25,z),(.48,.40,.52),'boat-aged-timber',.045)
   m.beam('external curved-crossing canopy support haunch',(x,Y+2.40,z),(x,Y+3.35,s*1.68),.20,.29,'dark-aged-oak')
   steel_i(m,'rigid lower empty carrier guide suspension bracket',(x,Y-.52,s*1.98),(x,Y-3.0,s*1.12),.23,.29,'dark-verdigris-iron')
  steel_i(m,'lower fixed crossway underhung carrier supporting crossbeam',(x,Y-2.94,-1.35),(x,Y-2.94,1.35),.30,.34,'deep-blue-black-iron')
  m.beam('upper ridge roof timber transverse bearer',(x,Y+3.32,-2.81),(x,Y+4.51,0),.21,.29,'dark-aged-oak')
  m.beam('upper ridge roof timber transverse bearer',(x,Y+4.51,0),(x,Y+3.32,2.81),.21,.29,'dark-aged-oak')
 for s in (-1,1):
  z=s*Z
  steel_i(m,'deep continuous structural crossing floor beam',(-L/2+.026,Y-.28,z),(L/2-.026,Y-.28,z),.39,.74,'dark-verdigris-iron')
  steel_i(m,'upper continuous framed eaves beam',(-L/2,Y+3.44,z),(L/2,Y+3.44,z),.27,.35,'deep-blue-black-iron')
  m.rail((-11.3,z-.15*s),(11.3,z-.15*s),Y+.14,1.12,'aged-ochre-painted-iron',1.05)
  steel_i(m,'empty long static paired underhung carrier guide rail',(-11.42,Y-3.17,s*.69),(11.42,Y-3.17,s*.69),.25,.27,'deep-blue-black-iron')
  for x in (-9.0,-5.0,0,5.0,9.0):m.beam('visible bracing for exterior hanging guide',(x,Y-1.0,z),(x+(2.10 if x==5.0 else 1.8),Y-2.98,s*1.12),.11,.16,'cadmium-oxidized-iron')
 m.box('continuous upper enclosed-walkway deck',(0,Y,0),(L,.30,5.0),'weathered-river-timber',.035)
 for x in np.linspace(-11.1,11.1,32):m.box('individual upper warm tile walkway boards',(x,Y+.19,0),(.688,.085,4.75),'boat-aged-timber' if round(x)%4 else 'dark-aged-oak',.013)
 double_pitch_z(m,'full actual broad weatherproof pitched roof',-11.95,11.95,-2.92,2.92,Y+3.54,Y+4.76,.15,'slate-roof-cladding')
 for x in np.linspace(-11.55,11.55,32):
  for s in (-1,1):m.beam('thin visible weatherproof standing roof seam',(x,Y+4.82,0),(x,Y+3.60,s*2.90),.062,.085,'blue-green-patina')
 m.box('continuous upper pitched ridge coping',(0,Y+4.83,0),(24.0,.20,.24),'aged-ochre-painted-iron',.024)
 return m

def institutional_gallery():
 m=Model('recessed-institutional-upper-gallery-and-open-lower-bearing-bays')
 X=(-8.4,-2.8,2.8,8.4)
 for x in X:
  for z in (-2.75,2.75):
   chamfer_box(m,'deep pale institutional compression base',(x,.45,z),(1.55,.9,1.5),'dark-wet-stone',.08)
   tapered_prism(m,'tall tapered pale institutional load-bearing pier',(x,.88,z),(x,8.05,z),(1.10,1.12),(.77,.80),'cream-clinic-mineral',.05)
   m.box('blue-green ceramic protective institutional pier base',(x,1.32,z),(1.17,.68,1.18),'patina-green-glazed-ceramic',.045)
   m.box('exposed high mineral compression cap',(x,7.97,z),(1.24,.53,1.25),'aged-ivory-render',.055)
   m.beam('deep high institutional gallery bearing knee',(x,6.10,z),(x,7.92,z*.36),.34,.43,'dark-verdigris-iron')
 for z in (-2.75,2.75):
  chamfer_box(m,'continuous massive institutional upper gallery spandrel',(0,8.35,z),(18.76,.82,1.08),'cream-clinic-mineral',.08)
  m.box('long recessed glazed ceramic spandrel facing',(0,8.34,z+math.copysign(.57,z)),(18.4,.55,.25),'ice-blue-ceramic',.04)
  for x in X:steel_i(m,'upright institutional upper gallery structural fin',(x,8.83,z),(x,12.24,z),.35,.52,'dark-verdigris-iron')
 m.box('raised institutional gallery continuous main floor',(0,8.65,0),(18.65,.34,5.5),'dark-blue-gray-dressed-stone',.045)
 for j in range(15):m.box('weathered clinic entrance gallery deck stone tile',(-8.65+j*1.23,8.87,0),(1.19,.12,5.22),'cream-clinic-mineral',.014)
 # Rear structural opaque wall above deep sheltered lower bays; genuine tall apertures within on one side.
 for x in X:
  m.box('rear institutional service wall deep pier',(x,10.53,-2.73),(.95,3.03,.52),'aged-ivory-render',.045)
 for y in (9.17,11.87):m.box('rear clinic gallery span transom structural wall',(0,y,-2.73),(18.45,.67,.58),'cream-clinic-mineral',.04)
 for x in (-5.6,0,5.6):
  for q in (-1.55,-.77,0,.77,1.55):m.box('actual high institutional rear ventilation grille',(x+q,10.52,-2.73),(.10,2.05,.13),'dark-verdigris-iron',.012)
 m.rail((-8.95,2.58),(8.95,2.58),8.94,1.15,'aged-ochre-painted-iron',.88)
 for x in X:
  steel_i(m,'continuous roof transverse institutional bearer',(x,12.22,-2.92),(x,12.22,3.45),.39,.44,'dark-verdigris-iron')
 m.box('deep offset opaque institutional gallery canopy',(0,12.47,.22),(18.95,.36,6.75),'aged-ivory-render',.05)
 for z in (-2.98,3.51):m.box('continuous green-clad upper functional canopy edge',(0,12.55,z),(18.98,.17,.30),'patina-green-glazed-ceramic',.04)
 return m

def theatre_approach_bank():
 m=Model('asymmetrical-theatre-arrival-terrace-and-service-stage-portal-bank')
 # Large deep partial exterior arrival wall and side wing, independent open access routes.
 for x,w,h in [(-9.2,2.55,11.8),(-1.70,2.12,11.8),(6.3,2.55,14.1),(10.1,2.15,14.1)]:
  chamfer_box(m,'heavy theatre external deep cast masonry pilaster',(x,h/2,0),(w,h,2.9),'burnt-umber-masonry',.11)
  for s in (-1,1):
   m.box('deep vertically dressed theatre pier face strip',(x,h*.49,s*1.49),(w-.55,h*.76,.25),'warm-red-oxide-stone',.06)
   m.box('low glazed dark ceramic theatre pier plinth',(x,.98,s*1.55),(w+.04,1.26,.42),'moss-slate-ceramic',.045)
  m.box('oversized stepped masonry pier crown',(x,h+.15,0),(w+.20,.43,3.18),'cream-clinic-mineral',.055)
 # Left regular public arrival opening and broad high stage access opening remain actual voids.
 chamfer_box(m,'left broad weathered theatre entry lintel bank',(-5.7,7.7,0),(9.08,2.00,3.05),'warm-red-oxide-stone',.07)
 chamfer_box(m,'main high stage-access transfer lintel', (2.45,9.32,0),(9.60,1.85,3.24),'burnt-umber-masonry',.065)
 m.box('upper old theatre service side-wall horizontal masonry',(3.70,11.36,-.15),(12.06,2.12,2.85),'burnt-umber-masonry',.055)
 m.box('upper stepped side-wing solid belt',(8.08,13.25,-.15),(6.31,1.25,2.80),'warm-red-oxide-stone',.055)
 for side in (-1,1):
  z=side*1.66
  for x,w,y in [(-5.7,8.95,7.91),(2.45,9.42,9.51),(3.70,11.8,11.61),(8.08,6.2,13.45)]:
   m.box('deep projecting horizontal theatre architrave',(x,y,z),(w,.55,.46),'moss-slate-ceramic',.036)
   m.box('continuous aged gilt mineral theatre cornice',(x,y+.46,z+side*.12),(w+.04,.22,.42),'honey-worn-limestone',.030)
  for x in (-9.2,-1.7,6.3,10.1):m.box('upper exposed stone ornament structural facing',(x,10.80,z-side*.135),(.38,.79,.24),'aged-ochre-painted-iron',.032)
 # Narrow public arrival stair terrace left side, broad clear main stage load approach at ground right.
 for k in range(5):
  z=4.85-k*.68; y=.18+(k+1)*.19
  m.box('real stone public arrival stair tread',(-5.75,y-.13,z),(5.7,.26,.68),'weathered-lime-stone' if k%2 else 'warm-red-oxide-stone',.022)
 m.box('solid sheltered public arrival landing',(-5.75,1.08,.10),(5.9,.28,3.50),'dark-blue-gray-dressed-stone',.04)
 m.box('separate broad ground-stage service apron',(3.75,-.18,2.85),(13.8,.35,6.20),'dark-blue-gray-dressed-stone',.045)
 for j in range(9):m.box('wide service apron weathered stone tile',(-2.42+j*1.54,.04,3.4),(1.49,.10,4.9),'warm-red-oxide-stone' if j%3==0 else 'cream-clinic-mineral',.018)
 for x in (-8.35,-3.13):
  m.box('front high left portico post',(x,3.93,3.95),(.40,5.74,.45),'cadmium-oxidized-iron',.04)
  m.box('front left portico stone base',(x,.82,3.95),(.64,.56,.69),'weathered-lime-stone',.035)
  m.beam('clipped theatre canopy brace',(x,6.52,3.95),(x,5.6,1.56),.26,.36,'dark-verdigris-iron')
 steel_i(m,'long forward left arrival canopy beam',(-9.05,6.74,4.0),(-2.43,6.74,4.0),.32,.52,'dark-verdigris-iron')
 m.box('deep separate opaque arrival portico canopy',(-5.74,7.0,2.79),(7.2,.35,3.55),'slate-roof-cladding',.045)
 for x in np.linspace(-9.12,-2.36,10):m.box('visible standing-seam portico weather cap',(x,7.21,2.79),(.065,.095,3.42),'blue-green-patina',.009)
 # Right fixed projecting canopy over service access, side buttress instead of central obstruction.
 for x in (-1.63,6.29):
  steel_i(m,'long cantilever stage gateway roof bearing arm',(x,8.35,1.40),(x,8.35,4.3),.41,.52,'dark-verdigris-iron')
  m.beam('deep right fixed weather canopy return knee',(x,6.24,1.50),(x,8.22,4.17),.24,.31,'cadmium-oxidized-iron')
 steel_i(m,'right stage gateway continuous outer canopy bearing',(-2.10,8.36,4.25),(7.10,8.36,4.25),.42,.62,'deep-blue-black-iron')
 m.box('right deep open covered approach slab',(2.5,8.63,2.9),(9.45,.3,2.95),'slate-roof-cladding',.037)
 return m

def technical_inspection_pavilion():
 m=Model('long-crest-technical-inspection-pavilion-and-barred-service-shell')
 L=18.6; x0=-9.3;x1=9.3; Z=3.4
 m.box('long level raised technical service floor',(0,.17,0),(L+.40,.34,7.25),'dark-blue-gray-dressed-stone',.04)
 for x in np.linspace(-8.8,8.8,16):m.box('weathered stone raised front access slab',(x,.38,4.22),(1.12,.095,2.1),'honey-worn-limestone',.018)
 # Rear thick technical wall and open real service apertures, with metal bar framing only.
 for x in (-8.70,-4.35,0,4.35,8.70):
  m.box('dressed structural service wall mullion',(x,3.44,-3.40),(.91,6.25,.68),'aged-ivory-render',.045)
  m.box('protective lower ceramic structural wall foot',(x,1.13,-3.76),(1.02,1.65,.25),'patina-green-glazed-ceramic',.025)
 for y,h in [(1.00,1.90),(5.71,1.40)]:m.box('structural technical rear wall upper/lower masonry band',(0,y,-3.40),(18.5,h,.72),'cream-clinic-mineral' if y>2 else 'patina-green-glazed-ceramic',.04)
 for xc in (-6.525,-2.175,2.175,6.525):
  for x in (xc-1.2,xc-.6,xc,xc+.6,xc+1.2):m.box('actual open rear maintenance ventilation barred upright',(x,3.31,-3.20),(.10,2.70,.11),'dark-verdigris-iron',.009)
  for h in (2.11,3.34,4.62):m.box('actual open rear barred transom',(xc,h,-3.18),(3.34,.13,.13),'deep-blue-black-iron',.011)
 # Deep end retaining facade side returns, separate open front inspection arcade with tall true portal space.
 for s in (-1,1):
  x=s*9.0
  for z0,z1 in [(-3.35,-.9),(1.0,3.26)]:m.box('thick technical return wall section',(x,3.41,(z0+z1)/2),(.69,6.13,z1-z0),'aged-ivory-render',.05)
  for y,h in [(1.01,1.87),(5.68,1.45)]:m.box('technical side wall band over real barred aperture',(x,y,0),(.74,h,6.75),'cream-clinic-mineral',.03)
  for z in (-.70,-.25,.25,.70):m.box('technical end wall actual aperture upright',(x,3.29,z),(.13,2.76,.08),'dark-verdigris-iron',.008)
 for x in (-8.75,-4.4,0,4.4,8.75):
  m.box('deep outward technical arcade stone plinth',(x,.68,3.48),(1.17,.88,1.15),'weathered-lime-stone',.06)
  m.box('technical gallery supporting coloured metal pier',(x,3.58,3.48),(.49,5.21,.52),'dark-verdigris-iron',.036)
  m.box('aged bronze prominent upper bearing saddle',(x,6.10,3.48),(.84,.51,.84),'aged-ochre-painted-iron',.046)
  m.beam('large projecting independent front gallery knee',(x,4.84,3.48),(x,6.16,5.28),.22,.29,'cadmium-oxidized-iron')
 steel_i(m,'long technical gallery lower roof bearing beam',(-9.4,6.22,3.48),(9.4,6.22,3.48),.38,.56,'dark-verdigris-iron')
 m.box('broad technical fixed front gallery protective roof',(0,6.49,3.93),(19.1,.30,3.22),'slate-roof-cladding',.04)
 for x in np.linspace(-9.2,9.2,24):m.box('front gallery protective roof folded seam',(x,6.69,3.93),(.06,.10,3.08),'blue-green-patina',.008)
 double_pitch_z(m,'technical upper long glassless pitched roof',-9.54,9.54,-3.65,3.65,6.76,8.44,.21,'slate-roof-cladding')
 for x in np.linspace(-9.15,9.15,20):
  for s in (-1,1):m.beam('weathered raised roof seam',(x,8.49,0),(x,6.82,s*3.61),.07,.075,'blue-green-patina')
 m.box('long technical crest ridge cap',(0,8.52,0),(19.25,.20,.27),'aged-ochre-painted-iron',.023)
 # Raised metal mineral ventilation monitors only, no valve/pump/hydraulic controls.
 for x,w in [(-4.8,3.2),(4.8,3.2)]:
  m.box('raised weatherproof static service monitor housing',(x,8.62,0),(w,.85,1.42),'dark-verdigris-iron',.05)
  for s in (-1,1):
   for j in range(5):m.box('monitor exterior broad opaque louvre panel',(x,8.26+j*.18,s*.73),(w-.17,.12,.17),'blue-green-patina',.015)
  m.box('technical static raised monitor roof cap',(x,9.10,0),(w+.22,.19,1.64),'weathered-zinc',.035)
 return m

if __name__=='__main__':
 import sys
 M=[staggered_transfer_frame,two_level_dispatch_crossing,institutional_gallery,theatre_approach_bank,technical_inspection_pavilion]
 names=['offset-transverse-undertrack-multi-span-floor-bearing-frame.glb','sheltered-upper-crossing-with-empty-underhung-carrier-track-frame.glb','recessed-institutional-upper-gallery-and-open-lower-bearing-bays.glb','asymmetrical-theatre-arrival-terrace-and-service-stage-portal-bank.glb','long-crest-technical-inspection-pavilion-and-barred-service-shell.glb']
 ids=[0,1,4] if len(sys.argv)==1 else [int(sys.argv[1])];rows=[export(M[i]())for i in ids];p=pathlib.Path(__file__).with_name('authoring-receipt.json')
 if len(ids)==5:final=rows
 else:
  prev=json.loads(p.read_text())if p.exists()else[];lookup={r['file']:r for r in prev+rows};final=[lookup[n]for n in names if n in lookup]
 p.write_text(json.dumps(final,indent=2));print(json.dumps([{k:v for k,v in r.items()if k!='roles'}for r in rows],indent=2))
