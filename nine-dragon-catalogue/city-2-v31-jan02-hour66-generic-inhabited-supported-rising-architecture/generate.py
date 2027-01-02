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
  role,u,v,b,w,d,y,*mode=CAPS[j];X,Y,Z=worldpoint((u,y,v),x,z,a);CAPS[j]=(role,X,Z,b+a,w,d,Y,*mode)
 for j in range(before[1],after[1]):
  label,O,D,L,allowed=RAYS[j];RAYS[j]=(label,worldpoint(O,x,z,a),worldpoint(D,0,0,a),L,allowed)
 for j in range(before[2],after[2]):
  label,O,D,L=VOID[j];VOID[j]=(label,worldpoint(O,x,z,a),worldpoint(D,0,0,a),L)
def counts():return len(CAPS),len(RAYS),len(VOID)
def opaque_shell(m,w,d,lo,hi,faces,trim,rows,nfront=3,nside=2,roofkind='weathered-cream-cast',balcony=(),roof_coping=True,front_span=.27):
 # Four genuine aperture-bearing walls and separate inset opaque room closures on true structural floors.
 # Each floor course extends only within its own depth/height. Adjacent wall geometry meets at edges.
 bot=lo+.46;top=hi-.34;step=(top-bot)/rows
 B(m,'continuous heavy opaque wall foot substrate',(0,lo+.245,0),(w+.114,.50,d+.117),'green-steatite',.025)
 for j in range(rows):
  l=bot+j*step;h=l+step;material=faces[min(len(faces)-1,j*len(faces)//rows)]
  for sg in (-1,1):
   zz=sg*(d/2-.24);xs=np.linspace(-w*front_span,w*front_span,nfront)if nfront>1 else[0.0];hw=min(1.10,w/(nfront*3.5),w*(.5-front_span)-.59 if nfront>1 else w*.5-.59)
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
# Distinct nonrectilinear structural roof profiles. All geometry defined in free local datums.
MAT.update({
 'old-rust-compression':((.37,.135,.065),.78,.61,'oxidized-plate'),
 'dark-green-structural-iron':((.095,.225,.15),.78,.57,'oxidized-plate'),
 'deep-bronze-iron':((.23,.14,.075),.76,.61,'oxidized-plate'),
 'smoke-iron':((.125,.155,.14),.82,.68,'oxidized-plate'),
 'aged-mineral-arch':((.49,.38,.245),.92,0,'runoff-cast'),
 'damp-arch-pier-green':((.19,.28,.21),.93,0,'runoff-cast'),
 'blue-grey-arch-mineral':((.215,.275,.32),.92,0,'runoff-cast'),
 'old-green-roof':((.14,.28,.19),.70,.10,'ceramic'),
 'blue-roof-tile':((.18,.27,.30),.73,.08,'ceramic'),
 'ochre-weathered-roof':((.49,.25,.14),.86,0,'stone-course'),
 'red-gable-plaster':((.40,.185,.105),.91,0,'runoff-cast'),
 'dark-roof-joint':((.19,.21,.16),.90,0,'stone-course'),
 'seated-gold-mineral':((.47,.30,.16),.92,0,'stone-course')
})
POLYCAPS=[]
def arch_ring(m,role,x,y,z,inner,outer,deep,mat,n=20,variation=False):
 # Closed convex arch voussoir blocks. Shared radial faces are opposite, not co-planar doubles.
 for i in range(n):
  a,b=math.pi*i/n,math.pi*(i+1)/n
  p=[(x+inner[0]*math.cos(a),y+inner[1]*math.sin(a)),(x+outer[0]*math.cos(a),y+outer[1]*math.sin(a)),(x+outer[0]*math.cos(b),y+outer[1]*math.sin(b)),(x+inner[0]*math.cos(b),y+inner[1]*math.sin(b))]
  vs=[(X,Y,Z)for Z in (z-deep/2,z+deep/2)for X,Y in p]
  m.solid(role,vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'seated-gold-mineral'if variation and i%5==0 else mat)
def pitched(m,role,x,z,w,d,base,rise,mat,trim='old-rust-compression'):
 # Full thickness two-slope ceramic or mineral roof; real triangular cheeks, ridge fascia and soffits.
 X=w/2;Z=d/2;t=.24
 for e in(-1,1):
  # Outer slope from high central ridge to eave; four side edges joined physical faces.
  vs=[(x+xx,y,z+zz)for xx in(-X,X)for y,zz in((base+rise,0),(base,e*Z),(base-t,e*Z),(base+rise-t,0))]
  m.solid(role+' whole ceramic slope',vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],mat)
  # broad actual weather eaves, inward underside ridge plate. Separate top cap proof slope complete.
  B(m,role+' exterior weathered soffit eave',(x,base-.11,z+e*(Z-.03)),(w-.055,.26,.25),trim,.025)
 for e in(-1,1):
  vs=[(x+e*(X-.30)+q,y,z+zz)for q in(-.18,.18)for y,zz in((base-.21,-Z+.23),(base+rise-.22,0),(base-.21,Z-.23))]
  m.solid(role+' closed triangular gable end cheek',vs,[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]],'aged-mineral-arch')
 B(m,role+' long fitted ceramic ridge seam',(x,base+rise+.035,z),(w+.10,.18,.25),trim,.026)
 CAPS.append((role+' exact full sloping weather roof projected inset',x,z,0,w-.19,d-.18,base-.25,'slope'))
# A high deep arch rib vault, arch underside open and overhead full pitched curved shell.
# Rich occupied skins are real framed, recessed apertures, thick masonry and roof/eave silhouettes.
MAT.update({
 'aged-timber-honey':((.44,.25,.11),.85,0,'wood'),
 'wet-dark-timber':((.20,.105,.052),.88,0,'wood'),
 'worn-red-timber':((.39,.15,.09),.86,0,'wood'),
 'washed-ochre-timber':((.54,.35,.16),.84,0,'wood'),
 'mossy-timber':((.21,.30,.15),.86,0,'wood'),
 'rusty-terracotta-sheet':((.47,.17,.08),.77,.30,'patinated-panel'),
 'indigo-rain-sheet':((.16,.29,.36),.77,.48,'patinated-panel'),
 'dark-jade-rain-sheet':((.16,.30,.22),.79,.33,'patinated-panel'),
 'warm-sand-plaster':((.64,.43,.23),.92,0,'runoff-cast'),
 'deep-teal-panel':((.10,.26,.24),.81,.33,'oxidized-plate'),
 'cream-steel-panel':((.54,.48,.32),.81,.35,'patinated-panel'),
 'olivine-steel-panel':((.21,.30,.17),.81,.35,'patinated-panel'),
 'old-manganese-panel':((.25,.24,.29),.81,.37,'oxidized-plate'),
 'cool-celadon-panel':((.23,.40,.35),.79,.33,'patinated-panel'),
 })
def route(q,p,y,h,w,d,mat):
 B(q,'continuous transverse underfloor seat',(p,y,0),(w,h,d),mat,.019)
def rain_ledge(m,w,d,y,z,mat):
 B(m,'deep projecting weather eave with closed soffit',(0,y,z),(w,.22,d),mat,.035)
 for x in(-w*.32,w*.32):
  m.beam('short bearing iron bracket beneath hood',(x,y-.71,z-d/2+.09),(x,y-.06,z+d/2-.20),.12,.18,'deep-bronze-iron')
def add_roof(m,w,d,hi,roof,trim,roofrise):
 # Whole shell has a measured complete occupied cap plus independent pitched weather layer.
 if roofrise:
  pitched(m,'real layered upper building rain roof',0,0,w+.42,d+.38,hi+.06,roofrise,roof,trim)
def home_at(m,x,z,a,w,d,lo,hi,faces,trim,rows,nfront=2,nside=1,pitchrise=0,roof='old-green-roof',balcony=(),coping=True,front_span=.27):
 p=len(m.parts);q=counts()
 opaque_shell(m,w,d,lo,hi,faces,trim,rows,nfront,nside,'green-steatite',balcony,roof_coping=(coping and not pitchrise),front_span=front_span)
 add_roof(m,w,d,hi,roof,trim,pitchrise)
 transform(m,p,x,z,a);remember_rotated(q,counts(),x,z,a)
def broad_rain_hood(m,x,z,y,w,d,trim,roof):
 p=len(m.parts)
 rain_ledge(m,w,d,y,0,roof)
 B(m,'distinct colored lintel hood edge',(0,y+.05,d/2-.06),(w,.18,.18),trim,.015)
 transform(m,p,x,z,0)
# 1: Tall occupied flanking wall with coherent lower houses and shallow rear service shafts.
def street_twin_rises():
 m=Model('six-bay-terraced-occupied-street-wall-with-twin-high-rear-service-wings-and-layered-rooflines')
 cap(m,'whole deep street-bearing foundation',(0,.60,-1.0),43.4,17.4,1.20,'deep-damp-concrete',bevel=.10)
 widths=[5.0,5.1,5.0,5.3,5.0,5.2];xs=[-17.1,-10.3,-3.4,3.7,10.8,17.6]
 hs=[13.1,17.0,15.2,18.5,19.6,15.6]
 fac=[['dark-coral-brick','warm-sand-plaster'],['weathered-damp-sage','lime-sage'],['blue-slate-plaster','lime-greyblue'],['muted-clay-plaster','lime-honey'],['weathered-damp-sage','ochre-weathered-roof'],['dark-coral-brick','red-gable-plaster']]
 trims=['old-rust-compression','dark-green-structural-iron','aged-wood','oxide-red-steel','deep-bronze-iron','dark-green-structural-iron']
 for i,(x,w,h,fs,tr)in enumerate(zip(xs,widths,hs,fac,trims)):
  # Deep lower base spans full shell. Eaves and body leave real local side slots, not touching duplicates.
  home_at(m,x,.25,0,w,11.2,1.2,h,fs,tr,4 if h<16 else 5,nfront=2,nside=2,pitchrise=1.02 if i in(0,2,5)else 0,roof=['ochre-weathered-roof','old-green-roof','blue-roof-tile','old-green-roof','blue-roof-tile','ochre-weathered-roof'][i],balcony=(1,)if i in(1,3)else ())
  # A single independent full rain hood per occupied lower front, between window courses.
  broad_rain_hood(m,x,6.4,4.03,w-.42,1.30,tr,['old-green-roof','rusty-terracotta-sheet','indigo-rain-sheet'][i%3])
 # Adjacent tall upper rear wings are perched over lower cells with visibly articulated sides.
 for i,h in [(3,39.5),(4,48.0)]:
  x=xs[i];w=widths[i]-.76;y=hs[i]+.10
  home_at(m,x,-1.48,0,w,7.0,y,h,[[ 'cool-celadon-panel','cream-steel-panel','deep-teal-panel'],['muted-clay-plaster','warm-sand-plaster','old-manganese-panel']][i-3],trims[i],6 if i==3 else 8,nfront=2,nside=1,pitchrise=1.18 if i==3 else .87,roof='old-green-roof'if i==3 else'blue-roof-tile',balcony=(2,5)if i==4 else(2,))
  # rear vertical service access shaft borrows original shallow side-room role, independent local shape.
  rearz=-7.89
  B(m,'tall exposed continuous mineral service shaft core',(x,(1.2+h-.8)/2,rearz),(2.02,h-.8-1.2,1.85),'weathered-damp-sage'if i==3 else 'old-ochre-cast',.065)
  # Wide horizontal actual service bands above lower roof and around shaft, with no pseudo windows.
  for y0 in np.arange(hs[i]+2.3,h-1.1,4.8):
   B(m,'weathered iron rear shaft service ventilation slot',(x,y0,rearz-1.01),(1.12,.30,.19),'louver-dark',.025)
   B(m,'rear concrete shaft collar',(x,y0+.75,rearz),(2.20,.28,2.11),'cast-foot',.025)
   B(m,'actual narrow shaft access tie at room service level',(x,y0+.75,-6.24),(1.16,.24,2.65),'dark-green-structural-iron',.019)
  cap(m,'whole service shaft closed cap',(x,h-.75,rearz),2.24,2.17,.42,'aged-ochre-coping')
 # Actual route at grade around foundation and between low wings.
 VOID.append(('clear local frontage walkway above foundation',(-20.5,2.0,7.20),(1,0,0),41.1))
 return m
# 2: Open multi-storey column-front large occupied building; deep alley gallery and roof shelter.
def open_column_home():
 m=Model('three-storey-deep-occupied-arcaded-gallery-house-with-six-column-open-sheltered-street-face')
 cap(m,'whole heavy colonnade foundation and street floor',(0,.65,1.1),36.3,21.7,1.30,'deep-damp-concrete',bevel=.12)
 home_at(m,0,-3.2,0,30.6,8.95,1.30,6.90,['dark-coral-brick','aged-mineral-arch'],'deep-bronze-iron',1,nfront=6,nside=2,coping=False,front_span=.38)
 # Occupied lower front and rear exterior with genuine windows above the plain load-bearing base.
 for j,(lo,hi,mat) in enumerate([(6.9,13.1,['muted-clay-plaster','warm-sand-plaster']),(13.20,20.45,['weathered-damp-sage','cool-celadon-panel']),(20.55,27.7,['blue-slate-plaster','cream-steel-panel'])]):
  home_at(m,0,-3.2,0,30.3,9.0,lo,hi,mat,'old-rust-compression' if j==0 else'dark-green-structural-iron',2,nfront=8,nside=2,roof='old-green-roof',coping=False,front_span=.38)
  # True side-colonnade broad floor plate to the front, separate undertread fascia.
  y=hi+.10;cap(m,'entire continuous clear gallery deck atop lower open column aisle',(0,y,5.92),34.5,10.0,.64,'green-steatite',bevel=.06)
  B(m,'deep iron under gallery front fascia',(0,y-.44,10.45),(34.3,.43,.61),'old-rust-compression'if j!=1 else'dark-green-structural-iron',.025)
  for x in(-15.1,-9.15,-3.02,3.02,9.15,15.1):
   a=(x,y-.38,8.72);b=(x,y-.38,1.1)
   m.beam('full transverse under gallery beam to occupied room face',a,b,.23,.39,'deep-bronze-iron')
  if j<2:m.rail((-16.5,10.45),(16.5,10.45),y+.31,1.04,'deep-bronze-iron',1.1)
 # Six genuine lower tall tapered mineral piers with three upper individually framed steel column bays.
 levels=[(1.28,12.75),(13.52,20.05),(20.86,27.42)]
 for i,x in enumerate((-15.1,-9.15,-3.02,3.02,9.15,15.1)):
  B(m,'actual wide mineral column foot on continuous street',(x,1.98,8.65),(2.2,1.48,2.16),'green-steatite',.09)
  for j,(lo,hi)in enumerate(levels):
   width=[1.55,.76,.57][j]
   B(m,'actual open gallery load bearing vertical column',(x,(lo+hi)/2,8.65),(width,hi-lo,width),['aged-mineral-arch','old-rust-compression','dark-green-structural-iron'][j],.045)
   B(m,'solid upper column seat',(x,hi-.03,8.65),(width+.38,.61,width+.43),'deep-bronze-iron',.045)
   if j:
    for s in (-1,1):m.beam('gallery column knee brace',(x,hi-1.15,8.65+s*.14),(x+s*.93,hi-.15,8.65+s*.14),.15,.21,'dark-green-structural-iron')
 for z in(-7.5,1.0):
  B(m,'long rear weathered roof ridge support block',(0,27.98,z),(30.9,.58,.50),'deep-bronze-iron',.025)
 pitched(m,'full double eaved upper occupied roof',0,-3.2,31.3,10.1,28.0,2.45,'old-green-roof','dark-green-structural-iron')
 # Gallery top rain canopy complete continuous plate and long coherent metal eaves.
 cap(m,'complete raised continuous gallery shelter',(0,28.03,5.97),34.7,9.80,.62,'indigo-rain-sheet')
 B(m,'full long gallery shelter head band',(0,28.4,10.57),(34.6,.37,.32),'old-rust-compression',.045)
 for y in(2.85,15.8,22.8):
  VOID.append(('genuine clear transverse multi-level gallery aisle',(-16.1,y,4.65),(1,0,0),32.2))
 return m
# 3: Seven radial/rising occupied roof households with real individual post-bearing sub-floor.
def curved_steel_homes():
 m=Model('seven-rising-curved-steel-occupied-house-cassettes-on-separate-posted-mineral-and-iron-decks')
 # Coherent generic arcing site, a discrete broad base under every bearing post, not copied source coordinates.
 # Local radius/angle values are independently chosen. Each house face near radial geometry.
 R=33.;angles=np.linspace(-.64,.64,7);pts=[(R*math.sin(a),R*(math.cos(a)-1))for a in angles]
 # Solid joined narrow lower faceted footprint provides realistic foundation beneath discrete posts.
 A=np.array(pts);left=[];right=[]
 for (x,z),a in zip(pts,angles):
  n=np.array([-math.sin(a),math.cos(a)]);left.append((x+n[0]*3.95,z+n[1]*3.95));right.append((x-n[0]*3.95,z-n[1]*3.95))
 left[0]=tuple(np.array(left[0])-3.15*np.array([math.cos(angles[0]),-math.sin(angles[0])])) ;right[0]=tuple(np.array(right[0])-3.15*np.array([math.cos(angles[0]),-math.sin(angles[0])]))
 left[-1]=tuple(np.array(left[-1])+3.15*np.array([math.cos(angles[-1]),-math.sin(angles[-1])])) ;right[-1]=tuple(np.array(right[-1])+3.15*np.array([math.cos(angles[-1]),-math.sin(angles[-1])]))
 poly=left+right[::-1];m.concave_prism('continuous curved low stone footing ribbon beneath all real post rows',poly,0,.72,'deep-damp-concrete')
 for i,((x,z),a) in enumerate(zip(pts,angles)):
  b0=len(m.parts);bf=counts();h=4.0+i*.66;w=4.8;d=5.7;H=h+(7.6 if i in(2,3,4,5)else 5.5)
  # true three bearing pairs of open posts and diagonal knee braces, not hidden foundation walls.
  for xx in(-1.89,0,1.89):
   for zz in(-1.98,1.98):
    B(m,'actual separate masonry base plate beneath each support leg',(xx,.93,zz),(.83,.44,.82),'green-steatite',.036)
    B(m,'actual weathered steel column leg between footing and room floor',(xx,(1.08+h)/2,zz),(.33,h-1.08,.39),'old-rust-compression'if i%2 else'dark-green-structural-iron',.024)
    m.beam('true underfloor diagonal leg knee',(xx,h-1.04,zz),(xx,h-.15,zz-(.77 if zz>0 else-.77)),.16,.20,'smoke-iron')
   m.beam('deep transverse room bearing girder',(xx,h-.18,-2.63),(xx,h-.18,2.63),.31,.37,'deep-bronze-iron')
  for zz in(-1.98,1.98):
   for u,v in[(-1.89,0),(0,1.89)]:
    m.beam('actual visible lateral diagonal room post bracing',(u,h-2.35,zz-.13),(v,h-.23,zz-.13),.16,.21,'dark-green-structural-iron')
  cap(m,'whole individual bearing deck with actual rooflike closed slab',(0,h,0),w+.28,d+.30,.50,'green-steatite')
  home_at(m,0,0,0,w,d,h+.25,H,['deep-teal-panel','cool-celadon-panel']if i in(0,4)else['old-manganese-panel','rusty-terracotta-sheet']if i in(1,5)else['cream-steel-panel','olivine-steel-panel'],'old-rust-compression'if i%2 else'dark-green-structural-iron',2 if H-h>7 else 1,nfront=2,nside=1,pitchrise=.8 if i%3 else 1.25,roof=['indigo-rain-sheet','old-green-roof','rusty-terracotta-sheet'][i%3])
  # rear shallow rain shelf and front opaque lower rain hood.
  rain_ledge(m,w-.38,1.05,h+2.3,d/2+.49,['old-green-roof','indigo-rain-sheet','rusty-terracotta-sheet'][i%3])
  VOID.append(('open beneath each real elevated occupied house',(-1.63,2.0,0),(1,0,0),3.26))
  transform(m,b0,x,z,-a);remember_rotated(bf,counts(),x,z,-a)
 # Complete underside supporting curved line physically links the seven near individual posts.
 for i,(u,v) in enumerate(zip(pts,pts[1:])):
  a=np.array(u);b=np.array(v);m.beam('curved stepped connected lower structural tie',(a[0],3.65+i*.66,a[1]),(b[0],3.65+(i+1)*.66,b[1]),.29,.37,'deep-bronze-iron')
 return m
# 4: Four weathered timber household exteriors on a substantial staggered rock-side plinth.
def stepped_timber_quay():
 m=Model('four-tall-staggered-timber-quay-houses-with-true-side-walls-and-terraced-mineral-bearing-plinths')
 cap(m,'whole shared broad cliff-aligned mineral basis',(0,.52,0),32.6,12.7,1.04,'deep-damp-concrete',bevel=.085)
 for i,(x,z,w,d,y)in enumerate([(-11.7,-.8,5.65,8.2,1.30),(-3.9,.2,5.75,8.4,2.25),(4.2,-.45,6.15,8.2,3.40),(12.0,.65,5.80,8.7,4.43)]):
  cap(m,'full stepped projecting mineral house bearer',(x,(1.04+y)/2,z),w+.63,d+.62,y-1.04,'aged-mineral-arch'if i%2 else'green-steatite')
  # Genuine front and rear timber shutter/window walls; varied cladding and roofline.
  h=y+[13.6,15.4,13.2,16.7][i]
  home_at(m,x,z,0,w,d,y,h,[['wet-dark-timber','aged-timber-honey'],['worn-red-timber','washed-ochre-timber'],['mossy-timber','aged-timber-honey'],['wet-dark-timber','washed-ochre-timber']][i],'deep-bronze-iron'if i%2 else'aged-wood',4,nfront=2,nside=2,pitchrise=[1.7,1.28,1.87,1.36][i],roof=['old-green-roof','ochre-weathered-roof','blue-roof-tile','dark-jade-rain-sheet'][i],balcony=(1,)if i in(0,3)else())
  # Tall timber end corner bindings and independent diagonal deep plinth bracket visible below the face.
  for sg in(-1,1):
   for xx in(x-w/2+.13,x+w/2-.13):
    B(m,'tall genuine weathered timber external corner structural binding',(xx,(y+h-.5)/2,z+sg*(d/2+.04)),(.16,h-y-.50,.18),'aged-wood',.018)
   # Lower timber covered rain hood is full closed plate behind the nominal stage/window plane.
   broad_rain_hood(m,x,z+sg*(d/2+.45),y+2.82,w-.36,1.0,'aged-wood',['rusty-terracotta-sheet','old-green-roof','indigo-rain-sheet'][i%3])
  for sy in np.linspace(y+3.35,h-1.14,3):
   B(m,'deep dark weather timber floor beam with projecting joint',(x,sy,z-d/2-.05),(w-.28,.18,.16),'wet-dark-timber',.02)
   for xx in(x-w/2+.25,x+w/2-.25):
    B(m,'raised brass timber end plate at load transfer',(xx,sy,z-d/2-.145),(.25,.32,.06),'deep-bronze-iron',.01)
  B(m,'projected heavy front plinth apron under timber façade',(x,y-.13,z+d/2+.38),(w+.34,.37,.91),'aged-mineral-arch',.036)
  for xx in(x-w*.28,x+w*.28):
   m.beam('sloping iron and timber bracket supporting real projecting plinth',(xx,y-.81,z+d/2-.30),(xx,y-.06,z+d/2+.73),.22,.25,'dark-green-structural-iron')
 return m
# 5: A very long elevated inhabited steel volume supported by repeating full transverse yokes; separate high crown.
def elongated_yoke_house():
 m=Model('elongated-elevated-steel-occupied-hall-on-deep-transverse-yoke-bearings-with-central-upper-room-crown')
 cap(m,'wide connected lower footing bases under both yoke lines',(0,.55,0),55.8,15.0,1.10,'deep-damp-concrete',bevel=.12)
 for x in np.linspace(-25.45,25.45,11):
  # Two distinct stiff piers and real transverse tie / knee braces, with continuously clear underfloor.
  for zz in(-5.30,5.30):
   B(m,'heavy weathered mineral lower yoke standing foot',(x,1.25,zz),(2.36,1.20,2.30),'green-steatite',.045)
   B(m,'actual paired long industrial under-hall slender pier',(x,3.96,zz),(.78,4.50,.86),'dark-green-structural-iron',.033)
   m.beam('substantial paired steel bearing knee',(x,4.23,zz),(x,6.16,zz-(1.82 if zz>0 else-1.82)),.35,.52,'old-rust-compression')
  m.beam('complete transverse deep raised floor bearing girder',(x,6.30,-6.30),(x,6.30,6.30),.50,.80,'deep-bronze-iron')
  B(m,'actual heavy lower floor bearing head',(x,6.68,0),(.92,.64,13.0),'old-rust-compression',.045)
 for i,(a,b)in enumerate(zip(np.linspace(-25.45,25.45,11),np.linspace(-25.45,25.45,11)[1:])):
  if i in(0,1,3,6,8,9):
   for zz in(-5.30,5.30):
    m.beam('heavy visible diagonal longitudinal yoke side keeper',(a,2.18,zz+.15),(b,6.16,zz+.15),.35,.46,'old-rust-compression')
 for zz in(-5.64,5.64):
  B(m,'complete long longitudinal underside tie',(0,6.44,zz),(53.30,.58,.68),'dark-green-structural-iron',.035)
 cap(m,'continuous whole elevated long occupied hall floor',(0,7.13,0),54.0,13.4,.58,'green-steatite',bevel=.06)
 home_at(m,0,0,0,53.3,12.5,7.42,18.96,['deep-teal-panel','cream-steel-panel','cool-celadon-panel'],'dark-green-structural-iron',3,nfront=12,nside=3,pitchrise=0,coping=False,front_span=.40)
 # Two distinctive standing-seam pitched weather roofs on either side of the tall central volume.
 for x in(-18.32,18.32):
  pitched(m,'broad complete end-wing canopy with true roof slopes',x,0,17.6,13.0,19.04,1.83,'old-green-roof','deep-bronze-iron')
 # Central high occupied service house and its roof, structurally on whole lower hall cap.
 home_at(m,0,0,0,16.65,11.8,19.06,34.45,['muted-clay-plaster','cool-celadon-panel','cream-steel-panel'],'old-rust-compression',4,nfront=4,nside=2,pitchrise=2.08,roof='rusty-terracotta-sheet',balcony=(1,))
 # Existing central cap margins physically sheltered by large structural ring at occupied center.
 for z in(-6.2,6.2):
  B(m,'central supporting steel rain eave collar',(0,19.30,z),(16.9,.32,.73),'deep-bronze-iron',.028)
 VOID.append(('true long under-hall open working passage',(-26.6,3.05,0),(1,0,0),53.2))
 VOID.append(('true transverse clear underside at central gap',(2.5,3.05,-6.8),(0,0,1),13.6))
 return m
if __name__=='__main__':
 out=[];guards=[]
 for f in (street_twin_rises,open_column_home,curved_steel_homes,stepped_timber_quay,elongated_yoke_house):
  CAPS.clear();POLYCAPS.clear();RAYS.clear();VOID.clear();m=f();r=export(m);out.append(r);guards.append({'file':r['file'],'caps':CAPS.copy(),'polygonCaps':POLYCAPS.copy(),'rays':[[a,b,c,d,sorted(e)]for a,b,c,d,e in RAYS],'voidRays':VOID.copy()})
  print(r['file'],r['triangles'],r['bytes'],len(CAPS),len(POLYCAPS),len(RAYS),len(VOID),flush=True)
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(out,indent=2))
 (OUT.parent/'generic-local-design-witnesses.json').write_text(json.dumps({'scope':'Free-designed model-local physical aperture/contact and full inset / projected sloped and convex roof datums only. Not original world source roles or placement.','models':guards},indent=2))
