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
def scenic_gate():
 m=Model('monumental-riveted-theatre-scenery-freight-portal-and-fixed-overhead-load-beam')
 # Fully static 7.4m architectural loading fascia, closed doors with deep casing.
 B(m,'deep full stone lower sill',(0,.21,-.08),(7.42,.42,1.05),'mineral-ochre',.055)
 for e in [-1,1]:
  B(m,'massive doubled painted channel jamb',(e*3.26,4.84,-.06),(.72,8.84,.76),'old-forest-enamel',.04)
  B(m,'front channel cover flange',(e*3.26,4.85,.34),(.88,8.78,.13),'blackened-steel',.015)
  B(m,'warm metal corner relief',(e*3.23,4.82,.43),(.15,8.70,.10),'warm-brass',.008)
  for y in np.linspace(.72,8.9,12):
   B(m,'riveted outer flange cap',(e*3.55,y,.425),(.108,.11,.08),'dark-bronze',.01)
  B(m,'deep lower stone jamb foot',(e*3.26,.58,-.04),(.92,.52,.92),'pale-stone-plinth',.045)
 B(m,'wide closed header over gate',(0,9.33,-.04),(7.45,.78,.86),'old-forest-enamel',.035)
 B(m,'double header golden raised rail',(0,9.44,.48),(6.78,.16,.16),'warm-sheet-copper',.018)
 B(m,'full rear structural closure above door',(0,9.88,-.23),(7.16,.26,.65),'blackened-steel',.02)
 for e in [-1,1]:
  # Two separate completely closed leaves; long panels stand over backplate.
  x=e*1.425
  B(m,'whole individual non-opening rear door slab',(x,4.75,-.06),(2.82,8.20,.27),'blackened-steel',.026)
  for i in range(5):
   px=x+(i-2)*.539
   B(m,'weathered red individual door plank',(px,4.77,.095),(.516,8.14,.12),'red-lacquer-steel',.014)
   B(m,'vertical oxide plank protective seam',(px+.244,4.77,.185),(.045,8.10,.075),'warm-sheet-copper',.005)
  for yy in [1.22,3.49,5.76,8.02]:
   B(m,'heavy transverse secured door strap',(x,yy,.24),(2.74,.23,.115),'dark-bronze',.02)
   for i in range(5):B(m,'door strap brass rivet',(x+(i-2)*.53,yy,.313),(.075,.074,.08),'warm-brass',.008)
  B(m,'armoured monumental door central pull',(e*.22,4.3,.36),(.14,.91,.14),'warm-brass',.02)
 # Projecting fixed member with physical diagonal architectural knee and static hook.
 B(m,'deep fixed top load-member backplate',(0,9.49,.52),(1.46,1.15,.26),'blackened-steel',.035)
 B(m,'overhead steel projecting central member',(0,9.88,2.25),(.50,.43,3.64),'red-lacquer-steel',.035)
 for y in [9.67,10.08]:B(m,'central steel flange',(0,y,2.25),(.82,.13,3.63),'blackened-steel',.015)
 for e in [-1,1]:
  m.beam('attached fixed angled beam bearing knee',(e*.38,9.21,.63),(e*.25,9.67,1.75),.23,.22,'dark-bronze')
 B(m,'closed fixed sheave carrier',(0,9.48,3.78),(.65,.43,.64),'old-forest-enamel',.04)
 rod(m,'fixed hanging cable visual',(0,9.37,3.85),(0,7.65,3.85),.026,'blackened-steel',8)
 pts=[(0,7.65,3.85),(0,7.42,3.98),(0,7.13,3.89),(0,7.08,3.65),(0,7.30,3.63)]
 for a,b in zip(pts[:-1],pts[1:]): rod(m,'stylized fixed suspended hook',a,b,.055,'warm-brass',10)
 return m
def boarded_ceiling():
 m=Model('wide-coffered-timber-service-ceiling-bay-with-integrated-conduit-and-hanging-lamp-carriers')
 # 5.5 m pitch × 17.5 m transverse opening. Continuous overhead service bay and independent low visible components.
 B(m,'continuous non-porous dark overhead floor backing',(0,3.38,0),(5.43,.22,17.50),'blackened-steel',.03)
 for i in range(10):
  x=(i-4.5)*.54
  for j in range(7):
   z=(j-3)*2.48
   B(m,'individually weathered broad ceiling timber boards',(x,3.19,z),(.526,.17,2.455),'aged-panel-wood' if (i+j)%3 else 'warm-oiled-oak',.008)
 for e in [-1,1]:
  # Deep built-up end girder with downstanding bolt line, structural material layering.
  x=e*2.87
  B(m,'heavy transverse deep steel beam web',(x,2.91,0),(.26,.65,17.5),'old-forest-enamel',.02)
  for y in [2.57,3.235]:B(m,'full transverse steel girder flange',(x,y,0),(.62,.12,17.48),'dark-zinc',.014)
  for z in np.linspace(-8.2,8.2,13):
   B(m,'vertical beam gusset plate',(x,2.91,z),(.42,.60,.12),'red-lacquer-steel',.012)
   B(m,'downward restrained plate fastener',(x,2.48,z),(.16,.12,.17),'dark-bronze',.012)
 for z in [-6.5,-2.15,2.15,6.5]:
  B(m,'long under-board hardwood rib',(0,3.04,z),(5.43,.155,.22),'warm-oiled-oak',.02)
  B(m,'narrow underside metal rib cap',(0,2.942,z),(5.43,.065,.14),'old-forest-enamel',.006)
 # Service tubes and real open ladder cable tray.
 for z,r,mat in [(-3.15,.10,'red-lacquer-steel'),(-2.81,.062,'old-forest-enamel'),(3.36,.135,'dark-bronze')]:
  rod(m,'long roof service conduit',(-2.58,2.69,z),(2.58,2.69,z),r,mat,10)
  for x in [-2.3,-.82,.75,2.28]:
   rod(m,'metal conduit suspension stem',(x,2.69,z),(x,3.10,z),.028,'blackened-steel',8)
 for z in [5.5,5.95]: B(m,'long open ladder cable tray side',(0,2.76,z),(5.28,.15,.055),'blackened-steel',.008)
 for x in np.linspace(-2.5,2.5,13): B(m,'individual cable tray cross rung',(x,2.73,5.725),(.09,.06,.48),'warm-sheet-copper',.008)
 for x in [-1.2,1.2]:
  rod(m,'static heavy pendant hanger',(x,3.0,0),(x,2.27,0),.025,'dark-bronze',8)
  rod(m,'cylindrical lamp upper body',(x,2.28,0),(x,2.09,0),.30,'old-forest-enamel',16)
  rod(m,'broader rim of down-facing lamp',(x,2.09,0),(x,2.02,0),.35,'warm-sheet-copper',16)
  rod(m,'fixed opaque warm lens inside shade',(x,2.028,0),(x,1.995,0),.245,'warm-glazed-lens',16)
 return m
def ring_roof():
 m=Model('broad-stepped-radial-weather-crown-with-painted-sheet-sector-panels-and-service-antenna-plinth')
 # Independent modular roof-service crown only, not a complete new tower or new skyline building.
 n=32;R=10.5
 # continuous roof membrane disc (no cracks between rain panels)
 m.prism('complete continuous closed underlying roof membrane',[(R*math.cos(i*2*math.pi/n),R*math.sin(i*2*math.pi/n)) for i in range(n)],0,.54,'dark-zinc')
 # outer parapet rail is a segmented but continuous closed ring from independent construction courses.
 for j in range(n):
  a=j*2*math.pi/n;b=(j+1)*2*math.pi/n
  ring_sector(m,'continuous weather crown outer fascia',(0,0),9.83,10.55,.54,1.17,a,b,'edge-protected-copper')
  ring_sector(m,'upper broad bronze seam cap',(0,0),9.77,10.60,1.17,1.31,a,b,'warm-sheet-copper')
  # Tapered hipped continuous layered segments: each ring meets at its true closed edge.
  for k,(ro,ri,y0,y1) in enumerate([(9.79,8.15,.56,1.45),(8.15,6.37,1.45,2.30),(6.37,4.58,2.30,3.14),(4.58,2.82,3.14,3.98),(2.82,1.10,3.98,4.82)]):
   # Each tilted trapezoid is independently watertight 0.13m-thick shell, bottom plane tracks upper plane.
   def at(r,t,y):return [r*math.cos(t),y,r*math.sin(t)]
   outer=ro;inner=ri
   vs=[at(outer,a,y0-.13),at(outer,b,y0-.13),at(inner,b,y1-.13),at(inner,a,y1-.13),at(outer,a,y0),at(outer,b,y0),at(inner,b,y1),at(inner,a,y1)]
   m.solid('actual sloped weather sheet roof panel',vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'sage-zinc-sheet' if (j+k*3)%5==0 else 'dark-weathered-roof')
   # Actual narrow radius seams laid over the main closed shell, not blanket diffuse checkerboard.
   pa=(outer*math.cos(a),y0+.045,outer*math.sin(a));pb=(inner*math.cos(a),y1+.045,inner*math.sin(a))
   m.beam('radial folded roof standing seam',pa,pb,.075,.07,'edge-protected-copper')
 # Raised physical roof service centre and fixed aerial mount.
 m.prism('independent closed central upper cap',[(1.11*math.cos(i*2*math.pi/n),1.11*math.sin(i*2*math.pi/n))for i in range(n)],4.66,4.98,'dark-zinc')
 rod(m,'weather crown static aerial base',(0,4.98,0),(0,5.35,0),.46,'warm-sheet-copper',16)
 rod(m,'fixed service aerial stem',(0,5.35,0),(0,8.28,0),.09,'old-forest-enamel',12)
 for a in np.linspace(0,2*math.pi,4,endpoint=False):
  rod(m,'fixed aerial lightweight support',(0,6.1,0),(1.0*math.cos(a),5.3,1.0*math.sin(a)),.047,'dark-bronze',8)
 rod(m,'closed aerial weather cap',(0,8.26,0),(0,8.59,0),.19,'edge-protected-copper',12)
 return m
def vent_house():
 m=Model('complete-twin-louvred-static-industrial-vent-house-with-open-annular-fan-face-and-deep-service-shell')
 # One independent architecture module with two genuine side vent apertures. Structural fan stationary visual only.
 X=2.;Z=1.45;H=2.88
 B(m,'closed casting base plinth',(0,.13,0),(4.16,.26,2.98),'pale-stone-plinth',.055)
 B(m,'closed rear weather sheet wall',(0,1.58,-1.38),(4.00,2.67,.15),'cool-steel-sheet',.024)
 # Side walls with physically separated louvre holes.
 for e in [-1,1]:
  x=e*1.95
  B(m,'side lower opaque metal plinth',(x,.40,0),(.13,.26,2.70),'old-forest-enamel',.018)
  B(m,'side upper solid weatherbelt',(x,2.63,0),(.13,.53,2.70),'cool-steel-sheet',.024)
  for z in [-1.10,1.10]:B(m,'side aperture vertical solid casing',(x,1.4475,z),(.13,1.835,.50),'old-forest-enamel',.018)
  for z in [-.86,.86]:B(m,'side exposed louvre jamb',(x+e*.08,1.55,z),(.11,2.04,.10),'blackened-steel',.009)
  for i in range(10):
   y=.64+i*.179
   # Each angled blade is a closed beam, leaving real 9cm open gaps behind.
   # Closed slanted louvre plate actual profile, across each open sideways aperture.
   coords=[(x+e*.018,y+.070),(x+e*.202,y-.020),(x+e*.202,y-.062),(x+e*.018,y+.028)]
   vs=[[u,v,z]for z in (-.83,.83)for u,v in coords]
   m.solid('real angled side metal louvre blade',vs,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'old-forest-enamel')
   B(m,'little riveted blade keeper',(x+e*.17,y,-.82),(.10,.075,.11),'warm-sheet-copper',.005)
 for x in [-1.66,1.66]:B(m,'solid front fan casing side jamb',(x,1.54,1.36),(.68,2.64,.15),'cool-steel-sheet',.022)
 # Front square ring physically open in original modeled centre, fan behind bar guard.
 annular_z(m,'closed annular front weather sheet sectors',1.54,1.07,1.33,1.28,1.42,32,'cool-steel-sheet',outer_square=1.32)
 annular_z(m,'wide rolled circular fan seating rim',1.54,.96,1.11,1.43,1.57,32,'old-forest-enamel')
 annular_z(m,'thin exposed warm seam around fan',(1.54),1.06,1.082,1.58,1.61,32,'warm-sheet-copper')
 rod(m,'static central fan boss',(0,1.54,1.13),(0,1.54,1.43),.23,'dark-bronze',16)
 # Five curved polygon blades as closed individual flat tapered solids, visible behind real grille.
 for i in range(5):
  a=i*2*math.pi/5
  def point(r,t,z):return [r*math.cos(t),1.54+r*math.sin(t),z]
  base=[point(.19,a-.25,1.20),point(.89,a+.43,1.20),point(.84,a+.78,1.20),point(.23,a+.50,1.20)]
  v=base+[[x,y,z+.09]for x,y,z in base]
  m.solid('static curved fan metal blade',v,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'dark-zinc')
 for y in np.linspace(-.76,.76,7):
  w=(.96**2-y**2)**.5-.012
  rod(m,'stationary front radial-opening guard',( -w,1.54+y,1.65),(w,1.54+y,1.65),.026,'blackened-steel',8)
 B(m,'wide roof service weather plate',(0,2.88,-.025),(4.24,.17,3.14),'old-forest-enamel',.04)
 for x in [-1.98,1.98]:B(m,'roof corner cap',(x,2.94,0),(.20,.14,3.16),'warm-sheet-copper',.015)
 return m
if __name__=='__main__':
 records=[]
 for function in (scenic_gate,boarded_ceiling,ring_roof,vent_house):
  m=function();q=export(m);records.append(q);print(q['file'],q['triangles'],q['bytes'],len(m.parts),flush=True)
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(records,indent=2))
