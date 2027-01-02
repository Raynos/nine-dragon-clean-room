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
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181,'stone-course':233,'concrete-formwork':257,'patinated-panel':271,'runoff-cast':311,'oxidized-plate':347,'gallery-stratified-iron':419}[kind]); n=128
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
    elif kind=='gallery-stratified-iron':
        # Wide vertically dragged mineral runoff rather than repeating spot/camouflage islands.
        wetflow=.46*np.sin(u*5+.22*np.sin(v*2))+.22*np.sin(u*13+.08*np.sin(v*4))+.14*np.sin(u*31+.22*np.sin(v))
        gradient=.55*bands+.25*directional+.10*micro
        corrosion=np.clip(.35*gradient+.36*wetflow+.075,0,.48)
        mineral=np.clip(.86+.105*bands-.28*corrosion-.05*np.maximum(0,wetflow)+.013*nse,.55,1.0)
        cool=np.array([.79,.86,.82]);oxid=np.array([.88,.64,.39]);B=mineral[:,:,None]*((1-corrosion[:,:,None])*cool+corrosion[:,:,None]*oxid)
        height=.046*micro+.06*corrosion-.045*wetflow;rough=np.clip(.67+.25*corrosion+.08*gradient,.55,.91);metal=np.clip(.86-.40*corrosion,.55,.93)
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
    if kind in ('brick','stone-course','mineral','ceramic','metal','wood','glass','canvas','concrete-formwork','patinated-panel','runoff-cast','oxidized-plate','gallery-stratified-iron'):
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
    data[0].append(p);data[1].append(normal);data[2].append(p[axes]/(2.1 if MAT[material][3] in ('brick','stone-course') else 14.3 if MAT[material][3]=='gallery-stratified-iron' else 6.2 if MAT[material][3] in ('runoff-cast','oxidized-plate') else 3.4 if MAT[material][3] in ('mineral','concrete-formwork') else 3.5 if MAT[material][3]=='glass' else 2.0 if MAT[material][3]=='patinated-panel' else 1.3))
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
# Nine local architectural levels, alternate recessed/projecting cross galleries.
MAT.update({'gallery-patina-steel':((.13,.28,.25),.75,.44,'gallery-stratified-iron'),
 'gallery-ferric-brown':((.32,.125,.052),.78,.33,'gallery-stratified-iron'),
 'gallery-russet-rainskin':((.36,.17,.078),.74,.38,'gallery-stratified-iron'),
 'gallery-ochre-stone':((.41,.34,.25),.89,0,'runoff-cast'),
 'gallery-oil-blue':((.112,.21,.26),.76,.34,'gallery-stratified-iron'),
 'gallery-weathered-copper':((.38,.32,.15),.70,.51,'oxidized-plate')})
LEVELS=(30.,39.5,49.5,60.,71.,81.75,91.25,100.5,109.5)
FLOOR_TOP=118.8
SPAN=25.3
def steel_gallery():
 m=Model('nine-level-alternating-open-steel-gallery-stack-with-recessed-courts-and-occupied-wing-envelope')
 pat='gallery-patina-steel';iron='deep-steel';ox='gallery-ferric-brown';stone='gallery-ochre-stone'
 # 11 original-role bearing posts; no invented closed podium or skylines.
 footing=[(-13.7,z) for z in (-9.5,-3.6,3.7,10.2)]+[(13.7,z) for z in (-9.5,-3.6,3.7,10.2)]+[(x,-10.1) for x in (-6.8,0.,6.8)]
 for j,(x,z) in enumerate(footing):
  B(m,'eleven independent deep mineral bearing piers',(x,14.8,z),(2.57,29.6,2.57),stone if j%3 else'old-concrete',.16)
  for yy in (1.3,28.3):B(m,'pier dimensional broad mineral collar',(x,yy,z),(2.73,.66,2.73),'mineral-ochre' if j%4 else 'sandstone',.11)
  B(m,'individual deep fixed pier upper steel bearing',(x,29.81,z),(2.77,.40,2.77),ox,.11)
 for i,y in enumerate(LEVELS):
  end=LEVELS[i+1] if i<8 else FLOOR_TOP;hh=end-y;zc=7.5 if i%2==0 else 11.0
  # Floor is four disjoint plates with true central shaft from above; front gallery is a separate 25.3m x3.2m plate.
  B(m,'complete rear inhabited slab plate',(0,y-.21,-9.4),(30.2,.42,5.2),'old-concrete',.055)
  for e in (-1,1):
   B(m,'two side wing floor plates around open central court',(e*13.875,y-.20,2.18),(2.45,.40,17.96),'old-concrete',.055)
   B(m,'independent side front landing after room return',(e*13.875,y-.20,11.8),(2.45,.40,1.16),'old-concrete',.03)
  B(m,'nine original-role alternating long elevated cross bars',(0,y-.28,zc),(SPAN,.56,3.2),pat if i%2==0 else ox,.05)
  # Three fixed underside steel plate webs each span; absolutely no plane over the court.
  for zz in (zc-1.26,zc+1.26):
   B(m,'deep transverse box stiffener beneath each crossing',(0,y-.73,zz),(25.1,.38,.31),iron,.025)
   for j,x in enumerate((-11.8,-6.5,-1.4,5.3,10.8)):
    B(m,'individual outer girder bearing ribs',(x,y-.415,zz),(0.23,.98,.37),ox if j%2 else 'gallery-weathered-copper',.022)
  # Front guardrails alternate the actual bars. Heavier steel uprights at coarse scale: not fine repetitive pinstripe.
  for zz in (zc-1.57,zc+1.57):
   B(m,'crossing fixed upper weathered handrail',(0,y+1.19,zz),(24.9,.14,.16),pat,.02)
   B(m,'crossing fixed lower kick rail',(0,y+.16,zz),(24.9,.20,.14),ox,.02)
   for j,x in enumerate(np.linspace(-12.4,12.4,10)):
    B(m,'crossing nine-span rail vertical balusters',(x,y+.66,zz),(.135,1.20,.15),iron,.014)
  # 4 steel posts per side plus rear four visible exterior supports. Deliberately varying dark coating by level.
  for e in (-1,1):
   for j,z in enumerate((-9.75,-4.4,2.7,9.7)):
    x=e*14.64; mat=(pat,ox,'gallery-oil-blue')[(i+j+int(e>0))%3]
    B(m,'continuous high steel side gallery posts',(x,(end+y)/2,z),(.54,hh-.10,.61),mat,.045)
    B(m,'distinct steel pier knee gusset block',(x,y+.455,z),(.77,.78,.81),iron,.05)
   # One visible diagonal bracing outside the occupied side wall at open front end, not in route.
   z0=2.65;z1=9.7;x=e*15.09
   m.beam('alternating external diagonal steel knee braces',(x,y+.65,z0 if i%2==0 else z1),(x,end-.50,z1 if i%2==0 else z0),.28,.31,pat if i%2 else ox)
  for j,x in enumerate((-11.7,-5.1,5.4,11.4)):
   B(m,'rear full steel vertical column line',(x,(end+y)/2,-12.16),(.61,hh-.08,.61),iron if j%2 else pat,.045)
  # Continuous rear opaque occupied wing, actual window openings, nonuniform widths and open interior recess.
  # Two non-overlapping rear window bands with different large painted material fields.
  y0=y+.12;y1=end-.22;z=-11.79;cols=('gallery-russet-rainskin','gallery-oil-blue','gallery-patina-steel','gallery-ochre-stone')
  for e,x in [(-1,-7.05),(1,7.05)]:
   skin=cols[(i//2+int(e>0)*2)%len(cols)]
   wide=14.08; left=x-wide/2; right=x+wide/2
   split=y0+(y1-y0)*.55
   # Physical open structure around two coarse floor bands with a broad continuous sill.
   for j,(lo,hi) in enumerate(((y0,split-.06),(split+.05,y1))):
    wlo=lo+.80;whi=hi-.78
    if whi-wlo<.60:continue
    # uneven paired aperture intervals; source-neutral occupied forms.
    centers=(left+2.02,left+6.2,left+10.7) if (i+j+int(e>0))%2==0 else (left+2.75,left+7.28,left+11.54)
    halfs=(.73,1.13,.85) if j==0 else (1.04,.70,.86)
    B(m,'occupied rear full opaque lower wall strip',(x,(lo+wlo)/2,z),(wide,wlo-lo,.55),skin,.028)
    B(m,'occupied rear full opaque upper wall strip',(x,(whi+hi)/2,z),(wide,hi-whi,.55),skin,.028)
    cursor=left
    for k,(xx,hx) in enumerate(zip(centers,halfs)):
     a=xx-hx;b=xx+hx
     B(m,'opaque rear wall physically left between recessed apertures',((cursor+a)/2,(wlo+whi)/2,z),(a-cursor,whi-wlo,.55),skin,.012)
     m.pane((a,-11.69),(b,-11.69),(wlo+whi)/2,whi-wlo-.035,('cool-reflected-glazing','warm-glazed-lens','charcoal-glazing')[(i*5+j+k)%3],frame='dark-bronze',mullions=0)
     B(m,'actual projecting rear aperture sill',(xx,wlo-.07,-12.13),(b-a+.15,.15,.35),'gallery-weathered-copper',.025)
     cursor=b
    B(m,'opaque rear wall right shoulder',((cursor+right)/2,(wlo+whi)/2,z),(right-cursor,whi-wlo,.55),skin,.012)
   B(m,'deep opaque occupied rear belt course',(x,split,-11.78),(wide,.115,.62),ox,.015)
  # Side wing occupied outside skin per level: lower masonry half/upper corrugated copper; isolated large window openings.
  # Long side panels at two distinct rear portions, front ends intentionally open to reveal alternating gallery.
  for e in (-1,1):
   x=e*14.47;a=math.pi/2 if e==-1 else -math.pi/2
   for k,(z0,z1) in enumerate(((-9.0,-4.85),(-4.68,2.45))):
    zz=(z0+z1)/2;wide=z1-z0;skin=cols[(i+k+int(e>0))%4]
    yy=(y+end)/2; # broad occupied shell with two vertical openings and realistic coarse solid shoulder
    h=(end-y)-.20
    # Each side room has a through-cut glazing hole; separate solid enclosing roof/floor, no fake decal.
    holes=[(-wide*.28,y+2.40,wide*.25,min(end-.8,y+6.45),'window')]
    splitwall(m,x,zz,a,wide,y+.11,end-.16,0,holes,skin,depth=.48,glass='smoked-blue-glazing',frontTrim=False)
    # interior return wall at open side, stopping before front corridor.
    B(m,'side occupied room transverse internal return',(e*13.80,(y+end)/2,z1-.09),(1.65,h,.21),'gallery-patina-steel',.016)
  # Top half of the forward support near each side has a small occupied service bay, no cross court blocking.
  if i in (2,5,7):
   for e in (-1,1):B(m,'occasional opaque upper gallery service cheek',(e*13.83,y+5.1,5.2),(1.91,3.2,2.60),'gallery-russet-rainskin',.045)
 # Simple local roof plates on only occupied wings and permanent shaft rim, no invented skyline extras.
 B(m,'continuous broad rear weathered wing roof',(0,FLOOR_TOP-.14,-9.4),(30.4,.65,5.3),'gallery-patina-steel',.07)
 for e in (-1,1):
  B(m,'separate narrow side wing top roof',(e*13.88,FLOOR_TOP-.15,-.5),(2.55,.64,12.5),'gallery-oil-blue',.05)
  B(m,'visible front support head at occupied wing ends',(e*14.63,FLOOR_TOP-.52,9.7),(.82,.8,.84),ox,.05)
 return m
if __name__=='__main__':
 rows=[export(steel_gallery())];(OUT.parent/'authoring-receipt.json').write_text(json.dumps(rows,indent=2));print([(r['file'],r['triangles'],r['bytes'])for r in rows])
