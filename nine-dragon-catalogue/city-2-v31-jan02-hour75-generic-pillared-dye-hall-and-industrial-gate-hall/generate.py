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
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181,'stone-course':233,'concrete-formwork':257,'patinated-panel':271,'runoff-cast':311,'oxidized-plate':347}[kind]); n=128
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
    data[0].append(p);data[1].append(normal);data[2].append(p[axes]/(.79 if material=='civic-worn-floor' else .92 if material=='hall-worn-brick-floor' else 2.1 if MAT[material][3] in ('brick','stone-course') else 6.2 if MAT[material][3] in ('runoff-cast','oxidized-plate') else 3.4 if MAT[material][3] in ('mineral','concrete-formwork') else 3.5 if MAT[material][3]=='glass' else 2.0 if MAT[material][3]=='patinated-panel' else 1.3))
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
  b=texindices[t];mat={'name':name,'pbrMetallicRoughness':{'baseColorFactor':[*factor,1], 'baseColorTexture':{'index':b},'metallicRoughnessTexture':{'index':b+2},'metallicFactor':metal,'roughnessFactor':rough},'normalTexture':{'index':b+1,'scale':.25 if t=='glass' else .72},'doubleSided':False,'alphaMode':'OPAQUE'};
  if name.startswith('luminous-'):mat['emissiveFactor']=[min(1.,x*.72) for x in factor]
  materials.append(mat)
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
def ring_sector(m,role,c,r0,r1,y0,y1,a,b,mat,r0top=None,r1top=None,n=1):
 x,z=c;r0top=r0 if r0top is None else r0top;r1top=r1 if r1top is None else r1top
 for i in range(n):
  A=a+(b-a)*i/n;C=a+(b-a)*(i+1)/n
  def p(r,t,y):return [x+r*math.cos(t),y,z+r*math.sin(t)]
  vs=[p(r0,A,y0),p(r1,A,y0),p(r1,C,y0),p(r0,C,y0),p(r0top,A,y1),p(r1top,A,y1),p(r1top,C,y1),p(r0top,C,y1)]
  m.solid(role,vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
def annular_z(m,role,cy,r0,r1,z0,z1,n,mat,outer_square=None):
 for i in range(n):
  a=i*2*math.pi/n;b=(i+1)*2*math.pi/n
  def p(r,t,z):return [r*math.cos(t),cy+r*math.sin(t),z]
  ro=lambda t:r1 if outer_square is None else outer_square/max(abs(math.sin(t)),abs(math.cos(t)))
  vs=[p(r0,a,z0),p(ro(a),a,z0),p(ro(b),b,z0),p(r0,b,z0),p(r0,a,z1),p(ro(a),a,z1),p(ro(b),b,z1),p(r0,b,z1)]
  m.solid(role,vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
def sloped_panel(m,role,x0,x1,y0,y1,z0,z1,thick,mat):
 V=[[x,y,z]for dy in (0,thick)for x,y,z in ((x0,y0,z0),(x1,y0,z0),(x1,y1,z1),(x0,y1,z1))];V=[[x,y+(thick if i>=4 else 0),z]for i,(x,y,z)in enumerate(V)]
 m.solid(role,V,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
MAT.update({
'ochre-mineral-render':((.67,.45,.25),.83,0,'runoff-cast'),
'aged-cool-lime':((.47,.53,.41),.87,0,'runoff-cast'),
'deep-cement':((.31,.28,.21),.91,0,'concrete-formwork'),
'plaster-terracotta':((.46,.24,.15),.85,0,'runoff-cast'),
'green-ceramic-oxide':((.084,.37,.23),.57,.03,'ceramic'),
'tea-cream-ceramic':((.61,.55,.38),.7,0,'ceramic'),
'aged-solid-blind':((.43,.32,.19),.81,0,'wood'),
'green-folding-steel':((.1,.28,.23),.67,.49,'patinated-panel'),
'copper-worn-zinc':((.44,.25,.10),.58,.49,'oxidized-plate'),
'deep-worn-bronze':((.32,.16,.06),.70,.56,'patinated-panel'),
'jade-weathered-wood':((.09,.23,.17),.86,0,'wood')
})
def facebox(m,role,cx,cz,a,x,y,z,w,h,d,mat,b=0):
    c=math.cos(a);s=math.sin(a)
    m.box(role,(cx+x*c-z*s,y,cz+x*s+z*c),(w,h,d),mat,b,a)
def splitwall(m,cx,cz,a,wide,y0,y1,z,holes,mat,depth=.36,glass='charcoal-glazing',frontTrim=True):
    # Exact generic orthogonal decomposition of opaque wall around literal local rectangles.
    # aperture solid material is inset behind wall; no coplanar double faces.
    xx=sorted(set([-wide/2,wide/2]+[v for A in holes for v in (A[0],A[2])]))
    yy=sorted(set([y0,y1]+[v for A in holes for v in (A[1],A[3])]))
    for x,b in zip(xx,xx[1:]):
        for y,t in zip(yy,yy[1:]):
            if any(h[0]<=(x+b)/2<=h[2] and h[1]<=(y+t)/2<=h[3] for h in holes):continue
            facebox(m,'physical masonry divided around real reveal',cx,cz,a,(x+b)/2,(y+t)/2,z,(b-x),t-y,depth,mat)
    for k,(l,b,r,t,kind) in enumerate(holes):
        # opening has central solid opposing weather shutter or opacity. No magical floating panel.
        w=r-l;h=t-b;X=(l+r)/2;Y=(b+t)/2
        if kind=='open':
            continue
        q=glass if kind=='window' else 'green-folding-steel' if kind=='shutter' else 'jade-weathered-wood'
        facebox(m,'recessed fixed pane or standing closed leaf',cx,cz,a,X,Y,z-depth*.29,w-.055,h-.06,.065,q,.004)
        for x in (l+.045,r-.045):facebox(m,'jamb narrow trim',cx,cz,a,x,Y,z+.03,.075,h-.155,.23,'deep-worn-bronze',.005)
        for y in (b+.036,t-.036):facebox(m,'head and sill narrow trim',cx,cz,a,X,y,z+.045,w-.01,.075,.25,'deep-worn-bronze',.006)
        if kind=='window':
            facebox(m,'paired window central mullion',cx,cz,a,X,Y,z+.04,.055,h-.17,.20,'deep-worn-bronze',.004)
            facebox(m,'stone sill projecting rain nose',cx,cz,a,X,b-.079,z+.15,w+.12,.11,.32,'tea-cream-ceramic',.02)
            if k%2==0 and frontTrim:
                facebox(m,'lip over independent rain shed window',cx,cz,a,X,t+.065,z+.19,w+.17,.07,.39,'green-ceramic-oxide',.012)
        else:
            for i in range(max(2,int(w/.19))):
                x=l+.1+(w-.2)*i/max(1,int(w/.19)-1)
                facebox(m,'authored standing shutter recessed ribs',cx,cz,a,x,Y,z-.04,.025,h-.16,.055,'copper-worn-zinc',.004)
            facebox(m,'lower threshold strip',cx,cz,a,X,b+.04,z+.08,w-.2,.06,.14,'tea-cream-ceramic',.008)

MAT.update({
 'warm-sandstone-memorial':((.55,.40,.27),.91,0,'stone-course'),
 'grey-ochre-granite':((.405,.39,.32),.9,0,'mineral'),
 'dark-ash-mineral':((.24,.23,.205),.92,0,'runoff-cast'),
 'pale-limestone-leaf':((.47,.41,.33),.89,0,'mineral'),
 'warm-earth-leaf':((.45,.32,.22),.93,0,'mineral'),
 'blue-grey-leaf':((.34,.365,.34),.89,0,'mineral'),
 'smoked-brick':((.72,.63,.57),.94,0,'brick'),
 'dark-recess-grout':((.11,.096,.08),.98,0,'concrete-formwork'),
 'weathered-malachite-iron':((.115,.235,.19),.73,.46,'patinated-panel'),
 'copper-brown-iron':((.40,.225,.10),.69,.46,'oxidized-plate'),
 'deep-honey-plaster':((.46,.30,.15),.9,0,'runoff-cast'),
 'burnt-copper-mineral':((.44,.225,.085),.87,0,'runoff-cast'),
 'deep-jade-mineral':((.15,.30,.255),.88,0,'runoff-cast'),
 'ash-aged-upper-warm':((.23,.17,.12),.95,0,'runoff-cast'),
 'ash-aged-upper-cool':((.19,.235,.225),.94,0,'runoff-cast'),
 'ash-aged-upper-mid':((.26,.235,.19),.93,0,'runoff-cast'),
})
MAT.update({
 'warm-weathered-brick-enclosure':((.46,.27,.17),.88,0,'runoff-cast'),
 'malachite-rain-panel':((.065,.22,.185),.65,.38,'patinated-panel'),
 'burnished-russet-sheet':((.44,.19,.07),.72,.37,'oxidized-plate'),
 'warm-chalk-cast':((.42,.34,.23),.91,0,'concrete-formwork'),
 'cliff-blue-oxidized':((.105,.23,.265),.72,.39,'patinated-panel'),
 'damp-mineral-bearing':((.23,.268,.195),.92,0,'runoff-cast'),
 'deep-ferric-roof-sheet':((.24,.115,.065),.76,.42,'oxidized-plate'),
 'aged-charcoal-tin-roof':((.12,.155,.16),.76,.40,'patinated-panel'),
 'luminous-opaque-amber-pane':((.35,.21,.086),.34,.15,'glass'),
 'deep-bottle-green-tile':((.075,.30,.202),.65,0,'ceramic'),
 'tiled-ivory-court':((.65,.55,.36),.68,0,'ceramic'),
})
MAT.update({
 'lacquer-red-timber':((.42,.052,.027),.72,.0,'wood'),
 'dark-red-lacquer-timber':((.25,.043,.021),.79,0,'wood'),
 'pale-joinery-panel':((.58,.53,.39),.88,0,'mineral'),
 'dark-walnut-joinery':((.145,.064,.032),.84,0,'wood'),
 'jade-joinery-leaf':((.075,.245,.185),.64,.06,'wood'),
 'amber-frosted-pane':((.48,.31,.13),.40,.12,'glass'),
 'muted-frosted-pane':((.20,.22,.17),.46,.08,'glass'),
 'ivory-station-tile':((.61,.55,.44),.73,0,'ceramic'),
 'jade-station-tile':((.085,.31,.21),.63,0,'ceramic'),
 'worn-station-granite':((.40,.35,.29),.91,0,'stone-course'),
 'ochre-station-brass':((.48,.29,.095),.53,.64,'metal'),
 'amber-paper-opaque':((.78,.51,.20),.78,0,'mineral'),
 'deep-metal-web':((.09,.125,.12),.68,.50,'oxidized-plate'),
})
MAT.update({
'rose-aged-plaster':((.55,.245,.18),.89,0,'runoff-cast'),
'terracotta-aged-plaster':((.40,.185,.125),.87,0,'runoff-cast'),
'limestone-belt':((.49,.40,.32),.86,0,'concrete-formwork'),
'grey-recessed-window':((.095,.17,.185),.34,.18,'glass'),
'muted-warm-window':((.22,.155,.074),.45,.12,'glass'),
'iron-oxide-crown':((.24,.11,.075),.74,.66,'oxidized-plate'),
'charcoal-crown-chord':((.09,.115,.12),.70,.70,'patinated-panel'),
'bronzed-connection-plate':((.29,.19,.095),.72,.57,'oxidized-plate'),
'dried-bamboo':((.38,.26,.12),.87,0,'wood'),
'aged-board-catwalk':((.37,.225,.11),.91,0,'wood'),
'warm-hemp-cord':((.31,.20,.11),.91,0,'canvas'),
'cloth-dye-rust':((.42,.066,.036),.94,0,'canvas'),
'cloth-dye-teal':((.045,.25,.232),.94,0,'canvas'),
'cloth-dye-gold':((.62,.32,.058),.94,0,'canvas'),
'cloth-dye-plum':((.29,.09,.17),.94,0,'canvas'),
'cloth-dye-indigo':((.07,.105,.26),.94,0,'canvas'),
})
MAT.update({
'old-roof-mineral-flags':((.52,.45,.32),.90,0,'stone-course'),
'weathered-roof-plinth':((.39,.32,.23),.92,0,'concrete-formwork'),
'roof-iron-stringer':((.095,.13,.15),.76,.69,'oxidized-plate'),
'oxide-iron-nosing':((.36,.16,.07),.79,.50,'oxidized-plate'),
'bright-worn-nosing':((.39,.35,.28),.74,.43,'patinated-panel'),
'weathered-jade-mast':((.09,.25,.22),.70,.51,'patinated-panel'),
'old-copper-static-line':((.33,.181,.08),.72,.55,'oxidized-plate'),
'opaque-warm-roof-lamp':((.72,.49,.18),.63,0,'mineral'),
'painted-tin-roof-coping':((.25,.33,.32),.75,.34,'patinated-panel')
})
MAT.update({
 'weathered-ochre-truss':((.75,.36,.055),.72,.52,'oxidized-plate'),
 'damp-industrial-cast-wall':((.43,.40,.32),.92,0,'runoff-cast'),
 'dark-iron-mineral-wall':((.31,.30,.25),.96,0,'concrete-formwork'),
 'old-oil-dark-spall':((.24,.24,.20),.93,0,'runoff-cast'),
 'dark-slag-shell':((.077,.048,.035),.94,0,'runoff-cast'),
 'rust-slag-layer':((.37,.145,.075),.92,0,'mineral'),
 'black-cinder':((.115,.097,.079),.96,0,'mineral'),
 'hot-clinker-seams':((.98,.245,.053),.86,0,'ceramic'),
 'luminous-ember':((.92,.15,.022),.42,0,'glass'),
 'luminous-amber':((1.,.59,.06),.39,0,'glass'),
 'luminous-crimson':((.97,.065,.08),.45,0,'glass'),
 'luminous-turquoise':((.025,.78,.70),.38,0,'glass'),
 'luminous-rose':((.92,.10,.40),.50,0,'glass'),
 'luminous-ivory':((.97,.87,.59),.32,0,'glass'),
})
def tube(m,role,points,r,mat,n=8):
 # Continuous closed swept section: shared ring vertices; exact endcaps.
 points=np.asarray(points,float)
 V=[]
 for i,p in enumerate(points):
  a=points[min(i+1,len(points)-1)]-points[max(i-1,0)];u=unit(a);v=unit(np.cross(u,[0,0,1] if abs(u[2])<.9 else [0,1,0]));w=np.cross(u,v)
  V.extend([p+r*(v*math.cos(2*math.pi*k/n)+w*math.sin(2*math.pi*k/n)) for k in range(n)])
 tri=[]
 for k in range(1,n-1):tri.append((0,k+1,k));o=(len(points)-1)*n;tri.append((o,o+k,o+k+1))
 for i in range(len(points)-1):
  for k in range(n):
   a=i*n+k;b=i*n+(k+1)%n;c=b+n;d=a+n;tri.extend([(a,b,c),(a,c,d)])
 V=np.asarray(V);vol=sum(np.dot(V[a],np.cross(V[b],V[c])) for a,b,c in tri)/6
 if vol<0:tri=[(a,c,b)for a,b,c in tri];vol=-vol
 assert vol>1e-8
 edges=collections.Counter(tuple(sorted((t[i],t[(i+1)%3])))for t in tri for i in range(3));assert set(edges.values())=={2}
 assert all(np.linalg.norm(np.cross(V[b]-V[a],V[c]-V[a]))>1e-9 for a,b,c in tri)
 m.parts.append((role,V,tri,mat,vol))
MAT.update({'civic-jade-plinth':((.13,.32,.25),.75,.03,'ceramic'),'civic-worn-floor':((.34,.275,.21),.89,0,'stone-course'),'hall-worn-brick-floor':((.42,.34,.27),.89,0,'brick'),'civic-pier-warm':((.39,.32,.24),.89,0,'runoff-cast'),
 'civic-dye-red':((.50,.075,.045),.90,0,'canvas'),'civic-dye-blue':((.070,.18,.36),.90,0,'canvas'),'civic-dye-gold':((.58,.34,.05),.90,0,'canvas'),'civic-dye-green':((.065,.35,.22),.90,0,'canvas'),'civic-dye-plum':((.36,.075,.28),.90,0,'canvas'),
 'civic-vat-blue':((.05,.24,.42),.46,.02,'ceramic'),'civic-vat-green':((.055,.38,.20),.46,.02,'ceramic'),'civic-vat-gold':((.55,.33,.04),.50,.02,'ceramic'),'civic-vat-red':((.48,.075,.04),.50,.02,'ceramic'),'civic-vat-plum':((.31,.075,.27),.50,.02,'ceramic'),
 'hall-cast-bronze':((.30,.235,.175),.90,0,'runoff-cast'),'hall-aged-iron':((.15,.23,.22),.78,.44,'runoff-cast'),'hall-russet-plate':((.31,.12,.06),.73,.46,'oxidized-plate'),'hall-warm-amber-window':((.52,.28,.075),.33,.04,'glass'),
 'hall-roof-dark':((.115,.19,.18),.79,.35,'oxidized-plate'),'civic-ceiling-slab':((.25,.29,.27),.91,0,'runoff-cast')})
def basin(m,x,z,r,h,colors):
 # independent closed 16-32 wedge rim, bottom and solid shallow stylized water; all static visual materials.
 n=32 if r>3 else 20;th=.18 if r<3 else .28
 for i in range(n):
  a=2*math.pi*i/n;b=2*math.pi*(i+1)/n
  ring_sector(m,'actual round raised vat independent closed mineral rim',(x,z),r-th,r,0,h,'civic-jade-plinth',a,b) if False else None
  # helper uses center [x,z] then radial angles.
  ring_sector(m,'continuous raised round vat shell',(x,z),r-th,r,0,h,a,b,'civic-jade-plinth')
  ring_sector(m,'separate broad bronze rim coping',(x,z),r-th-.055,r+.04,h,h+.10,a,b,'aged-bronze')
 for i,c in enumerate(colors):
  a=2*math.pi*i/len(colors);b=2*math.pi*(i+1)/len(colors);n0=max(6,32//len(colors));pts=[(x,z)]+[(x+(r-th-.065)*math.cos(a+(b-a)*j/n0),z+(r-th-.065)*math.sin(a+(b-a)*j/n0))for j in range(n0+1)]
  if len(colors)==1:pts=pts[1:-1]+[pts[-1]]
  # closed simple polygon, small inner basin separation and genuinely divided surfaces
  if len(colors)==1:pts=[(x+(r-th-.065)*math.cos(2*math.pi*j/n0),z+(r-th-.065)*math.sin(2*math.pi*j/n0))for j in range(n0)]
  m.prism('opaque inset motionless dyed basin surface',pts,h-.21,h-.15,'civic-vat-'+c)
 if len(colors)>1:
  for j in range(len(colors)):
   a=2*math.pi*j/len(colors);m.segment('fixed independent quadrant divider', (x,z),(x+(r-th)*math.cos(a),z+(r-th)*math.sin(a)),h-.075,.23,.10,'aged-bronze',.014)
def fabric(m,x,z,a,width,low,high,mat):
 # 8-segment folded textile with both faces and closed thickness. Geometry follows distinct hanging wave.
 n=8;axis=np.array([math.cos(a),math.sin(a)]);normal=np.array([-axis[1],axis[0]])
 for i in range(n):
  u0=width*(i/n-.5);u1=width*((i+1)/n-.5);p0=np.array([x,z])+axis*u0+normal*(.09*math.sin(i*1.8));p1=np.array([x,z])+axis*u1+normal*(.09*math.sin((i+1)*1.8));c=(p0+p1)/2;v=p1-p0
  m.box('separate actual folded hanging textile panel',(c[0],(high+low)/2,c[1]),(np.linalg.norm(v)-.003,high-low,.042),mat,0,math.atan2(v[1],v[0]))
def dyers():
 m=Model('monumental-pillared-dye-hall-with-open-southern-lightwell-and-long-suspended-cloth-galleries')
 # local scale, broad floor restored around one unclosed fenced well, no scene coordinate binding.
 X=31.2;Z=25.1;W=8.4;WZ0=14.9;WZ1=21.1
 for x0,x1,z0,z1 in [(-X,X,-Z,WZ0),(-X,-W,WZ0,WZ1),(W,X,WZ0,WZ1),(-X,X,WZ1,Z)]:
  B(m,'large wet tiled multibay industrial hall floor',((x0+x1)/2,-.30,(z0+z1)/2),(x1-x0,.60,z1-z0),'civic-worn-floor',.035)
 # physical darkened well inner reveals, never a slab across it.
 for e in (-1,1):
  B(m,'south floor opening vertical return wall',(e*(W+.19),-1.25,(WZ0+WZ1)/2),(.34,1.9,WZ1-WZ0-.060),'old-concrete',.03)
 for z in (WZ0,WZ1):B(m,'south floor opening independent vertical lip',(0,-1.25,z),(2*W,.1,0.01),'old-concrete',.002) if False else None
 for a,b in [((-W,WZ0),(W,WZ0)),((W,WZ0),(W,WZ1)),((W,WZ1),(-W,WZ1)),((-W,WZ1),(-W,WZ0))]:
  start=np.asarray(a,float);end=np.asarray(b,float);v=end-start;L=np.linalg.norm(v);u=v/L;
  for yy in (.22,1.10):m.segment('actual separate lightwell fixed guard rail',start+u*.08,end-u*.08,yy,.105,.12,'deep-steel',.012)
  n=max(2,round(L/1.8));
  for j in range(n):
   q=start+u*L*j/n;B(m,'independent lightwell guard post',(q[0],.57,q[1]),(.13,1.14,.13),'deep-steel',.012)
 # Twenty-five tall supports, glazed jade dado and upper dark wet mineral.
 columns=[(x-1,z-120.1) for x in (-19,-9,1,11,21) for z in (104,114,124,134) if not(-10<x<12 and z==114) and not(x==1 and z<130)]
 columns += [(x-1,z-120.1) for x in(-29,31) for z in (104,114,124,134,144)]
 assert len(columns)==25
 for i,(x,z) in enumerate(columns):
  B(m,'twenty five complete independent heavy concrete pier shafts',(x,7.82,z),(1.56,12.96,1.56),'civic-pier-warm',.055)
  B(m,'deep glazed jade tiled pillar base',(x,.76,z),(1.68,1.50,1.68),'civic-jade-plinth',.035)
  B(m,'gold bronze junction band at pier transition',(x,1.54,z),(1.74,.13,1.74),'aged-bronze',.025)
  B(m,'wide stone upper capital',(x,14.24,z),(2.02,.33,2.02),'old-concrete',.07)
 # Actual ceiling plane overhead. Large boarded structural fields and crosswise beams, no arbitrary top cut.
 B(m,'full continuous thick upper ceiling structural slab',(0,14.83,0),(62.4,.68,50.20),'civic-ceiling-slab',.045)
 for i,z in enumerate((-19,-9,1,11,21)):
  B(m,'full-width weathered steel ceiling beam',(0,13.75,z),(62.2,.62,.53),'deep-steel',.045)
  for x in (-29,-19,-9,1,11,21,30):
   B(m,'heavy steel leading column reinforcement node',(x,13.78,z),(.69,.72,.86),'oxide-russet',.035)
 for x in (-24,-12,0,12,24):
  B(m,'independent transverse ceiling secondary stringer',(x,14.05,0),(.39,.40,49.9),'weathered-zinc',.03)
 # North occupied frontage with five large glazed partitioned doors and actual upper room wall band.
 z=-24.75;centres=(-25.6,-3.4,4.4,14.4,23.6);widths=(5.4,4.6,4.6,5,5.4);last=-30.9
 for j,(x,w) in enumerate(zip(centres,widths)):
  a=x-w/2;b=x+w/2
  B(m,'opaque industrial rear street divider',( (last+a)/2,1.6,z),(a-last,3.2,.58),'civic-pier-warm',.025)
  B(m,'full stationary trade bay shutter lintel',(x,3.7,z),(w,1.0,.59),'gallery-oil-blue' if 'gallery-oil-blue' in MAT else 'petrol-blue-metal',.025)
  for e in (-1,1):
   B(m,'five broad physical trade door jambs',(x+e*(w*.5-.16),1.6,z),(.32,3.2,.65),'oxide-russet',.022)
  B(m,'fixed low service counter inside bay',(x,.50,z-.50),(w-.60,1.,.8),'old-mahogany',.04)
  m.pane((a+.5,z-.28),(b-.5,z-.28),2.15,1.9,'warm-glazed-lens',frame='deep-steel',mullions=2)
  last=b
 B(m,'last opaque north street divider',((last+30.9)/2,1.6,z),(30.9-last,3.2,.58),'civic-pier-warm',.025)
 for j,x in enumerate(np.arange(-26.1,28.,7.45)):
  m.window_wall(x-3.55,x+3.55,4.25,9.7,z-.04,('civic-pier-warm','old-concrete','warm-lime-plaster')[j%3],2,glass='charcoal-glazing',depth=.53)
 # Central radial vat and occupied working hall. Same old hero concept forms one small part of this entire architecture.
 basin(m,0,-6.1,5.2,1.15,('red','blue','green','gold'))
 vats=[(-16,-20.1,'blue'),(-15.6,-11.5,'red'),(-15,-1.1,'gold'),(-15.6,8.9,'plum'),(-5,9.3,'blue'),(5,9.3,'red'),(15,-1.1,'green'),(15,-11.1,'gold'),(15.4,8.9,'blue')]
 for x,z,c in vats:basin(m,x,z,1.35,.95,(c,))
 for i in range(12):
  a=i*2*math.pi/12;b=(i+1)*2*math.pi/12
  m.beam('twelve fixed overhead radial cane suspension frame',(3.9*math.cos(a),12.14,-6.1+3.9*math.sin(a)),(3.9*math.cos(b),12.14,-6.1+3.9*math.sin(b)),.15,.12,'old-mahogany')
  fabric(m,3.9*math.cos(a),-6.1+3.9*math.sin(a),a+math.pi/2,1.7,3.1,11.95,'civic-dye-'+('red','gold','blue','plum','green')[i%5])
 # Thirty independently suspended dyed sheets; only low fixed geometry, no dynamic cloth/smoke/liquid.
 for j,z in enumerate((98,101,105.2,112.6,116.6,119.4,126.6,129.4,136.6,139.6)):
  for k,x in enumerate((-27.7,-23.6)):
   low=2.6+.3*((j+k)%3);fabric(m,x,z-120.1+k*.6,0,3.3,low,11.4,'civic-dye-'+('red','gold','blue','plum','green')[(j+k*2)%5])
 for j,z in enumerate((106,111,116,121)):
  for k,x in enumerate((-19.9,20.1)):
   fabric(m,x,z-120.1,math.pi/2,3.6,4.6,11.5,'civic-dye-'+('blue','plum','red','gold','green')[(j+k*2)%5])
 for x,c,lo in ((-5,'gold',5),(5,'red',5.6)):fabric(m,x,14.1,0,4.4,lo,11.5,'civic-dye-'+c)
 # Three fixed bamboo scaffold stages against one side, and staircase along exterior 84 steps. Not a game collision claim.
 for j,(x,h) in enumerate(((7.6,2.4),(4.6,4.8),(1.2,7.2))):
  z=-18.7
  B(m,'stacked independent fixed service scaffold deck',(x,h-.10,z),(2.60,.20,2.0),'old-mahogany',.03)
  for e in(-1,1):
   for q in(-1,1):B(m,'four tall independent bamboo scaffold legs',(x+e*1.2,h/2,z+q*.9),(.11,h,.11),'old-mahogany',.012)
  m.beam('cross scaffold braces',(x-1.2,.25,z-.88),(x+1.2,h-.22,z-.88),.11,.11,'old-mahogany')
 # outside stair true 84 treads down/up to the upper hall, no slab through the stair corridor.
 run=23.8/84
 for i in range(84):
  y=14.9*(i+1)/84;z=4.7-i*run
  B(m,'eighty-four independent exterior descending stair treads',(33.1,y-.10,z),(4.1,.20,run-.008),'sandstone',.015)
 for x in (31.10,35.1):
  m.beam('long continuous exterior stair sloped support',(x,.3,4.9),(x,14.9,-19.2),.30,.40,'deep-steel')
  m.beam('long exterior stair handrail',(x,1.22,4.9),(x,16.05,-19.2),.12,.14,'aged-bronze')
 return m

def foundry():
 m=Model('deep-industrial-gate-hall-with-six-column-lattice-and-open-damaged-roof-panels')
 # broad static wet brick floor with a full physical side pit cut. Closed panels elsewhere.
 for x0,x1,z0,z1 in [(-8.8,8.8,0,6.72),(-8.8,-6.3,6.72,12.28),(-2.35,8.8,6.72,12.28),(-8.8,8.8,12.28,24.)]:
  B(m,'actual broad wet industrial floor slab',((x0+x1)/2,-.27,(z0+z1)/2),(x1-x0,.54,z1-z0),'hall-worn-brick-floor',.025)
 # recessed full depth casting chamber, never top infill. Static industrial shape, no working machinery.
 B(m,'visible recessed bottom of side casting pit',(-4.325,-1.16,9.5),(3.95,.20,5.56),'hall-cast-bronze',.06)
 for e in(-1,1):
  B(m,'casting pit long true raised side curb',(-4.325+e*2.0,.18,9.5),(.19,.4,5.56),'gallery-ferric-brown' if 'gallery-ferric-brown' in MAT else 'terracotta',.025)
 for z in (6.72,12.28):B(m,'casting pit short true rim',(-4.325,.18,z),(3.78,.40,.19),'terracotta',.025)
 # Wide wall of old flood gate: greater than the 17.5m bay; real closed separate leaf/housing.
 for a,b in ((-20,-7.15),(7.15,19.4)):
  B(m,'massive broad lateral cast gate retaining wall',((a+b)/2,9.,-.5),(b-a,18.,1.03),'hall-cast-bronze',.10)
 # True cut rectangular apertures in upper gate wall: continuous plinth and head with individual broad solid jambs.
 B(m,'upper gate wall continuous stone lower surround',(0,11.04,-.5),(14.3,.99,1.03),'hall-cast-bronze',.045)
 B(m,'upper gate wall continuous stone lintel over eight window apertures',(0,15.90,-.5),(14.3,4.22,1.03),'hall-cast-bronze',.045)
 cursor=-7.15
 for x in np.linspace(-5.95,5.95,8):
  a=x-.69;b=x+.69;B(m,'eight upper gate wall exact distinct aperture solid shoulders',((cursor+a)/2,12.64,-.5),(a-cursor,2.21,1.03),'hall-cast-bronze',.015);cursor=b
 B(m,'upper gate outer last solid shoulder',((cursor+7.15)/2,12.64,-.5),(7.15-cursor,2.21,1.03),'hall-cast-bronze',.015)
 B(m,'separate fixed closed weathered industrial gate visual leaf',(0,2.5,.04),(13.8,4.96,.63),'hall-russet-plate',.09)
 for j,x in enumerate(np.linspace(-6.8,6.8,8)):
  B(m,'deep static gate stiffener rib',(x,2.54,.41),(.15,4.90,.33),'deep-steel',.025)
 for y in (.25,1.75,3.36,4.82):B(m,'closed gate horizontal reinforcement line',(0,y,.54),(13.8,.19,.25),'hall-aged-iron',.026)
 for e in (-1,1):
  B(m,'massive gate fixed box jamb',(e*7.12,5.3,.28),(.5,10.6,.83),'deep-steel',.06)
  B(m,'tall gate upper drive housing visual side wing',(e*10.7,3.68,1.83),(6.6,7.3,3.14),'hall-cast-bronze',.08)
  B(m,'fixed winch-side housing roof',(e*10.7,7.43,1.83),(6.76,.18,3.28),'hall-roof-dark',.045)
 B(m,'deep soot dark fixed empty gate housing',(0,7.85,-.0),(13.83,5.3,.91),'deep-steel',.04)
 for j,x in enumerate(np.linspace(-5.95,5.95,8)):
  B(m,'eight distinct recessed visually lit upper glass slots',(x,12.65,-.23),(1.34,2.16,.055),'hall-warm-amber-window',.008)
  for e in(-1,1): B(m,'eight actual exterior upper window jamb steel rails',(x+e*.72,12.65,-.07),(.09,2.21,.13),'deep-steel',.008)
  B(m,'upper window horizontal retaining bar',(x,12.63,-.07),(1.36,.08,.12),'deep-steel',.008)
 # Complete six steel posts and four broad Warren lattice roof frames.
 for x,zs in ((-8.75,(4.05,12.2,19.9)),(8.75,(3.9,11.9,20.2))):
  for z in zs:
   B(m,'six broad full height structural steel columns',(x,8.986,z+.021),(.60,17.972,.60),'hall-aged-iron',.045)
   for q in (-1,1):B(m,'paired visibly rolled column flange',(x+q*.34,8.96,z+.013),(.11,17.92,.74),'hall-russet-plate',.017)
   B(m,'individual concrete footing and collar',(x,.35,z),(1.03,.68,1.03),'hall-cast-bronze',.07)
 for z in (4.05,12.2,19.9,24.0):
  for y in (16.20,17.83):B(m,'four full transverse lattice roof chord lines',(0,y,z+.019),(17.4,.22,.30),'deep-steel',.025)
  for i in range(10):
   x=-8.7+i*1.74;t=x+1.74;zz=z+(.014 if i%2 else -.009);m.beam('individual real alternating closed Warren roof lattice braces',(x,16.32 if i%2==0 else 17.71,zz),(t,17.71 if i%2==0 else 16.32,zz),.18,.18,'hall-russet-plate')
 for e,lo in ((-1,5.8),(1,8.6)):
  x=e*8.75
  B(m,'fixed weathered upper side wall below open lateral clerestory',(x,(12.4+lo)/2,12.25),(.22,12.4-lo,23.45),'hall-roof-dark',.035)
  B(m,'independent fixed upper roof-side sheet band',(x,16.69,12.25),(.22,2.56,23.45),'hall-russet-plate',.035)
  for z in np.arange(2.1,23.,1.7):B(m,'separate upper cladding narrow structural stiffener',(x,16.7,z),(.29,2.56,.10),'deep-steel',.01)
 # Exact source role 36-panel roof matrix, seven omitted panels in explicitly arranged rows (2+3+1+1).
 gone=[[],[2,3],[2,3,4],[3],[],[1]]
 for i,row in enumerate(gone):
  for k in range(6):
   if k in row:continue
   x=-8.75+(k+.5)*17.5/6;z=.5+(i+.5)*23.5/6
   B(m,'individual original narrative damaged roof surviving sheet',(x,18.035,z),(17.5/6-.045,.15,23.5/6-.045),'hall-roof-dark',.021)
 # longitudinal structural runner at sides of missing sheets; openings remain actual.
 for x in (-5.83,0,5.83):B(m,'full longitudinal roof sheet runner',(x,17.84,12.25),(.14,.15,23.4),'deep-steel',.02)
 return m
if __name__=='__main__':
 rows=[export(f()) for f in (dyers,foundry)];(OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2));print([(r['file'],r['triangles'],r['bytes'])for r in rows])
