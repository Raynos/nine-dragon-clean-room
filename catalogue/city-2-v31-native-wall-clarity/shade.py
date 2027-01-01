"""Matched native source triangle CPU projection with actual baked Day.light, Day.suns,
Day.streets textures and fixed-hour haze arithmetic. The wall material, sky and lighting
are analytic proxies. No GPU shader execution, game integration, live gameplay,
district dressing/occlusion, offshore backdrop, dynamic shadows, clouds or post AA.
Original raster geometry, source palette, nominal window openings and grouped lamp
seed structure. Exposure fixed per stock frame across comparison arms."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,gzip,sys,math
P=Path(__file__).parent; W=Path(sys.argv[1]); info=json.loads((W/'lens-manifest-single.json').read_text())
d=json.loads((W/'light.json').read_text())
palette=np.array([[min(.85,(((v>>shift)&255)/255)**2*1.2) for shift in (16,8,0)] for v in d['palette']])
def mix(a,b,t):return np.asarray(a)+(np.asarray(b)-np.asarray(a))*t
def m3(a,b,t):return mix(a,b,np.asarray(t)[...,None])
def fract(x):return x-np.floor(x)
def smooth(a,b,x):
 with np.errstate(divide='ignore',invalid='ignore'):t=np.clip((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
def st(a,x):return np.asarray(x>=a,dtype=np.float32)
def pcg(seed):
 a=np.asarray(seed,np.int64).astype(np.uint32)
 with np.errstate(over='ignore'):
  state=a*np.uint32(747796405)+np.uint32(2891336453)
  word=((state>>((state>>np.uint32(28))+np.uint32(4)))^state)*np.uint32(277803737)
  return (((word>>np.uint32(22))^word).astype(np.float64)/2**32).astype(np.float32)
def ls(p,k):return np.asarray(p)[np.minimum(len(p)-1,np.maximum(0,np.floor(k*len(p)).astype(int)))]
def box(x,a,b,w):return smooth(a-w,a+w,x)*(1-smooth(b-w,b+w,x))
def maxall(*x):return np.maximum.reduce(np.broadcast_arrays(*x))
def line(q,width,w):
 return mix(1-smooth(width/2,w+width/2,np.abs(fract(q)-.5)),width,smooth(.25,.8,w))
GROUNDS=[[.66,.6,.49],[.3,.115,.07],[.13,.3,.3],[.25,.255,.275]]
WASH=[[1.02,.72,.36],[.5,.82,.66],[1,.6,.54],[.52,.72,.96],[1.02,.94,.74],[.86,.42,.32],[.36,.68,.7],[.84,.84,.82]]
GAY=[[.62,.1,.07],[.08,.36,.3],[.1,.22,.5],[.72,.5,.12],[.72,.7,.64]]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',25);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17);big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',32)
def preview(rec):
 h,w=rec['H'],rec['W']; data=np.fromfile(W/(rec['id0']+'.bin'),dtype=np.float32).reshape(h,w,13)
 p=data[:,:,:3];n=data[:,:,3:6];kind=data[:,:,6].round().astype(int);tint=data[:,:,7].round().astype(int);coord=data[:,:,8];own=data[:,:,9].round().astype(int)
 owner=data[:,:,11].round().astype(int)
 original_rows=json.load(gzip.open(W/(rec['id0']+'-owners.json.gz')));
 valid=kind>=0;indoor=(kind>=48)&(kind<=63);kind=np.where(indoor,kind-32,kind);eye=np.array(rec['eye']);distance=np.linalg.norm(p-eye,axis=2);md=distance/(h*.5/math.tan(rec['source']['fov']*math.pi/360));look=(p-eye)/np.maximum(distance[...,None],1e-5);face_angle=np.clip(np.abs((look*n).sum(axis=2)),.15,1);md=md/face_angle
 base=palette[np.clip(tint,0,len(palette)-1)].astype(np.float32)
 for i,c in enumerate([[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]]):base[kind==i]=c
 # Stock coarse palette and material tone; no false synthetic buildings.
 stock=base.copy(); flat=np.abs(n[:,:,1])>.6
 stock[flat]*=.84
 wallmask=valid&(~flat)&(kind>=64)
 yy,xx=np.where(wallmask);x,y,z=p[wallmask].T;nx,ny,nz=n[wallmask].T
 pitch=2.9;no=np.floor(coord[wallmask]);across=fract(coord[wallmask]);ow=own[wallmask];as_=kind[wallmask];base=base[wallmask]
 tall=np.where(as_>=80,3.2,3.);floors=np.where(as_>=80,y/3.2,y/3-(as_-64)/12);storey=np.floor(floors);high=fract(floors)*tall
 # Screen derivatives approximated from pixel projected surface footprint. At silhouette
 # discontinuities deliberately conservative; not production TSL derivative evidence.
 side=np.maximum(md[wallmask]/pitch,.004);soft=np.maximum(md[wallmask],.02);near=smooth(18,4,distance[wallmask]);far=smooth(.07,.17,side);here=1-far
 along=np.where(abs(nx)>abs(nz),z,x)
 up=smooth(70,300,y);shift=np.floor(ow*1.7);hh=pcg(np.floor((no+shift)/4)*13+np.floor((storey+ow*3)/7)*71+ow*29+1700)
 h1=lambda v:fract(hh*np.float32(v));cc=pcg(no*3+storey*127+ow*31+500);c=lambda v:fract(cc*np.float32(v))
 K=np.where(c(53)>=.8,c(131),h1(37));barred=st(K,.24);wide=st(.24,K)*st(K,.5);balcony=st(.5,K)*st(K,.78);shut=st(.78,K);some=st(.1,c(17))
 x0=barred*.3+wide*.14+balcony*.16+shut*.32+h1(91)*.06;x1=barred*.68+wide*.84+balcony*.82+shut*.66;y0=barred*1.3+wide*.92+balcony*.12+shut*.8;y1=2.36+h1(57)*.2
 hole=box(across,x0,x1,side)*box(high,y0,y1,soft)*some;rim=box(across,x0-.028,x1+.028,side)*box(high,y0-.09,y1+.07,soft)*some*(1-hole);k=(across-x0)/np.maximum(.01,x1-x0)
 plotx=(x-nx*.7)/26;plotz=(z-nz*.7)/26;uneven=lambda v:v+np.cos(v*2.3)*.16
 lotx=np.floor(uneven(plotx));lotz=np.floor(uneven(plotz));B=pcg((lotx+400)*131+lotz+400+5200);b=lambda v:fract(B*np.float32(v))
 ground=fract((lotx+lotz*2+801)/4)+.01;front=(fract(uneven(along/26))-.5)*26;blur=np.maximum(.02,md[wallmask])*.5;gap=smooth(12.2-blur,12.2+blur,np.abs(front))*far
 grey=base@np.array([.3,.55,.15]);wash=ls(WASH,h1(7));block=ls(GROUNDS,ground)*(b(31)*.7+.65)[:,None]*(np.minimum(grey,.5)*.9+.72)[:,None]
 painted=m3(base*(h1(19)*.35+.62)[:,None],np.maximum(grey,.16)[:,None]*wash*(h1(23)*.5+.95)[:,None],up*.6+.32)
 # Noise texture omitted; broad proxy derives a stable stain and patch field with deterministic world hash. 
 stain=smooth(.4,.68,pcg(np.floor(x/12)*11+np.floor(y/8)*29+np.floor(z/12)*71+41000))
 patch=smooth(.5,.6,pcg(np.floor(x/9)*17+np.floor(y/7)*37+np.floor(z/9)*83+43000))
 chalk=(painted@np.array([.3,.55,.15]))*.74+.047;plaster=m3([1.12,1,.84],[.92,1,1.025],b(19))*chalk[:,None]
 edge=np.maximum(x0-across,across-x1)*2.9;border=maxall(edge,y0-high,high-y1)
 repair=st(.62,c(291))*some*smooth(soft+.31,-.08,border+(patch-.5)*.23)
 repairMax=st(.62,c(291))*some*smooth(soft+.31,-.08,border-.115)
 age=h1(71)*.19+.42+stain*.21;bleached=age*(1-repair*.68)
 paint=m3(m3(painted,plaster,bleached)*(repair*.22+.99)[:,None],block,far*.84)
 # Below-sill drip and joint dirt match current formulas except synthetic noise and derivative footprint.
 distFoot=y0-high;vis=here*some*(1-balcony)*smooth(-.23,.025,distFoot)
 fromfoot=np.maximum(distFoot,0);jitter=(stain-.5)*.052+(fract(cc*91)-.5)*.12;width=fract(cc*59)*.064+.035;reach=width+side*2.9
 band=np.abs(edge+jitter-.048);falls=smooth(fract(cc*119)*1.64+.45,.03,fromfoot)
 sillrun=smooth(reach,0,band)*width/reach*falls*(stain*.79+.39)
 cover=smooth(side*2.9+.17,-.02,edge);sillshadow=smooth(soft+.37,.01,fromfoot)*cover;down=smooth(-soft,soft,distFoot)
 loss=np.array([.37,.57,.64])*sillrun[:,None]+np.array([.46,.44,.4])*sillshadow[:,None]
 wet=1-np.minimum(.79,loss*(vis*down*(vis>.015))[:,None])
 joint=np.abs(fract((no+shift+across)*.5+.5)-.5)*5.8
 leak=smooth(side*2.9+.32,.01,joint+(stain-.5)*.15)*(stain*.28+.22)*here
 lip=smooth(.39,.035,tall-high)*here*.24
 row=high/.15;bricks=np.maximum(line(row,.16,soft/.15),line(along/.42+(np.floor(row)%2)*.5,.07,soft/.42));brick=m3([.2,.105,.075],[.24,.22,.19],bricks*(near*.6+.2))
 wall=m3(paint,brick,patch*(1-far*.8)*(1-repair*.65)*mix(.45,.8,h1(73)))
 course=np.maximum(box(high,-.1,.14,soft),box(high,tall-.05,tall+1,soft))
 inhouse=fract((no+shift+across)/4)*4;pipe=box(inhouse,-1,.035,side);pipe2=box(inhouse,2.02,2.05,side)*st(.5,h1(41));pipes=np.maximum(pipe,pipe2)*.75
 wept=box(across,x0+.04,x1-.04,side+.03)*smooth(0,1.1,high)*st(high,y0-.08)*some
 q0=wall*wet*(1-leak-lip)[:,None];q=q0*(1-wept[:,None]*.34)*(1-course[:,None]*(far*.24+.26)[:,None]);q=m3(q,[.1,.09,.085],pipes);q=m3(q,m3([.3,.29,.27],paint*1.25,h1(29)),rim)
 pane=m3([.022,.028,.036],[.1,.125,.15],smooth(y0,y1,high)*c(97))
 bar=np.maximum(np.maximum(box(k,.32,.35,side),box(k,.65,.68,side))*wide,np.maximum(box(k,.485,.515,side),box(high,1.86,1.92,soft))*np.maximum(shut,balcony))
 grid=np.maximum(line(k*7,.2,side*7),line(high/.5,.1,soft/.5))*barred;blind=st(.64,c(211))*st(mix(y0,y1,c(311)*.7+.1),high);cloth=ls(GAY,c(401))*.55+.12
 reveal=np.maximum(box(high,y1-.16,y1+.1,soft),box(k,-.1,.06,side))
 # Current throughGlass 21cm reveal in an analytic proxy, using local tangent.
 # Positive local Z for X faces, positive local X for Z faces (rotation estimated from world normal).
 vlook=look[wallmask];facing=np.clip(np.abs((vlook*n[wallmask]).sum(axis=1)),0,1)
 tangent=np.stack([nz,np.zeros_like(nx),-nx],axis=1)
 localU=np.where((np.abs(nx)>np.abs(nz))[:,None],tangent*-np.sign(nx)[:,None],tangent*np.sign(nz)[:,None])
 u=(vlook*localU).sum(axis=1);sx=u/np.maximum(facing,.09);sy=vlook[:,1]/np.maximum(facing,.09)
 originX=(across-(x0+x1)*.5)*2.9;originY=high;paneX=originX+sx*.21;paneY=originY+sy*.21
 bleed=np.maximum(side*2.9,soft);read=smooth(.34,.085,bleed)
 paneEdge=maxall(np.abs(paneX)-(x1-x0)*1.45,y0-paneY,paneY-y1)
 glass=mix(1,smooth(bleed,-bleed,paneEdge),read)
 sky=smooth(-.14,.33,vlook[:,1]);glare=sky*.061+.015+(1-facing)**4*.18
 reflection=np.array([.61,.74,.94])*glare[:,None]*(c(61)*.56+.72)[:,None]
 polished=m3(pane*.52+reflection,cloth,blind*here)
 aperture=paint*(smooth(y0+.3,y0,high)*.45+.155)[:,None]
 mounted=m3(polished,[.115,.108,.096],np.maximum(bar,grid*.8))*(1-reveal[:,None]*.53)
 q=m3(q,m3(aperture,mounted,glass),hole)
 wing=np.maximum(box(across,x0-.17,x0-.02,side),box(across,x1+.02,x1+.17,side))*box(high,y0-.03,y1+.03,soft)*shut*some;gay=m3(ls(GAY,h1(61)),plaster,stain*.24+.13);q=m3(q,gay*(up*.5+.5)[:,None]*(1-line(high/.11,.3,soft/.11)*.4)[:,None]*(1-stain*.3)[:,None],wing*(1-far*.8))
 shade=balcony*some;span=box(across,.06,.94,side);solid=st(.45,h1(83));rail=span*box(high,.14,1.06,soft)*shade;slab=span*box(high,-.02,.16,soft)*shade;bars=maxall(line(across*26,.24,side*26),box(high,.98,1.06,soft),solid);over=span*box(high,1.06,2.75,soft)*shade
 q=q*(1-over[:,None]*(1-hole[:,None])*.38);q=m3(q,m3([.07,.075,.075],m3(paint*1.2,gay,st(.5,h1(89)))*(1-stain*.35)[:,None],solid),rail*bars*(1-far*.6));q=m3(q,[.33,.32,.3],slab)
 piece=np.floor(across*6);what=fract(cc*77+piece*.37);hung=box(fract(across*6),.1,.9,side*6)*box(high,1.02-what*.6,1.12,soft)*st(.45,fract(what*13))*st(.5,c(173))*span*shade;q=m3(q,ls(GAY,fract(what*29))*1.15+.08,hung*here)
 cools=st(.74,c(229))*(barred+wide)*some;cooler=box(across,.52,.8,side)*box(high,.3,.76,soft)*cools;drip=box(across,.6,.64,side+.01)*box(high,-1,.3,soft)*cools;q=m3(q*(1-drip[:,None]*.4),np.array([.46,.46,.43])*(1-line(high/.09,.4,soft/.09)*box(across,.54,.68,side)*.6)[:,None]*(1-stain*.4)[:,None],cooler)
 hood=box(across,x0-.06,x1+.06,side)*box(high,y1+.06,y1+.24,soft)*st(.62,h1(101))*(1-balcony)*some;q=m3(q,m3([.3,.33,.32],gay*.8,st(.5,h1(103)))*(1-line(across*18,.3,side*18)*.3)[:,None],hood*(1-far*.8))
 # Source lamp-hue and intensity proxy; both arms share it unchanged.
 # Approximate paneLight and derivative-dependent folds, preserve source group seeds.
 flatid=pcg(np.floor(no/2)+storey*29+ow*53+7);l=lambda v:fract(flatid*np.float32(v))
 awake=st(.67-up*.03,flatid);hue=np.where((l(91)<.62)[:,None],m3([1,.48,.17],[1,.72,.4],l(37)),np.where((l(91)<.8)[:,None],[.62,.86,1],np.where((l(91)<.9)[:,None],[1,.24,.12],[.5,1,.74])))
 drawn=mix(1,.3,st(l(17)*1.6,k));lampv=mix(.45,1.3,smooth(y0,y1,high));shadev=m3([1,1,1],ls(GAY,l(59))*1.6+.25,st(.7,l(43)));veiled=np.maximum(st(.7,l(43)),st(l(17)*1.6,k));fold=np.cos(k*(l(67)*16+30)+np.cos(k*9+l(71)*6)*1.6)*.5+.5;folds=mix(1,(fold*.62+.38)*(smooth(y0-.1,y0+.45,high)*.4+.6),veiled*near)
 paneLight=mix(.74,.78,np.maximum(veiled,blind))*(glass*.87+.09);mask=(1-np.maximum(bar,grid*.8))*(1-rail*bars)*(1-hung)
 bounce=smooth(.32,-.015,border)*(1-hole)*.093*some
 intensity=(l(23)**2*1.9+.35)*awake
 lamp=hue*shadev*(intensity*drawn*folds*lampv*(hole*paneLight+bounce)*mask)[:,None]
 group=pcg((np.floor(along/11)+400)*7+np.floor(y/9)*983+np.floor(B*97)+3700);lampAfar=np.where((fract(group*23)<.78)[:,None],[1,.58,.27],[.7,.86,1]);lit=st(.52,group)*st(.3,fract(flatid*131))
 well=(b(13)-.5)*13;climbs=box(front,well-.9,well+.9,blur)*st(.5,b(71))*st(.3,pcg(np.floor(y/38+b(5))+np.floor(B*977)*41+60));stairs=climbs*box(high,.5,2.3,soft);tube=m3([1,.66,.36],[.72,1,.82],st(.6,b(19)))
 down=fract(y/74+b(83))*74;long=b(47)*13+15;sign=box(front,10.1,11.7,blur)*box(down,8,long+8,soft)*st(.74,b(29));says=box(fract(down/1.7),.14,.86,soft/1.7)*.75+.25
 TUBES=[[1,.1,.05],[.1,.95,.72],[1,.55,.12],[1,.2,.5]]
 homesAfar=lampAfar*(lit*hole*(fract(group*57)*.5+.5)*.85)[:,None]
 lampsAfar=m3(m3(homesAfar,tube*.62,stairs),ls(TUBES,b(67))*says[:,None]*.8,sign)*(1-gap)[:,None]
 lamp=m3(lamp,lampsAfar,far)
 stock_q=np.minimum(m3(q,q*.09,gap),.9)
 stock[wallmask]=stock_q
 return evaluate(rec,p,n,kind,valid,wallmask,stock,lamp,distance,look,owner,original_rows,data[:,:,10])

def sample(name,positions):
 spec=d['textures'][name]
 data=np.fromfile(W/(name+'.bin'),dtype=np.uint8).reshape(spec['depth'],spec['height'],spec['width'],spec['channels'])
 dims=np.array([spec['width'],spec['height'],spec['depth']])
 t=(positions-np.array(d['low']))/(np.array(d['n'])*d['cell'])*dims-.5
 low=np.floor(t).astype(int);f=t-low
 result=np.zeros((*positions.shape[:-1],spec['channels']),dtype=np.float64)
 for v in range(8):
  bits=np.array([(v>>i)&1 for i in range(3)])
  pts=np.clip(low+bits,0,dims-1);weight=np.prod(np.where(bits,f,1-f),axis=-1)
  result+=data[pts[...,2],pts[...,1],pts[...,0]]*(weight[...,None]/255.)
 return result

def grade(arr,hh,hhname,exposure):
 # Source darkGrade math; fixed common lens exposure, no per-arm adaptation,
 # GTAO, bloom, FXAA, temporal AA or film grain. Same transfer for every arm.
 c=np.maximum(arr,0)*.62*exposure
 def film(x):return np.clip(x*(x*2.51+.03)/(x*(x*2.43+.59)+.14),0,1)
 peak=np.max(c,axis=-1)
 c=m3(film(c),c*(film(peak)/np.maximum(peak,1e-4))[...,None],.6)
 l=c@np.array([.2126,.7152,.0722]);each=c*c*(-2*c+3);allc=c*(l*(-2*l+3))[...,None]
 c=m3(c,m3(allc,each,smooth(.16,.42,l)),.63*hh['lens'][2])
 now=c@np.array([.2126,.7152,.0722]);c=m3(np.broadcast_to(now[...,None],c.shape),c,hh['lens'][1]);c*=m3([.8,1,1.16],[1.04,1,.95],smooth(.02,.42,now));c*=np.maximum(now-.66,0)[...,None]+1
 H,W=c.shape[:2];r=np.hypot((np.arange(W)[None,:]/W-.5)*1.05,(np.arange(H)[:,None]/H-.5)*.95)
 c*=1-smooth(.32,.86,r)[...,None]*.46
 return np.round(np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8)

def evaluate(rec,p,n,kind,valid,wallmask,stock,lamp,distance,look,owner,original_rows,nearFlag):
 h,w=rec['H'],rec['W']; eye=np.array(rec['eye']);low=np.array(d['low']);top=low+np.array(d['n'])*d['cell']
 # Exact source Day.within / outsideOf.
 off=np.max(np.maximum(low-p,p-top),axis=-1);own=1-smooth(0,8,off)
 outside=smooth(0,60,np.linalg.norm(np.maximum(0,np.maximum(low-eye,eye-top))))
 # Actual textures packaged in Day; read at source positions.
 c=sample('light',p+n*d['cell']*.6);suntex=sample('suns',p+n*d['cell']*.6)
 lamps=c[...,:3]**2*d['SUNS']['most'];lamps/=1+.35*np.max(lamps,axis=-1)[...,None];op=c[...,3]
 rounded=sample('streets',p-look*np.minimum(.3*distance,12)[...,None]);round_lamps=rounded[...,:3]**2*d['SUNS']['most'];round_open=rounded[...,3]
 avg=(p[...,1]+eye[1])*.5;near=distance<=90;elig=valid&wallmask&(kind<=80)&(~near)&(own==1)&(outside==0)
 assert (~elig|valid).all();assert not (elig&near).any()
 if np.any(elig):
  ix=np.unique(owner[elig]);unique=[original_rows[i] for i in ix if i>0 and i<len(original_rows) and original_rows[i] is not None]
  groups=sorted(set(x[3] for x in unique if x[3] is not None))
 else:unique=[];groups=[]
 allreports=[]
 for hhname,hh in d['HOURS'].items():
  sun=np.array(d['SUNS'][hhname]['dir']);which=1 if hhname=='noon' else 0
  # Approximate geometry BRDF from actual source light fields (Lambert, no
  # normal-map shadow/film). Source cityWalls roughness and native sun grid.
  afar=smooth(55,160,distance)
  irradiance=m3(hh['ground'],hh['sky'],n[...,1]*.5+.5)*mix(hh['least'],1,op)[...,None]+lamps*hh['thrown']
  solar=np.array(hh['sun'])*(smooth(.08,.7,suntex[...,which])*mix(1,hh['dusk'],afar)*np.maximum(0,n@sun))[...,None]
  reflected=stock*(irradiance+solar)/np.pi
  emission=np.zeros_like(reflected);emission[wallmask]=lamp*(hh['lit']*mix(1,hh['homes'],afar[wallmask]))[:,None]
  output=reflected+emission
  thick=np.maximum(hh['haze'][0],hh['haze'][1]*np.exp(-np.log(2)*np.maximum(avg-120,0)/130))
  pass0=mix(hh['kept']*outside*own,1,np.exp(-np.maximum(distance-45,0)*thick))
  burns=smooth(1,3,np.max(output,axis=-1))*hh['rows'][2]
  cool=m3([1,1,1],[.72,.92,1.3],(1-pass0)*hh['rows'][3]*(1-round_open*.7))
  sunglow=np.array(hh['glow'])*(np.maximum(0,look@sun)**5*mix(.45,hh['walls'][0],own))[...,None]
  far=(m3(np.array(hh['under'])*mix(1.25,.5,smooth(-.05,-.42,look[...,1]))[...,None],hh['skyline'],smooth(-.09,.14,look[...,1]))+sunglow)*mix(1,hh['walls'][1],own)[...,None]
  nearAir=(m3(hh['under'],hh['skyline'],smooth(-.25,.2,look[...,1]))+sunglow)*hh['rows'][0]
  air=m3(nearAir,far,round_open)*cool+round_lamps*hh['rows'][1]*hh['thrown']
  transmission=mix(pass0,np.sqrt(pass0),burns)
  baseline=m3(air,output,transmission);baseline=np.where((distance<=45)[...,None],output,baseline)
  # Flat source horizon approximation on empty pixels: no offshore geometry.
  vertical=(1-np.arange(h)[:,None]/h)*.48-.22
  sky=m3(hh['under'],m3(hh['skyline'],hh['zenith'],smooth(.0,.43,vertical)),smooth(-.15,.08,vertical))
  baseline=np.where(valid[...,None],baseline,sky)
  # Fixed common eye exposure approximated from baseline log luminance.
  mean=np.exp(np.mean(np.log(np.maximum(1e-4,np.clip(baseline@np.array([.2126,.7152,.0722]),.0006,1.2)))))
  exp=1.32*hh['lens'][0]*2**(np.clip(np.log2(.057/mean)*.86,-1.5,1.5)*hh['eye'])
  images=[grade(baseline,hh,hhname,exp)]
  strength_reports=[];tests=[]
  for f in [.84,.72]:
   trial=np.exp(-np.maximum(distance-45,0)*thick*(1-smooth(90,180,distance)*(1-f)))
   delta=(trial-pass0)*(1-burns)
   # Exact code uses branch, no arithmetic at all for excluded pixels.
   adjusted=baseline.copy();adjusted[elig]+=(reflected-air)[elig]*delta[elig,None]
   assert np.array_equal(adjusted[~elig],baseline[~elig])
   assert np.array_equal(adjusted[burns==1],baseline[burns==1])
   rgba=grade(adjusted,hh,hhname,exp);images.append(rgba)
   changed=np.any(rgba!=images[0],axis=-1);assert (changed<=elig).all()
   lo=np.min(delta[elig]) if elig.any() else 0;hi=np.max(delta[elig]) if elig.any() else 0
   changedDelta=np.abs(rgba.astype(np.int16)-images[0].astype(np.int16))
   strength_reports.append({'factor':f,'changedRGBPixels':int(changed.sum()),'changedScreenPercent':float(changed.mean()*100),'changedEligiblePercent':float(changed.sum()/max(1,elig.sum())*100),'deltaPassRange':[float(lo),float(hi)],'deltaPassMean':float(delta[elig].mean()) if elig.any() else 0,'maxRGBDelta':int(changedDelta.max()),'meanChangedRGBDelta':float(changedDelta[changed].mean()) if changed.any() else 0,'excludedHDRExact':True,'excludedRGBExact':True,'strongBurnExact':True,'sameEmissionCoefficientByAlgebra':True})
   tests.append(changed)
  eligpct=float(elig.mean()*100);meanpass=float(pass0[elig].mean()) if elig.any() else 0
  report={**rec,'hour':hhname,'sourcePackedStockLight':True,'insideEye':bool(outside==0),'outsideOf':float(outside),'nearPixels':int((near&valid).sum()),'actualVerticalHousingSamplePixels':int((valid&wallmask).sum()),'eligiblePixels':int(elig.sum()),'eligibleScreenPercent':eligpct,'backgroundSamples':int((~valid).sum()),'farWorkerEligiblePixels':int((elig&(nearFlag==0)).sum()),'distinctEligibleCensusOwnersApprox':len(unique),'eligibleGroupsApprox':groups,'stockMeanPassEligible':meanpass,'brightBurnSamples':int((elig&(burns==1)).sum()),'strengths':strength_reports,'fixedExposure':float(exp),'gameplayCaptured':False}
  allreports.append(report)
  if hhname=='evening' and rec['id'] in ['zone/hanging-village','zone/mill-roofs','golden/mills'] or (hhname=='noon' and rec['id'] in ['zone/hanging-village','trace/wide-plus4s']) or (hhname=='evening' and (rec['id']=='zone/west-market' or rec['id'].startswith('trace/'))):
   make_image(rec,hhname,images,elig,tests[-1],report)
  print(rec['id0'],hhname,json.dumps({k:report[k] for k in ['eligiblePixels','nearPixels','stockMeanPassEligible','strengths']}),flush=True)
 return allreports

def make_image(rec,hour,images,eligible,changed,report):
 label=rec['id'].split('/')[-1].replace('-',' ').title()+(' • phone geometry' if rec['phone'] else '')
 canvas=Image.new('RGB',(1920,1370),(16,23,31));dr=ImageDraw.Draw(canvas);dr.text((22,14),label+' | '+hour.title()+' wall-haze test',font=big,fill=(238,226,202))
 dr.text((22,57),('Recorded trace pose' if rec['id'].startswith('trace/') else 'Exact authored source camera')+' + city triangles • current baked light grid • CPU material proxy • NOT GAMEPLAY',font=small,fill=(183,208,222))
 strong=report['strengths'][1];moderate=report['strengths'][0]
 dr.text((22,86),f"{report['eligiblePixels']:,} eligible wall samples ({report['eligibleScreenPercent']:.1f}% of frame) | moderate {moderate['changedRGBPixels']:,} RGB changed | strong {strong['changedRGBPixels']:,} changed",font=small,fill=(225,230,234))
 dr.text((22,112),f"Near <=90m, non-housing and background exact in CPU frame • stock emissive transmission held • stock mean pass {report['stockMeanPassEligible']:.3f}",font=small,fill=(225,230,234))
 layers=[(images[0],'01  STOCK HAZE'),(images[2],'02  STRONG WALL CLARITY   •   density down to x0.72')]
 y=146
 H,W=eligible.shape
 for i,(im,txt) in enumerate(layers):
  X=20+i*950;dr.text((X,y),txt,font=font,fill=(218,201,177));native=Image.fromarray(im);fact=min(930/native.width,581/native.height);native=native.resize((int(native.width*fact),int(native.height*fact)),Image.Resampling.LANCZOS);canvas.paste(native,(X+(930-native.width)//2,y+36))
 # Focus on a real high-change patch; same exact source crop in every arm.
 tiles=[]
 for y0 in range(0,H,max(1,H//4)):
  for x0 in range(0,W,max(1,W//4)):
   y1=min(H,y0+H//3);x1=min(W,x0+W//3)
   tiles.append((int(changed[y0:y1,x0:x1].sum()),x0,y0,x1,y1))
 _,x0,y0,x1,y1=max(tiles)
 for i,(im,txt) in enumerate(zip(images,['STOCK DETAIL','MODERATE x0.84','STRONG x0.72'])):
  X=20+630*i;dr.text((X,786),txt,font=font,fill=(218,201,177));crop=Image.fromarray(im).crop((x0,y0,x1,y1));crop.thumbnail((610,380));fac=min(610/crop.width,380/crop.height);crop=crop.resize((max(1,int(crop.width*fac)),max(1,int(crop.height*fac))),Image.Resampling.LANCZOS);canvas.paste(crop,(X,822))
 dr.text((20,1212),'Eligible native geometry in gold | unchanged in dark blue',font=small,fill=(190,205,215));mask=Image.fromarray(np.where(eligible[...,None],np.array([239,168,66]),np.array([30,42,56])).astype(np.uint8));canvas.paste(mask.resize((192,120),Image.Resampling.NEAREST),(20,1240))
 dr.text((240,1245),'No new buildings, changed meshes, or window-address seeds.',font=font,fill=(215,221,227));dr.text((240,1280),'Not a screenshot of the live game. Actual city-source model + baked-light diagnostic.',font=small,fill=(165,188,204));dr.text((240,1310),'No district dressing/occlusion, offshore sky, dynamic shading, AA, bloom or gameplay shown.',font=small,fill=(165,188,204))
 canvas.save(P/f"{rec['id0']}-{hour}-haze.jpg",quality=89,optimize=True)

for rec in info['result']:
 reports=preview(rec)
 path=P/(rec['id0']+'-receipt.json');path.write_text(json.dumps({'nativeInfo':info['nativeInfo'],'sourceHashes':info['sourceHashes'],'results':reports},indent=2)+'\n')
