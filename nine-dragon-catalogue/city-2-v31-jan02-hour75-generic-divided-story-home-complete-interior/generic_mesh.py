"""Procedural local metre-scale architecture meshes with physically separate opaque apertures."""
import math,struct,json,hashlib,io,pathlib,collections
import numpy as np
from PIL import Image
OUT=pathlib.Path(__file__).parent/'models'; OUT.mkdir(exist_ok=True)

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



def material_maps(kind):
    rng=np.random.default_rng({'mineral':37,'ceramic':53,'metal':71,'wood':97,'glass':113,'brick':139,'canvas':181,'stone-course':233,'concrete-formwork':257,'patinated-panel':271,'runoff-cast':311,'oxidized-plate':347,'masonry-panel-v2':401,'soft-rubber-v2':433,'coach-paint-v2':449,'long-timber-v2':457,'painted-timber-v2':487,'reed-mat':521,'weathered-salvage':541,'oxidized-cast-wheel':557,'fish-skin':577,'scrap-packed-mosaic':601,'celadon-lime-old':619,'old-woven-cloth':627}[kind]); n=128
    y,x=np.mgrid[:n,:n]; u=x/n*2*np.pi; v=y/n*2*np.pi
    bands=np.zeros((n,n)); micro=np.zeros_like(bands); directional=np.zeros_like(bands)
    for k in range(14):
        bands+=np.sin(u*rng.integers(1,10)+v*rng.integers(-9,10)+rng.uniform(0,2*np.pi))/(k+2)
        micro+=np.sin(u*rng.integers(16,71)+v*rng.integers(-61,61)+rng.uniform(0,2*np.pi))/(k+2)
        directional+=np.sin(u*rng.integers(4,40)+v*rng.integers(-2,3)+rng.uniform(0,2*np.pi))/(k+2)
    nse=rng.normal(0,1,bands.shape); height=np.zeros_like(bands);rough=np.ones_like(bands);metal=np.ones_like(bands);B=None
    if kind=='masonry-panel-v2':

        macro=np.zeros((n,n));drips=np.zeros_like(macro)
        for k in range(16):
            macro+=np.sin(u*rng.integers(1,5)+v*rng.integers(-3,4)+rng.uniform(0,2*np.pi))/(k+2)
            drips+=np.sin(u*rng.integers(8,26)+rng.uniform(0,2*np.pi)+.12*np.sin(v*rng.integers(1,3)))/(k+4)
        damp=np.clip(.7*drips+.16*np.sin(v*2)+.18*macro-.06,0,.9)
        stone=np.clip(.89+.07*macro-.26*damp+.035*micro+.008*nse,.50,1.)
        B=np.stack([stone*(1+.03*damp),stone*(.985-.04*damp),stone*(.952-.08*damp)],-1)
        height=.06*micro-.05*damp+.009*nse;rough=np.clip(.86+.10*damp+.025*macro,.73,.98)
    elif kind=='soft-rubber-v2':

        a=np.clip(.91+.025*bands+.018*micro+.008*nse,.80,.98)
        B=np.stack([a,a*.989,a*.978],-1);height=.018*micro+.006*nse
        rough=np.clip(.92+.028*bands,.84,.99);metal=np.full_like(a,.05)
    elif kind=='coach-paint-v2':

        oxid=np.clip((.48*bands+.20*directional+.15*micro-.25)*2,0,1)
        a=np.clip(.94+.035*bands-.17*oxid+.008*nse,.60,.99)
        B=np.stack([a*(1-.035*oxid),a*(1-.14*oxid),a*(1-.20*oxid)],-1)
        height=.025*micro+.045*oxid+.006*nse;rough=np.clip(.63+.24*oxid+.015*micro,.52,.91);metal=np.clip(.88-.48*oxid,.4,.94)
    elif kind=='reed-mat':
        strand=.50*np.sin(v*46+.22*np.sin(u*4))+.19*np.sin(v*57)+.10*np.sin(u*12)*np.sin(v*46)
        warp=.18*np.sin(u*32)+.10*np.sin(u*53)
        worn=np.clip((.5*bands+.14*directional-.18)*1.25,0,.6)
        base=np.clip(.86+.12*strand+.07*warp+.065*bands-.19*worn+.009*nse,.42,1.)
        B=np.stack([base,base*(.955-.04*worn),base*(.84-.08*worn)],-1)
        height=.065*strand+.042*warp-.05*worn+.015*micro
        rough=np.clip(.82+.11*worn+.04*strand,.68,.98)
    elif kind in ('weathered-salvage','oxidized-cast-wheel','scrap-packed-mosaic'):
        # Isotropic wrapped stochastic fields, no diagonal sinusoidal rust pattern.
        def noisefield(sig):
            fy=np.fft.fftfreq(n)[:,None];fx=np.fft.fftfreq(n)[None,:]
            q=np.real(np.fft.ifft2(np.fft.fft2(rng.normal(0,1,(n,n)))*np.exp(-2*np.pi*np.pi*sig*sig*(fx*fx+fy*fy))))
            return (q-q.mean())/max(1e-8,q.std())
        macro=noisefield(7.5);mid=noisefield(2.3);small=noisefield(.72);fine=noisefield(.25)
        if kind=='scrap-packed-mosaic':
            # Angular compressed metal fragments with irregular cellular seams and deterministic tileable corrosion.
            pts=rng.uniform(0,n,(105,2));best=np.full((n,n),1e9);second=best.copy();idx=np.zeros((n,n),int)
            for k,(a,b) in enumerate(pts):
                dx=np.minimum(abs(x-a),n-abs(x-a));dy=np.minimum(abs(y-b),n-abs(y-b));d=dx*dx+dy*dy
                better=d<best;second=np.where(better,best,np.minimum(second,d));idx=np.where(better,k,idx);best=np.minimum(best,d)
            edge=np.clip((np.sqrt(second)-np.sqrt(best))*.52,0,1)
            palette=np.array([[.105,.087,.070],[.145,.113,.083],[.105,.125,.13],[.18,.105,.053],[.218,.135,.080],[.098,.101,.088],[.24,.205,.16],[.123,.136,.117]])
            cols=palette[rng.integers(0,len(palette),len(pts))];rust=np.clip(.57+.18*macro+.11*mid,0,1)
            B=cols[idx]*(.66+.35*edge[:,:,None])*(1+.10*macro[:,:,None]+.10*mid[:,:,None]+.048*small[:,:,None])
            B=np.clip(B,.035,.40);height=.23*edge+.056*small+.055*mid;rough=np.clip(.78+.12*rust+.055*small,.60,1.);metal=np.clip(.57-.27*rust+.08*mid,.18,.75)
        else:
            rust=np.clip(.40+.27*macro+.17*mid+.075*small,0,1)
            pit=np.clip(-small-.35,0,1)
            if kind=='oxidized-cast-wheel':
                bare=np.array([.28,.31,.30]);burn=np.array([.24,.093,.032]);stain=np.array([.12,.063,.033])
                B=(1-rust[:,:,None])*bare+rust[:,:,None]*burn;B=B*(1-.22*pit[:,:,None])+.038*stain*macro[:,:,None]
            else:
                bare=np.array([.29,.31,.30]);burn=np.array([.27,.125,.057])
                B=((1-rust[:,:,None])*bare+rust[:,:,None]*burn)*(1-.15*pit[:,:,None]+.06*macro[:,:,None])
            B=np.clip(B,.035,.55);height=.070*mid+.045*small-.07*pit+.012*fine
            rough=np.clip(.63+.28*rust+.045*pit,.57,.98);metal=np.clip(.88-.63*rust,.25,.91)
    elif kind=='fish-skin':
        scale=.45*np.sin(v*37+.28*np.sin(u*41))+.25*np.sin(u*43+.35*np.cos(v*33))
        b=np.clip(.90+.06*bands+.025*scale+.01*nse,.66,.99)
        B=np.stack([b*.94,b,b*1.035],-1);height=.017*scale+.006*micro;rough=np.clip(.45+.06*bands,.36,.56)
    elif kind=='painted-timber-v2':

        grain=.40*np.sin(v*29+.30*np.sin(u*3))+.19*np.sin(v*53+.26*np.sin(u*2))+.18*bands
        peel=np.clip((.48*bands+.11*directional+.12*grain+.07*micro-.27)*1.4,0,.62)
        paint=np.array([.070,.110,.077]);bare=np.array([.18,.12,.065])
        B=((1-peel[:,:,None])*paint+peel[:,:,None]*bare)*(1+.16*grain[:,:,None]+.018*nse[:,:,None])
        B=np.clip(B,.025,.95);height=.065*grain+.08*peel+.009*nse
        rough=np.clip(.67+.24*peel+.03*grain,.61,.98);metal=np.full_like(peel,.08)
    elif kind=='long-timber-v2':

        grain=.48*np.sin(v*31+.32*np.sin(u*2))+.18*np.sin(v*55+.21*np.sin(u))+.15*bands+.09*np.sin(v*13+.34*np.sin(u*3))
        knot=np.clip((np.sin(v*5+.24*np.sin(u*3))*.35+bands*.26-.25)*1.8,0,.8)
        a=np.clip(.91+.14*grain-.17*knot+.008*nse,.43,1.)
        B=np.stack([a,a*(.98-.055*knot),a*(.935-.085*knot)],-1);height=.062*grain-.075*knot+.007*nse
        rough=np.clip(.79+.12*knot+.045*grain,.65,.94)
    elif kind=='celadon-lime-old':
        def periodic(sx,sy):
            a=rng.normal(size=(n,n));fy=np.fft.fftfreq(n)[:,None];fx=np.fft.fftfreq(n)[None,:];q=np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*((fx*sx)**2+(fy*sy)**2))).real;return q/(np.std(q)+1.e-10)
        broad=periodic(6,10);medium=periodic(1.6,3.1);fine=periodic(.65,1.05);drip=periodic(1.1,15);damp=np.clip((.53*broad+.20*medium+.28*drip+.1)*.58,0,1);worn=np.clip((.46*medium+.25*broad+.20*fine-.16)*.44,0,1)
        c=np.array([.118,.183,.151]);warm=np.array([.161,.177,.128]);dark=np.array([.062,.106,.085]);B=(c[None,None,:]*(1-worn[:,:,None])+warm[None,None,:]*worn[:,:,None])*(1-.30*damp[:,:,None])+dark[None,None,:]*.22*damp[:,:,None];B*=np.clip(1+.11*fine+.045*nse,.72,1.28)[:,:,None];height=.048*fine+.031*medium-.039*damp+.03*worn;rough=np.clip(.84+.08*damp+.04*fine,.7,1.)
    elif kind=='old-woven-cloth':
        weave=np.sin(u*48)*np.sin(v*48);a=np.clip(.81+.07*bands+.035*weave+.023*micro,.64,1);B=np.stack([a,a*.98,a*.94],-1);height=.045*weave+.04*micro;rough=np.clip(.88+.05*bands,.76,1.)
    elif kind=='brick':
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

        course=np.abs(np.sin(v*2));form=np.clip((course-.978)*41,0,1);stain=np.maximum(0,directional*.76+bands*.52-.32)
        stone=np.clip(.87+.14*bands-.19*stain-.065*form+.020*nse,.48,1.05)
        B=np.stack([stone,stone*.973,stone*.933],-1);height=.075*micro-.18*form-.08*stain+.025*nse;rough=np.clip(.87+.09*stain+.06*form,.7,1)
    elif kind=='patinated-panel':
        oxide=np.clip((bands*.62+directional*.27+.14*micro-.13)*2.5,0,1);vertical=np.clip((np.abs(np.sin(u*2))-.986)*62,0,1)
        a=np.clip(.90+.14*bands-.20*oxide-.13*vertical+.012*nse,.41,1.02)
        B=np.stack([a*(1-.22*oxide),a*(1-.035*oxide),a*(1-.11*oxide)],-1);height=.06*micro-.08*oxide-.19*vertical;rough=np.clip(.57+.25*oxide+.06*vertical,.47,.91);metal=np.clip(.93-.41*oxide,.45,1)
    elif kind=='runoff-cast':

        veins=.53*np.sin(u*5+.45*np.sin(v*2))+.26*np.sin(u*11+.25*np.sin(v*3))+.21*np.sin(u*17+.17*np.cos(v*2))
        runoff=np.clip(.7*veins+.5*bands+.11*micro-.08,0,.88)
        stain=np.clip(.75*bands+.65*directional-.17,0,.7)
        seam=np.clip((abs(np.sin(v*2))-.988)*72,0,1)
        base=np.clip(.91+.13*bands-.31*runoff-.14*stain-.085*seam+.024*nse,.36,1.07)
        B=np.stack([base*(1+.065*stain),base*(.99-.095*stain),base*(.95-.20*stain)],-1)
        height=.055*micro+.055*runoff-.075*seam+.019*nse
        rough=np.clip(.81+.14*runoff+.09*stain+.055*seam,.69,1.)
    elif kind=='oxidized-plate':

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

        warp=np.sin(u*49+.18*np.sin(v*3));weft=np.sin(v*51+.16*np.sin(u*2));weave=(warp+weft)*.45+.10*warp*weft
        broad=.15*np.sin(u*3)+.075*np.sin(u*6+.6*np.sin(v*.5))
        a=np.clip(.84+.11*bands+.09*broad+.035*weave-.055*np.maximum(0,directional-.22),.50,1.02)
        B=np.stack([a,a*.963,a*.895],axis=-1);height=.045*weave+.035*micro;rough=np.clip(.93+.04*bands,.84,1.)
    elif kind=='glass':
        a=np.clip(.82+.17*np.sin(v+.25*np.sin(u))+.08*np.sin(v*2-.35*np.sin(u*3))+.025*bands,.50,1.04);B=np.stack([a*.975,a,a*1.04],-1);height=.006*bands;rough=np.clip(.72+.19*bands,.48,.98)

    du=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))/2;dv=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))/2
    strength=2.5 if kind in ('brick','mineral','stone-course','concrete-formwork','runoff-cast') else 2.0
    norm=np.stack([-du*strength,-dv*strength,np.ones_like(du)],-1);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    albedo=np.uint8(np.clip(B,0,1)**(1/2.2)*255+.5);normal=np.uint8(np.clip(norm*.5+.5,0,1)*255+.5);orm=np.uint8(np.clip(np.stack([np.ones_like(rough),rough,metal],-1),0,1)*255+.5)



    if kind in ('brick','stone-course','mineral','ceramic','metal','wood','glass','canvas','concrete-formwork','patinated-panel','runoff-cast','oxidized-plate','masonry-panel-v2','soft-rubber-v2','coach-paint-v2','long-timber-v2','painted-timber-v2','reed-mat','weathered-salvage','oxidized-cast-wheel','fish-skin','scrap-packed-mosaic','celadon-lime-old','old-woven-cloth'):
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

 by=collections.defaultdict(lambda:[[],[],[],[]]);allv=[]
 for pidx,(role,v,tri,material,vol) in enumerate(m.parts):
  allv.extend(v);data=by[material]
  smooth=role.startswith(('coach rounded','coach curved','rubber tyre profiled','wheel spun','rounded lamp housing','rolled seamless fender','vertical contoured pump','padded rounded leather bag','smooth boat hull','smooth curved reed canopy','smooth rounded lantern','smooth cast wheel','smooth contoured fish','smooth thick curved tubing','smooth shaped tyre','smooth basket round','smooth molded metal'))
  computed_normals=[unit(np.cross(v[t[1]]-v[t[0]],v[t[2]]-v[t[0]])) for t in tri]
  vfaces=collections.defaultdict(list)
  if smooth:
   for fi,t in enumerate(tri):
    for vi in t:vfaces[vi].append(fi)
  for fi,face in enumerate(tri):
   pts=v[list(face)];normal=computed_normals[fi];axis=int(np.argmax(abs(normal)));axes=[0,2] if axis==1 else [2,1] if axis==0 else [0,1]
   for vi,p in zip(face,pts):

    sn=normal
    if smooth:
     nn=[computed_normals[q] for q in vfaces[vi] if np.dot(computed_normals[q],normal)>.67]
     if nn:sn=unit(np.sum(nn,axis=0))
    data[0].append(p);data[1].append(sn);data[2].append(p[axes]/(2.1 if MAT[material][3] in ('brick','stone-course') else 6.2 if MAT[material][3] in ('runoff-cast','oxidized-plate') else 3.4 if MAT[material][3]=='scrap-packed-mosaic' else 4.8 if MAT[material][3]=='masonry-panel-v2' else 3.4 if MAT[material][3] in ('mineral','concrete-formwork') else 3.5 if MAT[material][3]=='glass' else 2.0 if MAT[material][3]=='patinated-panel' else 2.2 if MAT[material][3]=='celadon-lime-old' else 1.3))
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



