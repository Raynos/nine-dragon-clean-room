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
    for x,z in dict.fromkeys(tuple(map(float,q)) for q in path):m.box('route unique guardrail bend/newel',(x,y+height*.5,z),(.139,height,.139),mat,.019)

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

MAT.update({'heavy-green-weathered-box-steel':((.062,.21,.17),.70,.53,'patinated-panel'),'deep-blue-oxide-fascia':((.06,.15,.23),.65,.52,'patinated-panel'),'red-brown-structural-oxide':((.43,.115,.042),.72,.45,'metal'),'mineral-gray-compression-stone':((.36,.43,.40),.91,0,'concrete-formwork'),'warm-cream-structural-stone':((.62,.55,.41),.9,0,'stone-course'),'verdigris-structural-collar':((.12,.35,.25),.68,.42,'metal'),'real-dark-mineral-bearing-cap':((.20,.25,.25),.88,0,'stone-course')})

# New independently authored local architecture. No source asset, coordinate, dimension, or original runtime data.
MAT.update({
 'kiln-aged-terracotta':((.95,.63,.42),.92,0,'brick'),
 'soot-dark-brick':((.46,.34,.29),.92,0,'brick'),
 'chalky-sandstone-vault':((.62,.49,.32),.90,0,'stone-course'),
 'rough-dark-vault-stone':((.22,.23,.21),.95,0,'stone-course'),
 'chalk-mineral-cap':((.69,.59,.42),.87,0,'concrete-formwork'),
 'ochre-ceramic-relief':((.54,.29,.09),.71,.02,'ceramic'),
 'jade-oxide-sheet':((.11,.35,.285),.70,.39,'patinated-panel'),
 'red-oxide-bridge-sheet':((.49,.14,.07),.74,.48,'patinated-panel'),
 'dark-teal-bridge-member':((.08,.21,.225),.70,.56,'patinated-panel'),
 'old-painted-brass':((.47,.29,.10),.69,.49,'metal'),
 'pale-jade-ceramic':((.20,.42,.33),.64,.03,'ceramic'),
 'warm-stone-road-wear':((.38,.39,.32),.91,0,'concrete-formwork'),
 'coarse-mineral-ledge-bearing':((.49,.48,.36),.9,0,'stone-course'),
 'weathered-wooden-shutters':((.26,.125,.06),.88,0,'wood'),
})
# Independent large-scale vertical architecture modules, local metre-scale.
MAT.update({
 'bronze-copper-cladding':((.35,.20,.092),.67,.53,'patinated-panel'),
 'warm-russet-sheet-steel':((.44,.13,.074),.69,.51,'patinated-panel'),
 'dark-blackened-sheet':((.077,.12,.135),.73,.58,'patinated-panel'),
 'warm-oiled-wood':((.36,.19,.097),.86,0,'wood'),
 'weathered-wine-stain-wood':((.32,.095,.045),.86,0,'wood'),
 'faded-sage-canvas':((.22,.36,.29),.95,0,'canvas'),
 'weathered-garnet-canvas':((.39,.16,.12),.94,0,'canvas'),
 'dull-gold-canvas':((.57,.42,.22),.94,0,'canvas'),
 'storm-blue-canvas':((.16,.26,.33),.94,0,'canvas'),
 'black-green-structural-iron':((.105,.20,.175),.68,.55,'patinated-panel'),
 'green-oxide-steel-skin':((.10,.33,.29),.65,.47,'patinated-panel'),
 'warm-mineral-bearing-stone':((.62,.51,.34),.91,0,'stone-course'),
 'rough-worn-cliff-stone':((.37,.36,.29),.93,0,'stone-course'),
 'smoke-stained-mineral-cap':((.54,.47,.35),.92,0,'concrete-formwork'),
 'golden-ochre-panel':((.59,.34,.11),.72,.30,'ceramic'),
 'teal-ceramic-wet-shelf':((.09,.27,.225),.63,.05,'ceramic'),
 'copper-patinated-collar':((.14,.35,.26),.65,.46,'patinated-panel'),
})
MAT.update({'restaurant-deep-red-lacquer':((.39,.068,.032),.78,.04,'wood'),
 'restaurant-gold-aged-trim':((.64,.37,.11),.64,.43,'metal'),
 'restaurant-amber-paper-pane':((.73,.47,.21),.48,0,'mineral'),
 'restaurant-deep-brown-window-grid':((.14,.065,.032),.87,0,'wood'),
 'restaurant-aged-cream-column-stone':((.65,.53,.37),.93,0,'stone-course')})
# New independent architectural material roles. All maps local periodic source-free.
MAT.update({
 'cliff-ochre-worn-render':((.67,.45,.25),.89,0,'concrete-formwork'),
 'cliff-sage-worn-render':((.31,.44,.35),.90,0,'concrete-formwork'),
 'cliff-rose-worn-render':((.56,.31,.24),.90,0,'concrete-formwork'),
 'ivory-workshop-render':((.68,.62,.47),.89,0,'concrete-formwork'),
 'coal-dark-masonry':((.34,.31,.25),.94,0,'stone-course'),
 'oxidized-vermillion-frame':((.43,.105,.056),.75,.42,'patinated-panel'),
 'industrial-ink-blue-sheet':((.075,.19,.25),.69,.49,'patinated-panel'),
 'pale-copper-green-frame':((.13,.30,.25),.71,.48,'patinated-panel'),
 'deep-warm-wood-window':((.21,.11,.055),.87,0,'wood'),
 'weathered-yellow-ochre-bronze':((.45,.28,.08),.72,.43,'metal'),
 'warm-window-amber-pane':((.37,.26,.12),.48,.04,'glass'),
 'cool-window-teal-pane':((.095,.23,.25),.32,.14,'glass'),
 'dark-blue-shutter-pane':((.095,.125,.14),.48,.16,'glass'),
 'green-tile-front-spandrel':((.12,.29,.22),.62,.03,'ceramic'),
 'light-ceramic-fascia':((.66,.58,.44),.77,.02,'ceramic'),
 'old-industrial-red-brick':((.86,.59,.40),.92,0,'brick'),
 'heavy-weathered-pier-stone':((.56,.52,.40),.93,0,'stone-course'),
 'worn-floor-cast-mineral':((.48,.44,.36),.92,0,'concrete-formwork'),
 'roof-oxide-corrugated':((.21,.27,.24),.71,.46,'patinated-panel'),
})
def local_rotate_parts(m,start,X,Z,ang):
 c=math.cos(ang);s=math.sin(ang)
 for k in range(start,len(m.parts)):
  role,v,t,mat,vol=m.parts[k];v=v.copy();x=v[:,0].copy();z=v[:,2].copy();v[:,0]=X+c*x-s*z;v[:,2]=Z+s*x+c*z;m.parts[k]=(role,v,t,mat,vol)
def wall_with_window_bands(m,x0,x1,z,y,H,wall,frame,pane,rows,slots=2):
 # Opaque local thickness strips with actual window openings, pane recessed behind face. No single hidden full cube.
 start=y
 for k in range(rows):
  base=y+H*k/rows;step=H/rows;w=x1-x0
  m.box('upper opaque masonry broad sill band',((x0+x1)/2,base+.36,z),(w,.72,.44),wall,.036)
  m.box('upper opaque masonry broad head band',((x0+x1)/2,base+step-.30,z),(w,.60,.44),wall,.035)
  div=np.linspace(x0,x1,slots+1)
  for j in range(slots):
   a=div[j];b=div[j+1];q=(b-a)*.16;l=a+q;r=b-q;yy=base+.72;top=base+step-.60
   for xx,W in ((a+q*.5,q),(b-q*.5,q)):
    m.box('actual opaque upper masonry vertical jamb', (xx,(yy+top)/2,z),(W,top-yy,.44),wall,.024)
   m.box('recessed opaque glass appearance upper window pane', ((l+r)*.5,(yy+top)*.5,z-.075),(r-l,top-yy,.18),pane,.02)
   for xx in (l,r,(l+r)*.5):
    m.box('real separate raised painted window frame vertical mullion',(xx,(yy+top)*.5,z+.21),(.10,top-yy+.06,.17),frame,.015)
   for y2 in (yy,top):m.box('real upper window frame horizontal sill/lintel',((l+r)*.5,y2,z+.21),(r-l+.10,.11,.18),frame,.015)
   m.box('deep actual projecting ceramic rain sill',((l+r)*.5,yy-.06,z+.31),(r-l+.22,.17,.44),'light-ceramic-fascia',.026)
MAT.update({
 'weathered-jade-plaster':((.31,.42,.34),.91,0,'concrete-formwork'),
 'weathered-warm-blush-plaster':((.56,.37,.30),.91,0,'concrete-formwork'),
 'aged-ivory-tower-stone':((.69,.60,.45),.92,0,'stone-course'),
 'dark-limestone-tower-plinth':((.32,.34,.29),.93,0,'stone-course'),
 'ceramic-celadon-floor-band':((.15,.31,.24),.62,.03,'ceramic'),
 'weathered-copper-frame':((.34,.22,.10),.66,.48,'patinated-panel'),
 'dark-reflective-window-pane':((.068,.125,.145),.28,.22,'glass'),
 'cold-reflective-window-pane':((.11,.24,.27),.27,.18,'glass'),
 'warm-reflective-window-pane':((.32,.24,.15),.39,.08,'glass'),
 'worn-dark-wood-window-frame':((.19,.10,.052),.87,0,'wood'),
 'lobby-deep-jade-dressed-stone':((.082,.23,.17),.67,.06,'stone-course'),
 'lobby-aged-bronze-mullion':((.40,.26,.09),.62,.53,'patinated-panel'),
 'lobby-smoked-slate-glazing':((.09,.16,.20),.26,.23,'glass'),
 'clinic-ivory-mineral-wall':((.70,.63,.50),.88,0,'concrete-formwork'),
 'clinic-white-ceramic-spandrel':((.75,.72,.60),.62,.02,'ceramic'),
 'clinic-oxidized-teal-pipe':((.09,.30,.26),.70,.39,'patinated-panel'),
 'clinic-dark-service-panel':((.07,.16,.15),.70,.50,'patinated-panel'),
 'clinic-muted-brass-panel':((.49,.34,.12),.70,.45,'metal'),
 'tunnel-cold-weathered-rock':((.31,.35,.31),.95,0,'stone-course'),
 'tunnel-wet-mineral-basalt':((.20,.25,.22),.94,0,'concrete-formwork'),
 'tunnel-dressed-amber-stone':((.66,.46,.28),.93,0,'stone-course'),
 'tunnel-oxidized-dark-steel':((.083,.15,.16),.75,.54,'patinated-panel'),
 'drum-warm-aged-concrete':((.58,.44,.29),.94,0,'concrete-formwork'),
 'drum-cool-aged-concrete':((.29,.40,.34),.94,0,'concrete-formwork'),
 'drum-grey-olive-concrete':((.43,.38,.26),.94,0,'concrete-formwork'),
 'drum-damp-low-mineral':((.18,.24,.20),.95,0,'concrete-formwork'),
 'drum-heavy-rib-mineral':((.62,.55,.40),.92,0,'stone-course'),
 'drum-dark-old-iron':((.075,.12,.105),.72,.49,'patinated-panel')
})
MAT.update({
 'hospital-aged-ivory-tile':((.78,.74,.62),.70,.02,'ceramic'),
 'hospital-frosted-cream-tile':((.67,.72,.68),.68,.025,'ceramic'),
 'hospital-aged-jade-tile':((.075,.29,.18),.62,.04,'ceramic'),
 'hospital-recessed-window':((.115,.25,.25),.30,.17,'glass'),
 'hospital-dark-enamel':((.12,.205,.19),.70,.42,'patinated-panel'),
 'hospital-ivory-enamel':((.73,.72,.65),.58,.28,'metal'),
 'hospital-leak-stained-stone':((.38,.43,.37),.92,0,'concrete-formwork'),
 'tower-old-amber-stone':((.61,.44,.28),.91,0,'stone-course'),
 'tower-mineral-umber':((.33,.31,.25),.90,0,'concrete-formwork'),
 'tower-gold-patinated-plate':((.67,.41,.09),.58,.58,'patinated-panel'),
 'tower-deep-bronze-frame':((.23,.16,.085),.65,.54,'patinated-panel'),
 'tower-teal-mineral-panel':((.075,.30,.29),.74,.14,'patinated-panel'),
 'tower-olive-pane':((.18,.24,.19),.31,.22,'glass'),
 'roof-old-russet-tile':((.46,.15,.095),.86,0,'ceramic'),
 'roof-old-tobacco-tile':((.37,.18,.11),.86,0,'ceramic'),
 'roof-patched-red-tile':((.58,.22,.12),.83,0,'ceramic'),
 'roof-weathered-jade-tile':((.18,.31,.24),.82,0,'ceramic'),
 'roof-aged-honey-tile':((.63,.45,.21),.83,0,'ceramic'),
 'roof-weathered-blue-tile':((.17,.32,.37),.82,0,'ceramic'),
 'roof-worn-ocher-tile':((.45,.34,.19),.87,0,'ceramic'),
 'roof-deep-jade-tile':((.11,.225,.18),.87,0,'ceramic'),
 'roof-deep-blue-tile':((.10,.22,.27),.87,0,'ceramic'),
 'roof-oxblood-ridge':((.45,.085,.046),.82,0,'wood'),
 'roof-damp-roof-timber':((.24,.15,.093),.92,0,'wood'),
 'roof-worn-clay-wall':((.56,.41,.28),.93,0,'mineral'),
 'arch-ochre-dressed-stone':((.56,.42,.25),.94,0,'stone-course'),
 'arch-damp-charcoal-stone':((.24,.26,.21),.95,0,'stone-course'),
 'arch-warm-limewash':((.69,.55,.35),.91,0,'mineral'),
 'arch-russet-timber':((.31,.145,.07),.85,0,'wood'),
 'arch-jade-painted-wood':((.11,.26,.17),.86,0,'wood'),
 'yard-warm-lime-plaster':((.66,.47,.28),.91,0,'mineral'),
 'yard-worn-light-plaster':((.65,.59,.43),.92,0,'mineral'),
 'yard-aged-light-brick':((.83,.69,.54),.92,0,'brick'),
 'yard-oxidized-teal-window':((.12,.31,.28),.73,.35,'patinated-panel'),
 'yard-dark-shopwood':((.25,.12,.061),.88,0,'wood'),
 'yard-roof-russet-eternit':((.39,.16,.09),.78,.12,'metal'),
 'yard-roof-verdigris':((.16,.35,.29),.76,.30,'patinated-panel')
})
def rect_opening_wall(m,x0,x1,z,y0,y1,holes,mat,depth=.48,role='actual sectioned facade wall'):
 # Non-overlapping strip cells with genuine opening volumes; no hidden full wall.
 edges=sorted(set([x0,x1]+[q for h in holes for q in h[:2]]))
 for a,b in zip(edges[:-1],edges[1:]):
  if b-a<1e-5:continue
  ys=sorted([(h[2],h[3]) for h in holes if h[0]<(a+b)/2<h[1]])
  yy=y0
  for lo,hi in ys+[(y1,y1)]:
   if lo-yy>.008:m.box(role,((a+b)/2,(yy+lo)/2,z),(b-a,lo-yy,depth),mat,.006)
   yy=max(yy,hi)
def window_recess(m,l,r,b,t,z,pane,frame):
 # Real opaque-glazed recessed pane, physical trim. Not a pass-through aperture.
 m.box('actual recessed opaque reflective pane',((l+r)/2,(b+t)/2,z-.05),(r-l,t-b,.13),pane,.011)
 for x in (l,(l+r)/2,r):m.box('actual separate window vertical frame',(x,(b+t)/2,z+.23),(.11,t-b+.13,.20),frame,.013)
 for y in (b,t):m.box('actual separate window horizontal sill head trim',((l+r)/2,y,z+.24),(r-l+.11,.12,.19),frame,.013)
 m.box('actual projecting ceramic rain sill',((l+r)/2,b-.10,z+.36),(r-l+.28,.16,.49),'hospital-aged-ivory-tile',.025)
def three_storey_white_tile_skin():
 m=Model('three-storey-ivory-and-jade-clinic-street-skin-open-and-closed-bays')
 # Three different complete architectural frontage bays, physically separated door kinds.
 W=18.6;D=4.0;front=1.5;H=12.5
 m.box('deep continuous floor structure under street facade',(0,.24,-.06),(W,.48,D),'hospital-leak-stained-stone',.06)
 for i,x in enumerate((-6.2,0.,6.2)):
  low=(x-2.0,x-.45,.48,3.36)
  if i==1:low=(x-2.25,x+2.25,.48,4.56)
  windows=[(x-.05,x+2.14,1.40,3.48)] if i!=1 else []
  for Y in (5.28,8.83):
   windows.extend([(x-2.4,x-.25,Y,Y+2.22),(x+.25,x+2.4,Y,Y+2.22)])
  rect_opening_wall(m,x-3.08,x+3.08,front,.48,H,[low]+windows,'hospital-aged-ivory-tile' if i!=2 else 'hospital-frosted-cream-tile',depth=.56)
  # Deep green skirt positioned away from doorway and true original opening.
  for a,b in ((x-3.06,low[0]-.03),(low[1]+.03,x+3.06)):
   if b-a>.1:m.box('deep continuous jade-glazed tiled base skirt',((a+b)/2,1.04,front+.294),(b-a,1.10,.075),'hospital-aged-jade-tile',.017)
  if i==2:
   m.box('actual closed enamel door recessed inside physical lower doorway',((low[0]+low[1])/2,(low[2]+low[3])/2,front-.08),(low[1]-low[0],low[3]-low[2],.15),'hospital-dark-enamel',.018)
  for l,r,b,t in windows:window_recess(m,l,r,b,t,front,'hospital-recessed-window','hospital-dark-enamel')
  for Y in (4.77,8.32,12.18):
   m.box('wide raised ceramic continuous floor belt',(x,Y,front+.20),(6.11,.20,.65),'hospital-aged-ivory-tile',.025)
   m.box('deep jade-black line under pale clinic floor belt',(x,Y-.14,front+.267),(6.06,.12,.16),'hospital-aged-jade-tile',.018)
  for Y in (4.85,8.4,12.30):m.box('actual deep rearward floor plate supports behind skin',(x,Y-.085,-.10),(6.13,.34,4.01),'hospital-leak-stained-stone',.035)
  for X in (x-2.7,x+2.7):
   m.box('actual modest end wall support deep into room module',(X,6.45,-.04),(.38,11.98,3.21),'hospital-leak-stained-stone',.04)
  # fixed external air conduit, decorative, never intersects doorway clearance.
  ax=x+2.85
  annular(m,'actual fixed air sleeve wall side hollow conduit',(ax,1.66,front+.57),(ax,12.08,front+.57),.065,.11,'hospital-dark-enamel',16)
  for Y in (3.96,7.75,11.47):m.beam('wall-attached static line bracket',(ax,Y,front+.20),(ax,Y,front+.57),.17,.17,'hospital-dark-enamel')
 for X in (-9.23,-3.10,3.10,9.23):
  m.box('single continuous deep ceramic pilaster between tiled front bays',(X,6.52,front-.082),(.26,11.92,.84),'hospital-frosted-cream-tile',.029)
 m.box('upper continuous weathered tile coping',(0,H+.13,.04),(W+.23,.34,D+.10),'hospital-frosted-cream-tile',.05)
 return m

def fourth_stepped_gold_occupied_facade():
 m=Model('four-tier-stepped-amber-occupied-tower-facade-cassette-with-gold-cross-spandrel')
 # Occupied modular cassette, not freestanding bracing nor a new tower. Four setbacks.
 W=17.8
 for j in range(4):
  y=j*4.82;w=W-j*1.50;z=2.18-j*.54;dep=3.8
  m.box('actual deep occupied floor plate',(0,y+.22,z-1.40),(w,.44,dep),'tower-old-amber-stone',.065)
  # Broad center opaque stone and teal infill, true side windows/open interior, motif flush front.
  holes=[(-w*.44,-w*.24,y+.96,y+3.88),(w*.24,w*.44,y+.96,y+3.88)]
  rect_opening_wall(m,-w/2,w/2,z,y+.44,y+4.38,holes,'tower-old-amber-stone',.72)
  for l,r,b,t in holes:window_recess(m,l,r,b,t,z,'tower-olive-pane','tower-deep-bronze-frame')
  m.box('actual deep opaque recessed dark-green central spandrel facing',(0,y+2.49,z+.39),(w*.35,3.49,.19),'tower-teal-mineral-panel',.045)
  # Chamfered closed cross in one face panel, plus horizontal gold structural belt on setback.
  arm=.62;span=3.06
  cross=[(-arm/2,-span/2),(arm/2,-span/2),(arm/2,-arm/2),(span/2,-arm/2),(span/2,arm/2),(arm/2,arm/2),(arm/2,span/2),(-arm/2,span/2),(-arm/2,arm/2),(-span/2,arm/2),(-span/2,-arm/2),(-arm/2,-arm/2)]
  p=[(x,y+2.49+yy) for x,yy in cross]
  m.concave_prism('independently authored single solid gold cross in inset spandrel',p,z+.475,z+.635,'tower-gold-patinated-plate')
  R,V,T,M,v=m.parts.pop();m.parts.append((R,V[:,[0,2,1]],[(a,c,b)for a,b,c in T],M,v))
  for side in (-1,1):
   x=side*(w/2-.44)
   m.box('deep tower return wall at outer end of real occupied cassette',(x,y+2.45,z-1.42),(.84,4.07,3.86),'tower-mineral-umber',.055)
   m.box('actual raised corner bronze-clad pilaster',(x,y+2.41,z+.42),(.54,3.78,.34),'tower-deep-bronze-frame',.032)
   m.box('corner gold inlaid plate at original distinct visual upper tier',(x,y+3.98,z+.48),(.66,.29,.31),'tower-gold-patinated-plate',.024)
  m.box('deep substantial above room actual roof and upper floor support',(0,y+4.59,z-1.35),(w+.12,.46,dep+.11),'tower-mineral-umber',.06)
  m.box('broad warm gold-faced projecting setback cornice',(0,y+4.51,z+.48),(w+.19,.26,.77),'tower-gold-patinated-plate',.038)
  m.box('deep bronze lower setback cornice shadow',(0,y+.55,z+.39),(w+.08,.17,.52),'tower-deep-bronze-frame',.027)
 return m

def seven_linked_tiled_roof_banks():
 m=Model('seven-stepped-tiled-roof-banks-with-structural-eaves-and-red-ridges')
 # Seven independently supported roof panels stepping in height. Local ornamental tile shell and structural bays.
 rng=np.random.default_rng(640)
 for i in range(7):
  X=(i-3)*3.78;Y=(i//2)*.40;Z=.42*np.sin(i*.95);w=3.78;dep=7.25
  palette=[('roof-old-russet-tile','roof-old-tobacco-tile','roof-patched-red-tile'),('roof-weathered-blue-tile','roof-deep-blue-tile','roof-weathered-blue-tile'),('roof-aged-honey-tile','roof-worn-ocher-tile','roof-aged-honey-tile'),('roof-weathered-jade-tile','roof-deep-jade-tile','roof-weathered-jade-tile'),('roof-old-russet-tile','roof-old-tobacco-tile','roof-patched-red-tile'),('roof-aged-honey-tile','roof-worn-ocher-tile','roof-aged-honey-tile'),('roof-weathered-blue-tile','roof-deep-blue-tile','roof-weathered-blue-tile')][i]
  # Support facade and floor tie beam where adjoining roof banks meet.
  for zz in (-dep/2+.24,dep/2-.24):
   m.box('actual loadbearing lower tiled roof bank wall head',(X,Y+.72,Z+zz),(w-.025,1.42,.36),'roof-worn-clay-wall',.032)
   m.box('actual eaves support structural timber plate',(X,Y+1.46,Z+zz),(w-.125,.34,.47),'roof-damp-roof-timber',.029)
  # Ridge along X, broad roof rises along Z, two separate closed pitched sheets.
  for side in (-1,1):
   for sign in (0,):pass
   E=Y+1.47;R=Y+3.28
   z0=Z if side>0 else Z-dep/2-.22;z1=Z+dep/2+.22 if side>0 else Z
   y0=R if side>0 else E;y1=E if side>0 else R
   V=[[x,y,z]for x in (X-w/2+.007,X+w/2-.007)for y,z in ((y0,z0),(y1,z1),(y1-.22,z1),(y0-.22,z0))]
   m.solid('actual solid continuous pitched tile backing shell',V,[[0,1,2,3],[4,5,6,7],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]],palette[1])
   # individually closed convex weathered tile ribs down roof slopes; deliberate coarse regular rhythm.
   for k in range(9):
    x=X-w/2+.22+k*(w-.44)/8;rad=.155
    a=(x,y0+.065,z0);b=(x,y1+.065,z1)
    mat=palette[int(rng.choice(3,p=[.76,.17,.07]))]
    # Real overlapping individual fired-clay tiles in rows, not one continuous corrugated tube.
    a=np.array(a);b=np.array(b)
    for j in range(6):
     U=j/6-.012 if j else 0.;V=min(1.,(j+1)/6+.018)
     rr=.150+.009*((j+k)%3-1)
     material=mat if j%3 else palette[0]
     cylinder(m,'actual separate slightly overlapping rounded closed fired-clay roof tile',a+(b-a)*U,b*V+a*(1-V),rr,rr*.93,material,10)
   m.box('actual structural eave rain board at lower edge',(X,E-.16,Z+side*(dep/2+.19)),(w-.05,.34,.27),'roof-oxblood-ridge',.032)
  # One connected true mitered gable-end timber fascia, with no duplicate coplanar ridge join.
  for x in (X-w/2+.13,X+w/2-.13):
   Q=[(Z-dep/2-.27,Y+1.43),(Z,Y+3.24),(Z+dep/2+.27,Y+1.43),(Z+dep/2+.27,Y+1.19),(Z,Y+3.00),(Z-dep/2-.27,Y+1.19)]
   m.concave_prism('actual single mitered gable-end weathered timber fascia',Q,x-.095,x+.095,'roof-damp-roof-timber')
   r,V,T,M,v=m.parts.pop();m.parts.append((r,V[:,[1,2,0]],T,M,v))
  cylinder(m,'actual raised rounded clay ridge finishing roll',(X-w/2-.04,Y+3.39,Z),(X+w/2+.04,Y+3.39,Z),.22,.22,palette[0],16)
  for zz in (-.14,.14):m.box('actual weathered oxblood-painted horizontal ridge board',(X,Y+3.43,Z+zz),(w+.065,.17,.12),'roof-oxblood-ridge',.023)
  # bearing and rafter braces below slopes at both ends and centre, actual structural lower supports.
  for x in (X-w/2+.18,X,X+w/2-.18):
   for side in (-1,1):m.beam('actual heavy roof bearing rafter member under tile plane',(x,Y+1.48,Z+side*(dep/2-.18)),(x,Y+3.08,Z),.19,.22,'roof-damp-roof-timber')
   m.beam('actual triangular roof lower tie member',(x,Y+1.31,Z-dep/2+.04),(x,Y+1.31,Z+dep/2-.04),.19,.23,'roof-damp-roof-timber')
 return m
def deep_two_bay_candlemakers_arch():
 m=Model('deep-twin-masonry-arch-workshop-arcade-four-recessed-rooms')
 # Two arch vestibules at front, true covered route and four rear occupied apertures.
 W=17.3;D=6.9;front=3.0
 m.box('long actual old stone arcade continuous foundation floor',(0,.25,-.35),(W,.5,D+.65),'arch-damp-charcoal-stone',.05)
 for x in (-7.78,0,7.78):
  m.box('deep massive old masonry arcade front pier',(x,2.78,front),(1.46,4.55,1.14),'arch-ochre-dressed-stone',.065)
  m.box('broader lower damp stone plinth at arcade pier feet',(x,.84,front),(1.70,.66,1.40),'arch-damp-charcoal-stone',.055)
  m.box('actual dressed heavy stone arch spring impost',(x,4.91,front),(1.75,.48,1.38),'arch-ochre-dressed-stone',.055)
 # true arch openings using closed wedge-voussoirs, not filled rectangle.
 def extrude(p,z0,z1,role,mat):
  m.concave_prism(role,p,z0,z1,mat);r,V,T,M,v=m.parts.pop();m.parts.append((r,V[:,[0,2,1]],[(a,c,b)for a,b,c in T],M,v))
 for x in (-3.89,3.89):
  radius=3.12;outer=3.77;spring=4.88;rise=2.43
  for j in range(18):
   a=j*math.pi/18;b=(j+1)*math.pi/18
   p=[(x+radius*math.cos(a),spring+rise*math.sin(a)),(x+radius*math.cos(b),spring+rise*math.sin(b)),(x+outer*math.cos(b),spring+(rise+.63)*math.sin(b)),(x+outer*math.cos(a),spring+(rise+.63)*math.sin(a))]
   extrude(p,front-.64,front+.74,'actual individually closed large masonry arch voussoir', 'arch-ochre-dressed-stone' if j%4 else 'arch-warm-limewash')
  # solid split upper spandrel infill over actual arch top. Broad masonry follows arch outer.
  angles=np.linspace(0,math.pi,25)
  p=[(x+outer*math.cos(a),spring+(rise+.63)*math.sin(a))for a in angles]+[(x-outer,8.52),(x+outer,8.52)]
  extrude(p,front-.49,front+.55,'actual contiguous aged front arch spandrel above true opening','arch-ochre-dressed-stone')
 m.box('full deep long structural masonry arcade roof slab',(0,8.62,-.24),(W+.16,.58,D+.13),'arch-damp-charcoal-stone',.07)
 for x in (-8.23,8.23):m.box('actual continuous end retaining masonry wall arcade depth',(x,4.405,-.22),(.72,7.75,6.65),'arch-ochre-dressed-stone',.04)
 # four rear recessed workshop portals, permanent physical open slots. Front-rear local clear route.
 rear=-3.52;doors=[(l,l+1.38,.50,3.23) for l in (-6.95,-3.28,.61,4.45)]
 rect_opening_wall(m,-8.0,8.0,rear,.50,8.34,doors,'arch-warm-limewash',.52)
 for k,(a,b,y,Y) in enumerate(doors):
  for x in (a,b):m.box('actual separate timber workshop-rear jamb',(x,(y+Y)/2,rear+.27),(.13,Y-y+.12,.29),'arch-russet-timber',.018)
  m.box('actual timber header over rear workshop opening',((a+b)/2,Y,rear+.29),(b-a+.17,.18,.35),'arch-jade-painted-wood',.027)
 for k,x in enumerate((-6.0,-2.1,1.9,5.8)):
  m.box('deep actual rear workshop upper timber transom module',(x,5.26,rear+.24),(2.61,1.73,.13),'dark-reflective-window-pane' if k%2 else 'arch-jade-painted-wood',.019)
  for dx in (-.90,0,.90):m.box('fixed thin upper workshop glazing timber mullion',(x+dx,5.26,rear+.35),(.1,1.73,.15),'arch-russet-timber',.01)
 # deep wall cornice and coping adds long distance rhythm, no furnishings.
 for yy,w in ((8.11,.36),(9.04,.30)):
  m.box('continuous massive limestone arcade cornice',(0,yy,front+.30),(W+.25,w,.86),'arch-ochre-dressed-stone',.055)
 m.box('long upper warm roof edge mineral coping',(0,9.29,front+.30),(W+.27,.17,1.02),'arch-damp-charcoal-stone',.025)
 return m

def lantern_yard_angular_occupied_front():
 m=Model('angular-two-wing-occupied-maker-shop-front-corner-and-covered-production-room')
 # Two differently angled occupied architectural wings around an open courtyard, no dye machinery or hanging props.
 for i,(X,Z,ang,L,H) in enumerate(((-5.12,-.85,-.35,10.1,11.2),(6.43,-2.44,.41,9.2,9.35))):
  start=len(m.parts);z=1.8;dep=5.3
  m.box('deep local occupied shop foundations',(0,.24,-.35),(L,.48,dep),'arch-damp-charcoal-stone',.047)
  # Real open two-bay shop entrances across the lower front, upper occupied apertures with separate opaque glazing.
  low=[(-L*.40,-L*.08,.48,3.15),(L*.09,L*.41,.48,3.15)]
  windows=[]
  for Y in ([4.5,7.65] if i==0 else [4.30,6.70]):
   for x in (-L*.33,0,L*.33):windows.append((x-L*.086,x+L*.086,Y,Y+1.58))
  wall='yard-warm-lime-plaster' if i==0 else 'yard-worn-light-plaster'
  rect_opening_wall(m,-L/2,L/2,z,.48,H,low+windows,wall,.54)
  for a,b,lo,hi in low:
   for x in (a,b):m.box('actual weathered wood shop door structural jamb',(x,(lo+hi)/2,z+.28),(.15,hi-lo+.11,.27),'yard-dark-shopwood',.02)
   m.box('actual open shop timber lintel and canopy bearer',((a+b)/2,hi,z+.29),(b-a+.17,.22,.34),'yard-dark-shopwood',.025)
   m.box('actual deep shop production shelter roof above approach',((a+b)/2,hi+.31,z+.85),(b-a+.47,.23,1.85),'yard-roof-verdigris' if i else 'yard-roof-russet-eternit',.045)
   for x in (a+.05,b-.05):m.beam('actual diagonal fixed canopy support bracket',(x,hi-.40,z+.29),(x,hi+.20,z+1.62),.15,.16,'yard-dark-shopwood')
  for l,r,b,t in windows:window_recess(m,l,r,b,t,z,'dark-reflective-window-pane','yard-oxidized-teal-window')
  for x in (-L/2+.21,L/2-.21):
   m.box('actual deep building side wall enclosing occupied room wing',(x,H/2+.24,-.48),(.42,H-.60,4.15),'yard-aged-light-brick',.04)
  for Y in (3.54,6.95 if i==0 else 6.12,H-.22):
   m.box('deep actual existing room floor support slab with dark rim',(0,Y-.12,-.37),(L+.06,.34,dep),'arch-ochre-dressed-stone',.04)
   m.box('wide projecting weathered ochre occupied facade floor belt',(0,Y,z+.23),(L+.1,.20,.68),'arch-ochre-dressed-stone',.032)
  # Composed stepped roofline and separate high gabled roof structure, not standalone skyline.
  double_pitch_z(m,'actual independent vernacular gabled shelter roof',-L/2-.16,L/2+.16,-2.91,2.01,H+.03,H+2.05,.22,'yard-roof-russet-eternit' if i else 'yard-roof-verdigris')
  cylinder(m,'actual structural continuous high roof ridge beam',(-L/2-.22,H+2.13,-.45),(L/2+.22,H+2.13,-.45),.17,.17,'yard-dark-shopwood',12)
  for zz in (-2.85,2.00):m.box('actual bold painted timber side eaves edge',(0,H-.02,zz),(L+.40,.26,.24),'yard-dark-shopwood',.025)
  local_rotate_parts(m,start,X,Z,ang)
 # Both room side walls joined by an actual independent high open corner roof bridge.
 A=np.array([-5.12+4.98*math.cos(-.35)+.4*math.sin(-.35),3.88,-.85+4.98*math.sin(-.35)-.4*math.cos(-.35)])
 B=np.array([6.43-4.48*math.cos(.41)+.4*math.sin(.41),3.88,-2.44-4.48*math.sin(.41)-.4*math.cos(.41)])
 for dz in (-.39,.39):
  m.beam('actual fixed high shared corner bay timber supporting roof',(A[0],A[1],A[2]+dz),(B[0],B[1],B[2]+dz),.20,.30,'yard-dark-shopwood')
 m.segment('actual covered open connecting corner canopy upper roof structural panel',(A[0],A[2]),(B[0],B[2]),4.10,.20,1.10,'yard-roof-verdigris',.035)
 return m

if __name__=='__main__':
 import sys
 M=[three_storey_white_tile_skin,fourth_stepped_gold_occupied_facade,seven_linked_tiled_roof_banks,deep_two_bay_candlemakers_arch,lantern_yard_angular_occupied_front]
 ids=list(range(5))if len(sys.argv)==1 else [int(sys.argv[1])]
 rows=[export(M[i]())for i in ids];p=pathlib.Path(__file__).with_name('authoring-receipt.json')
 if len(ids)==5:final=rows
 else:
  prev=json.loads(p.read_text())if p.exists()else[]
  lookup={r['file']:r for r in prev+rows};names=['three-storey-ivory-and-jade-clinic-street-skin-open-and-closed-bays.glb','four-tier-stepped-amber-occupied-tower-facade-cassette-with-gold-cross-spandrel.glb','seven-stepped-tiled-roof-banks-with-structural-eaves-and-red-ridges.glb','deep-twin-masonry-arch-workshop-arcade-four-recessed-rooms.glb','angular-two-wing-occupied-maker-shop-front-corner-and-covered-production-room.glb'];final=[lookup[n] for n in names if n in lookup]
 p.write_text(json.dumps(final,indent=2));print(json.dumps([{k:r[k] for k in ('file','triangles','bytes','sha256')} for r in final],indent=2))
