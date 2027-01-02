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
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181,'stone-course':233,'concrete-formwork':257,'patinated-panel':271,'runoff-cast':311,'oxidized-plate':347}[kind]); n=80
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
    elif kind=='runoff-cast':
        # Large variable-width rain and mineral streaks, broad formwork seams and quiet fine grain.
        veins=.53*np.sin(u*5+.45*np.sin(v*2))+.26*np.sin(u*11+.25*np.sin(v*3))+.21*np.sin(u*17+.17*np.cos(v*2))
        runoff=np.clip(.7*veins+.5*bands+.11*micro-.08,0,.88)
        stain=np.clip(.75*bands+.65*directional-.17,0,.7)
        seam=np.clip((abs(np.sin(v*2))-.988)*72,0,1)
        base=np.clip(.91+.13*bands-.31*runoff-.14*stain-.085*seam+.024*nse,.36,1.07)
        B=np.stack([base*(1+.065*stain),base*(.99-.095*stain),base*(.95-.20*stain)],-1)
        height=.055*micro+.055*runoff-.075*seam+.019*nse
        rough=np.clip(.81+.14*runoff+.09*stain+.055*seam,.69,1.)
    elif kind=='oxidized-plate':
        # Each cyclic tile combines exposed dark ferric paint and independently weathered ochre rust.
        rust=np.clip((bands*.76+directional*.31+.18*micro+.14)*1.65,0,1)
        streak=np.maximum(0,.55*np.sin(u*12+.35*np.sin(v*2))+.35*directional-.36)
        base=np.clip(.88+.115*bands-.22*rust-.12*streak+.022*nse,.32,1.02)
        cold=np.array([.70,.79,.80]);warm=np.array([.97,.54,.27]);B=base[:,:,None]*((1-rust[:,:,None])*cold+rust[:,:,None]*warm)
        height=.065*micro+.14*rust-.045*streak+.018*nse
        rough=np.clip(.65+.24*rust+.08*streak,.55,.98);metal=np.clip(.91-.6*rust,.28,.94)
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
    strength=2.5 if kind in ('brick','mineral','stone-course','concrete-formwork','runoff-cast') else 2.0
    norm=np.stack([-du*strength,-dv*strength,np.ones_like(du)],-1);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    albedo=np.uint8(np.clip(B,0,1)**(1/2.2)*255+.5);normal=np.uint8(np.clip(norm*.5+.5,0,1)*255+.5);orm=np.uint8(np.clip(np.stack([np.ones_like(rough),rough,metal],-1),0,1)*255+.5)
    # Re phase periodic mortar/stone tiles as an exact three-channel cyclic shift. This
    # preserves every original map texel and aligns base color, normal and ORM; the repeat
    # boundary is placed at an ordinary lower-gradient texel before packing.
    if kind in ('brick','stone-course','mineral','ceramic','metal','wood','glass','canvas','concrete-formwork','patinated-panel','runoff-cast','oxidized-plate'):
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
    data[0].append(p);data[1].append(normal);data[2].append(p[axes]/(2.1 if MAT[material][3] in ('brick','stone-course') else 6.2 if MAT[material][3] in ('runoff-cast','oxidized-plate') else 3.4 if MAT[material][3] in ('mineral','concrete-formwork') else 3.5 if MAT[material][3]=='glass' else 2.0 if MAT[material][3]=='patinated-panel' else 1.3))
    f=.92+.04*math.sin(p[0]*.59+p[2]*.71+p[1]*.3)+.028*math.sin(1.7*p[1]+pidx*.04)
    if MAT[material][3] in ('mineral','brick','stone-course','concrete-formwork','runoff-cast'):f-=.17*math.sin(p[0]*.66+p[1]*.11+p[2]*.17)**2+.055*math.sin(p[1]*.45)**2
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



# Four modular architectural systems, locally authored metre-space; generic and self-contained.
MAT.update({
 'old-forest-enamel':((.085,.215,.17),.72,.45,'patinated-panel'),
 'red-lacquer-steel':((.42,.115,.067),.69,.38,'oxidized-plate'),
 'dark-bronze':((.16,.105,.054),.61,.57,'metal'),
 'warm-brass':((.58,.35,.109),.51,.66,'metal'),
 'blackened-steel':((.047,.062,.064),.76,.58,'metal'),
 'mineral-ochre':((.58,.46,.31),.88,0,'concrete-formwork'),
 'warm-sheet-copper':((.48,.275,.13),.68,.54,'oxidized-plate'),
 'aged-panel-wood':((.29,.13,.065),.85,0,'wood'),
 'warm-oiled-oak':((.50,.28,.116),.79,0,'wood'),
 'cool-steel-sheet':((.18,.25,.25),.69,.47,'patinated-panel'),
 'dark-zinc':((.115,.17,.169),.78,.53,'metal'),
 'warm-glazed-lens':((.62,.49,.27),.34,.05,'glass'),
 'recess-dark':((.025,.041,.039),.91,0,'mineral'),
 'dark-weathered-roof':((.12,.24,.23),.77,.45,'patinated-panel'),
 'edge-protected-copper':((.37,.15,.063),.65,.51,'oxidized-plate'),
 'sage-zinc-sheet':((.25,.38,.28),.69,.38,'patinated-panel'),
 'pale-stone-plinth':((.54,.52,.41),.93,0,'stone-course'),
})
def B(m,role,c,d,mat,b=.025): m.box(role,c,d,mat,b)
def rod(m,role,a,b,r,mat,n=12):
 a=np.asarray(a,float);b=np.asarray(b,float);u=unit(b-a);v=unit(np.cross(u,[0,1,0] if abs(u[1])<.9 else [0,0,1]));w=np.cross(u,v)
 V=[list(p+r*(v*math.cos(k*2*math.pi/n)+w*math.sin(k*2*math.pi/n)))for p in (a,b)for k in range(n)]
 m.solid(role,V,[list(range(n)),list(range(n,2*n))]+[[k,(k+1)%n,(k+1)%n+n,k+n]for k in range(n)],mat)
# Original local dimensions intentionally not copied from any existing level.
MAT.update({
 'stained-buff-mineral':((.35,.23,.115),.93,0,'runoff-cast'),
 'deep-umber-mineral':((.12,.073,.039),.94,0,'runoff-cast'),
 'grey-olive-mineral':((.22,.26,.15),.93,0,'concrete-formwork'),
 'slate-jade-ceramic':((.025,.14,.09),.75,.05,'ceramic'),
 'deep-salmon-oxide':((.40,.12,.055),.79,.32,'oxidized-plate'),
 'patinated-bronze-shoe':((.22,.13,.045),.72,.58,'patinated-panel'),
})
def bb(m,role,x0,x1,y0,y1,z0,z1,mat,bev=.04):
 assert x1>x0 and y1>y0 and z1>z0,(role,x0,x1,y0,y1,z0,z1)
 B(m,role,((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0),mat,bev)
def cap(m,x,z,y,w,d,h,mat):
 B(m,'stepped bearing head',(x,y+h/2,z),(w,h,d),mat,.09)
def plinth(m,x,z,y,w,d):
 B(m,'mineral footing',(x,y+.48,z),(w+.56,.96,d+.56),'deep-umber-mineral',.13)
 B(m,'dark waterline ceramic collar',(x,y+1.105,z),(w+.19,.28,d+.19),'slate-jade-ceramic',.06)
def pier(m,x,z,y,w,d,h,mat='stained-buff-mineral'):
 # Solid load-bearing mass with stepped authentic casting joints; no perforation inside.
 plinth(m,x,z,y,w,d)
 B(m,'continuous broad bearing pier',(x,y+1.26+(h-2.23)/2,z),(w,h-2.23,d),mat,.11)
 cap(m,x,z,y+h-.95,w+.31,d+.31,.95,'deep-umber-mineral')
 # Shallow perimeter reveals: four raised ribs at corners, inset course straps.
 for xx in [-1,1]:
  for zz in [-1,1]:
   B(m,'corner mineral pilaster',(x+xx*(w/2-.14),y+1.35+(h-2.51)/2,z+zz*(d/2-.02)),(.30,h-2.51,.20),'grey-olive-mineral',.025)
 for q in range(1,int(h/5.2)+1):
  yy=y+1.52+q*4.7
  if yy<y+h-1.2:
   for zz in [-1,1]:
    B(m,'casting joint shallow belt',(x,yy,z+zz*(d/2+.03)),(w-.38,.15,.09),'deep-umber-mineral',.015)
   for xx in [-1,1]:
    B(m,'casting joint side belt',(x+xx*(w/2+.03),yy,z),(.09,.15,d-.38),'deep-umber-mineral',.015)
def long_girder(m,a,b,width,depth,mat='deep-steel'):
 m.beam('solid central girder web',a,b,width*.30,depth*.74,mat)
 vv=np.array(a);ww=np.array(b)
 for e in [-1,1]:
  rr=[0,e*depth*.425,0]
  m.beam('upper or lower broad girder flange',vv+rr,ww+rr,width,depth*.15,'deep-salmon-oxide')
def twin_portal():
 m=Model('twin-stepped-tapered-mineral-transfer-tower-and-double-crossheads')
 # Three substantial slightly tapering tower stages, massive crosshead between paired legs.
 H=[17,19,16];W=[3.0,2.70,2.35]
 for x in [-4.65,4.65]:
  y=0
  for i,(h,w) in enumerate(zip(H,W)):
   pier(m,x,0,y,w,w,h,['stained-buff-mineral','grey-olive-mineral','stained-buff-mineral'][i]);y+=h
 # Wide two independent crosshead blocks; center and exterior clearance remain open.
 for y,h,d in [(32.0,2.4,3.5),(52.25,2.1,4.9)]:
  B(m,'solid monumental paired-pier crosshead',(0,y,0),(13,h,d),'grey-olive-mineral',.12)
  for z in [-d/2-.06,d/2+.06]:
   B(m,'crosshead ochre edge fascia',(0,y+.62,z),(12.64,.45,.21),'deep-umber-mineral',.055)
   for x in [-4.7,0,4.7]:
    B(m,'cast crosshead seam plate',(x,y-.27,z),(.49,1.1,.16),'slate-jade-ceramic',.035)
   for x in [-5.6,-3.7,3.7,5.6]:
    B(m,'deep riveted bearing shoe',(x,y-.68,z),(.62,.85,.30),'deep-salmon-oxide',.057)
    for xx in [-.17,.17]:
     for yy in [-.22,.22]:rod(m,'dark bolted shoe head',(x+xx,y-.68+yy,z-.17),(x+xx,y-.68+yy,z+.17),.075,'black-iron',8)
 for x in [-1.5,1.5]:
  B(m,'upper isolated support saddle',(x,53.62,0),(1.28,.64,2.8),'patinated-bronze-shoe',.06)
 return m
def offset_transfer():
 m=Model('raised-four-sided-service-pavilion-with-deep-steel-bearing-plinth-and-ceramic-crown')
 # Separate raised base, closed occupied pavilion and real inset glazing; no access/collision claim.
 W,D=8.8,7.4;Y=2.68;H=5.1;T=.38
 bb(m,'opaque stepped cast foundation',-W/2-.35,W/2+.35,0,1.10,-D/2-.30,D/2+.30,'deep-umber-mineral',.12)
 bb(m,'deep raised oxidized steel plinth',-W/2-.27,W/2+.27,1.11,Y,-D/2-.24,D/2+.24,'deep-salmon-oxide',.09)
 for z in [-D/2-.29,D/2+.29]:
  B(m,'bearing block front face band',(0,1.43,z),(W+.31,.28,.17),'patinated-bronze-shoe',.02)
  for x in [-3.5,-1.8,0,1.8,3.5]:
   B(m,'vertical stiffener on raised plinth',(x,1.91,z),(.19,1.0,.23),'deep-steel',.018)
 for x in [-W/2-.29,W/2+.29]:
  B(m,'bearing block return band',(x,1.43,0),(.17,.28,D+.24),'patinated-bronze-shoe',.02)
 # Distinct front/back and side wall long axes; recessed panes close all nominal window holes.
 def face(L,turn,z,n):
  def b(role,x0,x1,y0,y1,z0,z1,mat,bev=.015):
   x=(x1+x0)/2;q=(z0+z1)/2;mx=x*math.cos(turn)-q*math.sin(turn);mz=x*math.sin(turn)+q*math.cos(turn)
   m.box(role,(mx,(y0+y1)/2,mz),(x1-x0,y1-y0,z1-z0),mat,bev,turn)
  w=L/2;bay=L/n;a=Y+.86;c=Y+H-1.02
  b('thick weathered sill wall',-w,w,Y+.014,a,z-T,z,'stained-buff-mineral')
  b('deep mineral upper lintel',-w,w,c,Y+H-.015,z-T,z,'grey-olive-mineral')
  prev=-w
  for i in range(n):
   mid=-w+(i+.5)*bay;hw=bay*.32;lo,hi=mid-hw,mid+hw
   b('solid window jamb',prev+.002,lo-.002,a+.004,c-.003,z-T,z,'grey-olive-mineral');prev=hi
   b('fully closed recessed smoke glazing',lo-.012,hi+.012,a-.010,c+.010,z-.24,z-.19,'charcoal-glazing',.006)
   for x in [lo+.06,mid,hi-.06]:
    b('deep patinated mullion',x-.045,x+.045,a+.04,c-.04,z-.145,z+.01,'dark-bronze',.004)
   for yy in [a+.075,c-.075,a+1.40]:
    b('anchored recessed window rail',lo+.10,hi-.10,yy-.035,yy+.035,z-.13,z+.018,'dark-bronze',.004)
   b('projecting wet ceramic sill',lo-.085,hi+.085,a-.092,a-.020,z+.004,z+.25,'slate-jade-ceramic',.009)
   if i%2==0:
    b('closed shallow warm blind',lo+.11,hi-.11,c-.66,c-.13,z-.18,z-.16,'ivory-blind',.003)
  b('last solid bearing jamb',prev+.002,w-.002,a+.004,c-.003,z-T,z,'grey-olive-mineral')
  b('aged ceramic lower plinth strip',-w+.025,w-.025,Y+.09,Y+.33,z+.005,z+.14,'slate-jade-ceramic')
  b('deep upper copper drip line',-w+.025,w-.025,Y+H-.43,Y+H-.11,z+.007,z+.18,'patinated-bronze-shoe')
 for turn,z,L,n in [(0,D/2,W,3),(math.pi,D/2,W,3),(math.pi/2,W/2,D-.78,2),(-math.pi/2,W/2,D-.78,2)]: face(L,turn,z,n)
 bb(m,'closed upper mineral roof slab',-W/2-.31,W/2+.31,Y+H,Y+H+.32,-D/2-.26,D/2+.26,'deep-umber-mineral',.1)
 for z in [-D/2-.22,D/2+.22]: B(m,'roof edge oxidized flashing',(0,Y+H+.41,z),(W+.56,.16,.13),'deep-salmon-oxide',.016)
 for x in [-W/2-.25,W/2+.25]: B(m,'roof side flashing',(x,Y+H+.42,0),(.13,.17,D+.22),'deep-salmon-oxide',.016)
 return m
def fin_bank():
 m=Model('three-storey-deep-buttress-fin-bank-and-inward-offset-bearing-returns')
 # Four parallel 48 m tall thin fins, alternating deep and narrow opposing returns, whole original role.
 for i,z in enumerate([-8.7,-3.0,3.0,8.7]):
  d=[7.0,8.5,8.0,7.4][i]
  for j,y in enumerate([0,16.4,32.4]):
   h=[16.4,16.0,16.0][j]
   bb(m,'deep mineral compression fin',-d/2,d/2,y+.04,y+h-.04,z-.53,z+.53,'stained-buff-mineral' if i%2 else 'grey-olive-mineral')
   for e in [-1,1]:
    B(m,'vertical fin edge dark mineral batten',(e*(d/2-.2),y+h/2,z),(0.39,h-.17,1.15),'deep-umber-mineral',.035)
    B(m,'weathered course collar',(0,y+h-.3,z+e*.57),(d-.65,.25,.13),'slate-jade-ceramic',.018)
   # Adjacent narrow returns step outward with height while leaving the main bays clear.
   wd=2.2+j*1.05+(.2 if i%2 else 0)
   x=7.2+j*.3
   bb(m,'separate offset fin-side structural return',x-wd/2,x+wd/2,y+.04,y+h-.04,z-.46,z+.46,'deep-umber-mineral')
  B(m,'caps to broad fin',(0,48.9,z),(d+.40,1.0,1.48),'grey-olive-mineral',.065)
  for yy in [16.15,32.15,48.1]:
   B(m,'large weathered steel transfer cap',(0,yy,z),(d+.10,.44,1.22),'deep-salmon-oxide',.055)
  B(m,'footing beam tie',(4.8,-.45,z),(14.0,.90,1.53),'deep-umber-mineral',.1)
  # Long diagonal supporting struts carry local returns only; do not cross the major transverse gap.
  m.beam('steel inclined fin bearing strut',(3.1,1.8,z),(7.8,10.2,z),.45,.68,'deep-salmon-oxide')
  m.beam('steel return secondary tie',(5.4,15.5,z),(8.37,15.5,z),.55,.68,'deep-steel')
 return m
def shear_portal():
 m=Model('four-level-stepped-mineral-sidewall-and-open-column-portal-spine')
 # Four vertical levels, increasing blind wall length and single continuous column.
 heights=[17.0,16.2,17.2,9.3];y=0
 for i,h in enumerate(heights):
  W=7.3+i*.85
  pier(m,5.3,-1.5,y,2.82-i*.22,2.78-i*.20,h,'stained-buff-mineral')
  bb(m,'enclosing deep shear wall',-7.3,-7.3+W,y+.035,y+h-.035,1.6,2.6,'grey-olive-mineral')
  bb(m,'narrow perpendicular wall return',-7.98,-7.3,y+.035,y+h-.035,-.85,1.55,'deep-umber-mineral')
  # True open middle passage, capped by overhead lintel; no mural pretending an aperture.
  xx=-7.3+W+.05
  bb(m,'overhead clear portal lintel',xx,4.04,y+h-1.65,y+h-.20,1.56,2.65,'deep-umber-mineral')
  for z in [1.54,2.68]:
   B(m,'wide damp lower wall plinth',(-7.3+W/2,y+.36,z),(W-.15,.59,.16),'slate-jade-ceramic',.025)
   B(m,'upper wall rim stripe',(-7.3+W/2,y+h-.45,z),(W-.14,.32,.15),'deep-umber-mineral',.022)
   for xx in np.arange(-6.7,-7.3+W-.25,2.0):
    B(m,'tall mineral wall rib',(float(xx),y+h/2,z),(.21,h-1.2,.13),'stained-buff-mineral',.02)
  B(m,'asymmetric deep bearing slab',(-1.2,y+h,0),(13.5+i*.6,.66,5.8+i*.23),'grey-olive-mineral',.075)
  B(m,'exterior edge band',(-1.2,y+h-.08,-(5.8+i*.23)/2-.07),(13.2+i*.6,.48,.18),'deep-umber-mineral',.03)
  for x in [-5.5,-1.5,4.5]: B(m,'separate edge shoe underside',(x,y+h-.56,-2.45),(.66,.54,.75),'deep-salmon-oxide',.06)
  y+=h+.33
 return m
if __name__=='__main__':
 rows=[export(fn())for fn in (twin_portal,offset_transfer,fin_bank,shear_portal)]
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2)+'\n')
 print([(r['file'],r['triangles'],r['bytes'])for r in rows])
