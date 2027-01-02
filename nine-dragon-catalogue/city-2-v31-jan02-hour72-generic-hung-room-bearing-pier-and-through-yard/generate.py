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
def hungroom():
 m=Model('long-three-skew-occupied-room-bodies-with-shared-twin-girders-middle-upper-storey-and-fixed-suspension-interfaces')
 # Locally coherent assembled cross-void house; no ground stand-ins or invented skyline towers.
 for z in (-1.43,1.43):
  B(m,'continuous deep twin lower girder bottom flange',(0,.20,z),(29.,.23,.52),'deep-steel')
  B(m,'continuous deep girder upper flange',(0,.98,z),(29.,.20,.52),'deep-steel')
  B(m,'continuous plate girder web',(0,.592,z),(28.9,.57,.12),'deep-worn-bronze',.007)
  for x in np.linspace(-13.8,13.8,13):
   B(m,'individual transverse riveted web stiffener',(x,.62,z),(.125,.63,.34),'copper-brown-iron',.01)
 for x in np.linspace(-13.8,13.8,12):
  B(m,'actual girder-to-girder transverse floor tie',(x,1.17,0),(.19,.26,3.56),'aged-bronze',.012)
 # Unequal three closed volumes with a genuine two-floor central room, separate angles and roof masses.
 roles=[(-9.35,.10,.065,8.65,5.15,1,'burnished-russet-sheet'),(0,-.02,-.045,8.8,4.85,2,'malachite-rain-panel'),(9.4,-.09,.052,8.65,5.10,1,'warm-weathered-brick-enclosure')]
 for i,(cx,cz,a,w,d,storeys,mat) in enumerate(roles):
  base=1.36;H=base+storeys*3.0
  facebox(m,'complete room base deck',cx,cz,a,0,base-.095,0,w,.20,d,'old-mahogany',.014)
  if storeys==2:facebox(m,'full intermediate dwelling floor',cx,cz,a,0,base+2.94,0,w-.05,.18,d-.05,'old-mahogany',.015)
  for face in (0,1):
   af=a+face*math.pi
   # splitwall transform with same centered rotated full facade and actual inset holes.
   for n in range(storeys):
    y0=base+n*3;y1=y0+3
    holes=[]
    for j in range(3):
     if (j+face+i+n)%5==4:continue
     x=-w*.30+j*w*.29
     holes.append((x-.63,y0+.82,x+.63,y1-.75,'window'))
    splitwall(m,cx,cz,af,w,y0,y1,d/2-.16,holes,mat,.31,glass=['smoked-blue-glazing','cool-reflected-glazing','luminous-opaque-amber-pane'][(face+n+i)%3],frontTrim=True)
  # Two blind side end walls; width terminates between long front and rear shells.
  for e in (-1,1):
   facebox(m,'independent closed end wall',cx,cz,a,e*(w/2-.16),(base+H)/2,0,.31,H-base,d-.65,mat,.008)
  facebox(m,'complete weather tin roof slab',cx,cz,a,0,H+.11,0,w+.32,.22,d+.48,['deep-ferric-roof-sheet','dark-weathered-roof','aged-charcoal-tin-roof'][i],.023)
  for j in range(5):
   facebox(m,'raised roof lap cover rib',cx,cz,a,(-.4+j*.2)*w,H+.25,0,.07,.085,d+.40,'weathered-zinc',.009)
  if storeys==2:
   for e in (-1,1):
    facebox(m,'middle upper room independent projecting balcony floor',cx,cz,a,e*.65,base+3.05,e*(d/2+.44),3.24,.17,1.02,'aged-bronze',.023)
    c,s=math.cos(a),math.sin(a)
    def pos(x,z):return(cx+x*c-z*s,cz+x*s+z*c)
    m.rail(pos(e*.65-1.49,e*(d/2+.88)),pos(e*.65+1.49,e*(d/2+.88)),base+3.14,1.02,'deep-steel',.46)
  # Four visible local cable-to-roof pad interfaces converge gently to fixed upper local attachment.
  c,s=math.cos(a),math.sin(a)
  def wpos(x,y,z):return(cx+x*c-z*s,y,cz+x*s+z*c)
  for e in (-1,1):
   for q in (-1,1):
    p=wpos(e*(w/2-.45),H+.36,q*(d/2-.44));t=(cx+e*1.3,13.50,cz+q*.8)
    B(m,'roof suspension fixed plate',p,(.37,.14,.37),'deep-steel',.025)
    rod(m,'fixed diagonal suspension cable',p,t,.054,'black-iron',9)
    B(m,'upper local inert attachment seat',t,(.44,.24,.44),'copper-brown-iron',.025)
 return m

def cliffpier():
 m=Model('massive-low-blank-mineral-bridge-pier-with-three-upper-attached-house-wings-and-exposed-load-brackets')
 # Large original-style dull lower part intentionally weathered, broad nonuniform material panels.
 for i,(cx,w,mat) in enumerate([(-4.8,4.74,'damp-mineral-bearing'),(0,4.78,'deep-cement'),(4.8,4.74,'warm-chalk-cast')]):
  B(m,'opaque solid lower bridge pier volume and blind rear',(cx,13.80,-.5),(w,26.8,6.18),mat,.045)
 # Mineral plinth with broad stepped lower band and full upper bearing head.
 for x in (-2.4,2.4): B(m,'closed mineral construction joint relief backing',(x,13.8,-.51),(.10,26.65,5.98),'deep-cement',.004)
 B(m,'lower mineral transfer foot',(0,.40,-.51),(14.9,.8,6.72),'warm-chalk-cast',.052)
 B(m,'full upper bearing plate and protected top',(0,27.35,-.50),(14.9,.31,6.67),'old-concrete',.04)
 for x in (-5.45,-1.80,1.80,5.45):
  # heavy bracket rises to under the attached occupied deck.
  B(m,'back seated bracket anchorage plate',(x,13.60,2.68),(.48,1.0,.25),'deep-steel',.02)
  m.beam('deep diagonal cantilever load bracket',(x,13.5,2.75),(x,17.28,5.05),.28,.46,'deep-worn-bronze')
  m.beam('secondary short bracket web',(x,14.85,3.48),(x,17.08,3.72),.17,.24,'deep-steel')
 B(m,'continuous occupied home ledge beam',(0,17.29,3.82),(14.80,.55,2.84),'old-mahogany',.045)
 B(m,'continuous occupied home ledge floor',(0,17.64,4.20),(14.82,.20,3.35),'warm-sandstone-memorial',.036)
 # Three distinct existing-style homes attached only to top stretch of massive support.
 for k,(cx,w,mat,glass) in enumerate([(-4.67,4.43,'warm-weathered-brick-enclosure','cool-reflected-glazing'),(0,4.63,'deep-jade-mineral','charcoal-glazing'),(4.67,4.43,'burnt-copper-mineral','smoked-blue-glazing')]):
  base=17.76;top=26.55-k*.12
  d=2.80;cz=3.98
  for f in range(3):
   y0=base+(top-base)*f/3;y1=base+(top-base)*(f+1)/3
   holes=[(-1.58,y0+.70,-.35,y1-.70,'window'),(.30,y0+.70,1.56,y1-.70,'window')] if (f+k)%3!=1 else [(-.71,y0+.69,.72,y1-.70,'window')]
   splitwall(m,cx,cz,0,w,y0,y1,d/2-.12,holes,mat,.24,glass=glass,frontTrim=True)
   # End-caps/back walls physically attached to stone outside existing pier volume; no original pier hole.
   B(m,'complete individual occupied slab',(cx,y0-.04,cz),(w-.02,.09,d-.05),'old-mahogany',.006)
   if f==1 and k!=1:
    B(m,'genuine projecting closed-edge balcony',(cx,y0+.065,5.56),(w-.42,.15,.87),'copper-brown-iron',.017)
    m.rail((cx-w/2+.29,5.91),(cx+w/2-.29,5.91),y0+.15,.99,'deep-steel',.47)
  for e in (-1,1):
   B(m,'closed house side return',(cx+e*(w/2-.11),(base+top)/2,cz),(.22,top-base,d-.48),mat,.01)
  B(m,'independent upper residence roof slab',(cx,top+.12,cz),(w+.145,.22,d+.14),['aged-charcoal-tin-roof','dark-weathered-roof','deep-ferric-roof-sheet'][k],.018)
  for dx in (-1.48,1.48):
   B(m,'vertical rainwater conductor',(cx+dx,(base+top)/2,5.47),(.075,top-base-.15,.105),'copper-brown-iron',.014)
 # original damp underside panel boundary: clearly visible from other district, no fake windows on lower mass.
 for x in (-5.72,0,5.72):
  B(m,'deep shadow structural runnel down blank lower pier',(x,8.45,2.65),(.13,15.8,.11),'deep-cement',.01)
 return m

def deepcourts():
 m=Model('deep-three-precinct-courtyard-bays-with-one-complete-through-opening-two-rear-trade-rooms-and-occupied-high-envelope')
 # 20m wide 11m deep; actual central open tunnel between front and rear; two back shop fabric bays.
 W=20.4;depth=11.4;front=5.7;back=-5.7;roof=13.2
 B(m,'deep full foundation deck',(0,.26,0),(20.5,.52,11.55),'warm-chalk-cast',.025)
 # columns at actual partition lines, structural continuous walls to upper hall and roof.
 for x,w in [(-10.0,.68),(-3.25,.55),(3.25,.55),(10.0,.68)]:
  B(m,'substantial deep full height lower dividing structural wall',(x,3.40,0),(w,5.7,11.22),'damp-mineral-bearing',.02)
  B(m,'stone lower divider tile face edge',(x,1.24,5.68),(w+.14,1.43,.30),'deep-bottle-green-tile',.025)
  B(m,'deep portal face stone pilaster',(x,3.82,5.65),(w+.24,3.53,.44),'warm-sandstone-memorial',.04)
 # An exposed spanning header with two horizontal structural levels; no centre blockade.
 B(m,'continuous overhead transfer beam over all real bays',(0,6.44,5.61),(20.35,.59,.63),'deep-cement',.025)
 B(m,'deep underside deck shared by roofed dead ends and through route',(0,6.81,0),(20.4,.43,11.4),'old-concrete',.028)
 # At front upper and rear upper there is an occupied upper floor envelope with apertures, not fictive holes.
 for face in (0,1):
  a=math.pi*face
  for n in range(2):
   y0=7.04+n*2.85;y1=y0+2.85
   for k,x in enumerate((-6.55,0,6.55)):
    w=6.36
    apertures=[(-1.90,y0+.72,-.52,y1-.64,'window'),(.42,y0+.74,1.78,y1-.64,'window')]
    splitwall(m,x,0,a,w,y0,y1,5.47,apertures,('deep-jade-mineral' if k==0 else 'deep-honey-plaster' if k==1 else 'warm-weathered-brick-enclosure'),.31,glass='cool-reflected-glazing',frontTrim=True)
  # narrow upright visual separators close gaps between panels, first plate offset slightly.
  for x in (-3.28,3.28):
   B(m,'upper masonry closing vertical division',(x,9.905,(-1 if face else 1)*5.495),(.31,5.75,.30),'warm-chalk-cast',.014)
 for e in (-1,1):
  B(m,'upper full-depth closed external side façade',(e*9.87,9.90,0),(.35,5.73,10.55),'damp-mineral-bearing',.023)
 # Two independently worked dead-end shops 10m in; central route untouched with far open to air.
 for e in (-1,1):
  cx=e*6.7
  B(m,'actual opaque dead-end rear lower room wall',(cx,3.29,-5.23),(6.0,5.54,.64),'warm-weathered-brick-enclosure',.03)
  B(m,'recessed lower back shop service counter solid',(cx,1.10,-3.62),(4.65,1.13,.63),'aged-solid-blind',.018)
  B(m,'back shop actual counter top',(cx,1.72,-3.62),(4.82,.11,.78),'tea-cream-ceramic',.025)
  # lower side alcoves bar frame left end and right end, no broad central route obstruction.
  for dx in (-2.17,2.17):
   B(m,'back shop timber threshold post',(cx+dx,2.47,-3.81),(.19,2.7,.30),'old-mahogany',.02)
  B(m,'back shop upper service lintel',(cx,4.04,-3.81),(4.64,.29,.31),'old-mahogany',.025)
  B(m,'deep fixed shop neutral opaque reflective display backing',(cx,2.93,-4.87),(4.41,2.33,.09),'smoked-blue-glazing',.01)
 # full top roof closure shared, plus projecting quiet roof parapets with clear upper walls.
 B(m,'continuous complete top roof',(0,12.96,0),(20.52,.33,11.7),'aged-charcoal-tin-roof',.023)
 B(m,'top roof folded mineral parapet front',(0,13.23,5.69),(20.54,.24,.38),'warm-chalk-cast',.025)
 B(m,'top roof folded mineral parapet rear',(0,13.25,-5.69),(20.54,.27,.38),'warm-chalk-cast',.025)
 for e in (-1,1): B(m,'roof side independent coping',(e*10.05,13.22,0),(.36,.22,10.89),'warm-chalk-cast',.025)
 return m
if __name__=='__main__':
 rows=[export(m)for m in (hungroom(),cliffpier(),deepcourts())]
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2))
 print([(r['file'],r['triangles'],r['bytes'])for r in rows])
