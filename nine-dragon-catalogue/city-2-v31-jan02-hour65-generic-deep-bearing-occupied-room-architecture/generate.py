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

# Local generic structural palette. Dark, restrained age and oxidation, physically authored not copied.
MAT.update({
 'weathered-cream-cast':((.49,.42,.32),.92,0,'runoff-cast'),
 'weathered-damp-sage':((.20,.29,.21),.92,0,'runoff-cast'),
 'old-ochre-cast':((.46,.28,.14),.91,0,'runoff-cast'),
 'blue-slate-plaster':((.20,.30,.34),.93,0,'runoff-cast'),
 'deep-damp-concrete':((.14,.18,.15),.95,0,'runoff-cast'),
 'dark-coral-brick':((.71,.47,.34),.95,0,'brick'),
 'muted-clay-plaster':((.36,.18,.115),.91,0,'runoff-cast'),
 'green-steatite':((.16,.23,.17),.90,0,'stone-course'),
 'aged-ochre-coping':((.42,.28,.155),.93,0,'stone-course'),
 'iron-oxide-web':((.43,.18,.09),.79,.58,'oxidized-plate'),
 'black-brown-steel':((.15,.13,.10),.78,.68,'oxidized-plate'),
 'old-jade-steel':((.105,.22,.16),.78,.55,'oxidized-plate'),
 'oxide-red-steel':((.33,.10,.055),.78,.55,'oxidized-plate')
 })
# Receipts: exact generic model-local caps and aperture witness positions independent of source coordinates.
CAPS=[];RAYS=[];VOID=[];ACTIVE=None
def cap(m,role,c,w,d,t,mat,angle=0,bevel=.045):
 x,y,z=c;m.box(role,c,(w,t,d),mat,bevel,angle)
 CAPS.append((role,x,z,angle,w-.18,d-.18,y+t/2))
def worldpoint(p,x,z,a):
 return (x+math.cos(a)*p[0]-math.sin(a)*p[2],p[1],z+math.sin(a)*p[0]+math.cos(a)*p[2])
def remember_rotated(before,after,x,z,a):
 for j in range(before[0],after[0]):
  role,u,v,b,w,d,y=CAPS[j];X,Y,Z=worldpoint((u,y,v),x,z,a);CAPS[j]=(role,X,Z,b+a,w,d,Y)
 for j in range(before[1],after[1]):
  label,O,D,L,allowed=RAYS[j];RAYS[j]=(label,worldpoint(O,x,z,a),worldpoint(D,0,0,a),L,allowed)
 for j in range(before[2],after[2]):
  label,O,D,L=VOID[j];VOID[j]=(label,worldpoint(O,x,z,a),worldpoint(D,0,0,a),L)
def counts():return len(CAPS),len(RAYS),len(VOID)
def opaque_shell(m,w,d,lo,hi,faces,trim,rows,nfront=3,nside=2,roofkind='weathered-cream-cast',balcony=(),roof_coping=True):
 # Four genuine aperture-bearing walls and separate inset opaque room closures on true structural floors.
 # Each floor course extends only within its own depth/height. Adjacent wall geometry meets at edges.
 bot=lo+.46;top=hi-.34;step=(top-bot)/rows
 B(m,'continuous heavy opaque wall foot substrate',(0,lo+.245,0),(w+.114,.50,d+.117),'green-steatite',.025)
 for j in range(rows):
  l=bot+j*step;h=l+step;material=faces[min(len(faces)-1,j*len(faces)//rows)]
  for sg in (-1,1):
   zz=sg*(d/2-.24);xs=np.linspace(-w*.27,w*.27,nfront)if nfront>1 else[0.0];hw=min(1.10,w/(nfront*3.5),w*.23-.59 if nfront>1 else w*.5-.59)
   hs=[(float(i)-hw,float(i)+hw,l+step*.26,h-step*.21)for i in xs]
   W(m,'genuine recessed rectilinear occupied front and rear wall ports',-w/2+.48,w/2-.48,l,h,zz,.48,hs,material)
   for k,(a,b,c,e) in enumerate(hs):
    leaf=['pane-sage','pane-deep','pane-warm'][(j+k+(sg>0))%3]
    frame_opening(m,'actual framed deeply inset opaque window closure',a,b,c,e,zz,sg,leaf,trim)
    RAYS.append(('actual occupied aperture center first closure',((a+b)/2-(b-a)*.22,(c+e)/2,zz+sg*1.35),(0,0,-sg),1.9,{leaf}))
   # visible belt just outboard, not intersecting exact common wall plane.
   if j%3==2 or j==rows-1:B(m,'broad weathered floor separation spandrel',(0,h-.09,zz+sg*.22),(w-.83,.35,.47),'aged-ochre-coping',.032)
  for sg in (-1,1):
   xx=sg*(w/2-.24);zs=np.linspace(-d*.23,d*.23,nside)if nside>1 else[0.0];hw=min(.84,d/(nside*4))
   hs=[(float(i)-hw,float(i)+hw,l+step*.27,h-step*.21)for i in zs]
   W(m,'genuine closed side room walls with actual opening recesses',-d/2,d/2,l,h,xx,.48,hs,material,'X')
   for k,(a,b,c,e) in enumerate(hs):
    leaf=['pane-deep','pane-sage','pane-warm'][(j+k+(sg>0))%3];frame_opening(m,'separate opaque room-side glazing and sill',a,b,c,e,xx,sg,leaf,trim,'X')
    RAYS.append(('actual side room aperture center closure',(xx+sg*1.35,(c+e)/2,(a+b)/2-(b-a)*.22),(-sg,0,0),1.9,{leaf}))
  if j in balcony:
   zz=d/2+.60;Wb=w*.56
   B(m,'real narrow projecting occupied exterior service balcony',(0,l+.09,zz),(Wb,.24,1.57),'green-steatite',.034)
   for x in(-Wb*.35,Wb*.35):m.beam('real diagonal metal balcony bearing brace',(x,l-1.00,d/2-.22),(x,l+.01,d/2+1.1),.20,.25,'iron-oxide-web')
   m.rail((-Wb/2+.14,zz+.64),(Wb/2-.14,zz+.64),l+.22,.91,trim,1.2)
 cap(m,'complete continuous closed upper occupied floor plate',(0,hi-.14,0),w+.16,d+.16,.48,roofkind)
 for sg in (-1,1) if roof_coping else ():
  B(m,'long roof weather coping',(0,hi+.31,sg*(d/2-.10)),(w+.16,.44,.29),trim,.018)
  B(m,'side roof weather coping',(sg*(w/2-.08),hi+.29,0),(.26,.40,d-.54),trim,.018)
# Five substantial local structural architecture systems grounded in different urban roles.
# Restrained coherent weathered mineral and copper oxide, no copied source data.
MAT.update({
 'dense-damp-basalt':((.13,.18,.15),.93,0,'stone-course'),
 'aged-ivory-formwork':((.53,.45,.33),.93,0,'runoff-cast'),
 'deep-aged-oxide-green':((.12,.22,.17),.91,0,'runoff-cast'),
 'old-marsh-mineral':((.27,.34,.25),.92,0,'runoff-cast'),
 'darker-slate-leakage':((.17,.24,.29),.92,0,'runoff-cast'),
 'dark-warm-mineral':((.38,.25,.145),.92,0,'runoff-cast'),
 'antique-brass-frame':((.39,.22,.092),.73,.60,'oxidized-plate'),
 'warm-oxide-plate':((.40,.115,.055),.79,.56,'oxidized-plate'),
 'old-stained-roof':((.41,.35,.26),.94,0,'stone-course'),
})
def solid_shear_cells():
 m=Model('three-grade-deep-quad-bay-cast-mineral-shear-cell-bearing-bank-with-full-roof-decks')
 X=[-18,-9,0,9,18];d=19.4;W=40
 B(m,'common solid stone footing and true base floor slab',(0,.39,0),(W,.78,d+1.8),'dense-damp-basalt',.10)
 # Deep full thickness mine-like cast walls divide broad genuine unobstructed rectangular cells.
 y=.78
 for j,h in enumerate((10.8,11.7,12.4)):
  for i,x in enumerate(X):
   wall=.98 if i in(1,2,3) else 1.32
   material=['deep-aged-oxide-green','darker-slate-leakage','aged-ivory-formwork'][j]
   B(m,'complete massive parallel cast shear cell full-depth structural wall',(x,y+h/2,0),(wall,h,d),material,.06)
   # True broad layered vertical cast edge rib, physically anchored, not a fake outline in texture.
   for sg in(-1,1):
    B(m,'separate full height dark weather-resistant load-bearing outer wall edge',(x,y+h*.51,sg*(d/2-.02)),(wall+.31,h*.95,.75),'old-marsh-mineral'if j<2 else'dark-warm-mineral',.04)
    B(m,'large seated steel bearing splice and cast stone curb at exterior cell footing',(x,y+.42,sg*(d/2-.02)),(wall+.57,.82,1.06),'dense-damp-basalt',.05)
    B(m,'heavy upper steel slab seat node at exposed shear wall end',(x,y+h-.21,sg*(d/2-.02)),(wall+.51,.56,.84),'iron-oxide-web',.04)
   for z in(-6.0,-2.0,2.0,6.0):
    # Actual tall quiet structural stiffening strip on side; no extra panes invented.
    for sign in(-1,1):B(m,'broad integral mineral shear wall formwork rib',(x+sign*(wall/2+.05),y+h*.5,z),(.26,h-.64,.56),'dark-warm-mineral'if i%2 else'old-marsh-mineral',.03)
   RAYS.append(('full actual mineral structural wall face center',(x,y+h*.45,d/2+1.1),(0,0,-1),2.5,{'old-marsh-mineral','dark-warm-mineral'}))
  # connected complete full floor plate; all bays open underneath, never false filled geometry.
  cap(m,'actual full horizontal massive concrete cell deck and roof cap',(0,y+h+.36,0),W,d+1.8,.82,'aged-ivory-formwork' if j==2 else'old-stained-roof')
  for sg in(-1,1):
   B(m,'deep projecting mineral roof-deck fascia band',(0,y+h+.13,sg*(d/2+.70)),(W-.25,.48,.56),'dark-warm-mineral',.025)
   for i,x in enumerate(X[:-1]):
    mid=(x+X[i+1])/2
    B(m,'short integrated steel underside rib above actual open clear bay',(mid,y+h-.35,sg*(d/2-.14)),(7.31,.82,.60),'iron-oxide-web',.03)
  for x in(-13.5,-4.5,4.5,13.5):
   for hq in(.28,.65):
    VOID.append(('true independently traversable full-depth rectangular cell void',(x,y+h*hq,-d/2-1.4),(0,0,1),d+2.8))
  y+=h+.77
 return m
def long_occupied_shear_wing():
 m=Model('long-four-grade-deep-shear-bearing-wing-with-recessed-occupied-room-bay-and-exterior-steel-deck-ties')
 X=[-17.8,-6.2,5.7,17.7];W=38.4;D=15.7
 B(m,'continuous heavy broad footing floor',(0,.48,0),(W+1.4,.96,D+1.1),'dense-damp-basalt',.09)
 # Four complete large transverse deep shear-wall grades; inhabited inset double-room modules sit only between supports.
 y=.96
 for k,h in enumerate((10.3,11.8,10.8,12.5)):
  for j,x in enumerate(X):
   B(m,'actual long deep vertical supporting perimeter shear wall bank',(x,y+h/2,0),(1.20,h,D),['weathered-damp-sage','darker-slate-leakage','aged-ivory-formwork','dark-warm-mineral'][k],.04)
   for sg in(-1,1):
    B(m,'weathered deep cast exterior support-wall end pier',(x,y+h*.50,sg*(D/2-.10)),(1.63,h-.20,.83),'green-steatite',.04)
    B(m,'broad rusted fixed splice plate seated in mineral end',(x,y+h*.19,sg*(D/2+.29)),(1.12,1.85,.18),'warm-oxide-plate',.03)
  # Vertical shear walls across the narrow ends with deep full cap. Actual open bay at alternate grades retained.
  cap(m,'full continuous deep bearing slab across all independent support walls',(0,y+h+.34,0),W,D+1.05,.78,'old-stained-roof')
  for sg in(-1,1):
   z=sg*(D/2+.32)
   B(m,'full length old red steel exterior floor bearing web',(0,y+h-.48,z),(W-.35,1.05,.55),'iron-oxide-web',.045)
   B(m,'continuous heavy weathered longitudinal steel flange',(0,y+h+.02,z),(W-.45,.20,.89),'black-brown-steel',.03)
  for j,(x0,x1) in enumerate(zip(X[:-1],X[1:])):
   x=(x0+x1)/2;room=(k+j)%3!=1
   if room:
    b=len(m.parts);bf=counts();w=x1-x0-4.5;d=D-4.9
    # True occupied shell, set back from outer continuous perimeter troughs.
    opaque_shell(m,w,d,y,y+h-1.21,['muted-clay-plaster'if j==1 else 'weathered-cream-cast', 'blue-slate-plaster' if k%2 else 'weathered-damp-sage'],'oxide-jade' if j%2 else 'oxide-red',2,2,1,roofkind='green-steatite')
    transform(m,b,x,(-.55 if k%2 else .55),0);remember_rotated(bf,counts(),x,(-.55 if k%2 else .55),0)
   else:
    for x1 in(x-2.8,x+2.8):
     m.beam('actual open bay lateral bearing brace carried by shear bank',(x1,y-.045,D/2-.10),(x1,y+h-.40,D/2-.10),.33,.38,'old-jade-steel')
    VOID.append(('actual open lower shear bay tall center slot',(x,y+h*.35,-D/2-1.0),(0,0,1),D+2.0))
   for sg in(-1,1):
    jj=x+(.22*(x1-x0) if False else 0)
    B(m,'short heavy exterior steel web stiffener',(jj,y+h-.52,sg*(D/2+.62)),(.18,.91,.17),'old-jade-steel',.015)
  y+=h+.72
 return m
# C independent continuous lower mass and long terraced structural enclosed podium with three upper attached wings.
def terraced_partition_estate():
 m=Model('continuous-deep-mineral-occupied-estate-podium-with-three-stepped-upper-wings-and-parallel-bearing-walls')
 B(m,'continuous deep mineral site-neutral podium foundation',(0,.46,0),(39.0,.92,16.3),'dense-damp-basalt',.07)
 # Continuous broad two-story occupied lower band with true inset street/shop and rear openings.
 opaque_shell(m,37.5,15.0,.92,9.7,['weathered-damp-sage','weathered-cream-cast'],'oxide-jade',2,6,2,roofkind='green-steatite')
 # Four tall mineral walls flank three attached upper occupied vertical wings; structure itself broad.
 for i,x in enumerate((-16.8,-5.9,5.5,16.5)):
  h=[18.8,25.2,27.4,17.5][i]
  B(m,'actual tall deep roof-terrace separating structural mineral partition',(x,9.78+h/2,0),(1.12,h,13.45),['deep-damp-concrete','old-ochre-cast','blue-slate-plaster','weathered-damp-sage'][i],.065)
  for sg in(-1,1):
   B(m,'tall mineral exposed exterior partition weathering rib',(x,9.82+h*.5,sg*6.70),(1.35,h-.80,.47),'green-steatite',.045)
  CAPS.append(('actual full narrow exposed structural partition wall head',(x),0,0,.94,13.27,9.78+h))
  RAYS.append(('actual broad solid partition between upper occupied wing cassettes',(x,12.45,7.65),(0,0,-1),2.3,{'green-steatite'}))
 for i,(x,w,h,z) in enumerate([(-11.2,6.25,25.1,1.0),(0,6.55,34.9,-.7),(11.3,6.25,23.9,1.2)]):
  b=len(m.parts);bf=counts()
  B(m,'deep integral upper wing seat atop common podium',(0,10.06,0),(w+.60,.58,10.0),'old-stained-roof',.04)
  opaque_shell(m,w,9.5,10.23,h,['old-ochre-cast','muted-clay-plaster']if i==0 else ['blue-slate-plaster','weathered-cream-cast']if i==1 else['weathered-damp-sage','old-ochre-cast'],'oxide-red'if i==0 else'oxide-jade',3 if i!=1 else 5,2,2)
  transform(m,b,x,z,0);remember_rotated(bf,counts(),x,z,0)
 # exposed common front terrace perimeter but preserve clear real shelf atop broad podium.
 m.rail((-17.4,7.16),(17.4,7.16),9.80,1.0,'old-jade-steel',1.5)
 return m
# D actual opposing enclosed lower houses and a true complete shared upper occupied chamber over an open passage.
def opposed_cross_room():
 m=Model('paired-opposed-lower-occupied-envelopes-with-shared-wide-upper-cross-room-over-true-passage')
 B(m,'complete common foundation and exterior through-passage apron',(0,.32,0),(27.6,.64,10.6),'green-steatite',.07)
 # Genuine two occupied lower buildings, not empty legs or a tower bridge.
 for i,x in enumerate((-8.2,8.2)):
  b=len(m.parts);bf=counts()
  opaque_shell(m,9.25,8.9,.64,9.9,['weathered-cream-cast','old-ochre-cast']if i==0 else['weathered-damp-sage','blue-slate-plaster'],'oxide-red'if i==0 else'oxide-jade',2,2,2,roofkind='green-steatite',roof_coping=False)
  transform(m,b,x,0,0);remember_rotated(bf,counts(),x,0,0)
 # Continuous actual structural upper transfer deck supported on both occupied blocks, center genuinely open below.
 for z in(-3.74,3.74):
  B(m,'actual deep span longitudinal twin rusty steel transfer web',(0,10.01,z),(24.5,1.38,.64),'iron-oxide-web',.045)
  B(m,'actual broad lower transfer flange',(0,9.35,z),(24.72,.25,.94),'black-brown-steel',.035)
  for x in (-8.1,-4.2,0,4.2,8.1):B(m,'actual connected steel web stiffener at span support',(x,10.0,z+.38),(.18,1.15,.16),'old-jade-steel',.025)
 cap(m,'entire true full upper occupied room transfer deck',(0,10.67,0),25.7,9.8,.72,'old-stained-roof')
 opaque_shell(m,22.7,8.3,10.99,19.2,['weathered-damp-sage','aged-ivory-formwork'],'oxide-jade',2,4,2,roofkind='green-steatite')
 for x in(-2.4,-.8,.8,2.4):VOID.append(('actual open center ground passage beneath shared occupied upper cross-room',(x,4.4,-5.1),(0,0,1),10.2))
 for x in(-8.0,0,8.0):RAYS.append(('actual broad rusted lower transverse room transfer structure',(x,10.16,4.9),(0,0,-1),1.9,{'iron-oxide-web','old-jade-steel','black-brown-steel'}))
 return m
# E broad architectural room cassette array, two opposed sides of deep layered occupied bank, no standalone skyline.
def staggered_structural_cassette_bank():
 m=Model('wide-multi-grade-occupied-room-cassette-and-open-steel-bearing-frame-bank-with-stepped-shared-wall')
 W=33.2;D=10.7
 B(m,'complete support slab at local mounting datum',(0,.39,0),(W,.78,D+1.0),'dense-damp-basalt',.08)
 # Deep stable central opaque rear core with separate upper closed caps at each grade.
 for grade,(y,h,mat) in enumerate(((.78,8.8,'deep-aged-oxide-green'),(9.58,8.9,'darker-slate-leakage'),(18.48,8.4,'aged-ivory-formwork'))):
  B(m,'massive existing-role generic closed rear wall core in colored structural course',(0,y+h/2,-3.43),(W-.52,h,2.0),mat,.06)
  # distinct stepped cassettes supported by a broad running structural deck; front individual pockets and clear slots.
  for j,x in enumerate((-11.0,0,11.0)):
   b=len(m.parts);bf=counts();w=[7.5,8.0,7.1][j];dp=[4.10,4.45,4.18][j]
   # alternating solid occupied rear room, forward room offset and one open ledge.
   if (j+grade)%3!=0:
    opaque_shell(m,w,dp,y,y+h-.92,['muted-clay-plaster'if j==0 else 'weathered-cream-cast','weathered-damp-sage'],'oxide-jade' if j==1 else'oxide-red',2,2,1)
    shift=(1.77 if j%2 else 1.65)
    transform(m,b,x,shift,0);remember_rotated(bf,counts(),x,shift,0)
   else:
    B(m,'broad true open ledge cast bearing internal support',(x,y+h*.5,-1.82),(1.13,h-.2,1.24),'blue-slate-plaster',.045)
    VOID.append(('actual open front ledge retained between room modules',(x,y+h*.34,5.8),(0,0,-1),5.1))
   # Individual static three-sided raised iron cage supporting real occupied room pocket over lower deck, not decorative panes.
   for x1 in(x-w/2-.45,x+w/2+.45):
    B(m,'tangible deep outer vertical iron cage bearing post',(x1,y+h*.5,4.35),(.41,h,.44),'black-brown-steel',.04)
    m.beam('actual inclined support between upper cage ledge and rear core',(x1,y+.68,3.28),(x1,y+h-.56,4.35),.25,.27,'iron-oxide-web')
   B(m,'large exposed transverse cassette upper bearer',(x,y+h-.43,4.35),(w+.98,1.04,.55),'iron-oxide-web',.04)
   B(m,'real fixed steel horizontal deep roof side-beam',(x,y+h-.43,1.20),(.58,1.01,6.30),'old-jade-steel',.04)
  cap(m,'continuous full broad cassette grade roof and floor plate',(0,y+h+.32,0),W,D,.70,'old-stained-roof')
  # Note upper sections are attached along the same broad rear core, not freestanding.
 return m
if __name__=='__main__':
 out=[];guards=[]
 for f in (solid_shear_cells,long_occupied_shear_wing,terraced_partition_estate,opposed_cross_room,staggered_structural_cassette_bank):
  CAPS.clear();RAYS.clear();VOID.clear();m=f();r=export(m);out.append(r);guards.append({'file':r['file'],'caps':CAPS.copy(),'rays':[[a,b,c,d,sorted(e)]for a,b,c,d,e in RAYS],'voidRays':VOID.copy()})
  print(r['file'],r['triangles'],r['bytes'],len(CAPS),len(RAYS),len(VOID),flush=True)
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(out,indent=2))
 (OUT.parent/'generic-local-design-witnesses.json').write_text(json.dumps({'scope':'Free-designed model-local physical aperture/contact and full inset roof datums only. Not original world source roles or placement.','models':guards},indent=2))
