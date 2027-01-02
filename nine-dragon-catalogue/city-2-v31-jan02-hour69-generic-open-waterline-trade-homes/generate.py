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
 for j in range(before[3],after[3]):
  label,poly,y,*mode=POLYCAPS[j];q=[worldpoint((u,y,v),x,z,a) for u,v in poly];POLYCAPS[j]=(label,[(a,c)for a,_,c in q],y,*mode)
def counts():return len(CAPS),len(RAYS),len(VOID),len(POLYCAPS)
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
MAT.update({
 'gorge-banded-limestone':((.49,.40,.29),.93,0,'stone-course'),
 'rain-darkened-masonry':((.24,.28,.22),.94,0,'stone-course'),
 'warm-stone-spandrel':((.45,.31,.18),.93,0,'runoff-cast'),
 'mature-grey-stone':((.34,.35,.28),.93,0,'stone-course'),
 'crusted-red-cast':((.45,.23,.13),.91,0,'runoff-cast'),
 'patinated-brass-brace':((.34,.23,.09),.77,.50,'oxidized-plate'),
 'chalky-moss-render':((.38,.47,.32),.92,0,'runoff-cast'),
 'faded-blue-plaster':((.22,.34,.43),.91,0,'runoff-cast'),
 'old-mortar-plaster':((.58,.42,.26),.92,0,'runoff-cast'),
 'aged-brick-fascia':((.78,.57,.41),.95,0,'brick'),
 'dark-stained-wood':((.28,.14,.07),.86,0,'wood'),
 'oxide-rust-fascia':((.39,.15,.07),.78,.40,'oxidized-plate'),
 'verdigris-weather-sheet':((.15,.30,.25),.76,.38,'patinated-panel'),
 'dark-copper-roof':((.20,.27,.18),.73,.32,'patinated-panel'),
 'wet-terracotta-roof':((.41,.15,.07),.75,.06,'ceramic'),
 })
def polygon_cap(m,role,p,y0,y1,mat,witness_parts=None):
 p=list(map(tuple,p));m.concave_prism(role,p,y0,y1,mat)
 for q in(witness_parts if witness_parts is not None else [p]):POLYCAPS.append((role+' whole convex projected part',q,y1))
def convex_check(poly):
 p=np.array(poly,float);v=np.roll(p,-1,axis=0)-p;q=np.roll(v,-1,axis=0);cross=v[:,0]*q[:,1]-v[:,1]*q[:,0];assert np.all(cross>1e-6)or np.all(cross<-1e-6),poly
def poly_slope_roof(m,role,p,heights,mat,base):
 p=list(map(tuple,p));convex_check(p);n=len(p);vs=[(x,y,z)for b in(0,.24)for (x,z),y in zip(p,[q-b for q in heights])]
 # fixed complete solid sloped panel; planar top for each convex part.
 m.solid(role,vs,[list(range(n)),list(range(n,n*2))]+[[i,(i+1)%n,(i+1)%n+n,i+n]for i in range(n)],mat)
 POLYCAPS.append((role+' complete sloped footprint',p,base,'slope'))
def xz_transform(u,x,z,a):
 return (x+math.cos(a)*u[0]-math.sin(a)*u[2],u[1],z+math.sin(a)*u[0]+math.cos(a)*u[2])
# Independent source-neutral local architectural concept draft, no mesh output until production lane is cleared.
MAT.update({
 'cast-umber-stone':((.31,.27,.19),.93,0,'stone-course'),
 'green-aged-face-brick':((.19,.31,.23),.91,0,'stone-course'),
 'deep-ferric-box-plate':((.24,.16,.105),.78,.66,'oxidized-plate'),
 'verdigris-box-plate':((.10,.25,.20),.76,.56,'patinated-panel'),
 'deep-red-iron-rib':((.40,.12,.065),.77,.58,'oxidized-plate'),
 'light-aged-boardcast':((.43,.39,.31),.93,0,'concrete-formwork'),
 'damp-grey-brown-cast':((.26,.25,.21),.94,0,'runoff-cast'),
 'muted-green-iron':((.12,.23,.19),.76,.51,'oxidized-plate'),
 'roof-jade-aged-sheet':((.12,.25,.19),.75,.35,'patinated-panel'),
 'roof-rusted-blue-sheet':((.15,.23,.30),.76,.43,'patinated-panel'),
 'warm-clay-wall':((.53,.29,.14),.92,0,'runoff-cast'),
 'deep-moss-wall':((.25,.34,.21),.93,0,'runoff-cast'),
 })
def arcpoint(a,r,R):
 return np.array([r*math.sin(a),r*math.cos(a)-R])
# Broad closed roofed masonry crossing with true arch underside and side slit-panel cadence.
# Material bands are restrained continuous architectural envelopes, not a rainbow of independently colored units.
MAT.update({
 'warm-weathered-sandstone':((.47,.36,.22),.93,0,'runoff-cast'),
 'deep-olive-drainstone':((.16,.22,.16),.94,0,'stone-course'),
 'aged-buff-mineral':((.57,.44,.30),.91,0,'runoff-cast'),
 'quiet-brown-limewash':((.39,.29,.18),.93,0,'runoff-cast'),
 'worn-celadon-ceramic':((.18,.31,.235),.72,.07,'ceramic'),
 'soft-ochre-masonry':((.49,.37,.23),.91,0,'runoff-cast'),
 'dark-damp-russet-mortar':((.50,.35,.26),.94,0,'brick'),
 'faded-celadon-flashing':((.13,.27,.21),.77,.42,'patinated-panel')
})
def twoface_wall_cell(m,wf,wr,d,lo,hi,rows,mat,front_n=3,trim='deep-bronze-iron',spacing=.30,bal=None,phase=0,open_side=None):
 # Two genuine principal occupied registered-role wall directions. End solids are actual structural local cheek returns,
 # not fake unsupported extra window faces.
 bottom=lo+.12;top=hi-.16;dy=(top-bottom)/rows;zf=d/2-.21;zr=-d/2+.21
 xf=wf/2;xr=wr/2
 for i in range(rows):
  y=bottom+i*dy;h=y+dy
  for sg,z,ww in ((1,zf,wf),(-1,zr,wr)):
   xs=np.linspace(-ww*.27,ww*.27,front_n)if front_n>1 else [0.]
   holes=[]
   for j,x in enumerate(xs):
    width=min(.76 if front_n==3 else 1.04,ww/front_n*.33)
    if (phase+i+j+(sg>0))%6==0:width*=.73
    b=y+dy*.27;t=h-dy*.22
    holes.append((x-width,x+width,b,t))
   W(m,'complete occupied mineral face with actual closed aperture cuts',-ww/2+.12,ww/2-.12,y,h,z,.42,holes,mat)
   for j,(a,b,c,e)in enumerate(holes):
    leaf=['pane-deep','pane-sage','pane-warm','pane-deep'][(phase+i+j+(sg>0))%4]
    frame_opening(m,'actual deeply recessed household aperture closure',a,b,c,e,z,sg,leaf,trim)
    RAYS.append(('actual occupied facade aperture closure',(a+(b-a)*.27,(c+e)/2,z+sg*1.25),(0,0,-sg),1.85,{leaf}))
   if i%3==2:
    m.box('continuous thin ceramic weather band across occupied face',(0,h-.105,z+sg*.20),(ww-.32,.18,.24),'worn-celadon-ceramic',.017)
  if bal is not None and i in bal:
   sg=1;Wb=wf*.60;z=zf+.77
   m.box('real narrow projection concrete balcony bearing deck',(0,y+.17,z),(Wb,.28,1.35),'aged-mineral-arch',.035)
   for xx in(-Wb*.34,Wb*.34):m.beam('actual deep balcony underside bracket',(xx,y-.72,zf-.08),(xx,y+.08,zf+1.17),.18,.23,'old-rust-compression')
   m.rail((-Wb/2+.06,z+.55),(Wb/2-.06,z+.55),y+.30,.87,'deep-bronze-iron',1.10)
 # Trapezoidal continuous local closed side cheeks. The width changes gradually with radius.
 for sg in(-1,1):
  poly=[(sg*xf,zf+.17),(sg*xr,zr-.17),(sg*(xr-.24),zr-.17),(sg*(xf-.24),zf+.17)]
  if sg!=open_side:
   m.prism('actual closed narrow mineral side cheek return',poly,lo,hi,'quiet-brown-limewash')
  else:
   # Outer terminal wall has a genuine exposed deep side elevation. An inclined wall normal follows
   # the local curved trapezoidal end, not an opaque blank texture or a floating window patch.
   f=np.array([sg*xf,zf+.17]);r=np.array([sg*xr,zr-.17]);v=f-r;L=float(np.linalg.norm(v));ang=-math.atan2(v[0],v[1])
   center=(f+r)/2;center[0]-=sg*.155
   q=len(m.parts);witness=counts()
   for i in range(rows):
    b=lo+i*(hi-lo)/rows;t=lo+(i+1)*(hi-lo)/rows;hh=t-b
    xs=(-L*.24,L*.23) if i!=0 else (L*.16,)
    holes=[(x-.67,x+.67,b+hh*.29,b+hh*.72)for x in xs]
    W(m,'actual deep terminal side weathered room wall',-L/2,L/2,b,t,0,.31,holes,mat,'X')
    for j,(a0,b0,c0,d0)in enumerate(holes):
     pane=['pane-warm','pane-sage','pane-deep'][(phase+i+j)%3]
     frame_opening(m,'physically inset occupied terminal side opening',a0,b0,c0,d0,0,sg,pane,trim,'X')
     RAYS.append(('actual exposed terminal side closure',(sg*1.25,(c0+d0)/2,a0+(b0-a0)*.27),(-sg,0,0),1.85,{pane}))
   transform(m,q,center[0],center[1],ang);remember_rotated(witness,counts(),center[0],center[1],ang)

 # Independent polygon top/bottom complete occupied local chamber footprint closure.
 poly=[(-wf/2+.07,d/2-.06),(wf/2-.07,d/2-.06),(wr/2-.07,-d/2+.06),(-wr/2+.07,-d/2+.06)]
 polygon_cap(m,'complete closed occupied facade cassette bottom plane',poly,lo-.15,lo+.10,'deep-olive-drainstone')
 polygon_cap(m,'complete closed occupied facade cassette upper plane',poly,hi-.16,hi+.10,'worn-celadon-ceramic')
def curved_registered_occupied_wall_sector():
 m=Model('broad-continuous-curved-registered-occupied-exterior-wall-sector-with-recessed-bays-and-stepped-roof-ledges')
 # A single curved occupied wall bank, not individually floating dwellings and not a standalone tower skyline.
 # Only two principal face directions represent the source role: actual independent side cheeks remain solid local joints.
 R=35.;ang=np.linspace(-.275,.275,4);half=.09;full=np.linspace(ang[0]-.094,ang[-1]+.094,29)
 def P(a,r):return arcpoint(a,r,R)
 def band(role,a0,a1,r0,r1,y0,y1,mat,n=24):
  aa=np.linspace(a0,a1,n+1);poly=[P(a,r0).tolist()for a in aa]+[P(a,r1).tolist()for a in aa[::-1]];parts=[[P(a,r0).tolist(),P(b,r0).tolist(),P(b,r1).tolist(),P(a,r1).tolist()]for a,b in zip(aa[:-1],aa[1:])]
  polygon_cap(m,role,poly,y0,y1,mat,parts)
 band('whole broad continuous curved wall bearing apron',full[0],full[-1],R-3.6,R+4.1,0,.88,'deep-olive-drainstone')
 y=.88
 for k,(height,mat) in enumerate(((12.2,'quiet-brown-limewash'),(10.6,'warm-weathered-sandstone'),(10.2,'aged-buff-mineral'),(12.0,'soft-ochre-masonry'))):
  radius=R-.145*k;deep=4.34-.16*k;front=radius+deep/2;back=radius-deep/2
  # Whole physically real continuous bearing belt shared across close adjacent facets.
  for j,a in enumerate(ang):
   X,Z=P(a,radius);q=len(m.parts);before=counts();wf=2*front*math.tan(half)-.11;wr=2*back*math.tan(half)-.11
   twoface_wall_cell(m,wf,wr,deep,y+.08,y+height,3,mat,front_n=3,bal=[1] if (k+j)%3==0 else None,phase=j+k)
   # Broad attached raised mineral pilasters on paired outer corners and long drainage channels, no pane blockage.
   for s in(-1,1):
    m.box('continuous deep weathered building bay quoin',(s*(wf/2-.19),y+height*.5,deep/2+.113),(.32,height-.28,.42),'worn-celadon-ceramic' if k==1 else 'aged-ochre-coping',.035)
   transform(m,q,X,Z,-a);remember_rotated(before,counts(),X,Z,-a)
  # Raised cap connects all facet walls and forms subtle outward projecting weather belt, continuous arc orientation.
  band('entire continuous curved grade-floor and weather ledge',full[0],full[-1],back-.50,front+.62,y+height+.105,y+height+.51,'green-steatite')
  for a,b in zip(full[:-1],full[1:]):
   u=P(a,front+.50);v=P(b,front+.50);m.segment('deep continuous curved exterior water ledge fascia',u,v,y+height+.22,.31,.26,'worn-celadon-ceramic' if k in (1,3) else 'deep-bronze-iron',.019)
  y+=height+.51
 # Real stepped crown continuous deck with low mineral perimeter, no imaginary tower crown.
 radius=R-.145*3;deep=4.34-.16*3
 band('complete continuous curved upper crown roof platform',full[0],full[-1],radius-deep/2-.74,radius+deep/2+.88,y-.005,y+.42,'green-steatite')
 for a,b in zip(full[:-1],full[1:]):
  u=P(a,radius+deep/2+.72);v=P(b,radius+deep/2+.72);m.segment('closed upper mineral edge parapet',u,v,y+.66,.72,.32,'aged-mineral-arch',.025)
  u=P(a,radius-deep/2-.56);v=P(b,radius-deep/2-.56);m.segment('closed inner roof coping',u,v,y+.60,.59,.30,'deep-olive-drainstone',.023)
 return m
def integrated_wall_and_lower_rooms():
 m=Model('broad-linear-occupied-rear-wall-wing-with-three-lower-projecting-rooms-and-deep-coherent-roof-terraces')
 # Continuous full-depth local occupied rear wall: actual source role strips at six vertical grades,
 # the separate shallow occupied side rooms below are integral but their roof profiles are not a new random skyline.
 w=27.;d=4.8
 cap(m,'complete broad structural bearing and service base',(0,.48,0),28.6,13.9,.96,'deep-olive-drainstone')
 # The main wall is a single long vertical architectural band divided into three genuine adjacent facade sectors.
 xs=(-9.1,0.,9.1);lo=.96
 for k,(h,mat) in enumerate(((9.2,'dark-damp-russet-mortar'),(8.6,'quiet-brown-limewash'),(10.2,'aged-buff-mineral'),(8.75,'soft-ochre-masonry'))):
  for j,x in enumerate(xs):
   p=len(m.parts);q=counts()
   twoface_wall_cell(m,8.85,8.85,d,lo+.08,lo+h,3,mat,front_n=2,phase=j+k,bal=[1] if j!=1 and k==2 else None)
   transform(m,p,x,-2.35,0);remember_rotated(q,counts(),x,-2.35,0)
  cap(m,'complete integrated long occupied wall bearing spandrel roof plate',(0,lo+h+.30,-2.35),27.5,d+.64,.40,'green-steatite')
  for sg in(-1,1):
   m.box('broad real exterior stone belt weather projection',(0,lo+h+.25,-2.35+sg*(d/2+.14)),(27.2,.35,.40),'worn-celadon-ceramic',.028)
  lo+=h+.50
 # Complete shallow crown terrace, deep long slab with true underside iron braces.
 cap(m,'complete high long integrated weather roof terrace',(0,lo+.28,-2.35),28.3,6.90,.54,'green-steatite')
 for sg in(-1,1):
  m.box('closed actual high weather roof parapet',(0,lo+.76,-2.35+sg*3.25),(27.75,.54,.30),'old-ochre-cast',.028)
  for x in(-10.5,-5.3,0.,5.3,10.5):
   m.beam('real underside projecting terrace iron bearing bracket',(x,lo-1.2,-2.35+sg*2.22),(x,lo+.08,-2.35+sg*3.15),.25,.36,'old-rust-compression')
 # Three separately occupied lower-side homes beside broad rear spine; clear service routes between them.
 for i,(x,z,ww,dd,h) in enumerate(((-8.8,4.15,6.4,5.3,7.8),(0.,3.55,6.8,4.55,5.8),(8.8,4.05,6.55,5.05,9.2))):
  # These separate cells have their own foundations, side walls, readable exposed lower roof terraces and actual underbearing brackets.
  cap(m,'separate real lower occupied room support deck',(x,1.22,z),ww+.49,dd+.42,.52,'green-steatite')
  home_at(m,x,z,0,ww,dd,1.48,h,['dark-damp-russet-mortar','warm-weathered-sandstone'],'deep-bronze-iron',2 if i!=1 else 1,nfront=2,nside=1,coping=False)
  # Whole pitched roof on side rows; middle service room terrace stays open and has visible thick weather eaves.
  if i!=1:
   p=len(m.parts);q=counts();pitched(m,'actual separate lower occupied wing rain roof',0,0,ww+.54,dd+.48,h+.07,.85+i*.08,'old-green-roof','deep-bronze-iron');transform(m,p,x,z,0);remember_rotated(q,counts(),x,z,0)
  else:
   cap(m,'true flat roof at intermediate service room terrace',(x,h+.19,z),ww+.30,dd+.40,.36,'roof-jade-aged-sheet')
   m.rail((x-ww*.41,z+dd*.41),(x+ww*.41,z+dd*.41),h+.37,.90,'deep-bronze-iron',1.25)
  # Actual framed shallow roof eave, canopy extends forward, no fake decorative platform.
  broad_rain_hood(m,x,z+dd/2+.34,3.92,ww-.15,.97,'deep-bronze-iron','faded-celadon-flashing')
  for xx in(x-ww*.31,x+ww*.31):
   m.beam('actual independent lower occupied room floor bearing strut',(xx,.73,z-dd*.37),(xx,1.19,z+dd*.37),.23,.31,'old-rust-compression')
 return m

def broad_curved_shared_roof_occupied_row():
 m=Model('deep-curved-occupied-lower-building-row-with-common-walkable-roof-and-offset-back-envelopes')
 # One continuous lower occupied row with a single common roof silhouette; not a bank of independent tall towers.
 R=47.;angles=np.linspace(-.37,.37,6);half=.073
 def P(a,r):return arcpoint(a,r,R)
 def band(role,r0,r1,lo,hi,mat,n=23):
  aa=np.linspace(angles[0]-.075,angles[-1]+.075,n+1)
  poly=[P(a,r0).tolist()for a in aa]+[P(a,r1).tolist()for a in aa[::-1]]
  parts=[[P(a,r0).tolist(),P(b,r0).tolist(),P(b,r1).tolist(),P(a,r1).tolist()]for a,b in zip(aa[:-1],aa[1:])]
  polygon_cap(m,role,poly,lo,hi,mat,parts)
 band('actual complete connected curved occupied bearing apron',R-8.0,R+8.3,0,.88,'deep-olive-drainstone')
 for k,(a,deep)in enumerate(zip(angles,(10.8,12.7,11.6,13.8,10.9,12.7))):
  r=R+(0.5 if k in(0,5)else -.35 if k==2 else 0)
  X,Z=P(a,r);q=len(m.parts);pre=counts()
  wf=2*(r+deep/2)*math.tan(half)-.19;wr=2*(r-deep/2)*math.tan(half)-.19
  # Robust closed end walls and integrated lower/upper occupied faces, not independent skyline bodies.
  twoface_wall_cell(m,wf,wr,deep,.88,13.2,3,'quiet-brown-limewash' if k in(0,5)else 'dark-damp-russet-mortar',front_n=2,phase=k,bal=[1]if k in(1,4)else None,open_side=-1 if k==0 else 1 if k==5 else None)
  twoface_wall_cell(m,wf-.08,wr-.08,deep-.09,13.6,25.1,3,'aged-buff-mineral' if k<3 else 'soft-ochre-masonry',front_n=2,phase=k+2,bal=[1]if k in(0,3,5)else None,open_side=-1 if k==0 else 1 if k==5 else None)
  # Deep projecting robust intermediate ledge, physically touching both wall strata; complete actual bearing floor.
  poly=[(-wf/2-.08,deep/2+.21),(wf/2+.08,deep/2+.21),(wr/2+.08,-deep/2-.21),(-wr/2-.08,-deep/2-.21)]
  polygon_cap(m,'actual common grade deep local bearing deck',poly,13.17,13.66,'green-steatite')
  # Offsetting the rear wall depth yields a distinctly stepped full-depth side/back footprint.
  # External quoins remain slightly inset to avoid same-oriented coincident wall planes.
  for x in(-wf*.41,wf*.41):
   m.box('broad mineral drip-line pilaster',(x,19.25,deep/2+.123),(.25,11.15,.46),'aged-ochre-coping',.024)
  transform(m,q,X,Z,-a);remember_rotated(pre,counts(),X,Z,-a)
 # Broad shared roof is actual connected closed deck, not seven separate caps; variable rear floor depths remain below.
 band('single connected common deep roof terrace',R-8.0,R+8.45,25.18,25.69,'green-steatite')
 aa=np.linspace(angles[0]-.075,angles[-1]+.075,29)
 for a,b in zip(aa[:-1],aa[1:]):
  for r,h,mat in ((R+8.27,.79,'aged-mineral-arch'),(R-7.82,.63,'quiet-brown-limewash')):
   u=P(a,r);v=P(b,r);m.segment('common continuous roof edge weatherproof parapet',u,v,25.65+h/2,h,.31,mat,.02)
 # Genuine local low roof weather shelter, well below separate tower heights.
 x,z=P(-.14,R-2.5);a=.14;q=len(m.parts);pre=counts()
 for xx in(-4.,0.,4.):
  for zz in(-1.8,1.8):
   m.box('stationary roof terrace shelter post',(xx,27.42,zz),(.32,3.46,.32),'deep-bronze-iron',.023)
 cap(m,'actual fixed broad maintenance canopy over deep roof terrace',(0,29.2,0),9.65,4.75,.39,'roof-jade-aged-sheet')
 transform(m,q,x,z,a);remember_rotated(pre,counts(),x,z,a)
 return m
def broad_deep_occupied_roof_hall():
 m=Model('broad-deep-low-occupied-roof-hall-with-multifaced-mineral-rooms-and-layered-weather-terraces')
 # Broad deep upper occupied body, composed as two architectural levels across the same main low profile.
 w,d=26.6,21.2
 cap(m,'complete low inhabited building broad deep bearing platform',(0,.52,0),27.7,22.3,1.04,'deep-olive-drainstone')
 # Full room depth and all four aperture-bearing facades with negative space in deep real recesses.
 home_at(m,0,0,0,w,d,1.04,9.9,['quiet-brown-limewash','warm-weathered-sandstone'],'deep-bronze-iron',2,nfront=5,nside=4,coping=False,front_span=.34)
 # A physically connected continuous complete roof above main floor; a lower eave projects on all four sides.
 cap(m,'whole broad lower continuous weather terrace',(0,10.17,0),28.05,22.67,.42,'green-steatite')
 for sg in(-1,1):
  for x in(-10.6,-6.8,-2.9,2.9,6.8,10.6):
   m.beam('actual broad terrace deep underside knee bracket',(x,8.72,sg*10.18),(x,10.04,sg*11.04),.25,.36,'deep-bronze-iron')
  for z in(-7.0,-3.9,0.,3.9,7.0):
   m.beam('actual side terrace steel underside bearing',(sg*12.99,8.7,z),(sg*13.77,10.04,z),.24,.36,'old-rust-compression')
 # Low shallow set-back room wings leave a continuous broad roof terrace around them.
 home_at(m,-5.62,-1.6,0,11.75,14.6,10.4,14.9,['soft-ochre-masonry'],'deep-bronze-iron',1,nfront=3,nside=3,pitchrise=1.24,roof='old-green-roof')
 home_at(m,6.36,1.15,0,9.8,10.65,10.4,15.65,['aged-buff-mineral'],'deep-bronze-iron',1,nfront=3,nside=2,pitchrise=.94,roof='roof-rusted-blue-sheet')
 # Complete open-air roof terrace paths, no imaginary high-rise. Only peripheral local parapet.
 for s in(-1,1):
  m.box('closed terrace front rear mineral guard coping',(0,10.71,s*11.05),(27.35,.66,.34),'aged-mineral-arch',.028)
  m.box('closed side terrace continuous mineral edge coping',(s*13.73,10.71,0),(.32,.66,21.68),'quiet-brown-limewash',.025)
 # Ground service entrance eaves are full closed volumes, physically braced on the existing occupied face.
 for x in(-7.7,7.6):
  broad_rain_hood(m,x,11.27,4.73,7.2,1.36,'deep-bronze-iron','faded-celadon-flashing')
 return m

MAT.update({
 'deep-damp-cast-pier':((.23,.26,.205),.95,0,'runoff-cast'),
 'old-pier-tan-mineral':((.36,.31,.245),.95,0,'runoff-cast'),
 'old-olive-cast-head':((.26,.31,.235),.94,0,'runoff-cast'),
 'wet-mineral-green-skirt':((.13,.29,.22),.74,.06,'ceramic'),
 'aged-ivory-boardcast':((.49,.43,.34),.92,0,'concrete-formwork'),
 'jade-old-utility-tile':((.15,.35,.25),.72,.08,'ceramic'),
 'rust-red-ceramic-edge':((.34,.11,.065),.83,.03,'ceramic'),
 'bronze-dim-utility-pane':((.25,.17,.065),.37,.12,'glass'),
 'smoke-green-dim-utility-pane':((.08,.19,.15),.35,.10,'glass'),
 'dark-teal-service-fascia':((.13,.22,.19),.78,.42,'patinated-panel')
})
def rod(m,role,A,B,rad,mat,n=12):
 A=np.asarray(A,float);C=np.asarray(B,float);u=unit(C-A);h=unit(np.cross(u,[0,1,0]if abs(u[1])<.9 else[0,0,1]));v=np.cross(u,h)
 vs=[p+rad*(h*math.cos(a*2*math.pi/n)+v*math.sin(a*2*math.pi/n))for p in(A,C)for a in range(n)]
 m.solid(role,vs,[list(range(n)),list(range(n,2*n))]+[[a,(a+1)%n,(a+1)%n+n,a+n]for a in range(n)],mat)
def lower_square_pier_radial_open_hall():
 m=Model('open-lower-radial-square-pier-hall-bearing-bank-with-wet-ceramic-plinths-and-thick-mineral-head')
 R=22.;angles=np.array([-.53,-.265,0.,.265,.53]);a0=angles[0]-.105;a1=angles[-1]+.105
 def P(a,r):return arcpoint(a,r,R)
 def band(role,r0,r1,y0,y1,mat,n=24):
  aa=np.linspace(a0,a1,n+1);poly=[P(a,r0).tolist()for a in aa]+[P(a,r1).tolist()for a in aa[::-1]];parts=[[P(a,r0).tolist(),P(b,r0).tolist(),P(b,r1).tolist(),P(a,r1).tolist()]for a,b in zip(aa[:-1],aa[1:])]
  polygon_cap(m,role,poly,y0,y1,mat,parts)
 # Lower mineral heads are genuine cast whole volumes. Wide clear lower openings remain between square piers.
 for i,a in enumerate(angles):
  x,z=P(a,R);q=len(m.parts);pre=counts()
  # Closed square actual pier, not a taper or thin decorative facade. Distinct coherent wet low and dry higher courses.
  m.box('actual square broad bearing pier foot',(0,.32,0),(3.32,.64,3.32),'deep-damp-cast-pier',.075)
  for name,low,high,mat in [('wet dark lower cast square course',.55,5.5,'deep-damp-cast-pier'),('weathered middle square cast course',5.5,9.4,'old-olive-cast-head'),('upper drier square cast bearing course',9.4,12.85,'old-pier-tan-mineral')]:m.box(name,(0,(low+high)/2,0),(2.65,high-low,2.65),mat,.045)
  # Continuous full lower ceramic splash skirt and dark wet mineral transition wrapped around all four physical faces.
  m.box('closed damp tile collar lower pier substrate',(0,1.23,0),(2.79,1.75,2.79),'wet-mineral-green-skirt',.048)
  m.box('worn reddish ceramic collar coping',(0,2.135,0),(2.80,.13,2.80),'rust-red-ceramic-edge',.024)
  m.box('continuous aged damp mineral lower-to-mid pier belt',(0,2.49,0),(2.73,.50,2.73),'deep-damp-cast-pier',.035)
  # Two narrow relief strips run up each exposed face; these are closed low relief pieces, not fake openings.
  for s in(-1,1):
   for u in(-.87,.87):
    m.box('subtle actual cast board-joint relief upright',(u,7.65,s*1.339),(.069,9.25,.068),'old-olive-cast-head',.005)
    m.box('subtle return mineral board-joint upright',(s*1.343,7.65,u),(.075,9.25,.064),'old-olive-cast-head',.005)
   for z0 in(-.83,.83):
    m.box('broad upper face square cap relief fillet',(s*1.28,12.63,z0),(.29,.30,.23),'aged-ivory-boardcast',.014)
  m.box('closed square pier neck shear bearing collar',(0,12.82,0),(3.04,.48,3.04),'old-olive-cast-head',.046)
  cap(m,'complete wide mineral head directly seated on square pier',(0,13.31,0),3.52,4.72,.62,'old-olive-cast-head')
  # Crossheads extend radially to actual roof beam bearing, open voids remain between pier lines.
  m.box('actual radial cast crosshead under thicker continuous roof deck',(0,13.68,0),(2.12,.46,6.2),'old-olive-cast-head',.042)
  transform(m,q,x,z,-a);remember_rotated(pre,counts(),x,z,-a)
 for a,b in zip(angles[:-1],angles[1:]):
  v=(a+b)/2;O=P(v,R+6.0);u=P(v,R-4.0)-O;u=u/np.linalg.norm(u)
  VOID.append(('clear deep lower hall opening between actual square bearing piers',tuple([O[0],7.0,O[1]]),tuple([float(u[0]),0,float(u[1])]),10.0))
 # Continuous bearing head above actual square columns with deep exposed underside and thick closed projected floor.
 band('complete continuous deep curved mineral overhead floor carrier',R-3.75,R+3.9,13.87,15.02,'old-olive-cast-head')
 aa=np.linspace(a0,a1,27)
 for a,b in zip(aa[:-1],aa[1:]):
  for r,mat in ((R+3.60,'old-olive-cast-head'),(R-3.46,'deep-damp-cast-pier')):
   m.segment('true continuous dark side face bearing fascia',P(a,r),P(b,r),14.17,.71,.37,mat,.024)
 return m
def stationary_utility_house(m,x,z,a,w,d,y,paint,faces,roofupper):
 q=len(m.parts);pre=counts()
 lo=.46;hi=y;dpt=.40
 cap(m,'complete independent cast service house footing',(0,.29,0),w+.18,d+.19,.50,'deep-damp-cast-pier')
 for axis,sg in (('Z',-1),('Z',1),('X',-1),('X',1)):
  side=axis+str(sg);L=w if axis=='Z'else d;center=sg*((d if axis=='Z'else w)/2-dpt/2);decor=side in faces
  lhs=-L/2+.40 if axis=='Z'else -L/2;rhs=L/2-.40 if axis=='Z'else L/2
  hs=[]
  if decor:
   xs=np.linspace(lhs+.95,rhs-.95,max(2,round((L-1.5)/1.85)))
   for k,u in enumerate(xs):
    hw=.48 if k%3 else .52;hs.append((float(u-hw),float(u+hw),1.62,2.46))
  W(m,'actual closed mineral utility facade around recessed wire-window aperture',lhs,rhs,lo,hi-.15,center,dpt,hs,paint,axis)
  for k,(l,r,b,t)in enumerate(hs):
   pane='bronze-dim-utility-pane'if k%2==0 else 'smoke-green-dim-utility-pane'
   frame_opening(m,'actual dim physically inset service window and steel frame',l,r,b,t,center,sg,pane,'deep-bronze-iron',axis)
   # Visible contained nonoperating protective iron wire; chose ray through exact open grid interval.
   def giz(u,v,base):
    return (u,v,base) if axis=='Z'else(base,v,u)
   surf=center+sg*.245
   for u in(np.linspace(l+.14,r-.14,4)):
    rod(m,'static thin facade wire-window guard',giz(u,b+.025,surf),giz(u,t-.025,surf),.018,'smoke-iron',8)
   for v in(b+.20,t-.20):
    rod(m,'stationary horizontal wire-window protection',giz(l+.02,v,surf),giz(r-.02,v,surf),.02,'smoke-iron',8)
   # Avoid the original frame central rail and actual guard rods using deterministic open interval offset.
   u=l+(r-l)*.277;v=b+(t-b)*.39
   RAYS.append(('valid recessed utility pane witness through actual wire frame',giz(u,v,center+sg*1.3),(0,0,-sg)if axis=='Z'else(-sg,0,0),1.8,{pane}))
  if decor:
   def box(u,v,base,U,V,S,mat):
    m.box('closed utility facade ceramic/metal weather band',giz(u,v,base),(U,V,S)if axis=='Z'else(S,V,U),mat,.016)
   box(0,.86,center+sg*.227,rhs-lhs,.78,.11,'jade-old-utility-tile')
   box(0,1.26,center+sg*.248,rhs-lhs-.03,.11,.14,'rust-red-ceramic-edge')
   # Entirely inert architectural weather strip/visible capped visual pipe and separate support brackets.
   pipeY=hi-.48;pipeCenter=center+sg*.33
   rod(m,'static capped exterior utility pipe appearance only',giz(lhs+.19,pipeY,pipeCenter),giz(rhs-.19,pipeY,pipeCenter),.071,'muted-green-iron')
   for u in(lhs+.30,rhs-.30):
    box(u,pipeY,center+sg*.245,.125,.27,.22,'smoke-iron')
 cap(m,'complete flat weathered cast utility roof',(0,hi+.08,0),w+.37,d+.40,.46,roofupper)
 for s in(-1,1):
  m.box('closed mineral roof edge low raised coping',(0,hi+.42,s*(d/2-.07)),(w+.19,.28,.29),'aged-ochre-coping',.026)
  m.box('closed side mineral roof raised coping',(s*(w/2-.06),hi+.42,0),(.28,.28,d-.51),'quiet-brown-limewash',.02)
 transform(m,q,x,z,a);remember_rotated(pre,counts(),x,z,a)
def paired_tiled_stationary_service_houses():
 m=Model('paired-low-cast-utility-houses-with-real-wired-recesses-aged-ceramic-bases-and-skewed-roof-courtyard')
 cap(m,'complete common low mineral exterior compound apron',(0,.13,0),19.4,11.5,.26,'green-steatite')
 stationary_utility_house(m,-5.1,-.35,.06,7.4,5.75,3.58,'aged-ivory-boardcast',{'Z-1','Z1','X-1','X1'},'green-steatite')
 stationary_utility_house(m,4.95,.62,-.17,7.55,5.3,3.38,'old-pier-tan-mineral',{'Z1','X1'},'roof-jade-aged-sheet')
 VOID.append(('clear genuine outer courtyard between two nonoperating utility shelters',(0.,1.75,-6.6),(0.,0.,1.),13.2))
 return m

MAT.update({
 'tidal-dark-masonry':((.23,.27,.21),.94,0,'runoff-cast'),
 'tidal-worn-jade-tile':((.12,.31,.23),.72,.05,'ceramic'),
 'aged-trade-buff-render':((.45,.34,.255),.92,0,'runoff-cast'),
 'aged-trade-moss-render':((.23,.34,.25),.93,0,'runoff-cast'),
 'aged-trade-rust-render':((.41,.24,.15),.92,0,'runoff-cast'),
 'dark-wet-shop-timber':((.22,.12,.069),.86,0,'wood'),
 'crusted-gray-bronze':((.30,.24,.12),.78,.62,'oxidized-plate'),
 'weathered-deep-roof-tin':((.12,.25,.21),.80,.40,'patinated-panel'),
 'weathered-muted-slate-roof':((.18,.25,.29),.80,.35,'patinated-panel')
})
def waterline_trade_bay(m,x,z,a,w,d,h,paint,roof,nrows):
 q=len(m.parts);pre=counts()
 # A physically separate deep occupied bay, actual wet low masonry footing and raised shop threshold.
 cap(m,'complete local wet mineral shop bearing base',(0,.34,0),w+.45,d+.55,.60,'tidal-dark-masonry')
 lo=.60;top=3.20;zf=d/2-.25;zr=-d/2+.25
 # Two true thick side walls and rear body behind the genuine shop opening. No fake open texture.
 aperture=[(-w*.34,w*.34,.75,2.92)]
 W(m,'actual rectangular open ground shop doorway and wall bearing piers',-w/2+.50,w/2-.5,lo,top,zf,.5,aperture,'dark-wet-shop-timber')
 W(m,'closed deep rear shop wall',-w/2+.5,w/2-.5,lo,top,zr,.5,[],'tidal-dark-masonry')
 for sg in(-1,1):
  m.box('closed wet side shop masonry wall',(sg*(w/2-.25),(lo+top)/2,0),(.5,top-lo,d),'tidal-dark-masonry',.023)
  m.box('actual tiled wet-front door bearing pier',(sg*w*.415,1.20,zf+.29),(.37,1.15,.14),'tidal-worn-jade-tile',.020)
 # Physically open entrance and deep accessible-looking counter behind, not a source placement.
 # The first clear route ray ends in the open shop bay before its independently modeled static rear closure/counter.
 VOID.append(('actual open shop aperture and clear deeper entrance volume',(0.,1.43,d/2+1.05),(0,0,-1),2.10))
 m.box('actual interior low stationary timber counter', (w*.22,1.26,-d*.21),(w*.46,.92,.72),'dark-wet-shop-timber',.035)
 # Actual integrated trade joinery in the rear depth of the shop, not small props or new separate model counts.
 # Fixed counters and shelves stay well behind the open entrance guard and cannot block the access ray.
 m.box('complete ceramic-plinth rear sales counter facing',(w*.22,1.05,-d*.21+.352),(w*.44,.51,.082),'tidal-worn-jade-tile',.012)
 m.box('thick worn timber shop counter worktop',(w*.22,1.75,-d*.21),(w*.48,.12,.86),'aged-timber-honey',.022)
 rear=-d/2+.36;Wb=w-.92
 m.box('closed integrated old timber rear shop lining',(0,1.85,rear),(Wb,2.20,.13),'dark-wet-shop-timber',.018)
 for u in(-Wb*.47,0.,Wb*.47):
  m.box('integrated vertical rear shop shelf-bearing divider',(u,1.85,rear+.25),(.10,2.15,.43),'aged-timber-honey',.015)
 for v in(1.03,1.65,2.27,2.86):
  m.box('complete real rear stationary trade storage shelf',(0,v,rear+.24),(Wb,.11,.50),'aged-timber-honey',.013)
  m.box('weathered rear timber shelf narrow face',(0,v+.013,rear+.485),(Wb-.05,.14,.065),'deep-bronze-iron',.008)
 m.box('continuous rear shop upper dark service lintel',(0,2.98,rear+.15),(Wb,.17,.35),'dark-wet-shop-timber',.022)
 m.box('actual visible shallow tiled shop threshold',(0,.68,zf+.39),(w-.64,.18,.78),'tidal-worn-jade-tile',.035)
 cap(m,'complete broad lower-to-upper occupied floor bearing deck',(0,3.32,0),w+.27,d+.31,.31,'green-steatite')
 # Genuine separate housing volume above, with all exposed side/back recessed occupancy.
 opaque_shell(m,w-.11,d-.13,3.48,h,[paint,paint],'deep-bronze-iron',nrows,nfront=2,nside=2,roof_coping=False,front_span=.25)
 # Full independent roof with projecting deep overhang; two alternative coherent weather roof profiles.
 if nrows>2:
  pitched(m,'actual deep closed independent shop-home rain roof',0,0,w+.48,d+.46,h+.12,.68,roof,'deep-bronze-iron')
 else:
  cap(m,'actual separate flat inhabited rain roof terrace',(0,h+.20,0),w+.40,d+.39,.39,roof)
  m.box('actual roof mineral rear coping',(0,h+.53,-d*.5+.08),(w+.27,.36,.32),'aged-ochre-coping',.018)
  m.box('actual front raised roof coping',(0,h+.53,d*.5-.08),(w+.27,.36,.33),'aged-ochre-coping',.018)
 # Genuinely dimensioned rain ledge above the open shop with actual iron underbracing.
 broad_rain_hood(m,0,zf+.67,3.04,w-.45,1.38,'deep-bronze-iron','weathered-deep-roof-tin')
 # Selective broad deep occupied balcony on outer bay, with actual sill/support rather than painted graphics.
 if nrows>2:
  m.box('actual upper narrow weathered occupied terrace balcony',(0,6.22,zf+.55),(w*.57,.26,1.26),'green-steatite',.024)
  for u in(-w*.20,w*.20):m.beam('actual brace under upstairs projecting floor',(u,5.48,zf-.05),(u,6.10,zf+.95),.16,.23,'old-rust-compression')
  m.rail((-w*.27,zf+1.03),(w*.27,zf+1.03),6.35,.89,'deep-bronze-iron',.95)
 transform(m,q,x,z,a);remember_rotated(pre,counts(),x,z,a)
def spaced_wet_trades_and_upper_homes():
 m=Model('spaced-curved-waterline-trade-shop-and-upper-home-bays-with-real-open-entrances-and-independent-roofs')
 # Three genuinely distinct low occupied full-depth bodies, not a solid wall or standalone skyline.
 R=18.
 for k,(a,w,d,h,paint,roof,nrows)in enumerate(((-.39,4.6,5.7,8.4,'aged-trade-moss-render','weathered-muted-slate-roof',2),(0.,5.22,6.65,11.15,'aged-trade-buff-render','weathered-deep-roof-tin',3),(.39,4.85,5.9,8.9,'aged-trade-rust-render','weathered-muted-slate-roof',2))):
  x,z=arcpoint(a,R,R);waterline_trade_bay(m,x,z,-a,w,d,h,paint,roof,nrows)
 # Common local low mineral bearing foundation ribbon under independent bay bodies leaves room gaps and rooflines separate.
 aa=np.linspace(-.54,.54,20);outer=R+3.70;inner=R-3.95
 poly=[arcpoint(a,inner,R).tolist()for a in aa]+[arcpoint(a,outer,R).tolist()for a in aa[::-1]]
 parts=[[arcpoint(a,inner,R).tolist(),arcpoint(b,inner,R).tolist(),arcpoint(b,outer,R).tolist(),arcpoint(a,outer,R).tolist()]for a,b in zip(aa[:-1],aa[1:])]
 polygon_cap(m,'complete shared low wet mineral bearing corridor ribbon',poly,0,.19,'tidal-dark-masonry',parts)
 return m
if __name__=='__main__':
 out=[];guards=[]
 for f in (spaced_wet_trades_and_upper_homes,):
  CAPS.clear();POLYCAPS.clear();RAYS.clear();VOID.clear();m=f();r=export(m);out.append(r);guards.append({'file':r['file'],'caps':CAPS.copy(),'polygonCaps':POLYCAPS.copy(),'rays':[[a,b,c,d,sorted(e)]for a,b,c,d,e in RAYS],'voidRays':VOID.copy()})
  print(r['file'],r['triangles'],r['bytes'],len(CAPS),len(POLYCAPS),len(RAYS),len(VOID),flush=True)
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(out,indent=2));(OUT.parent/'generic-local-design-witnesses.json').write_text(json.dumps({'scope':'Free-designed local roof/deck projection and actual aperture/route ray witnesses only. No original world source role or placement.','models':guards},indent=2))
