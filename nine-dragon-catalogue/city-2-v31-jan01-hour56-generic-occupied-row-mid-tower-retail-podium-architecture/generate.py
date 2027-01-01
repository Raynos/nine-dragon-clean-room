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
MAT.update({
 'gallery-pale-dressed-stone':((.76,.65,.47),.88,0,'stone-course'),'gallery-deep-green-stone':((.08,.22,.18),.66,.03,'stone-course'),'gallery-aged-bronze-frame':((.43,.29,.105),.57,.57,'patinated-panel'),'gallery-warm-glass':((.25,.24,.17),.34,.15,'glass'),'gallery-cold-glass':((.085,.19,.23),.29,.22,'glass'),'gallery-olive-glass':((.14,.23,.19),.31,.18,'glass'),'gallery-cream-tile':((.69,.60,.44),.67,0,'ceramic'),
 'tier-warm-arch-stone':((.64,.46,.28),.90,0,'stone-course'),'tier-cool-arch-stone':((.39,.45,.42),.94,0,'stone-course'),'tier-old-cast-wall':((.46,.40,.31),.94,0,'concrete-formwork'),'tier-deep-moist-base':((.24,.29,.26),.94,0,'concrete-formwork'),'tier-russet-brick':((.87,.72,.53),.94,0,'brick'),'tier-carved-bronze-band':((.32,.23,.105),.73,.41,'patinated-panel'),'tier-weathered-jade-belt':((.10,.32,.27),.75,.28,'patinated-panel'),
 'round-pale-plaster':((.68,.56,.39),.91,0,'mineral'),'round-aged-faded-green':((.37,.45,.33),.92,0,'mineral'),'round-faded-rose':((.59,.37,.27),.91,0,'concrete-formwork'),'round-ochre-masonry':((.56,.38,.23),.94,0,'stone-course'),'round-stained-base':((.25,.29,.25),.95,0,'stone-course'),'round-teal-window':((.09,.27,.24),.69,.31,'patinated-panel'),'round-deep-umber-shutter':((.24,.117,.059),.90,0,'wood'),'round-old-red-hood':((.40,.12,.055),.82,.09,'metal'),'round-fixed-green-hood':((.14,.29,.21),.77,.28,'patinated-panel'),
 'deck-cool-cast-concrete':((.32,.43,.40),.93,0,'concrete-formwork'),'deck-warm-cast-concrete':((.57,.40,.28),.93,0,'concrete-formwork'),'deck-damp-footing':((.24,.31,.28),.95,0,'concrete-formwork'),'deck-aged-oxide-cap':((.40,.17,.075),.75,.40,'patinated-panel'),'deck-black-bearing-steel':((.09,.15,.14),.74,.57,'patinated-panel'),'deck-formwork-amber-infill':((.60,.49,.32),.91,0,'concrete-formwork'),
 'deck-top-worn-cast':((.47,.43,.35),.94,0,'concrete-formwork'),
 'deck-top-patched-stone':((.49,.44,.34),.94,0,'concrete-formwork'),
 'deck-top-darker-damp':((.37,.40,.35),.95,0,'concrete-formwork'),
 'deck-top-dusty-ochre':((.52,.45,.32),.94,0,'concrete-formwork'),
 'back-damp-rock-footing':((.25,.30,.28),.96,0,'stone-course'),'back-green-faded-plaster':((.35,.47,.35),.92,0,'concrete-formwork'),'back-warm-faded-plaster':((.62,.44,.31),.91,0,'mineral'),'back-pale-weathered-plaster':((.66,.58,.43),.92,0,'concrete-formwork'),'back-old-timber':((.25,.13,.078),.87,0,'wood'),'back-aged-zinc-roof':((.32,.38,.35),.77,.46,'patinated-panel'),'back-russet-cladding':((.37,.14,.07),.79,.31,'metal'),'back-blue-iron-frame':((.065,.20,.25),.70,.51,'patinated-panel'),'back-faded-jade-ceramic':((.17,.32,.21),.70,0,'ceramic')
})
MAT.update({
 'tower-damp-old-firebrick':((.88,.68,.48),.94,0,'brick'),'tower-weathered-mineral-footing':((.29,.33,.29),.95,0,'stone-course'),'tower-old-russet-tank-metal':((.38,.15,.08),.75,.46,'patinated-panel'),'tower-old-green-tank-metal':((.075,.26,.24),.77,.43,'patinated-panel'),'tower-dull-tank-lid':((.27,.29,.23),.78,.50,'patinated-panel'),'tower-dull-iron-seam':((.10,.14,.13),.72,.52,'metal'),
 'south-terrace-worn-cream':((.66,.52,.35),.93,0,'mineral'),'south-terrace-faded-coral':((.58,.32,.24),.92,0,'mineral'),'south-terrace-aged-olive':((.37,.44,.32),.92,0,'concrete-formwork'),'south-terrace-old-brown-brick':((.84,.68,.50),.94,0,'brick'),'south-terrace-damp-stone':((.32,.36,.31),.95,0,'stone-course'),'south-terrace-red-painted-timber':((.40,.13,.06),.83,0,'wood'),'south-terrace-jade-wood':((.11,.27,.20),.84,0,'wood'),'south-terrace-aged-tin-roof':((.30,.35,.32),.76,.43,'patinated-panel'),
 'rear-gate-dark-aged-mineral':((.26,.29,.27),.95,0,'concrete-formwork'),'rear-gate-warm-cream-stone':((.58,.47,.31),.92,0,'stone-course'),'rear-gate-oxide-russet':((.46,.16,.074),.81,0,'wood'),'rear-gate-ochre-plaster':((.58,.45,.29),.92,0,'mineral'),'rear-gate-aged-teal':((.09,.28,.22),.76,.42,'patinated-panel'),
 'rear-gate-green-stained-stone':((.30,.39,.33),.94,0,'stone-course'),'rear-gate-warm-damp-stone':((.43,.34,.25),.94,0,'stone-course'),
 'roof-worn-tar-dark':((.18,.21,.20),.94,0,'concrete-formwork'),'roof-faded-bituminous-patch':((.25,.28,.25),.93,0,'concrete-formwork'),'roof-damp-coping':((.44,.42,.34),.94,0,'stone-course'),'roof-cream-weather-hut':((.67,.55,.36),.92,0,'mineral'),'roof-worn-copper-tin':((.36,.22,.13),.76,.46,'patinated-panel'),'roof-static-dark-green-frame':((.09,.21,.15),.78,.30,'patinated-panel'),
 'hall-worn-dark-wood':((.28,.13,.058),.90,0,'wood'),'hall-worn-red-wood':((.45,.115,.055),.83,0,'wood'),'hall-weathered-ochre-wood':((.53,.34,.17),.87,0,'wood'),'hall-dark-iron-edge':((.082,.14,.13),.74,.56,'patinated-panel'),'hall-polished-bronze-hinge-relief':((.39,.23,.083),.72,.50,'patinated-panel'),'hall-damp-foundation':((.27,.30,.26),.94,0,'stone-course')
})
MAT.update({
 'industrial-old-brick':((.94,.68,.45),.95,0,'brick'),'industrial-weathered-jade-iron':((.08,.27,.22),.76,.47,'patinated-panel'),'industrial-deep-oxide-iron':((.34,.12,.06),.78,.44,'patinated-panel'),'industrial-damp-stone':((.30,.34,.30),.95,0,'stone-course'),'industrial-warm-glazed-panel':((.32,.23,.14),.34,.18,'glass'),'industrial-dark-glazed-panel':((.075,.17,.19),.28,.19,'glass'),'industrial-ochre-concrete':((.59,.42,.25),.94,0,'concrete-formwork'),
 'forge-soot-brick':((.66,.50,.36),.95,0,'brick'),'forge-russet-mineral':((.58,.35,.22),.94,0,'stone-course'),'forge-dark-basal-stone':((.23,.27,.24),.96,0,'stone-course'),'forge-aged-oxidized-panel':((.33,.15,.075),.78,.46,'patinated-panel'),'forge-warm-metal-fascia':((.57,.34,.15),.76,.36,'patinated-panel'),
 'rock-cut-wet-mineral':((.32,.39,.35),.95,0,'stone-course'),'rock-cut-dressed-amber':((.61,.44,.27),.94,0,'stone-course'),'rock-cut-dark-footing':((.21,.28,.25),.96,0,'concrete-formwork'),'rock-cut-old-iron':((.10,.18,.16),.78,.55,'patinated-panel'),
 'barrack-sooted-plaster':((.46,.47,.38),.94,0,'mineral'),'barrack-warm-dressed-stone':((.62,.52,.35),.93,0,'stone-course'),'barrack-dark-damp-stone':((.25,.31,.28),.96,0,'stone-course'),'barrack-jade-painted-base':((.15,.32,.26),.79,0,'ceramic'),'barrack-aged-timber-beam':((.24,.135,.073),.91,0,'wood'),'barrack-aged-red-iron':((.37,.14,.075),.77,.46,'patinated-panel'),
 'village-heavy-wet-timber':((.27,.14,.076),.92,0,'wood'),'village-aged-red-timber':((.45,.12,.056),.86,0,'wood'),'village-sun-weathered-planks':((.49,.32,.17),.91,0,'wood'),'village-aged-dark-brace':((.15,.19,.14),.76,.47,'patinated-panel'),'village-tin-roof-oxide':((.35,.19,.10),.79,.30,'patinated-panel')
})
MAT.update({
 'furnace-soot-brick':((1.,1.,1.),.94,0,'brick'),'furnace-deep-basalt':((.27,.31,.29),.95,0,'stone-course'),'furnace-burnished-iron':((.10,.20,.18),.72,.56,'metal'),'furnace-aged-russet-metal':((.45,.17,.08),.77,.48,'patinated-panel'),'furnace-ochre-firebrick':((.59,.40,.21),.92,0,'stone-course'),
 'rear-pale-mineral':((.70,.62,.46),.92,0,'stone-course'),'rear-muted-sage':((.28,.41,.34),.93,0,'concrete-formwork'),'rear-historic-warm-render':((.64,.47,.30),.91,0,'concrete-formwork'),'rear-slate-spandrel':((.18,.27,.28),.91,0,'concrete-formwork'),'rear-dark-glazing':((.055,.125,.14),.41,.08,'glass'),'rear-amber-glazing':((.37,.26,.145),.43,.08,'glass'),'rear-faded-shutter':((.35,.28,.17),.86,0,'wood'),'rear-weathered-bronze':((.43,.29,.14),.69,.49,'patinated-panel'),
 'opera-aged-stone':((.65,.59,.43),.91,0,'stone-course'),'opera-muted-cream':((.72,.62,.43),.91,0,'concrete-formwork'),'opera-muted-jade':((.18,.37,.30),.91,0,'concrete-formwork'),'opera-deep-red-wood':((.45,.102,.058),.86,0,'wood'),'opera-warm-gold':((.67,.45,.20),.70,.42,'metal'),'opera-slate-panel':((.19,.29,.28),.78,.22,'patinated-panel'),
 'sail-deep-red-cloth':((.60,.17,.09),.92,0,'canvas'),'sail-ochre-cloth':((.69,.51,.25),.92,0,'canvas'),'sail-weathered-jade-cloth':((.22,.41,.34),.92,0,'canvas'),'sail-dark-frame':((.08,.18,.16),.74,.48,'metal'),'sail-mineral-pier':((.42,.42,.35),.95,0,'stone-course'),'sail-aged-rust-collar':((.43,.17,.08),.75,.45,'patinated-panel'),
 'workshop-soot-brick':((1,1,1),.94,0,'brick'),'workshop-dark-stone':((.27,.34,.31),.95,0,'concrete-formwork'),'workshop-upper-sandstone':((.68,.53,.35),.92,0,'stone-course'),'workshop-upper-teal':((.24,.40,.34),.90,0,'concrete-formwork'),'workshop-upper-oxide':((.58,.34,.20),.92,0,'concrete-formwork'),'workshop-red-iron':((.38,.11,.066),.77,.43,'patinated-panel'),'workshop-jade-iron':((.10,.27,.22),.73,.49,'metal'),'workshop-rust-roof':((.43,.20,.105),.8,.21,'patinated-panel')})
MAT.update({
 'gate-old-jade-board':((.18,.39,.30),.84,0,'wood'),'gate-dark-green-iron':((.08,.22,.17),.74,.42,'patinated-panel'),'gate-warm-wood-edging':((.48,.22,.095),.84,0,'wood'),'gate-dark-mineral-base':((.28,.34,.32),.94,0,'stone-course'),'gate-pale-plaster':((.70,.60,.42),.91,0,'concrete-formwork'),'gate-russet-roof':((.41,.16,.065),.79,.22,'patinated-panel'),'gate-opaque-dark-window':((.065,.16,.18),.31,.12,'glass'),
 'ring-bay-cream':((.70,.59,.42),.93,0,'mineral'),'ring-bay-jade':((.29,.44,.35),.91,0,'concrete-formwork'),'ring-bay-rose':((.56,.35,.27),.92,0,'mineral'),'ring-ceramic-turquoise':((.10,.37,.32),.67,.02,'ceramic'),'ring-ceramic-bone':((.76,.65,.46),.65,0,'ceramic'),'ring-dressed-stone':((.40,.41,.34),.95,0,'stone-course'),'ring-roof-old-red':((.39,.14,.071),.77,.25,'patinated-panel'),'ring-roof-old-zinc':((.23,.36,.33),.75,.40,'patinated-panel'),'ring-wood-deep':((.27,.14,.066),.87,0,'wood'),'ring-shaded-pane':((.068,.17,.18),.33,.12,'glass'),
 'station-cool-mineral':((.43,.50,.45),.93,0,'concrete-formwork'),'station-warm-mineral':((.61,.47,.31),.91,0,'stone-course'),'station-dark-foot':((.27,.32,.30),.95,0,'stone-course'),'station-red-iron':((.43,.15,.070),.76,.47,'patinated-panel'),'station-deep-jade-iron':((.09,.25,.20),.76,.48,'patinated-panel'),'station-worn-deck':((.47,.45,.37),.94,0,'concrete-formwork'),
 'stack-lower-jade':((.23,.43,.34),.93,0,'concrete-formwork'),'stack-middle-cream':((.64,.52,.35),.92,0,'mineral'),'stack-upper-russet':((.53,.32,.21),.92,0,'concrete-formwork'),'stack-deep-foundation':((.26,.31,.30),.95,0,'stone-course'),'stack-deep-frame':((.086,.19,.17),.75,.42,'patinated-panel'),'stack-red-frame':((.43,.15,.071),.76,.46,'patinated-panel'),'stack-opaque-pane':((.062,.16,.18),.34,.17,'glass'),'stack-warm-pane':((.28,.24,.14),.36,.15,'glass'),'stack-slate-deck':((.34,.37,.32),.94,0,'concrete-formwork'),'stack-static-louver':((.15,.22,.19),.82,.36,'metal'),'stack-cream-steel':((.53,.50,.34),.77,.31,'patinated-panel'),
 'shaft-oxidized-red':((.46,.15,.057),.76,.48,'patinated-panel'),'shaft-dark-jade':((.085,.25,.20),.74,.49,'patinated-panel'),'shaft-bronze-collar':((.42,.28,.105),.72,.49,'patinated-panel'),'shaft-mineral-plinth':((.45,.44,.35),.94,0,'stone-course'),'shaft-worn-boards':((.43,.25,.12),.89,0,'wood')})
MAT.update({
 'colonnade-aged-jade-stone':((.09,.30,.23),.72,.0,'stone-course'),'colonnade-polished-cream':((.76,.66,.48),.67,0,'ceramic'),'colonnade-warm-alabaster':((.84,.69,.43),.48,0,'mineral'),'colonnade-old-brass':((.53,.36,.13),.65,.57,'patinated-panel'),'colonnade-deep-black-jade':((.06,.17,.14),.71,.22,'patinated-panel'),'colonnade-terrace-stone':((.53,.50,.40),.90,0,'stone-course'),
 'frost-pale-stone':((.76,.69,.54),.89,0,'stone-course'),'frost-dark-footing':((.27,.33,.32),.92,0,'stone-course'),'frost-old-bronze':((.43,.28,.115),.68,.52,'patinated-panel'),'frost-pale-amber-pane':((.47,.38,.23),.51,.12,'glass'),'frost-muted-green-pane':((.24,.39,.34),.50,.12,'glass'),'frost-dull-blue-pane':((.24,.35,.39),.49,.12,'glass'),'frost-moss-jade-fascia':((.10,.24,.19),.79,.33,'patinated-panel'),
 'rear-ring-weathered-ochre':((.62,.44,.27),.93,0,'concrete-formwork'),'rear-ring-weathered-jade':((.24,.39,.31),.92,0,'concrete-formwork'),'rear-ring-weathered-rose':((.55,.34,.28),.92,0,'mineral'),'rear-ring-damp-base':((.29,.35,.32),.95,0,'stone-course'),'rear-ring-cream-window-sill':((.63,.54,.37),.87,0,'stone-course'),'rear-ring-dark-opaque-pane':((.052,.13,.15),.36,.13,'glass'),'rear-ring-amber-opaque-pane':((.32,.24,.135),.42,.10,'glass'),'rear-ring-patina-roof-metal':((.17,.34,.28),.77,.42,'patinated-panel'),'rear-ring-oxide-roof-metal':((.40,.16,.075),.78,.29,'patinated-panel'),'rear-ring-faded-wood-shutter':((.40,.27,.135),.90,0,'wood'),
 'garden-elevation-ivory-stone':((.73,.65,.49),.90,0,'stone-course'),'garden-elevation-cool-stone':((.52,.57,.48),.91,0,'concrete-formwork'),'garden-elevation-dark-jade':((.09,.27,.21),.69,.24,'patinated-panel'),'garden-elevation-aged-bronze':((.46,.30,.115),.68,.48,'patinated-panel'),'garden-elevation-warm-pane':((.28,.23,.14),.33,.16,'glass'),'garden-elevation-dark-pane':((.065,.18,.19),.30,.18,'glass'),'garden-elevation-soil':((.30,.21,.10),.98,0,'mineral'),'garden-elevation-leaf-dark':((.13,.28,.09),.93,0,'mineral'),'garden-elevation-leaf-light':((.34,.43,.14),.90,0,'mineral'),
 'receiving-pale-mineral':((.70,.63,.48),.91,0,'stone-course'),'receiving-aged-slate':((.31,.36,.33),.94,0,'concrete-formwork'),'receiving-dark-steel':((.085,.20,.17),.74,.50,'patinated-panel'),'receiving-burnished-bronze':((.43,.28,.105),.72,.52,'patinated-panel'),'receiving-oxide-bearing-iron':((.39,.14,.064),.77,.45,'patinated-panel')})
MAT.update({
 'west-ring-dusty-cream':((.67,.54,.36),.93,0,'mineral'),'west-ring-clay-rose':((.56,.33,.23),.92,0,'concrete-formwork'),'west-ring-quiet-jade':((.27,.43,.33),.92,0,'concrete-formwork'),'west-ring-old-stone':((.39,.39,.33),.94,0,'stone-course'),'west-ring-dark-shutter':((.29,.15,.061),.87,0,'wood'),'west-ring-red-timber':((.46,.13,.06),.82,0,'wood'),'west-ring-dark-jade-frame':((.09,.27,.22),.77,.40,'patinated-panel'),'west-ring-warm-pane':((.31,.23,.13),.38,.13,'glass'),'west-ring-dark-pane':((.061,.16,.18),.32,.14,'glass'),'west-ring-roof-tin':((.21,.35,.29),.77,.36,'patinated-panel'),'west-ring-roof-russet':((.42,.18,.084),.79,.26,'patinated-panel'),
 'middle-ring-cool-stone':((.50,.53,.46),.92,0,'concrete-formwork'),'middle-ring-pale-stone':((.69,.62,.46),.90,0,'stone-course'),'middle-ring-bronze':((.47,.30,.13),.72,.52,'patinated-panel'),'middle-ring-dark-jade':((.08,.25,.20),.72,.38,'patinated-panel'),'middle-ring-russet':((.37,.18,.095),.79,.34,'patinated-panel'),'middle-ring-reflective-dark-pane':((.07,.18,.21),.29,.19,'glass'),'middle-ring-opaque-sage-pane':((.18,.29,.25),.38,.11,'glass'),'middle-ring-warm-pane':((.34,.26,.15),.38,.14,'glass'),
 'restaurant-old-gold-stone':((.65,.49,.29),.92,0,'stone-course'),'restaurant-faded-cream':((.70,.55,.34),.92,0,'mineral'),'restaurant-ochre-brick':((.90,.69,.45),.94,0,'brick'),'restaurant-quiet-jade':((.25,.41,.32),.92,0,'concrete-formwork'),'restaurant-deep-red-timber':((.49,.11,.049),.83,0,'wood'),'restaurant-amber-gold-timber':((.50,.30,.12),.82,0,'wood'),'restaurant-aged-jade-iron':((.10,.30,.24),.73,.42,'patinated-panel'),'restaurant-dark-pane':((.055,.15,.17),.30,.18,'glass'),'restaurant-amber-pane':((.36,.27,.13),.37,.16,'glass'),'restaurant-roof-oxide':((.42,.16,.073),.78,.24,'patinated-panel'),
 'alcove-damp-dark-stone':((.19,.32,.27),.95,0,'stone-course'),'alcove-old-cast-mineral':((.37,.49,.37),.95,0,'concrete-formwork'),'alcove-warm-arch-stone':((.70,.49,.27),.90,0,'stone-course'),'alcove-worn-red-wood':((.40,.15,.066),.86,0,'wood'),'alcove-muted-jade-wood':((.14,.31,.24),.86,0,'wood'),'alcove-old-deep-iron':((.085,.20,.18),.77,.49,'patinated-panel'),'alcove-opaque-amber-pane':((.32,.26,.14),.39,.11,'glass'),
 'podium-lower-damp-stone':((.30,.35,.32),.95,0,'stone-course'),'podium-pale-worn-concrete':((.63,.56,.39),.92,0,'concrete-formwork'),'podium-terracotta-brick':((.91,.70,.48),.93,0,'brick'),'podium-dark-jade-framing':((.083,.27,.22),.76,.46,'patinated-panel'),'podium-aged-bronze':((.43,.28,.105),.69,.47,'patinated-panel'),'podium-ochre-ceramic':((.69,.53,.31),.71,0,'ceramic'),'podium-opaque-warm-pane':((.33,.26,.15),.36,.15,'glass'),'podium-opaque-dark-pane':((.061,.16,.19),.31,.16,'glass'),'podium-planter-dark-leaf':((.14,.29,.10),.94,0,'mineral'),'podium-planter-muted-leaf':((.28,.40,.13),.93,0,'mineral')})

def stepped_west_market_housing():
 m=Model('six-occupied-stepped-market-houses-with-deep-open-shops-and-weathered-double-elevation-roofline')
 data=[(-17.0,6.5,10.3,-.1),(-10.16,6.5,15.6,-.58),(-3.40,6.52,20.6,.12),(3.40,6.55,16.9,.33),(10.16,6.52,23.1,-.19),(17.0,6.52,14.7,-.44)]
 m.box('actual continuous common low bearing tie under six independent house footprints',(0,.19,-1.56),(40.7,.38,5.92),'west-ring-old-stone',.055)
 for j,(X,W,H,Z) in enumerate(data):
  F=Z+2.18;B=Z-3.46;base=.68;mat=('west-ring-quiet-jade','west-ring-dusty-cream','west-ring-clay-rose','west-ring-quiet-jade','west-ring-dusty-cream','west-ring-clay-rose')[j]
  m.box('actual distinct raised mineral house platform',(X,.47,Z-.57),(W,.42,6.85),'west-ring-old-stone',.042)
  holes=[(X-1.97,X+1.97,base,3.78)];floors=max(2,int((H-4.10)/2.92));step=(H-4.1)/floors
  upper=[]
  for i in range(floors):
   y=4.10+i*step
   for k,xx in enumerate((X-1.52,X+1.52)):
    upper.append((xx-.70,xx+.70,y+.65,y+step-.62))
  rect_opening_wall(m,X-W/2+.06,X+W/2-.06,F,base,H-.11,holes+upper,mat,.53)
  for x in (X-2.19,X+2.19):m.box('actual heavy worn timber shop entry bearing jamb',(x,2.22,F+.19),(.36,3.18,.62),'west-ring-red-timber' if j%2 else 'west-ring-dark-jade-frame',.032)
  m.box('actual projecting closed broad market shop weather hood lintel',(X,3.87,F+.48),(4.64,.30,1.26),'west-ring-dark-jade-frame',.04)
  for k,(l,r,b,t) in enumerate(upper):
   pane='west-ring-warm-pane' if (j+k)%4 in (1,2) else 'west-ring-dark-pane';window_recess(m,l,r,b,t,F,pane,'west-ring-red-timber' if j%2 else 'west-ring-dark-jade-frame')
  # Two floors of genuine broad exterior service gallery on tall selected houses, others retain clean window face.
  if j in (2,4):
   y=7.30;m.box('actual separate deep raised occupied gallery slab',(X,y-.15,F+.83),(W-.32,.29,1.47),'west-ring-old-stone',.042)
   for x in (X-2.20,X+2.20):m.beam('actual fixed projecting gallery knee brace',(x,y-.86,F+.21),(x,y-.29,F+1.43),.19,.24,'west-ring-red-timber')
   m.rail((X-W/2+.21,F+1.49),(X+W/2-.21,F+1.49),y,1.02,'west-ring-dark-jade-frame',.70)
  for i in range(floors):
   y=4.10+i*step
   m.box('actual coherent storey-height exterior masonry weather belt',(X,y+.13,F+.10),(W-.17,.24,.64),'west-ring-old-stone',.037)
  rearholes=[]
  for k in range(floors):
   y=4.10+k*step
   for x in (X-1.42,X+1.42):rearholes.append((x-.65,x+.65,y+.82,y+step-.69))
  rect_opening_wall(m,X-W/2+.12,X+W/2-.12,B,base-.049,H-.17,rearholes,mat,.47)
  for zzz,(l,r,b,t) in enumerate(rearholes):
   m.box('actual separate opposite long elevation opaque recessed housing pane',((l+r)/2,(b+t)/2,B+.04),(r-l,t-b,.16),'west-ring-warm-pane' if (j+zzz)%5==1 else 'west-ring-dark-pane',.014)
   m.box('actual generous rear weather sill projecting from each actual opening',((l+r)/2,b-.094,B-.27),(r-l+.21,.15,.37),'west-ring-old-stone',.028)
  for x in (X-W/2+.20,X+W/2-.20):m.box('actual full depth independent house side return structural skin',(x,(base-.026+H-.18)/2,Z-.63),(.38,H-.18-(base-.026),5.92),mat,.043)
  m.box('actual deep complete varied-height roof bearing deck',(X,H+.11,Z-.62),(W+.12,.37,6.78),'west-ring-roof-tin' if j%2 else 'west-ring-roof-russet',.054)
  for x in (X-W/2+.15,X+W/2-.15):m.box('actual wide side roof parapet volume',(x,H+.48,Z-.60),(.24,.60,6.40),'west-ring-old-stone',.04)
  m.box('actual continuous projecting colorful rear roof edge fascia',(X,H+.48,B-.12),(W+.16,.49,.40),'west-ring-dark-jade-frame' if j%2 else 'west-ring-red-timber',.045)
  if j in (1,2,4):
   m.box('actual enclosed rooftop service dormer shell on individual existing-demand house',(X+.58,H+1.10,Z-.70),(2.70,1.55,2.75),mat,.05)
   double_pitch_z(m,'actual small attached raised roof ridge crown only',X-.94,X+2.12,Z-2.28,Z+.88,H+1.98,H+2.69,.19,'west-ring-roof-russet' if j!=2 else 'west-ring-roof-tin')
 return m

def curved_middle_occupied_sector():
 m=Model('five-sector-curved-middle-tower-occupied-facade-cassettes-with-deep-window-rhythm-and-tier-bands')
 R=26;N=5;step=.205;W=R*step*.955;F=1.36;D=3.1;base=.62;floors=6;floorH=3.15;H=base+floors*floorH
 for j in range(N):
  ang=(j-(N-1)/2)*step;start=len(m.parts)
  m.box('actual local mid-elevation mounting slab of individual sector',(0,.31,-.18),(W+.05,.62,D),'middle-ring-pale-stone',.046)
  for i in range(floors):
   y=base+i*floorH;top=y+floorH-.22;wall='middle-ring-cool-stone' if j%2==0 else 'middle-ring-pale-stone';holes=[]
   for k,x in enumerate((-W*.30,0,W*.30)):holes.append((x-.55,x+.55,y+.65,top-.43))
   rect_opening_wall(m,-W/2+.035,W/2-.035,F,y,top,holes,wall,.53)
   for k,(l,r,b,t) in enumerate(holes):
    pane=('middle-ring-reflective-dark-pane','middle-ring-opaque-sage-pane','middle-ring-warm-pane')[(i+j+k*2)%3];window_recess(m,l,r,b,t,F,pane,'middle-ring-bronze' if j%2 else 'middle-ring-dark-jade')
   m.box('actual deep distinct mid-ring floor-level exterior spandrel belt',(0,top+.121,F+.13),(W-.025,.30,.61),'middle-ring-dark-jade' if i%3 else 'middle-ring-russet',.035)
   m.box('actual solid individual sector floor bearing strip arch-space closure',(0,top+.11,-.18),(W-.06,.28,D-.07),'middle-ring-pale-stone',.038)
   # Structured rear cassette, independent generic curtainwall opposite elevation.
   rear=-1.69;rearholes=[(-W*.29-.47,-W*.29+.47,y+.74,top-.52),(W*.29-.47,W*.29+.47,y+.74,top-.52)]
   rect_opening_wall(m,-W/2+.08,W/2-.08,rear,y-.028,top-.045,rearholes,wall,.46)
   for l,r,b,t in rearholes:
    m.box('actual opposite sector opaque recessed commercial/residential pane',((l+r)/2,(b+t)/2,rear+.037),(r-l,t-b,.15),'middle-ring-reflective-dark-pane',.012)
    m.box('actual opposite structural sill projecting from window aperture',((l+r)/2,b-.091,rear-.27),(r-l+.17,.15,.37),'middle-ring-pale-stone',.024)
  for X in (-W/2+.17,W/2-.17):
   m.box('actual continuous deep structural side return of ring middle cassette',(X,(base-.035+H-.10)/2,-.22),(.31,H-.1-(base-.035),3.04),'middle-ring-cool-stone',.042)
   for z in (F+.13,-1.89):m.box('actual broad deep continuous rounded facade structural vertical pier reveal',(X,(base-.049+H-.11)/2,z),(.32,H-.11-(base-.049),.42),'middle-ring-bronze' if j%2 else 'middle-ring-dark-jade',.034)
  m.box('actual capped upper bearing level of middle facade only, not roof crown',(0,H+.06,-.20),(W+.035,.34,D+.07),'middle-ring-pale-stone',.045)
  for idx in range(start,len(m.parts)):
   role,v,t,mat,_=m.parts[idx];v=v.copy();theta=ang+v[:,0]*.985/R;rad=R+v[:,2];v[:,0]=rad*np.sin(theta);v[:,2]=rad*np.cos(theta)-R;vol=sum(np.dot(v[i],np.cross(v[k],v[l]))for i,k,l in t)/6;assert vol>1e-8;m.parts[idx]=(role,v,t,mat,vol)
 for j in range(N-1):
  a=(j-(N-1)/2)*step;b=a+step;A=(R*math.sin(a),R*math.cos(a)-R-.30);B=(R*math.sin(b),R*math.cos(b)-R-.30);m.segment('actual low connecting mounting bearing bar between separate middle sectors',A,B,.20+.012*(j%2),.31,.70,'middle-ring-dark-jade',.037)
 return m

def cliff_restaurant_bank():
 m=Model('three-tall-cliff-restaurant-frontages-with-projecting-red-wood-galleries-and-stepped-decorative-rooflines')
 items=[(-10.10,9.6,13.5,-.05),(0,9.85,18.8,.12),(10.2,9.9,16.7,-.30)]
 m.box('actual long bearing plinth and deep common restaurant frontage foundation',(0,.31,0),(30.4,.62,9.9),'restaurant-old-gold-stone',.07)
 for j,(X,W,H,Z) in enumerate(items):
  F=Z+2.93;B=Z-3.95;base=.62;mat=('restaurant-faded-cream','restaurant-quiet-jade','restaurant-ochre-brick')[j]
  holes=[(X-2.75,X+2.75,base,4.26)];num=(3,4,4)[j];step=(H-4.65)/num;outer=[]
  for i in range(num):
   y=4.65+i*step
   for xx in (X-W*.28,X,X+W*.28):outer.append((xx-.75,xx+.75,y+.64,y+step-.53))
  rect_opening_wall(m,X-W/2+.08,X+W/2-.08,F,base,H-.15,holes+outer,mat,.56)
  for x in (X-3.02,X+3.02):m.box('actual monumental painted red timber restaurant arrival column',(x,2.51,F+.32),(.62,3.82,.78),'restaurant-deep-red-timber',.048)
  m.box('actual deep heavy gold-edged restaurant entry lintel canopy',(X,4.53,F+.46),(6.80,.42,1.42),'restaurant-amber-gold-timber',.052)
  for k,(l,r,b,t) in enumerate(outer):window_recess(m,l,r,b,t,F,'restaurant-amber-pane' if (j+k)%3==0 else 'restaurant-dark-pane','restaurant-deep-red-timber')
  for i in range(num):
   y=4.65+i*step+.20
   m.box('actual deep projecting upper restaurant viewing gallery deck',(X,y-.13,F+.82),(W-.23,.25,1.48),'restaurant-old-gold-stone',.045)
   for x in (X-W*.40,X+W*.40):m.beam('actual substantial triangular upper restaurant gallery bearing knee',(x,y-.94,F+.13),(x,y-.28,F+1.41),.22,.29,'restaurant-deep-red-timber')
   m.rail((X-W/2+.14,F+1.48),(X+W/2-.14,F+1.48),y,1.02,'restaurant-amber-gold-timber',.70)
   if i<num-1:m.box('actual overhanging painted red timber gallery weather fascia',(X,y+.15,F+1.42),(W-.06,.20,.35),'restaurant-deep-red-timber',.029)
  rearholes=[]
  for i in range(num):
   y=4.65+i*step
   for xx in (X-2.1,X+2.1):rearholes.append((xx-.76,xx+.76,y+.76,y+step-.59))
  rect_opening_wall(m,X-W/2+.14,X+W/2-.14,B,base-.054,H-.20,rearholes,mat,.47)
  for l,r,b,t in rearholes:
   m.box('actual back elevation fitted opaque amber/dark housing window',((l+r)/2,(b+t)/2,B+.03),(r-l,t-b,.15),'restaurant-dark-pane',.014)
   m.box('actual projecting rear elevation substantial stone sill',((l+r)/2,b-.091,B-.28),(r-l+.22,.16,.38),'restaurant-old-gold-stone',.027)
  for x in (X-W/2+.21,X+W/2-.21):m.box('actual full deep occupied restaurant side structural return',(x,(base-.034+H-.25)/2,Z-.56),(.36,H-.25-(base-.034),6.73),mat,.042)
  m.box('actual broad complete roof bearing platform with visible decorative fascia',(X,H+.06,Z-.62),(W+.09,.39,7.80),'restaurant-old-gold-stone',.052)
  # Whole curved-looking roof silhouette via shallow pitched roof panels, not source geometry.
  double_pitch_z(m,'actual ridge roof over independent tall restaurant envelope',X-W/2-.15,X+W/2+.15,B-.25,F+.65,H+.38,H+1.86+.22*j,.26,'restaurant-roof-oxide')
  m.box('actual long deep outer rain eave dark red timber edge',(X,H+.30,F+.56),(W+.39,.36,.52),'restaurant-deep-red-timber',.044)
 return m

def radial_deep_room_bays():
 m=Model('four-deep-architectural-arched-bay-chambers-with-one-true-through-passage-and-three-rear-shop-recesses')
 # Four independently angled deep room chambers, no external ring walkway/gallery bearing structure.
 Rad=21.;step=.29;W=Rad*step*.95;F=1.9;D=6.1;base=.56;H=8.6
 for j in range(4):
  a=(j-1.5)*step;start=len(m.parts);r=1.78;outer=r+.43;spring=4.33;rise=1.80
  m.box('actual full base mineral floor of individual deep chamber',(0,.28,-1.12),(W,.56,D),'alcove-damp-dark-stone',.047)
  def extrude(p,z0,z1,mat,role):
   m.concave_prism(role,p,z0,z1,mat);R0,V,T,M,v=m.parts.pop();m.parts.append((R0,V[:,[0,2,1]],[(a,c,b)for a,b,c in T],M,v))
  for k in range(15):
   aa=math.pi*k/15;bb=math.pi*(k+1)/15;p=[(r*math.cos(aa),spring+rise*math.sin(aa)),(r*math.cos(bb),spring+rise*math.sin(bb)),(outer*math.cos(bb),spring+(rise+.40)*math.sin(bb)),(outer*math.cos(aa),spring+(rise+.40)*math.sin(aa))];extrude(p,F-.52,F+.25,'alcove-warm-arch-stone','actual independent deep decorative stone arch voussoir')
  for x in (-r-.23,r+.23):m.box('actual deep genuine open arched mouth jamb mineral column',(x,(base+spring)/2,F-.14),(.46,spring-base,1.02),'alcove-warm-arch-stone',.047)
  pts=[(outer*math.cos(t),spring+(rise+.40)*math.sin(t))for t in np.linspace(0,math.pi,20)]+[(-outer,H),(outer,H)]
  extrude(pts,F-.49,F+.29,'alcove-old-cast-mineral','actual heavy upper arched entrance structural spandrel')
  for x in (-W/2+.29,W/2-.29):
   m.box('actual massive full-depth side room structural masonry return',(x,(base-.023+H-.10)/2,-1.12),(.53,H-.10-(base-.023),D-.16),'alcove-old-cast-mineral',.049)
   m.box('actual broad deep outside arch framing return pier',(x,(base-.036+H-.16)/2,F-.06),(.57,H-.16-(base-.036),1.12),'alcove-damp-dark-stone',.044)
  # Three rear shop recesses physically closed at the very back, one amid them remains genuinely through.
  if j!=1:
   B=-3.89;m.box('actual solid rear shop chamber wall at end of true deep recess',(0,(base-.04+H-.13)/2,B),(W-.27,H-.13-(base-.04),.45),'alcove-damp-dark-stone',.052)
   mat='alcove-worn-red-wood' if j%2 else 'alcove-muted-jade-wood'
   for x in (-1.38,1.38):
    m.box('actual large back-of-chamber fixed opaque storefront bay panel',(x,2.41,B+.29),(2.06,2.07,.30),mat,.033)
    m.box('actual warm opaque shop pane inset in rear shop shelter',(x,3.34,B+.54),(1.54,1.20,.17),'alcove-opaque-amber-pane',.017)
   m.box('actual entire broad rear shop counter-wall upper structural fascia',(0,4.54,B+.43),(4.87,.45,.44),'alcove-old-deep-iron',.037)
  m.box('actual strong deep weathered green iron exterior upper architectural fascia',(0,H-.31,F+.40),(W-.22,.24,.43),'alcove-old-deep-iron',.031)
  m.box('actual separate broad closed chamber roof plate',(0,H+.05,-1.11),(W+.07,.36,D+.05),'alcove-old-cast-mineral',.052)
  for idx in range(start,len(m.parts)):
   role,v,t,mat,_=m.parts[idx];v=v.copy();theta=a+v[:,0]*.985/Rad;rad=Rad+v[:,2];v[:,0]=rad*np.sin(theta);v[:,2]=rad*np.cos(theta)-Rad;vol=sum(np.dot(v[i],np.cross(v[k],v[l]))for i,k,l in t)/6;assert vol>1e-8;m.parts[idx]=(role,v,t,mat,vol)
 # Small structural tie under rear edge joins the four separate chambers, not an external ring deck.
 for j in range(3):
  a=(j-1.5)*step;b=a+step;A=(Rad*math.sin(a),Rad*math.cos(a)-Rad-2.0);B=(Rad*math.sin(b),Rad*math.cos(b)-Rad-2.0);m.segment('actual low connecting bearing sill at chamber rear edge between separate units',A,B,.20+.017*(j%2),.29,.74,'alcove-damp-dark-stone',.035)
 return m

def backdrop_arcade_podium():
 m=Model('broad-four-level-shopping-arcade-podium-base-with-true-deep-lower-bays-and-roof-terrace')
 W=34.6;D=15.1;F=6.12;B=-6.05;base=.65;H=15.2
 m.box('actual complete broad raised retail podium foundation slab',(0,.325,-.08),(W+.45,.65,D),'podium-lower-damp-stone',.079)
 # The retail base itself, no upper office/apartment tower. Seven real lower shop room entry recesses.
 centers=np.linspace(-W*.41,W*.41,7);holes=[(x-1.49,x+1.49,base,4.02)for x in centers]
 rect_opening_wall(m,-W/2+.06,W/2-.06,F,base,4.43,holes,'podium-terracotta-brick',.68)
 for x in centers:
  for X in (x-1.69,x+1.69):m.box('actual substantial structural lower arcade entry pier',(X,2.47,F+.22),(.38,3.72,.81),'podium-pale-worn-concrete',.044)
  m.box('actual complete deep shop entrance lintel and projecting canopy lip',(x,4.17,F+.40),(3.54,.39,1.04),'podium-dark-jade-framing',.041)
  m.box('actual independent opaque interior rear shop structural room wall',(x,2.48,1.09),(3.92,3.40,.46),'podium-lower-damp-stone',.043)
  m.box('actual separate back-of-recess broad opaque amber retail pane',(x,3.02,1.37),(2.73,1.80,.17),'podium-opaque-warm-pane',.017)
 # Distinct upper-level wrapped façade bands on both long elevations, and explicit full-size floor plates.
 for j,(lo,hi) in enumerate(((4.62,8.0),(8.21,11.60),(11.81,H-.12))):
  mat='podium-pale-worn-concrete' if j%2==0 else 'podium-terracotta-brick';h=[]
  for x in centers:
   for xx in (x-.67,x+.67):h.append((xx-.51,xx+.51,lo+.63,hi-.61))
  for Z,sign in ((F,1),(B,-1)):
   rect_opening_wall(m,-W/2+.10,W/2-.10,Z,lo,hi,h,mat,.54)
   for k,(l,r,b,t) in enumerate(h):
    m.box('actual opaque recessed independently framed multi-storey arcade podium upper pane',((l+r)/2,(b+t)/2,Z-sign*.04),(r-l,t-b,.16),'podium-opaque-warm-pane' if (k+j)%5==0 else 'podium-opaque-dark-pane',.012)
    for X in (l,r):m.box('actual separate aged bronze upper retail window vertical frame',(X,(b+t)/2,Z+sign*.25),(.09,t-b+.08,.17),'podium-aged-bronze',.015)
    m.box('actual broad stone projected window drip sill',((l+r)/2,b-.095,Z+sign*.29),(r-l+.19,.15,.35),'podium-pale-worn-concrete',.026)
   m.box('actual wide strong continuous ceramic horizontal spandrel belt',(0,hi+.08,Z+sign*.10),(W+.06,.29,.66),'podium-ochre-ceramic' if j%2 else 'podium-dark-jade-framing',.036)
  m.box('actual broad complete upper retail structural floor plate',(0,hi+.10,-.09),(W+.08,.32,D-.57),'podium-pale-worn-concrete',.053)
  for X in (-W/2+.19,W/2-.19):m.box('actual full-depth upper arcade podium side wall return',(X,(lo-.025+hi-.055)/2,-.09),(.35,hi-.055-(lo-.025),11.8),mat,.044)
 for X in (-W/2+.24,W/2-.24):m.box('actual full continuous lower arcade end wall structural return',(X,(base-.035+4.40)/2,-.07),(.43,4.40-(base-.035),12.4),'podium-terracotta-brick',.049)
 rearSlots=[(x-1.25,x+1.25,base+.16,3.70)for x in centers]
 rect_opening_wall(m,-W/2+.135,W/2-.135,B,base-.045,4.39,rearSlots,'podium-terracotta-brick',.56,'actual structurally complete rear retail wall with closed service recesses')
 for l,r,b,t in rearSlots:
  x=(l+r)/2;m.box('actual deeply recessed opaque lowered service shutter panel',(x,(b+t)/2,B+.035),(r-l,t-b,.17),'podium-dark-jade-framing',.019)
  for yy in np.linspace(b+.15,t-.15,9):m.box('actual static visual horizontal closed metal shutter relief ribs',(x,yy,B-.25),(r-l+.04,.072,.31),'podium-dark-jade-framing',.012)
  for X in (l-.045,r+.045):m.box('actual separate aged bronze lower shutter jamb',(X,(b+t)/2,B-.31),(.13,t-b+.12,.29),'podium-aged-bronze',.019)
  m.box('actual warm ceramic heavy lower service lintel fascia',(x,t+.21,B-.28),(r-l+.23,.30,.46),'podium-ochre-ceramic',.034)
 m.box('actual broad lower upper replacement floor bearing deck',(0,4.46,-.11),(W+.09,.32,D-.48),'podium-pale-worn-concrete',.050)
 m.box('actual huge upper terrace mounting slab of shopping arcade base only',(0,H+.12,-.07),(W+.40,.43,D+.1),'podium-pale-worn-concrete',.069)
 for z in (-D/2+.13,D/2-.13):m.box('actual substantial lower podium rooftop parapet structural edge',(0,H+.61,z),(W+.30,.56,.28),'podium-dark-jade-framing',.046)
 for x in (-W/2+.15,W/2-.15):m.box('actual separate podium roof parapet side return',(x,H+.58,-.08),(.26,.54,D-.31),'podium-dark-jade-framing',.043)
 # Low attached perimeter planted ledges; central vast terrace slab remains empty for role-specific future upper wing installation only.
 for z in (-D/2+1.00,D/2-1.00):
  m.box('actual retaining low roof perimeter planted terrace masonry trough',(0,H+.53,z),(W-2.0,.36,.70),'podium-lower-damp-stone',.042)
  for k,x in enumerate(np.linspace(-W*.44,W*.44,21)):
   h=.42+.13*math.sin(k*2.07);m.box('actual fixed broad clipped planting mass retained in podium terrace edge',(x,H+.65+h*.5,z),(1.17,h,.60),'podium-planter-muted-leaf' if k%4==0 else 'podium-planter-dark-leaf',.16)
 return m
if __name__=='__main__':
 import sys
 M=[stepped_west_market_housing,curved_middle_occupied_sector,cliff_restaurant_bank,radial_deep_room_bays,backdrop_arcade_podium]
 ids=list(range(5))if len(sys.argv)==1 else [int(sys.argv[1])];rows=[export(M[i]())for i in ids];path=pathlib.Path(__file__).with_name('authoring-receipt.json')
 if len(ids)!=5:
  old=json.loads(path.read_text())if path.exists()else[];mapping={r['file']:r for r in old+rows};rows=[mapping[n] for n in ['six-occupied-stepped-market-houses-with-deep-open-shops-and-weathered-double-elevation-roofline.glb', 'five-sector-curved-middle-tower-occupied-facade-cassettes-with-deep-window-rhythm-and-tier-bands.glb', 'three-tall-cliff-restaurant-frontages-with-projecting-red-wood-galleries-and-stepped-decorative-rooflines.glb', 'four-deep-architectural-arched-bay-chambers-with-one-true-through-passage-and-three-rear-shop-recesses.glb', 'broad-four-level-shopping-arcade-podium-base-with-true-deep-lower-bays-and-roof-terrace.glb'] if n in mapping]
 path.write_text(json.dumps(rows,indent=2));print(json.dumps([{k:r[k] for k in ('file','triangles','bytes','sha256')}for r in rows],indent=2))
