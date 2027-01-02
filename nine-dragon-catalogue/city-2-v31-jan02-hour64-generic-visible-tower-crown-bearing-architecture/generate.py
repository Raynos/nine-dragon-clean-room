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



# Five original architecture components. None copies a host, world coordinate or source aperture.
MAT.update({'dappled-ivory-mineral':((.73,.69,.55),.89,0,'mineral'),'weathered-jade-terrace':((.14,.34,.25),.78,.12,'ceramic'),'warm-lime-patina':((.62,.45,.30),.92,0,'mineral'),'deep-olive-residential-render':((.34,.40,.31),.91,0,'mineral'),'red-brown-iron-oxide':((.48,.17,.077),.79,.44,'metal'),'aged-brass-cornice':((.51,.33,.10),.70,.55,'metal'),'dark-blue-slate-spandrel':((.21,.28,.33),.90,0,'concrete-formwork')})
def ring_mesh(m,role,outer,inner,y0,y1,mat,n=16,phase=0):
 # Actual closed annular polyprism, central service void; no duplicated interior radial caps.
 assert outer>inner>0 and y1>y0
 v=np.array([(r*math.cos(phase+2*math.pi*k/n),y,r*math.sin(phase+2*math.pi*k/n))for y in(y0,y1)for r in(outer,inner)for k in range(n)],float)
 t=[]
 def quad(a,b,c,d,normal):
  for q in [(a,b,c),(a,c,d)]:
   A,B,C=v[list(q)];nn=np.cross(B-A,C-A);want=normal((A+B+C)/3) if callable(normal)else np.asarray(normal);t.append(q if np.dot(nn,want)>0 else(q[0],q[2],q[1]))
 for i in range(n):
  j=(i+1)%n
  quad(i,j,n+j,n+i,[0,-1,0]);quad(2*n+i,3*n+i,3*n+j,2*n+j,[0,1,0])
  quad(i,2*n+i,2*n+j,j,lambda p:np.array([p[0],0,p[2]]))
  quad(n+i,n+j,3*n+j,3*n+i,lambda p:np.array([-p[0],0,-p[2]]))
 E=collections.Counter(tuple(sorted((q[i],q[(i+1)%3])))for q in t for i in range(3));assert set(E.values())=={2}
 V=sum(np.dot(v[a],np.cross(v[b],v[c]))for a,b,c in t)/6;assert V>0
 m.parts.append((role,v,t,mat,V))
 return m
def rect_ring(m,role,half,inside,y0,y1,mat):
 return ring_mesh(m,role,half*math.sqrt(2),inside*math.sqrt(2),y0,y1,mat,4,math.pi/4)
def rooftop_lookout():
 m=Model('tall-tapered-four-leg-fixed-rooftop-lookout-with-two-bearing-platforms')
 # Integral roof mounting plate and four low solid shoe plinths. Tower is fixed stationary steel only.
 B(m,'continuous local rooftop structural mounting slab',(0,.36,0),(17.8,.72,17.8),'wet-stone',.08)
 for sx in(-1,1):
  for sz in(-1,1):
   a=(sx*6.35,1.12,sz*6.35);b=(sx*2.15,27.0,sz*2.15)
   B(m,'deep existing-role foot shoe',(a[0],.99,a[2]),(2.32,.76,2.32),'sandstone-cap',.12)
   m.beam('large tapered lookout stationary primary leg',a,b,.75,.92,'red-brown-iron-oxide')
   B(m,'individual bronze lower leg junction seat',(a[0],1.28,a[2]),(1.36,.37,1.44),'aged-brass-cornice',.045)
 # Across four faces, diagonals and deep horizontal ties follow actual structure but independently sized.
 def pt(sx,sz,y):
  f=(y-1.12)/(27-1.12);a=6.35+(2.15-6.35)*f;return (sx*a,y,sz*a)
 for lo,hi in[(1.62,7.9),(8.2,13.65),(14.1,19.75),(20.1,25.8)]:
  for axis in(0,1):
   for sg in(-1,1):
    f=lambda side,y:pt(side,sg,y) if axis==0 else pt(sg,side,y)
    m.beam('large exterior wind bracing diagonal on fixed leg assembly',f(-1,lo),f(1,hi),.26,.43,'oxide-red')
    m.beam('bronze weathered horizontal structural cross tie',f(-1,lo+.12+axis*.085),f(1,lo+.12+axis*.085),.27,.45,'aged-bronze')
 # Two separate open ring deck surfaces, each around original-role legs with actual intentional shaft void.
 for half,inside,y in[(6.05,3.25,8.12),(4.75,2.25,17.20)]:
  rect_ring(m,'closed continuous open-center steel and timber bearing deck',half,inside,y-.44,y,'aged-wood')
  rect_ring(m,'deep ring edge fascia beneath platform',half+.11,inside-.04,y-.60,y-.43,'oxide-jade')
  for z in(-half+.14,half-.14):m.rail((-half+.22,z),(half-.22,z),y+.01,1.10,'oxide-red',1.0)
  for x in(-half+.15,half-.15):m.rail((x,-half+.30),(x,half-.30),y+.018,1.10,'oxide-slate',1.0)
 B(m,'fixed upper structural squared bearing head without rotor',(0,27.15,0),(5.0,.76,5.0),'oxide-red',.10)
 return m

BACK=[(-8.0,10.7,15.30,-.32,-.08), (3.9,10.8,18.7,.055,.23), (14.40,7.85,13.75,.43,2.15)]
def blind_rim():
 m=Model('three-angled-opaque-mineral-occupied-backs-with-weathered-ring-edge-bands')
 # A full mounting plate beneath the separate blind bodies, no invented openings.
 m.concave_prism('continuous ring edge local mounting slab',[(-15.4,-4.6),(8,-5.4),(17,-2.2),(20,6.5),(4,8.0),(-15.4,6.9)],0,.65,'wet-stone')
 for j,(x,w,h,a,z) in enumerate(BACK):
  s=len(m.parts);d=6.0+(j%2)*.9;top=.65+h
  body=['dappled-ivory-mineral','deep-olive-residential-render','warm-lime-patina'][j]
  B(m,'continuous closed nonfenestrated occupied house backside body',(0,.65+h/2,0),(w,h,d),body,.045)
  for sg in(-1,1):
   F=sg*d/2
   # Broad thick ledges and weather-channel construction, no doors, windows or lamps.
   for n in range(1,5):
    y=.65+h*n/5
    B(m,'continuous raised mineral construction storey belt',(0,y,F+sg*.10),(w-.27,.30,.35),'sandstone-cap'if j!=1 else'weathered-jade-terrace',.028)
   for u in(-w*.40,0,w*.40):
    B(m,'broad continuous vertical weathered structural pier return',(u,.65+h/2+.02,F+sg*.147),(.72,h-.55,.42),'wet-stone'if j==1 else'cast-foot',.035)
   # Broad irregular differently finished solid opaque lower plinth and upper fascia.
   B(m,'deep contrasting mineral foot band',(0,1.40,F+sg*.18),(w-.16,1.48,.54),'wet-stone',.03)
   B(m,'wide tiled corbel underside and top weather band',(0,top-.40,F+sg*.22),(w-.11,.79,.62),'weathered-jade-terrace',.035)
  B(m,'whole continuous closed structural roof cap',(0,top+.17,0),(w+.22,.44,d+.38),'cast-foot',.05)
  # Color only parapet strips, roof plane physically continuous underneath.
  for sg in(-1,1):B(m,'broad weathered opaque roof lip',(0,top+.58,sg*(d/2+.08)),(w+.23,.45,.29),'oxide-jade'if j!=2 else'oxide-red',.027)
  transform(m,s,x,z,a)
 return m

GATE=dict(w=18.6,d=9.4,base=.62,clear=6.0,height=5.5,upper=12.7)
def occupied_gateway():
 m=Model('deep-occupied-over-street-gatehouse-on-two-red-bronze-bearing-feet')
 w,d,base,c,h,H=[GATE[k]for k in('w','d','base','clear','height','upper')];F=d/2-.23;R=-F;top=base+h
 B(m,'continuous street granite bearing base',(0,base/2,0),(w+.42,base,d+1.25),'wet-stone',.05)
 for sg in(-1,1):
  x=sg*(w+c)/4;wid=(w-c)/2
  B(m,'actual full-depth bearing foot brick mass',(x,base+h/2,0),(wid,h,d-.30),'dark-brick',.045)
  B(m,'actual projecting heavy red entrance pillar',(sg*(c/2+.17),base+h/2,F+.25),(.64,h-.10,.63),'oxide-red',.04)
  B(m,'actual projecting heavy rear red entrance pillar',(sg*(c/2+.19),base+h/2,R-.25),(.67,h-.09,.63),'oxide-jade',.04)
  for ss in(-1,1):
   B(m,'opaque weathered stone base cladding',(x,base+.72,ss*(d/2-.05)),(wid-.22,1.4,.40),'wet-stone',.028)
 B(m,'closed independent through-portal bearing lintel and whole upper floor',(0,top+.42,0),(w+.18,.86,d+.20),'oxide-red',.045)
 for sg in(-1,1):B(m,'large attached brass distinction lower transfer beam',(0,top+.62,sg*(d/2+.14)),(w+.32,.31,.42),'aged-brass-cornice',.04)
 # First floor independent front/rear/side walls, true apertures, recessed generic dark non-emissive panes.
 y0=top+.85;step=(H-y0-.21)/2
 for j in range(2):
  lo=y0+j*step;hi=lo+step
  for z,sg in((F,1),(R,-1)):
   hs=[(x-.65,x+.65,lo+.72,hi-.52)for x in np.linspace(-w*.40,w*.40,6)]
   W(m,'actual full occupied upper cut window wall',-w/2+.26,w/2-.26,lo,hi,z,.46,hs,'lime-sage' if j else 'dappled-ivory-mineral')
   for k,(a,b,c0,e) in enumerate(hs):frame_opening(m,'separate solid matte occupied recessed window',a,b,c0,e,z,sg,'pane-sage'if(k+j)%2 else 'pane-warm','aged-wood')
   B(m,'full architectural storey belt above passage',(0,hi-.04,z+sg*.15),(w-.16,.25,.48),'sandstone-cap',.018)
  for sg in(-1,1):
   x=sg*(w/2-.25);hs=[(-2.55,-1.27,lo+.72,hi-.52),(1.27,2.55,lo+.72,hi-.52)]
   W(m,'full exposed upper end side with isolated recesses',R+.25,F-.25,lo,hi,x,.46,hs,'lime-rose','X')
   for a,b,c0,e in hs:frame_opening(m,'separate side recessed windows',a,b,c0,e,x,sg,'pane-deep','oxide-jade','X')
 B(m,'whole closed upper flat structural roof',(0,H,0),(w+.36,.43,d+.41),'cast-foot',.048)
 for z in(-d/2,d/2):B(m,'whole colored outer roof lip',(0,H+.36,z),(w+.41,.37,.43),'oxide-jade',.035)
 for x in(-w/2,w/2):B(m,'return roof lip',(x,H+.355,0),(.29,.34,d-.53),'oxide-red',.022)
 return m

POD=dict(w=26.4,d=23.5,h=15.60,base=.68)
def opaque_podium():
 m=Model('three-level-opaque-tower-podium-bearing-collar-with-deep-recessed-spandrel-bays')
 w,d,H,base=[POD[k]for k in('w','d','h','base')]
 B(m,'broad independent foundation or mounting transfer plate',(0,base/2,0),(w+.8,base,d+.7),'wet-stone',.10)
 # Structural only, intentionally no source office glazing or window fields.
 B(m,'completely opaque generic load transfer podium core mass',(0,(base+H)/2,0),(w,H-base,d),'dark-blue-slate-spandrel',.13)
 for sg in(-1,1):
  for axis in('Z','X'):
   F=sg*(d/2 if axis=='Z'else w/2);L=w if axis=='Z'else d
   def local(role,x,y,q,dx,dy,dz,mat,bevel=.03):
    pp=(x,y,q)if axis=='Z'else(q,y,x);dd=(dx,dy,dz)if axis=='Z'else(dz,dy,dx);B(m,role,pp,dd,mat,bevel)
   for j in range(3):
    lo=base+(H-base)*j/3;hi=base+(H-base)*(j+1)/3
    for k in range(5):
     xx=(k-2)*L/5
     local('actual broad set-back opaque mineral spandrel panel',xx,(lo+hi)/2,F+sg*.09,L/5-.51,hi-lo-1.23,.23,['dappled-ivory-mineral','warm-lime-patina','deep-olive-residential-render'][(j+k)%3],.05)
    local('continuous thick bronze and mineral load tie fascia',0,hi-.13,F+sg*.15,L-.68,.51,.52,'aged-brass-cornice'if j==2 else'oxide-jade',.06)
    for xx in np.linspace(-L*.43,L*.43,6):local('deep actual raised load-bearing vertical pilaster',xx,(lo+hi)/2,F+sg*.34,.63,hi-lo-.59,.70,'sandstone-cap',.035)
 B(m,'full independent continuous upper bearing platform cap',(0,H+.22,0),(w+.52,.54,d+.50),'cast-foot',.075)
 return m

# Four rings spread upwards; real open central mount / services; the historic original windows are outside this scope.
NECK=[(9.2,5.1,0.70,3.8),(11.5,5.195,3.77,6.96),(13.25,5.29,6.93,10.14),(15.1,5.385,10.11,13.4)]
def stepped_neck():
 m=Model('four-step-opaque-faceted-expanding-upper-tower-load-neck-with-bronze-collars')
 ring_mesh(m,'deep continuous full annular lower mounting plate',9.58,5.02,0,.72,'wet-stone',16)
 for j,(r,i,lo,hi)in enumerate(NECK):
  ring_mesh(m,'actual thick annular opaque structural neck course',r,i,lo,hi,['deep-olive-residential-render','dappled-ivory-mineral','warm-lime-patina','dappled-ivory-mineral'][j],16)
  # Different heights, no same-plane overlapping surfaces; caps spread out into visible shoulders.
  ring_mesh(m,'actual attached thick metallic lower collar',r+.38,i-.06,lo+.12,lo+.51,'aged-brass-cornice',16)
  ring_mesh(m,'actual wide closed upper stone step lip',r+.46,i-.08,hi-.25,hi+.075,'sandstone-cap',16)
  # Raised external vertical weathered ribs on each facet, not any openings, lamps or crown glass.
  for k in range(16):
   a=(k+.5)*math.pi/8;rho=r*math.cos(math.pi/16);L=2*r*math.sin(math.pi/16)
   m.box('actual integral projecting opaque stepped load rib',((rho+.045)*math.cos(a),(lo+hi)/2,(rho+.045)*math.sin(a)),(.48,hi-lo-.79,.38),'weathered-jade-terrace',.028,a-math.pi/2)
 return m

if __name__=='__main__':
 models=[rooftop_lookout,blind_rim,occupied_gateway,opaque_podium,stepped_neck];out=[]
 for f in models:
  r=export(f());out.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(out,indent=2))
