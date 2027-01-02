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
# Four independent generic structure types, designed for a lived-in, period vertical city.
# No world coordinates, source actor state, identifiers, or copied geometry.
MAT.update({
 'dark-umber-mineral':((.23,.17,.15),.88,0,'runoff-cast'),
 'oxide-brown-cast':((.35,.25,.20),.84,0,'concrete-formwork'),
 'slate-grey-spandrel':((.19,.21,.21),.90,0,'runoff-cast'),
 'deep-off-glass':((.016,.026,.035),.32,.19,'glass'),
 'blue-black-glass':((.037,.064,.074),.29,.25,'glass'),
 'brown-smoked-glass':((.048,.031,.026),.32,.14,'glass'),
 'stained-brown-blind':((.27,.18,.11),.81,0,'wood'),
 'stained-ivory-blind':((.42,.36,.28),.83,0,'wood'),
 'cream-washed-plaster':((.76,.59,.41),.91,0,'runoff-cast'),
 'salty-jade-tile':((.17,.37,.27),.65,.02,'ceramic'),
 'wet-stone-course':((.33,.31,.25),.88,0,'stone-course'),
 'red-wheel-enamel':((.56,.11,.045),.64,.47,'metal'),
 'dark-oil-rubbed-steel':((.087,.125,.094),.56,.7,'oxidized-plate'),
 'timber-old-oak':((.41,.24,.115),.88,0,'wood'),
 'timber-amber-seam':((.51,.31,.139),.86,0,'wood'),
 'timber-burnt-umber':((.27,.14,.071),.88,0,'wood'),
 'timber-black-foot':((.20,.12,.065),.9,0,'wood'),
 'worn-iron-riveted':((.17,.235,.215),.74,.68,'oxidized-plate'),
 'oily-brass-nut':((.47,.31,.13),.64,.65,'metal'),
 'grating-oxide':((.25,.22,.16),.74,.55,'oxidized-plate'),
 'warning-ochre':((.65,.36,.045),.73,.28,'metal'),
})
def box(m,r,x0,x1,y0,y1,z0,z1,mat,bev=0):
 assert x1>x0 and y1>y0 and z1>z0, (r,x0,x1,y0,y1,z0,z1)
 m.box(r,((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5),(x1-x0,y1-y0,z1-z0),mat,bev)

def facade_dark():
 m=Model('three-storey-dark-occupied-mineral-veil-with-staggered-shut-blinds-and-projecting-sill-courses')
 w=9.65;H=3.8;z=0.0;xs=[-3.12,0,3.12]
 rng=np.random.default_rng(171)
 # Plain wall plates physically split for each window; the translucent-looking dark panes are closed opaque.
 for j in range(3):
  base=j*H; a=base+.94;b=base+3.10
  mat=['dark-umber-mineral','oxide-brown-cast','dark-umber-mineral'][j]
  box(m,'lower weathered mineral band',-w/2,w/2,base+.006,a,-.31,.06,mat,.012)
  box(m,'upper solid lintel',-w/2,w/2,b,base+H-.015,-.31,.06,mat,.01)
  left=-w/2
  for k,x in enumerate(xs):
   wid=1.45;lo=x-wid/2;hi=x+wid/2
   box(m,'full depth wall jamb',left+.003,lo-.003,a+.003,b-.004,-.31,.06,mat,.008);left=hi
   m.segment('outer rain-drip head',(lo-.10,.108),(hi+.10,.108),b+.055,.114,.17,'oxide-brown-cast',.012)
   m.segment('projecting stone sill',(lo-.16,.16),(hi+.16,.16),a-.065,.125,.35,'wet-stone-course',.012)
   box(m,'closed inset window glass',lo+.055,hi-.055,a+.06,b-.06,-.15,-.095,['deep-off-glass','blue-black-glass','brown-smoked-glass'][(k+j)%3])
   for xx in [lo+.032,hi-.032]:box(m,'worn brown window stiles',xx-.036,xx+.036,a+.035,b-.035,-.04,.072,'dark-bronze',.004)
   for yy in [a+.04,b-.04]:box(m,'worn brown window rails',lo+.059,hi-.059,yy-.033,yy+.033,-.038,.075,'dark-bronze',.004)
   box(m,'central vertical mullion',x-.022,x+.022,a+.075,b-.075,-.029,.08,'dark-bronze',.003)
   if (j,k) in {(0,1),(1,0),(1,2),(2,1)}:
    h=[.54,.73,.36][(j+k)%3]*(b-a);bx0=lo+.088;bx1=hi-.088
    # blind is physically behind the visible frame, in front of dark structural glazing
    box(m,'drawn blind surface',bx0,bx1,b-.10-h,b-.10,-.089,-.058,'stained-brown-blind' if k!=2 else 'stained-ivory-blind',.003)
    for yy in np.arange(b-.16-h,b-.14,.14):box(m,'blind slat edge',bx0+.015,bx1-.015,yy-.008,yy+.008,-.055,-.041,'dark-bronze')
  box(m,'rightmost full depth wall jamb',left+.003,w/2-.003,a+.003,b-.004,-.31,.06,mat,.008)
  # Continuous horizontal floor relief deliberately remains entirely on outer face.
  box(m,'cast floor drip belt',-w/2-.014,w/2+.014,base+.72,base+.87,.065,.235,'wet-stone-course',.014)
  box(m,'recessed dark shadow band',-w/2+.035,w/2-.035,base+3.55,base+3.68,.054,.126,'slate-grey-spandrel',.008)
  for e in (-1,1):
   bx=e*(w/2-.11);box(m,'vertical bearing margin',bx-.08,bx+.08,base+.03,base+H-.03,.045,.145,'oxide-brown-cast',.01)
 return m

def valvehouse():
 m=Model('complete-salt-worn-jade-tile-and-rose-plaster-valve-utility-house-with-barred-glazing-and-red-fixed-wheel')
 W=13.2;D=6.5;H=5.1;x0=-W/2;x1=W/2;z0=-D/2;z1=D/2
 # Architecture has warm barred, closed glazing and closed cabinet-style door rather than fake access.
 def side(a,b,rot,holes):
  # local x axis along wall, local z axis out. Local coordinate swap independent of placement.
  L=b
  def q(x,y,z):return (a[0]+math.cos(rot)*x-math.sin(rot)*z,y,a[1]+math.sin(rot)*x+math.cos(rot)*z)
  def bx(r,u0,u1,y0,y1,n0,n1,mat,bb=0):
   c=q((u0+u1)/2,(y0+y1)/2,(n0+n1)/2);m.box(r,c,(u1-u0,y1-y0,n1-n0),mat,bb,rot)
  for l,r,ylo,yhi,kind in holes:assert 0<=l<r<=L and 0<=ylo<yhi<H
  # Alternating closed plank/tile wall rectangles by exact cuts, no plane across the panes.
  ys=sorted({0,1.23,1.34,H-.31,H,*[v for h in holes for v in h[2:4]]})
  us=sorted({0,L,*[v for h in holes for v in h[0:2]]})
  for ya,yb in zip(ys,ys[1:]):
   for ua,ub in zip(us,us[1:]):
    if any(l<(ua+ub)/2<r and yl<(ya+yb)/2<yh for l,r,yl,yh,k in holes):continue
    mat='salty-jade-tile' if yb<=1.23+1e-7 else ('wet-stone-course' if ya<1.34 or ya>=H-.31 else 'cream-washed-plaster')
    bx('closure wall stone masonry',ua+.003,ub-.003,ya+.003,yb-.003,-.32,.015,mat)
  # cornice split at corner and continuous pale sill above tiling
  bx('upper pale mineral coping',0,L,H-.24,H+.12,.021,.21,'wet-stone-course',.025)
  if not any(h[4]=='door' for h in holes):
   bx('continuous glazed transition sill',0,L,1.23,1.34,.020,.13,'wet-stone-course',.015)
  else:
   h=next(h for h in holes if h[4]=='door')
   for l,r in [(0,h[0]),(h[1],L)]:bx('glazed transition sill beside door',l,r,1.23,1.34,.02,.13,'wet-stone-course',.015)
  for l,r,yl,yh,k in holes:
   if k=='window':
    bx('closed golden-amber textured window pane',l+.055,r-.055,yl+.06,yh-.065,-.18,-.12,'warm-glazed-lens')
    for u in [l+.033,r-.033]:bx('recessed outer window frame',u-.035,u+.035,yl+.02,yh-.015,-.1,.06,'dark-oil-rubbed-steel',.008)
    for yy in [yl+.03,yh-.03]:bx('upper/lower iron frame',l+.06,r-.06,yy-.034,yy+.034,-.1,.065,'dark-oil-rubbed-steel',.006)
    for u in np.linspace(l+.15,r-.15,7):bx('vertical protective iron window bar',u-.016,u+.016,yl+.075,yh-.07,.077,.115,'dark-oil-rubbed-steel')
    bx('horizontal protective rail',l+.065,r-.065,(yl+yh)/2-.023,(yl+yh)/2+.023,.105,.148,'dark-oil-rubbed-steel',.005)
    bx('thick window sill',l-.105,r+.105,yl-.13,yl-.01,.018,.23,'wet-stone-course',.015)
   else:
    bx('closed weathered service door panel',l+.035,r-.035,yl+.018,yh-.035,-.145,-.055,'old-forest-enamel',.01)
    mid=(l+r)/2
    for u in [l+.04,r-.04]:bx('door case upright',u-.045,u+.045,yl+.015,yh-.01,.018,.13,'dark-oil-rubbed-steel',.008)
    bx('door top header',l+.07,r-.07,yh-.07,yh+.018,.03,.13,'dark-oil-rubbed-steel',.008)
    for yy in [.56,1.65,2.15]:
     bx('door steel reinforcement',l+.13,r-.13,yy-.028,yy+.028,-.051,.02,'dark-oil-rubbed-steel',.005)
    bx('service handle',r-.29,r-.14,1.03,1.09,.06,.145,'warm-brass',.013)
 # front faces +z x increases from left
 side((x0,z1),W,0,[(.99,2.46,1.60,3.10,'window'),(3.20,4.83,0,2.58,'door'),(7.79,9.23,1.60,3.10,'window'),(10.60,12.04,1.60,3.10,'window')])
 # right side orient facing +x: local +x towards -z
 side((x1,z1-.326),D-.652,-math.pi/2,[(1.164,2.604,1.6,3.1,'window')])
 side((x0,z0+.326),D-.652,math.pi/2,[(3.224,4.664,1.6,3.1,'window')])
 side((x1,z0),W,math.pi,[])
 # Corner dressings cover actual non-overlapping structural wall joints. Horizontal cap is separate.
 for x in (x0,x1):
  for z in (z0,z1):
   box(m,'mineral corner return plinth',x-.075,x+.075,-.01,1.218,z-.075,z+.075,'salty-jade-tile',.008)
   box(m,'plaster corner return',x-.06,x+.06,1.343,H-.245,z-.06,z+.06,'cream-washed-plaster',.008)
   box(m,'stone corner return capital',x-.09,x+.09,H-.244,H+.115,z-.09,z+.09,'wet-stone-course',.008)
 # solid roof and raised weather rim; no machinery silhouette.
 box(m,'heavy sealed foundation slab',x0+.025,x1-.025,-.20,.02,z0+.025,z1-.025,'old-concrete',.04)
 box(m,'drained flat roof slab',x0-.24,x1+.24,H+.109,H+.30,z0-.24,z1+.24,'weathered-zinc',.045)
 for i in range(1,5):
  xx=x0+i*W/5;box(m,'roof standing seam',xx-.016,xx+.016,H+.301,H+.345,z0+.13,z1-.13,'dark-zinc',.005)
 # Fixed characteristic red hand wheel and closed pipe assembly mounted outside the wall.
 cx=x0+6.18;cy=1.25;z=z1+.51
 rod(m,'foundation pipe',(cx,.02,z1+.32),(cx,1.25,z1+.32),.15,'dark-oil-rubbed-steel',16)
 rod(m,'stationary handwheel spindle',(cx,cy,z1+.19),(cx,cy,z+.075),.093,'dark-oil-rubbed-steel',14)
 for j in range(28):
  a=j*2*math.pi/28;b=(j+1)*2*math.pi/28
  p=(cx+.62*math.cos(a),cy+.62*math.sin(a),z);q=(cx+.62*math.cos(b),cy+.62*math.sin(b),z)
  rod(m,'closed stationary red handwheel rim',p,q,.038,'red-wheel-enamel',7)
 for j in range(6):
  a=j*math.pi/3;rod(m,'six fixed red wheel spokes',(cx,cy,z),(cx+.585*math.cos(a),cy+.585*math.sin(a),z),.026,'red-wheel-enamel',8)
 rod(m,'wheel hub cap',(cx,cy,z-.025),(cx,cy,z+.044),.113,'warm-brass',14)
 # High service bracket, pipes and lamp housings only, no live light/utility behavior.
 for xx in [x0+2.93,x0+10.01]:
  rod(m,'wall lamp bent stem',(xx,3.6,z1+.03),(xx,3.53,z1+.46),.035,'dark-oil-rubbed-steel',8)
  rod(m,'honey glass lens',(xx,3.25,z1+.44),(xx,3.51,z1+.44),.11,'warm-glazed-lens',10)
  rod(m,'dark cap',(xx,3.51,z1+.44),(xx,3.59,z1+.44),.16,'dark-oil-rubbed-steel',12)
 for xx in [x1-.48,x1-.15]:
  rod(m,'utility pipe',(xx,.12,z1+.12),(xx,4.42,z1+.12),.065,'blue-green-patina',10)
  for yy in [.7,1.95,3.25,4.2]:
   rod(m,'pipe coupling band',(xx,yy-.045,z1+.12),(xx,yy+.045,z1+.12),.083,'dark-oil-rubbed-steel',12)
 return m

def nave_bulkhead():
 m=Model('monumental-three-part-river-nave-timber-bulkhead-with-double-leaf-clear-opening-and-pier-bays')
 # Full partition with independent structural breaks. Local architecture excludes the moving doors entirely.
 W=48.0;H=21.2;door=1.86;Z=0.0;rng=np.random.default_rng(283)
 # Existing heavy piers remain separate; wide full-height slots physically unfilled.
 ranges=[(-W/2,-6.6),(-2.8,2.8),(6.6,W/2)]
 for a,b in ranges:
  for i in range(math.ceil((b-a)/.62)):
   x=a+i*(b-a)/math.ceil((b-a)/.62);x2=a+(i+1)*(b-a)/math.ceil((b-a)/.62)
   # wall contains true open clear central double-door opening; clip the plank at door edge
   cuts=sorted({x,x2,*[t for t in [-door,door] if x<t<x2]})
   for u,v in zip(cuts,cuts[1:]):
    doorpanel=-door<(u+v)/2<door;low=3.60 if doorpanel else -.4
    top=H+rng.uniform(-.12,.13);d=.18+rng.uniform(0,.072);z=rng.uniform(-.027,.027)
    mat=['timber-old-oak','timber-amber-seam','timber-burnt-umber'][(i+int(rng.integers(0,3)))%3]
    box(m,'independent heavy vertical timber plank',u+.006,v-.006,low+.005,top,z-d/2,z+d/2,mat,.008)
    if not doorpanel:
     # individually tinted darker wet foot overlay with noncoplanar visible face; actual structural board remains closed.
     hh=.68+rng.uniform(.08,.58);box(m,'wet lower timber protective facing',u+.018,v-.018,low+.025,low+hh,z+d/2+.003,z+d/2+.023,'timber-black-foot',.005)
  # Concealed tongue/backing across the narrow plank seams, behind the board
  # face, preserving the intentional visual join without leaving accidental full-height holes.
  edges=[a+j*(b-a)/math.ceil((b-a)/.62) for j in range(1,math.ceil((b-a)/.62))]
  edges.extend([t for t in [-door,door] if a<t<b])
  for xx in sorted(set(edges)):
   low=3.60 if -door-.02<=xx<=door+.02 else -.4
   box(m,'rear tongue splice sealing plank seam',xx-.027,xx+.027,low+.008,H-.18,-.185,-.065,'timber-burnt-umber',.003)
  for y in [3.64,8.94,14.92,19.88]:
   for e in [-1,1]:
    zz=e*.19;box(m,'deep transverse timber tie course',a+.026,b-.026,y-.14,y+.14,zz-.06,zz+.06,'timber-burnt-umber',.024)
   for x in np.arange(a+.35,b-.15,1.65):
    for e in [-1,1]:
     zz=e*.265;rod(m,'iron tie-bolt head',(x,y,zz-e*.008),(x,y,zz+e*.055),.085,'black-iron',8)
 # The clear double opening has true lintel and grounded uprights, not an opaque doorway simulation.
 for e in [-1,1]:
  x=e*(door+.10)
  box(m,'massive door-passage jamb',x-.10,x+.10,-.35,3.61,-.26,.26,'timber-burnt-umber',.025)
  box(m,'iron jamb shoe',x-.135,x+.135,-.388,.34,-.285,.285,'dark-oil-rubbed-steel',.022)
 box(m,'actual passage lintel',-door-.18,door+.18,3.61,3.93,-.29,.29,'timber-burnt-umber',.022)
 for x in [-door-.10,door+.10]:
  for y in [.64,2.85,3.77]:
   rod(m,'recessed bolt cap',(x,y,.265),(x,y,.31),.07,'oily-brass-nut',10)
 return m

def maintenance_runway():
 m=Model('long-over-wheel-fixed-riveted-grating-service-runway-with-undercross-ties-and-open-end-approaches')
 L=28.6;W=3.15;z0=-L/2;z1=L/2
 # Supported grating, y 0 is top, no faux solid opaque walking slab.
 # Along-span rails and two deep underside beams; each cross tie physically contacts the guard frame.
 for e in [-1,1]:
  x=e*(W/2-.11)
  box(m,'primary weathered girder web',x-.065,x+.065,-.47,-.08,z0,z1,'worn-iron-riveted',.009)
  box(m,'primary girder lower flange',x-.16,x+.16,-.51,-.47,z0+.01,z1-.01,'worn-iron-riveted',.006)
  box(m,'top grating support flange',x-.18,x+.18,-.08,-.025,z0+.006,z1-.006,'dark-oil-rubbed-steel',.005)
  box(m,'old raised edge safety strip',x-.17,x+.17,-.021,.038,z0+.015,z1-.015,'warning-ochre',.004)
 for i in range(1,14):
  x=-W/2+i*W/14
  box(m,'longitudinal grating strip',x-.028,x+.028,-.065,.0,z0+.035,z1-.035,'grating-oxide',0)
 for z in np.linspace(z0+.11,z1-.11,134):
  box(m,'transverse non-solid grating member',-W/2+.20,W/2-.20,-.058,-.013,z-.021,z+.021,'grating-oxide')
 for zi in np.linspace(z0+.42,z1-.42,12):
  box(m,'deep transverse tie web',-W/2+.11,W/2-.11,-.44,-.082,zi-.070,zi+.070,'worn-iron-riveted',.012)
  box(m,'lower tie flange',-W/2+.13,W/2-.13,-.474,-.44,zi-.16,zi+.16,'worn-iron-riveted',.009)
  for e in [-1,1]:
   x=e*(W/2-.15);box(m,'bearing attachment gusset',x-.10,x+.10,-.43,-.11,zi-.105,zi+.105,'black-iron',.012)
   for y in [-.32,-.18]:
    rod(m,'riveted bolt', (x-e*.12,y,zi+.09),(x+e*.035,y,zi+.09),.038,'oily-brass-nut',8)
 # open end approach; no end transverse rail traversing the player path.
 for e in [-1,1]:
  x=e*(W/2-.085)
  for y,r in [(.55,.032),(1.04,.040)]:rod(m,'side guard longitudinal rail',(x,y,z0+.10),(x,y,z1-.10),r,'deep-steel',10)
  for z in np.linspace(z0+.14,z1-.14,21):
   rod(m,'side guard vertical posts',(x,-.04,z),(x,1.04,z),.035,'deep-steel',8)
   box(m,'guard post shoe plate',x-.075,x+.075,-.015,.023,z-.08,z+.08,'black-iron',.007)
 # Fixed service control mount plinths outside the clear center; moving hand wheels excluded.
 for z in [z0+1.4,z1-2.6]:
  x=-W/2+.26
  box(m,'fixed small equipment foundation near edge',x-.17,x+.17,.033,.25,z-.24,z+.24,'worn-iron-riveted',.024)
  box(m,'equipment pedestal lower foot',x-.14,x+.14,.25,.85,z-.16,z+.16,'deep-steel',.015)
  box(m,'equipment pedestal flange excluded rotating control',x-.20,x+.20,.85,.91,z-.24,z+.24,'worn-iron-riveted',.015)
 return m

if __name__=='__main__':
 rows=[export(fn()) for fn in (facade_dark,valvehouse,nave_bulkhead,maintenance_runway)]
 (OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2)+'\n')
 print([(r['file'],r['triangles'],r['bytes']) for r in rows])
