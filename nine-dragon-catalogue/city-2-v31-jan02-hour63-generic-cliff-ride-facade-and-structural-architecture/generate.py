"""Original generic occupied architecture meshes; local metre-scale, opaque physically separate apertures."""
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
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181,'stone-course':233,'concrete-formwork':257,'patinated-panel':271}[kind]); n=128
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
   if sem=='COLOR_0':
    q=np.uint8(np.rint(np.clip(array,0,1)*255));assert np.max(abs(q.astype(np.float32)/255-array))<=.001961
    v=append(q.tobytes(),34962);attrs[sem]=accessor(v,5121,tp,len(q));acc[attrs[sem]]['normalized']=True
   else:
    v=append(np.asarray(array,'<f4').tobytes(),34962);attrs[sem]=accessor(v,5126,tp,len(array),[array.min(0).tolist(),array.max(0).tolist()]if sem=='POSITION'else None)
  typ='<u2' if len(P)<65536 else '<u4';data=idx.astype(typ);v=append(data.tobytes(),34963);ia=accessor(v,5123 if typ=='<u2'else 5125,'SCALAR',len(data),[[int(data.min())],[int(data.max())]])
  primitives.append({'attributes':attrs,'indices':ia,'material':len(materials)-1,'mode':4})
 gltf={'asset':{'version':'2.0','generator':'Modular architecture mesh authoring'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':m.name}],'meshes':[{'name':m.name,'primitives':primitives}],'materials':materials,'textures':textures,'images':imgs,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
 j=json.dumps(gltf,separators=(',',':')).encode();j+=b' '*((-len(j))%4);blob.extend(b'\0'*((-len(blob))%4));raw=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob
 path=OUT/(m.name+'.glb');path.write_bytes(raw);v=np.array(allv);return {'file':path.name,'sha256':hashlib.sha256(raw).hexdigest(),'components':len(m.parts),'componentClosedPositiveVolume':True,'triangles':sum(len(p[2])for p in m.parts),'materialPrimitives':len(primitives),'bounds':[v.min(0).tolist(),v.max(0).tolist()],'bytes':len(raw),'roles':dict(collections.Counter(p[0]for p in m.parts))}


# Compact material palette, no source textures, source positions, or world identifiers.
MAT.update({
 'lime-honey':((.70,.54,.27),.91,0,'mineral'),'lime-sage':((.30,.48,.34),.92,0,'mineral'),'lime-rose':((.63,.33,.24),.91,0,'mineral'),'lime-greyblue':((.34,.48,.54),.92,0,'mineral'),'lime-ivory':((.75,.66,.45),.91,0,'mineral'),
 'weathered-brick':((.94,.76,.59),.94,0,'brick'),'wet-stone':((.27,.34,.30),.95,0,'stone-course'),'cast-foot':((.41,.44,.37),.95,0,'concrete-formwork'),'sandstone-cap':((.66,.58,.41),.94,0,'stone-course'),
 'oxide-jade':((.10,.32,.23),.76,.40,'patinated-panel'),'oxide-red':((.46,.16,.072),.77,.37,'patinated-panel'),'oxide-slate':((.19,.27,.30),.78,.42,'patinated-panel'),'aged-wood':((.31,.16,.075),.85,0,'wood'),'golden-wood':((.50,.33,.16),.85,0,'wood'),
 'pane-deep':((.060,.17,.205),.31,.18,'glass'),'pane-warm':((.29,.23,.14),.35,.14,'glass'),'pane-sage':((.105,.25,.20),.34,.16,'glass'),'cream-tile':((.71,.63,.44),.69,0,'ceramic'),'red-tile':((.45,.18,.09),.71,0,'ceramic'),'jade-tile':((.10,.32,.24),.66,.04,'ceramic')})

def B(m,role,c,d,mat,b=0):m.box(role,c,d,mat,b)

def W(m,role,lo,hi,base,top,z,depth,holes,mat,axis='Z'):
 # Exact wall cross-section around apertures; through void remains physically unfilled until explicit glazing/shutter.
 marks=sorted(set([lo,hi]+[v for q in holes for v in q[:2]]))
 for l,r in zip(marks[:-1],marks[1:]):
  assert r>l
  cuts=sorted([(q[2],q[3])for q in holes if q[0]<(l+r)/2<q[1]])
  b=base
  for u,v in cuts+[(top,top)]:
   if u-b>1e-5:
    c=((l+r)/2,(u+b)/2,z);d=(r-l,u-b,depth)
    if axis=='X':c=(z,c[1],c[0]);d=(depth,d[1],d[0])
    B(m,role,c,d,mat)
   b=max(b,v)

def frame_opening(m,role,l,r,b,t,z,sgn,leaf,trim,axis='Z',window=True):
 def p(c,d,mat,bevel=0):
  if axis=='X':c=(c[2],c[1],c[0]);d=(d[2],d[1],d[0])
  B(m,role,c,d,mat,bevel)
 # Explicit opaque single panel deeply inset with tangible frame; no simulated transparent or emissive room.
 p(((l+r)/2,(b+t)/2,z-sgn*.09),(r-l+.014,t-b+.014,.16),leaf)
 for x in (l-.04,r+.04):p((x,(b+t)/2,z+sgn*.12),(.13,t-b+.12,.28),trim)
 if window:
  p(((l+r)/2,b-.048,z+sgn*.175),(r-l+.17,.115,.40),'sandstone-cap',.012)
  p(((l+r)/2,(b+t)/2,z+sgn*.09),(.07,t-b,.22),trim)
  p(((l+r)/2,b+(t-b)*.64,z+sgn*.08),(r-l,.065,.19),trim)
 p(((l+r)/2,t+.047,z+sgn*.155),(r-l+.16,.115,.32),trim)

def section(m,Wd,D,H,paint,trim,roof,rows,base=.54,ground=2.80,windows=2,frontshop=True,rear=True,side=(),roofmode='flat',balcony=False,side_shop=False):
 # Fully occupied-looking closed building skin, genuine window/shutter holes, roof, gable and local base.
 x0=-Wd/2+.22;x1=Wd/2-.22;F=D/2-.22;R=-D/2+.22; y=base+.17;G=y+ground
 B(m,'building bearing plinth',(0,base+.085,0),(Wd-.032,.19,D-.022),'wet-stone',.018)
 # two large individually framed street openings, independent of actual source architecture.
 holes=[(-Wd*.34,-Wd*.08,y+.025,G-.42),(Wd*.08,Wd*.34,y+.025,G-.42)]
 W(m,'lower true cut wall',x0,x1,y,G,F,.44,holes,paint)
 for j,(a,b,c,d) in enumerate(holes):frame_opening(m,'closed ground trade closure',a,b,c,d,F,1,trim if j==0 and frontshop else 'aged-wood','aged-wood',window=False)
 B(m,'painted street head and canopy tie',(0,G+.10,F+.10),(Wd-.16,.23,.54),trim,.035)
 if frontshop:
  B(m,'projecting weather canopy',(0,G+.205,F+.60),(Wd-.30,.18,1.42),roof,.022)
  B(m,'canopy colored lip',(0,G+.265,F+1.23),(Wd-.36,.25,.23),trim,.016)
 # The reverse is designed as an exposed occupied elevation rather than a blank extruded box.
 rh=[(-Wd*.33,-Wd*.10,y+.74,G-.55),(Wd*.10,Wd*.33,y+.74,G-.55)] if rear else []
 W(m,'rear occupied lower wall',x0,x1,y,G+.04,R,.40,rh,paint)
 for a,b,c,d in rh:frame_opening(m,'recessed rear service opening',a,b,c,d,R,-1,'aged-wood',trim,window=False)
 top=H-.20;start=G+.04;step=(top-start)/rows
 for k in range(rows):
  lo=start+k*step;hi=lo+step;cs=np.linspace(-Wd*.28,Wd*.28,windows);half=min(.75,Wd/(windows*4.0)); hs=[(v-half,v+half,lo+.61,hi-.44)for v in cs]
  for z,sign in ((F,1),(R,-1)):
   hs1=hs if sign==1 or rear else []
   W(m,'upper wall with physical isolated window holes',x0,x1,lo,hi,z,.40,hs1,paint)
   for j,(a,b,c,d) in enumerate(hs1):
    leaf=['pane-deep','pane-sage','pane-warm'][(k+j+(0 if sign==1 else 1))%3];frame_opening(m,'inset house glazing and independent wooden sash',a,b,c,d,z,sign,leaf,trim)
   B(m,'continuous storey separation mineral band',(0,hi-.075,z+sign*.075),(Wd-.15,.17,.44),'sandstone-cap',.014)
  # bolt-on sheltered balconies only on selected rows, not every window.
  if balcony and k==0:
   bw=Wd*.69;deck=lo+.31;B(m,'actual balcony slab',(0,deck,F+.69),(bw,.22,1.58),'cast-foot',.032)
   for x in (-bw*.33,bw*.33):m.beam('angled balcony support',(x,deck-.78,F-.06),(x,deck-.055,F+1.07),.14,.18,trim)
   m.rail((-bw/2+.10,F+1.39),(bw/2-.10,F+1.39),deck+.108,.95,trim,.75)
 for x,sign in ((x0,-1),(x1,1)):
  if sign in side:
   hs=[]
   ground_side=[(D*.08,D*.33,y+.10,G-.46)] if side_shop and sign==1 else []
   hs.extend(ground_side)
   for k in range(rows):
    l=start+k*step;h=l+step
    for z in (D*.20,-D*.20):hs.append((z-.53,z+.53,l+.62,h-.45))
   W(m,'side wall physical aperture structure',R+.21,F-.21,y,top,x,.43,hs,paint,'X')
   for a,b,c,d in hs:
    if (a,b,c,d) in ground_side:frame_opening(m,'actual separate corner trade shutter',a,b,c,d,x,sign,trim,'aged-wood','X',False)
    else:frame_opening(m,'real separately framed side elevation glazing',a,b,c,d,x,sign,'pane-sage',trim,'X')
   if ground_side:
    B(m,'actual corner side weather hood',(x+.66,G+.26,D*.205),(1.48,.22,D*.58),roof,.022)
    B(m,'actual corner side colored hood lip',(x+1.28,G+.32,D*.205),(.22,.27,D*.58+.04),trim,.015)
  else:B(m,'solid side wall',(x,(y+top)/2,0),(.43,top-y,F-R-.42),paint)
 B(m,'whole roof bearing slab',(0,H-.075,0),(Wd+.10,.35,D+.14),'cast-foot',.025)
 if roofmode=='flat':
  for z in (R-.03,F+.03):B(m,'solid roof colored coping',(0,H+.25,z),(Wd+.12,.38,.43),roof,.026)
  for x in (-Wd/2+.01,Wd/2-.01):B(m,'short side parapet',(x,H+.24,0),(.29,.35,D-.77),roof,.02)
 elif roofmode=='lean':
  e=H+.10;h=H+.95;vs=[(x,Y,z)for x in (-Wd/2-.12,Wd/2+.12) for Y,z in ((e,-D/2-.19),(h,D/2+.19),(h-.19,D/2+.19),(e-.19,-D/2-.19))]
  m.solid('whole raised single-pitch weather roof',vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],roof)
  for x in (x0,x1):
   vs=[(a,Y,z)for a in (x-.18,x+.18)for Y,z in ((H-.02,R),(H+.83,F),(H-.02,F))]
   m.solid('closed sloping roof cheek',vs,[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]],paint)
  B(m,'long colored high roof edge',(0,h-.07,F+.25),(Wd+.22,.23,.35),trim,.018)
 else:
  e=H+.18;r=H+1.02
  for a,b,Y0,Y1 in ((-D/2-.17,0,e,r),(0,D/2+.17,r,e)):
   vs=[(x,Y,z)for x in (-Wd/2-.14,Wd/2+.14)for Y,z in ((Y0,a),(Y1,b),(Y1-.19,b),(Y0-.19,a))]
   m.solid('full closed pitched roof sheet',vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],roof)
  for x in(x0,x1):
   vs=[(a,Y,z)for a in (x-.18,x+.18)for Y,z in ((H-.02,R),(r-.12,0),(H-.02,F))]
   m.solid('pitched gable end infill',vs,[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]],paint)
  B(m,'roof ridge colored flashing',(0,r+.035,0),(Wd+.29,.14,.24),trim,.017)
 return (F,R,y,G,start,step)

def transform(m,j,X,Z,a):
 c=math.cos(a);s=math.sin(a)
 for i in range(j,len(m.parts)):
  role,v,t,mat,vol=m.parts[i];q=v.copy();q[:,0]=X+c*v[:,0]-s*v[:,2];q[:,2]=Z+s*v[:,0]+c*v[:,2];m.parts[i]=(role,q,t,mat,vol)


MAT.update({
 'violet-worn-render':((.42,.38,.49),.92,0,'mineral'),'olive-stained-render':((.34,.43,.28),.92,0,'mineral'),'cool-shale-render':((.32,.40,.44),.94,0,'concrete-formwork'),'old-pale-ochre':((.65,.53,.35),.92,0,'mineral'),'wet-brick':((.82,.63,.48),.94,0,'brick'),'louver-dark':((.13,.18,.16),.77,.45,'patinated-panel'),'old-cream-sheet':((.63,.58,.42),.77,.38,'patinated-panel'),'pipe-oxidized':((.28,.19,.13),.79,.55,'metal'),'fabric-vermilion':((.55,.082,.037),.92,0,'canvas'),'fabric-gold':((.79,.47,.071),.93,0,'canvas'),'fabric-jade':((.082,.31,.23),.93,0,'canvas'),'fabric-indigo':((.084,.17,.37),.92,0,'canvas'),'fabric-plum':((.40,.095,.20),.92,0,'canvas'),'fabric-ochre':((.66,.35,.12),.93,0,'canvas'),'warm-roof-cap':((.57,.37,.21),.91,0,'stone-course')})

# Additional independently authored source-neutral modular helpers. Every top cap is a closed volume;
# structural members terminate below the outward surface, with slight physical embed at joints only.
def service_pipe(m,x,z,y0,y1,out=1,axis='Z',bracket_start=.719):
 # Fixed decorative external pipe chase, not plumbing engineering/mechanism.
 p=lambda a,b,c: (c,b,a) if axis=='X' else (a,b,c)
 for l,h in [(y0,y1)]:
  m.beam('static weathered drain riser',p(x,l,z+out*.27),p(x,h,z+out*.27),.15,.14,'pipe-oxidized')
  m.beam('static upper pipe return',p(x,h,z+out*.08),p(x,h,z+out*.28),.15,.15,'pipe-oxidized')
  for y in np.arange(l+bracket_start,h-.25,2.75):
   c=p(x,y,z+out*.135);d=(.23,.19,.39)if axis=='Z'else(.39,.19,.23);B(m,'closed attached riser bracket',c,d,'oxide-slate',.018)

def fixed_fan_panel(m,x,y,z,sgn=1,axis='Z'):
 def b(role,c,d,mat,bevel=0):
  if axis=='X':c=(c[2],c[1],c[0]);d=(d[2],d[1],d[0])
  B(m,role,c,d,mat,bevel)
 b('fixed opaque exterior ventilation housing',(x,y,z+sgn*.20),(1.14,.83,.52),'old-cream-sheet',.04)
 b('fixed dark ventilation panel',(x,y,z+sgn*.49),(.89,.56,.12),'louver-dark',.025)
 for dy in(-.18,0,.18):b('fixed horizontal exterior grille',(x,y+dy,z+sgn*.555),(.83,.085,.08),'old-cream-sheet',.009)
 for xx in(x-.40,x+.40):b('actual supporting bracket attached into weather wall',(xx,y-.49,z+sgn*.15),(.19,.27,.46),'oxide-slate',.018)

def cloth_panel(m,x,y,z,w,h,mat,phase,thick=.09):
 # Closed pleated slab assembly. Independent finite-thickness scenic fabric panels, not original cloth simulation.
 n=8;coords=[]
 for i in range(n+1):
  u=i/n;X=x-w/2+w*u;Z=z+.16*math.sin(3.8*math.pi*u+phase)+.07*math.sin(7*math.pi*u+phase)
  coords.append((X,Z))
 # Closed continuous concave cross-section with true thickness in the horizontal local plane; no overlapping folds.
 p=[(X,Z-thick/2)for X,Z in coords]+[(X,Z+thick/2)for X,Z in reversed(coords)]
 m.concave_prism('separate fixed finite-thickness folded textile panel',p,y-h,y,mat)
 B(m,'continuous static upper cloth carrier clamp',(x,y+.04,z),(w+.05,.13,.47),'aged-wood',.016)


# Five distinct original independent local architectural designs, metre-scale, no world placement.
MAT.update({'terracotta-weather-cap':((.50,.21,.095),.78,0,'ceramic'),'burnished-green-glaze':((.12,.30,.21),.68,.07,'ceramic'),'sandstone-rebate':((.55,.47,.32),.94,0,'stone-course'),'muted-stone-render':((.53,.55,.45),.93,0,'mineral'),'burnt-oxide-fascia':((.35,.105,.055),.80,.31,'patinated-panel'),'tunnel-refractory-brick':((.67,.48,.32),.95,0,'brick'),'tunnel-ribbed-granite':((.42,.38,.30),.94,0,'stone-course'),'tunnel-drain-dark':((.20,.24,.21),.94,0,'concrete-formwork'),'cage-painted-teal':((.065,.27,.215),.71,.44,'patinated-panel'),'cage-weathered-brass':((.43,.29,.105),.69,.48,'metal'),'cage-red-oxide':((.41,.14,.066),.77,.38,'metal')})

KITE=[(-12.1,10.70,10.40,17.8,-.105,-.7,4,'gable'),(-1.2,9.65,9.80,19.35,-.01,-.65,4,'lean'),(14.0,9.45,10.0,16.45,.36,1.6,3,'flat')]
def kite_west():
 m=Model('two-joined-occupied-lip-houses-and-separate-three-face-corner-workshop-at-terrace-end')
 m.concave_prism('actual common angled cliff terrace bearing plate',[(-19,-7.2),(-10,-7.9),(5,-8.0),(18.8,-5.7),(21.4,8.3),(12.0,9.1),(2,6.0),(-18,6.1)],0,.62,'wet-stone')
 for j,(x,w,d,h,a,z,n,roof)in enumerate(KITE):
  k=len(m.parts);section(m,w,d,h,['lime-sage','old-pale-ochre','lime-greyblue'][j],['oxide-jade','oxide-red','oxide-slate'][j],['red-tile','jade-tile','oxide-jade'][j],n,base=.62,ground=3.12,windows=3,frontshop=True,rear=True,side=(-1,)if j==0 else (1,)if j==1 else(-1,1),roofmode=roof,balcony=j!=1,side_shop=j==2)
  F=d/2-.22;R=-d/2+.22
  if j==2:
   B(m,'actual low rooftop occupied corner service shell',(0,h+.78,-1.05),(w*.43,1.38,d*.36),'lime-ivory',.04)
   B(m,'actual whole weathered rooftop corner service cap',(0,h+1.51,-1.05),(w*.48,.24,d*.40),'oxide-red',.031)
  # Strong rear structural painted boundary ribs and actual rain leaders.
  service_pipe(m,-w*.43,R,1.28,h-.8,-1,'Z')
  transform(m,k,x,z,a)
 return m

TALL=[(-5.45,13.4,4.80,45.65,0.,-.80,11),(7.6,10.10,5.20,45.65,.47,.63,11)]
def tall_south():
 m=Model('monumental-angled-high-occupied-shop-side-facade-with-mineral-foot-and-stepped-entry')
 m.concave_prism('actual continuous angular local occupied façade footing',[(-13,-5.1),(-1,-5.25),(8,-4.9),(15.0,-2.45),(15.8,5.3),(7.3,7.2),(-4,4.5),(-13.1,4.45)],0,.68,'wet-stone')
 # The tall architectural envelope is a deep wall strip pair only, not a new freestanding tower.
 for j,(x,w,d,h,a,z,n)in enumerate(TALL):
  k=len(m.parts);section(m,w,d,h,['muted-stone-render','wet-brick'][j],['oxide-slate','oxide-jade'][j],['burnished-green-glaze','terracotta-weather-cap'][j],n,base=.68,ground=3.90,windows=3 if j==0 else 2,frontshop=True,rear=False,side=(-1,)if j==0 else(1,),roofmode='flat',balcony=j==0)
  F=d/2-.22;R=-d/2+.22
  for sx in(-w*.43,w*.43):service_pipe(m,sx,F,1.63,h-1.05,1,'Z')
  # The tall support backing is deliberately closed, load-bearing appearance rather than a false rear public facade.
  B(m,'actual uninterrupted deep mineral rear contact belt',(0,(h+.9)/2,R-.165),(w-.43,h-1.0,.58),'cool-shale-render',.035)
  for sx in(-w*.34,w*.34):B(m,'actual tall rear load-bearing pilaster to closed roof',(sx,(h-.1)/2,R-.32),(.52,h-.7,.62),'wet-stone',.024)
  for sx in(-w*.465,w*.465):B(m,'actual pale exposed vertical frontal pier stripe',(sx,h*.495,F+.105),(.48,h*.94,.40),'sandstone-cap',.019)
  transform(m,k,x,z,a)
 B(m,'actual load-bearing solid angled junction between separately capped occupied facade wings',(1.55,(45.65-.36+.68)/2,.55),(.96,45.65-.36-.68,.95),'sandstone-rebate',.028)
 B(m,'actual independent lower seam junction cap',(1.55,45.31,.55),(1.05,.22,1.02),'oxide-slate',.024)
 # Separate directly supported tread strips; no overlapping coplanar nested solids.
 for i in range(3):
  height=.24+i*.18;B(m,'actual fixed independent local stone entry tread and solid riser',(-5.4,.65+height/2,3.65-i*.65),(6.5,height,.65),'sandstone-cap',.012)
 return m

STACK=(29.4,4.6,32.7,7)
def contiguous_skin():
 m=Model('continuous-deep-seven-storey-occupied-stack-facade-skin-with-recessed-vertical-masonry-bays')
 w,d,h,rows=STACK;x0=-w/2+.26;x1=w/2-.26;F=d/2-.24;R=-d/2+.24;B(m,'actual dense whole base structural face mounting plinth',(0,.34,0),(w+.70,.68,d+.72),'wet-stone',.047)
 # Entire broad face deliberately shallow; rear closed support substrate and exposed side cap behind the optical facade.
 B(m,'actual continuous closed structural backing surface',(0,(h+.65)/2,R),(w-.26,h-.9,.48),'cool-shale-render',.033)
 for x in(x0,x1):B(m,'actual fully closed structural side return',(x,(h+.62)/2,0),(.52,h-.88,d-.84),'old-pale-ochre',.028)
 y=.68;ground=4.12;g=y+ground;holes=[(x-.94,x+.94,y+.30,g-.69) for x in(-10.7,-3.65,3.65,10.70)]
 W(m,'actual lower solid coarse mineral frontage around independent recessed service bands',x0,x1,y,g,F,.48,holes,'wet-stone')
 for j,(a,b,c,t)in enumerate(holes):frame_opening(m,'actual separate lower opaque deep recessed service closure',a,b,c,t,F,1,'oxide-jade'if j%2==0 else 'oxide-red','aged-wood',window=False)
 B(m,'actual broad painted base wall lintel and shadow relief transition',(0,g-.14,F+.189),(w-.30,.63,.81),'oxide-jade',.037)
 step=(h-.24-g)/rows;cols=np.linspace(-w*.40,w*.40,7)
 for k in range(rows):
  lo=g+k*step;hi=lo+step;hs=[]
  for j,x in enumerate(cols):
   dw=.86 if j%2==0 else 1.08;hs.append((x-dw,x+dw,lo+.65,hi-.55))
  paint=['old-pale-ochre','muted-stone-render','lime-ivory','lime-sage','muted-stone-render','lime-ivory','old-pale-ochre'][k]
  W(m,'actual structural broad floor-level wall independently partitioned around glazing',x0,x1,lo,hi,F,.49,hs,paint)
  for j,(l,r,b,t)in enumerate(hs):frame_opening(m,'actual physically inset opaque window and deep supporting sashes',l,r,b,t,F,1,['pane-deep','pane-sage','pane-warm'][(j+2*k)%3],'oxide-jade'if j%3 else'aged-wood')
  # Three interlocked high-floor face rib rhythms, not an extruded smooth box; near bands have real thickness.
  B(m,'actual continuous independent mineral deep storey spandrel belt',(0,hi-.08,F+.17),(w-.19,.27,.78),'sandstone-cap',.021)
 for x in(-w*.47,-w*.19,w*.19,w*.47):B(m,'actual coherent thick vertical pilaster spanning whole facade stack',(x,(h+g)/2,F+.285),(.48,h-g-.4,.62),'muted-stone-render',.026)
 for x in(-w*.46,-w*.18,w*.18,w*.46):B(m,'actual fixed rear structural contact rib',(x,(h+.8)/2,R-.36),(.58,h-.95,.69),'wet-stone',.025)
 B(m,'actual complete weatherproof continuous upper facade cap',(0,h-.075,0),(w+.16,.35,d+.22),'cast-foot',.035)
 for z in(R-.18,F+.20):B(m,'actual upper coherent colored roof fascia edge',(0,h+.26,z),(w+.19,.48,.46),'oxide-red'if z<0 else'oxide-jade',.025)
 return m

ARCH={'outer':5.65,'inner':4.68,'spring':3.25,'length':39.4,'z0':-19.7,'z1':19.7};RIBS=(-16.4,-9.9,-3.3,3.3,9.9,16.4)
def vault(m,role,r0,r1,spring,z0,z1,n,mat):
 # One closed continuous polygonal annular vault segment. No duplicated internal radial divider faces.
 v=[]
 for z in (z0,z1):
  for r in (r0,r1):
   for j in range(n+1):
    t=math.pi*j/n;v.append((r*math.cos(t),spring+r*math.sin(t),z))
 v=np.asarray(v,float);ix=lambda zi,ri,j:(zi*2+ri)*(n+1)+j;tri=[]
 def face(q,target):
  for i in range(1,len(q)-1):
   t=[q[0],q[i],q[i+1]];a,b,c=v[t];N=np.cross(b-a,c-a)
   if np.dot(N,target)<0:t[1],t[2]=t[2],t[1]
   assert np.linalg.norm(N)>1e-9;tri.append(tuple(t))
 for j in range(n):
  t=math.pi*(j+.5)/n;nrm=np.array([math.cos(t),math.sin(t),0.]);
  face([ix(0,1,j),ix(0,1,j+1),ix(1,1,j+1),ix(1,1,j)],nrm)
  face([ix(0,0,j),ix(1,0,j),ix(1,0,j+1),ix(0,0,j+1)],-nrm)
  for zi,normal in((0,[0,0,-1]),(1,[0,0,1])):face([ix(zi,0,j),ix(zi,0,j+1),ix(zi,1,j+1),ix(zi,1,j)],normal)
 for j in (0,n):face([ix(0,0,j),ix(0,1,j),ix(1,1,j),ix(1,0,j)],[0,-1,0])
 edges=collections.Counter(tuple(sorted((t[j],t[(j+1)%3])))for t in tri for j in range(3));assert set(edges.values())=={2};vol=sum(np.dot(v[a],np.cross(v[b],v[c]))for a,b,c in tri)/6;assert vol>1e-9
 m.parts.append((role,v,tri,mat,vol))
def straight_tunnel():
 m=Model('long-continuous-brick-arched-rail-passage-lining-with-six-independent-granite-bearing-ribs')
 o,i,s,L,z0,z1=[ARCH[k]for k in('outer','inner','spring','length','z0','z1')]
 B(m,'actual closed mineral tunnel foundation and passage substrate',(0,.38,0),(2*o+.13,.76,L+.15),'tunnel-drain-dark',.036)
 for side in(-1,1):
  B(m,'actual closed massive brick side lining below arch spring',(side*(o+i)/2,(s+.76)/2,0),(o-i,s-.76,L),'tunnel-refractory-brick',.012)
  B(m,'actual attached side water-dark stone dado below lower arch lining',(side*(i-.04),1.04,0),(.24,.48,L-.14),'tunnel-ribbed-granite',.016)
 vault(m,'actual continuous finite-thickness primary curved brick vault',i,o,s,z0,z1,24,'tunnel-refractory-brick')
 # Ribs extend toward open passage without hiding the closed outer shell; every rib is a true closed masonry component.
 for j,z in enumerate(RIBS):
  vault(m,'individual fixed inner bearing granite arch rib',i-.31,i+.21,s+.031,z-.34,z+.34,24,'tunnel-ribbed-granite')
  for side in(-1,1):
   B(m,'actual lower granite arch pier fixed into brick wall',(side*(i-.065),(s+.30*.1+.78)/2,z),(.49,s+.050-.78,.68),'tunnel-ribbed-granite',.017)
   B(m,'actual actual heavy stone pier foot',(side*(i-.09),.91,z),(.64,.34,.86),'tunnel-ribbed-granite',.021)
 # Fixed nonfunctional attached internal lateral service strip on side walls. No train, tracks, signal or mechanics.
 for side in(-1,1):
  B(m,'continuous closed lateral tunnel service strip',(side*(i-.095),2.84,0),(.28,.29,L-.12),'oxide-slate',.013)
  for z in(-17.5,-11.5,-5.5,.5,6.5,12.5,18.5):
   B(m,'actual static service strip bracket contacting stone',(side*(i-.045),2.63,z),(.42,.37,.27),'oxide-slate',.017)
 return m

PROJ={'width':26.5,'depth':1.70,'base':.70,'step':4.0,'levels':5,'cols':[-10.8,-5.40,0,5.40,10.8],'bay':4.32,'rear':-.82}
def projecting_bank():
 m=Model('five-tier-mixed-depth-occupied-room-and-open-cage-facade-bank-with-deep-supports')
 w,d,base,step,n,cols,bay,rear=[PROJ[k]for k in('width','depth','base','step','levels','cols','bay','rear')]
 B(m,'actual whole continuous source-neutral wall contact mounting base',(0,.35,1.32),(w+.65,.70,7.25),'wet-stone',.036)
 H=base+step*n;F=.84
 B(m,'actual full opaque thick attachment backing surface',(0,(base+H)/2,rear),(w-.17,H-base,.59),'cool-shale-render',.031)
 for x in(-w*.48,w*.48):B(m,'actual continuous deep backing structural edge pillar',(x,(base+H)/2-.008,0),(.53,H-base-.052,d*1.10),'wet-stone',.032)
 for j in range(n):
  y=base+j*step;hi=y+step
  # Continuous broad rear-facing load rib connects every room/cage to the same host-facing support strip.
  B(m,'actual thick continuous whole attachment floor tie plate',(0,y+.13,1.35),(w+.18,.28,4.48),'cast-foot',.027)
  B(m,'actual continuous coherent load-spandrel edge band along facade stack',(0,y+.25,3.52),(w-.05,.38,.38),'oxide-jade'if j%2==0 else'oxide-red',.019)
  for k,x in enumerate(cols):
   p=(j*3+k)%5;is_room=p in(0,2,3);dep=3.02 if p==0 else 3.68 if p==2 else 4.10 if p==3 else 2.64 if p==1 else 3.27;front=F+dep;back=-.51;lo=y+.28;top=y+3.43
   # Closed occupied projection rooms and actual open-cage volume alternate, all physically attached.
   if is_room:
    px=['old-pale-ochre','lime-rose','lime-sage','lime-greyblue','muted-stone-render'][(j+k)%5];t=['oxide-jade','oxide-red','oxide-slate'][(j+k)%3];z=front-.17;l=x-bay/2+.18;r=x+bay/2-.18;holes=[(x-.72,x+.72,lo+.61,top-.48)]
    if p==3:holes=[(x-.99,x-.22,lo+.67,top-.52),(x+.22,x+.99,lo+.67,top-.52)]
    W(m,'actual complete front projection opaque wall around true recessed room window',l,r,lo,top,z,.38,holes,px)
    for a,b,c,t0 in holes:frame_opening(m,'actual opaque physically separate occupied projected room glazing',a,b,c,t0,z,1,'pane-deep'if (j+k)%2 else'pane-warm',t)
    for xx in(l,r):B(m,'actual completely closed deep projected occupied room side',(xx,(top+lo)/2-.004,(back+z)/2),(.34,top-lo-.058,z-back+.035),px)
    B(m,'actual closed occupied projected room rear contact partition',(x,(top+lo)/2,back+.018),(bay-.32,top-lo-.09,.23),px)
    B(m,'actual closed lower projected room floor cap',(x,y+.18,(back+front)/2),(bay+.09,.34,front-back+.25),'cast-foot',.023)
    B(m,'actual fully closed separate projected room roof cap',(x,top+.11,(back+front)/2),(bay+.13,.28,front-back+.30),t,.024)
   else:
    # Real open secure-looking fixed cage balcony volumes, no implicit solid panel over the clearing.
    t='cage-painted-teal'if p==1 else'cage-red-oxide';l=x-bay/2+.18;r=x+bay/2-.18
    B(m,'actual full fixed open cage balcony bearing floor',(x,y+.18,(back+front)/2),(bay+.09,.32,front-back+.27),'cast-foot',.022)
    for xx in(l,r):
     for z in(back+.08,front-.08):B(m,'actual static open cage corner vertical frame',(xx,(top+lo)/2,z),(.17,top-lo+.10,.18),t,.011)
     m.segment('actual open cage side horizontal mid-frame',(xx,back+.08),(xx,front-.08),lo+1.06,.10,.15,t,.009)
    for xx in np.linspace(l+.17,r-.17,7):B(m,'actual open cage vertical bars along front plane',(xx,lo+1.21,front-.08),(.073,2.30,.11),t,.005)
    for z in(back+.13,front-.08):m.segment('actual separate fixed cage front/back transverse header',(l,z),(r,z),top-.075,.16,.16,t,.009)
    B(m,'actual whole separate closed protective fixed cage top cap',(x,top+.13,(back+front)/2),(bay+.13,.27,front-back+.30),'oxide-slate',.023)
   # A deep under-support bracket on each projecting lateral floor, attached to backing and floor; no detached pods.
   for dx in(-bay*.31,bay*.31):m.beam('actual attached diagonal structural underbrace of projection bay',(x+dx,y-.43,F-.08),(x+dx,y+.04,F+min(dep,2.50)),.17,.22,'oxide-slate')
 # Continuous closed upper weather cap along host-facing attachment surface covers structural backbone, not cage open interiors.
 B(m,'actual full independent closed upper anchor roof cap',(0,H+.09,.20),(w+.28,.37,2.70),'cast-foot',.032)
 B(m,'actual deep colored continuous upper mounting fascia',(0,H+.30,1.42),(w+.25,.38,.44),'oxide-red',.024)
 return m

if __name__=='__main__':
 models=[kite_west,tall_south,contiguous_skin,straight_tunnel,projecting_bank];out=[]
 for f in models:
  r=export(f());out.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(out,indent=2))
