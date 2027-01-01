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
# Current source rock substrate. Exact baked noise bytes; isotropic mip + derivative approximation.
def rock_stock(p,n,kind,distance,md,look):
 isrock=(kind==4);x,y,z=p[isrock].T;nx,ny,nz=n[isrock].T;di=distance[isrock];pixel=md[isrock]
 along=np.where(abs(nx)>abs(nz),z,x);flat=abs(ny)>.6
 u=np.where(flat,x,along);v=np.where(flat,z,y);a=u*.81-v*.59;b=u*.59+v*.81
 tex0=np.fromfile(W/'noise.bin',dtype=np.uint8).reshape(d['noise']['height'],d['noise']['width'],4)/255.
 mips=[tex0]
 while mips[-1].shape[0]>1:
  t=mips[-1];mips.append((t[::2,::2]+t[1::2,::2]+t[::2,1::2]+t[1::2,1::2])*.25)
 def tex(u,v,scale):
  # approximate anisotropic GPU mip footprint by projected metres per sample, same for both arms
  lv=np.clip(np.log2(np.maximum(1,pixel*scale*tex0.shape[0])),0,len(mips)-1);lo=np.floor(lv).astype(int);f=lv-lo
  out=np.zeros((len(u),4))
  for lev,im in enumerate(mips):
   s=(lo==lev)|(np.minimum(lo+1,len(mips)-1)==lev)
   if not s.any():continue
   k=im.shape[0];xx=fract(u[s])*k-.5;yy=fract(v[s])*k-.5;X=np.floor(xx).astype(int);Y=np.floor(yy).astype(int);dx=xx-X;dy=yy-Y
   q=m3(m3(im[Y%k,X%k],im[Y%k,(X+1)%k],dx),m3(im[(Y+1)%k,X%k],im[(Y+1)%k,(X+1)%k],dx),dy)
   weight=(lo[s]==lev)*(1-f[s])+(np.minimum(lo[s]+1,len(mips)-1)==lev)*f[s]
   out[s]+=q*weight[:,None]
  return out.T
 B=tex(a*.021,b*.021,.021);M=tex(a*.13+.31,b*.13+.17,.13);G=tex(a*.37+.53,b*.37+.29,.37);F=tex(a*1.9+.17,b*1.9+.71,1.9)
 close=smooth(45,6,di);by=smooth(18,4,di);pores=mix(1,G[3]*.34+.8,close)*mix(1,F[3]*.3+F[0]*.36+.68,by)
 stain=smooth(.4,.68,B[0]*.6+M[0]*.4+((G[1]-.5)*close+(F[0]-.5)*by)*.2)
 runs=smooth(.5,.85,tex(along*.053+M[1]*.012,y*.011,.053)[2])*smooth(.42,.62,mix(B[1],M[0],.45))*(~flat)
 layer=B[0]*3+y*.55+M[0]*.9;stone=m3([.115,.11,.1],[.235,.215,.18],abs(fract(layer)-.5)*2)*((M[3]*.5+.7)*(1-runs*.25)*(1-stain*.35))[:,None]
 scrub=m3([.062,.066,.03],[.125,.115,.055],M[0]);earth=m3([.115,.088,.06],[.21,.175,.125],M[1])*(mix(M[3],G[1],close)*.7+.62)[:,None];moss=smooth(.45,.78,ny+(M[0]-.5)*.7)
 pebble=smooth(.6,.72,G[1])*close;tuft=(G[0]-.5)*close*.5;rough=m3(earth,scrub,smooth(.47,.6,B[0]*.45+M[0]*.55+tuft*.5))*((1+tuft*1.5)*(1+pebble*.55))[:,None]
 broad=fract(B[0]*1.9+y*.083+M[1]*.25);shelf=smooth(.8,.94,broad)*(1-smooth(.94,1,broad));cleft=smooth(.46,.66,tex(along*.019+B[1]*.06,y*.0045,.019)[2])
 face=m3(stone*((1-shelf*.55)*(1-cleft*.5)*(B[1]*.6+.72))[:,None],scrub,smooth(0,.12,broad)*(1-smooth(.12,.26,broad))*smooth(.42,.56,M[0])*.8)
 steep=(abs(ny)<=.45);rx=along/2.7;ry=y/3.1;cx=np.floor(rx);cy=np.floor(ry);dug=pcg(cx+8000+cy*71);tier=np.floor(cy/3);above=tier*9.3
 among=st(smooth(348,358,above)*(-.32)+smooth(424,434,above)*.28+.76,pcg(np.floor(cx/5)+900+tier*47))
 ax=fract(rx);ay=fract(ry);blurX=np.maximum(pixel/2.7,.004)*2.7;blurY=np.maximum(pixel/3.1,.004)*3.1
 lot=pcg(np.floor(cx/5)+1300+tier*53);plotX=fract(rx/5)*5;col=np.floor(plotX);row=np.floor(fract(ry/3)*3)
 many=st(.55,fract(lot*61))+3;first=np.floor(fract(lot*13)*(6-many));base=np.floor(fract(lot*29)*2);over=np.floor(fract(lot*7)*3);centre=first+many*.5;slope=(fract(lot*41)-.5)*.7
 inRow=st(first,col)*st(col,first+many-.5)*st(abs(row-base),.5);onTop=st(first+.5,col)*st(col,first+over+.5)*st(abs(row-base-1),.5)
 holes=(inRow+onTop)*st(.08,dug)*among*steep;kind0=fract(dug*67);door=st(kind0,.1)
 hx=np.select([kind0<.1,kind0<.4,kind0<.8],[.4,.33,.46],.6);hy=np.select([kind0<.1,kind0<.4,kind0<.8],[.925,.43,.59],.5)
 aside=col+.5-centre;sills=slope*aside+1.5;mx=1.35-aside*.25+(fract(dug*211)-.5)*.2;my=mix(sills+(fract(dug*157)-.5)*.3-.59+hy,np.minimum(sills+.125,2),door);ox=ax*2.7-mx;oy=ay*3.1-my
 mouth=(1-smooth(hx-blurX,hx+blurX,abs(ox)))*(1-smooth(hy-blurY,hy+blurY,abs(oy)))*holes
 run=plotX-centre;under0=fract(ry/3)*9.3-base*3.1-(slope*run+.68)-(M[0]-.5)*.5
 along0=smooth(many*.5+.35,many*.5-.2,abs(run))*among*steep;brow=smooth(-.02,.02,under0)*smooth(.1,.05,under0)*along0;gloom=smooth(-.7,-.02,under0)*st(under0,-.01)*along0*.6
 # source far glass/door panes; near ray interior projection approximated (held between pairs).
 ix=ox/hx;iy=oy/hy;barX=np.maximum(.035,blurX);barY=np.maximum(.035,blurY)
 bars=np.maximum(1-smooth(barY,barY*1.6,abs((iy-.38)*hy)),(1-smooth(barX,barX*1.6,abs(ix*hx)))*st(.8,kind0))*.035/np.maximum(barX,barY)*(1-door)
 left=ix*np.where(abs(nx)>abs(nz),-np.sign(nx),np.sign(nz))*.5+.5;pull=fract(dug*91);veil=st(.55,pull)*st(left,np.floor(pull*7+.5)*(.8/7))
 cloth=m3([.55,.36,.18],m3([.45,.14,.09],[.25,.36,.32],st(.5,fract(dug*17))),st(.4,fract(dug*31)))
 behind=m3(m3([1,.6,.31],[1,.83,.62],st(.5,fract(dug*37))),m3([.62,.86,1],[1,.24,.12],st(.6,fract(dug*83))),st(.88,fract(dug*113)))*m3([1,.84,.65],cloth*.72,veil*(1-door))
 peep=st(abs(ix),.5)*st(.3,iy)*st(iy,.78);leaf=np.asarray([[.075,.125,.09],[.17,.07,.045],[.08,.11,.135]])[np.minimum(2,np.floor(fract(dug*53)*3).astype(int))];shows=mix(1-bars,peep,door)
 inHole=m3(m3([.03,.03,.035],[.12,.085,.05],bars),m3(leaf,[.03,.03,.035],peep),door)
 edge=np.maximum(abs(ox)-hx,abs(oy)-hy)
 masonry=st(edge,(G[0]-.5)*.1*close+.12)*holes*(1-mouth)
 cut=smooth(.42,.14,edge+(G[0]-.5)*.16*close)*holes*(1-mouth)
 drop=-(oy+hy);wept=st(0,drop)*smooth(.75,0,drop)*smooth(0,.1,ay)*smooth(hx*1.15,hx*.6,abs(ox))*(runs*.5+.5)*holes*close*.7
 lampX=ox-np.where(mx<1.35,.7,-.7);lampY=oy-.75;fromLamp=np.hypot(lampX,lampY);dot=np.maximum(np.maximum(blurX,blurY),.05);hang=door*st(fract(dug*23),.4999)*holes
 pool=smooth(1.1,0,fromLamp)**2*smooth(0,.12,ax)*smooth(1,.88,ax)*smooth(1,.88,ay)
 bulb=(np.asarray([1,.62,.3])*((smooth(dot*1.5,dot*.6,fromLamp)*np.clip(.16/dot,0,1)*2.4)[:,None])+face*np.array([1,.6,.3])*pool[:,None]*1.6)*hang[:,None]
 emitter=behind*((fract(dug*29)*.65+.35)*mouth*shows*st(.39,dug)*.72)[:,None]+bulb
 bed=fract(y*1.25+M[0]*2.2+G[0]*.5);lip=smooth(.8,.95,bed)*(1-smooth(.95,1,bed));under=smooth(.22,0,bed);crack=smooth(.035,0,abs(tex(along*.23+G[1]*.06,y*.11,.23)[1]-.5))
 hewn=face*((1+(lip*.5-under*.4-crack*.45)*close)*mix(1,F[3]*.6+.7,by))[:,None];stockBuilt=m3(hewn*((1-cut*.6)*(1-gloom)*(1+brow*.7))[:,None],np.array([.2,.185,.16])*(G[3]*.5+.75)[:,None],masonry)
 stock=m3(m3(stockBuilt*(1-wept)[:,None],inHole,mouth)*pores[:,None],rough,moss)
 # Source opt-in exact algebra; projected derivative conservatively approximated.
 course=y*.042+np.sin(along*.031)*.44+np.sin(along*.089+y*.011)*.16;f=fract(course)
 foot=pixel*(.042+abs(.031*.44*np.cos(along*.031))+.089*.16+.011*.16)
 resolve=1-smooth(.18,.45,foot);shelf0=smooth(.58,.73,f)*smooth(.82,.76,f);seam0=smooth(.75,.84,f)*smooth(1,.91,f)
 weight=smooth(90,180,di)*resolve*steep;relief=shelf0*.32-seam0*.38
 safe=(holes==0)&(along0==0)&(moss==0)&steep
 eligible=safe&(di>90)&(weight>0);factor=np.where(eligible,weight*relief,0.)
 full=np.zeros(kind.shape);full[isrock]=factor;elig=np.zeros(kind.shape,dtype=bool);elig[isrock]=eligible
 assert not (elig&(distance<=90)).any()
 assert (factor[~safe]==0).all()
 return isrock,stock,emitter,full,elig,dict(terrainPixels=int(isrock.sum()),candidatePixels=int(elig.sum()),closedHoleCellSamples=int((holes>0).sum()),ledgeGroupSamples=int((along0>0).sum()),mossSamples=int((moss>0).sum()))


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
 rock,rockcol,rocklamp,factor,eligible,rockCounts=rock_stock(p,n,kind,distance,md,look)
 stock[rock]=rockcol
 return evaluate(rec,p,n,kind,valid,wallmask,stock,lamp,distance,look,owner,original_rows,data[:,:,10],rock,rocklamp,factor,eligible,rockCounts)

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

def evaluate(rec,p,n,kind,valid,wallmask,stock,lamp,distance,look,owner,original_rows,nearFlag,rock,rocklamp,factor,eligible,rockCounts):
 h,w=rec['H'],rec['W']; eye=np.array(rec['eye']);low=np.array(d['low']);top=low+np.array(d['n'])*d['cell']
 # Exact source Day.within / outsideOf.
 off=np.max(np.maximum(low-p,p-top),axis=-1);own=1-smooth(0,8,off)
 outside=smooth(0,60,np.linalg.norm(np.maximum(0,np.maximum(low-eye,eye-top))))
 # Actual textures packaged in Day; read at source positions.
 c=sample('light',p+n*d['cell']*.6);suntex=sample('suns',p+n*d['cell']*.6)
 lamps=c[...,:3]**2*d['SUNS']['most'];lamps/=1+.35*np.max(lamps,axis=-1)[...,None];op=c[...,3]
 rounded=sample('streets',p-look*np.minimum(.3*distance,12)[...,None]);round_lamps=rounded[...,:3]**2*d['SUNS']['most'];round_open=rounded[...,3]
 avg=(p[...,1]+eye[1])*.5;near=distance<=90;elig=eligible&valid&rock&(~near)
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
  emission[rock]=rocklamp*hh['lit']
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
  for f in [.5,1.]:
   updated=reflected.copy();updated[elig]*=(1+factor[elig]*f)[:,None]
   trialOutput=updated+emission;trialBurn=smooth(1,3,np.max(trialOutput,axis=-1))*hh['rows'][2]
   trialTransmission=mix(pass0,np.sqrt(pass0),trialBurn)
   adjusted=baseline.copy();adjusted[elig]=m3(air,trialOutput,trialTransmission)[elig]
   assert np.array_equal(adjusted[~elig],baseline[~elig])
   rgba=grade(adjusted,hh,hhname,exp);images.append(rgba)
   changed=np.any(rgba!=images[0],axis=-1);assert (changed<=elig).all()
   changedDelta=np.abs(rgba.astype(np.int16)-images[0].astype(np.int16))
   strength_reports.append({'factor':f,'changedRGBPixels':int(changed.sum()),'changedScreenPercent':float(changed.mean()*100),'changedEligiblePercent':float(changed.sum()/max(1,elig.sum())*100),'maxRGBDelta':int(changedDelta.max()),'meanChangedRGBDelta':float(changedDelta[changed].mean()) if changed.any() else 0,'excludedHDRExact':True,'excludedRGBExact':True,'stockEmissionArrayHeld':True,'emissiveTransmissionChangedSamples':int(np.count_nonzero(trialTransmission!=transmission))})
   tests.append(changed)
  eligpct=float(elig.mean()*100);meanpass=float(pass0[elig].mean()) if elig.any() else 0
  report={**rec,'hour':hhname,'sourcePackedStockLight':True,'insideEye':bool(outside==0),'outsideOf':float(outside),'nearPixels':int((near&valid).sum()),'rockCounts':rockCounts,'eligiblePixels':int(elig.sum()),'eligibleScreenPercent':eligpct,'backgroundSamples':int((~valid).sum()),'farWorkerEligiblePixels':int((elig&(nearFlag==0)).sum()),'distinctEligibleCensusOwnersApprox':len(unique),'eligibleGroupsApprox':groups,'stockMeanPassEligible':meanpass,'brightBurnSamples':int((elig&(burns==1)).sum()),'strengths':strength_reports,'fixedExposure':float(exp),'gameplayCaptured':False}
  allreports.append(report)
  if elig.sum()>1500 and hhname in ['evening','noon']:
   make_image(rec,hhname,images,elig,tests[-1],report)
  print(rec['id0'],hhname,json.dumps({k:report[k] for k in ['eligiblePixels','nearPixels','stockMeanPassEligible','strengths']}),flush=True)
 return allreports

def make_image(rec,hour,images,eligible,changed,report):
 label=rec['id'].split('/')[-1].replace('-',' ').title()+(' • phone geometry' if rec['phone'] else '')
 canvas=Image.new('RGB',(1920,1370),(16,23,31));dr=ImageDraw.Draw(canvas);dr.text((22,14),label+' | '+hour.title()+' native rock strata test',font=big,fill=(238,226,202))
 dr.text((22,57),('Recorded trace pose' if rec['id'].startswith(('trace/','archive/','harbour/')) else 'Exact authored source camera')+' + city triangles • current baked light grid • CPU material proxy (exact stock noise bytes) • NOT GAMEPLAY',font=small,fill=(183,208,222))
 strong=report['strengths'][1];moderate=report['strengths'][0]
 dr.text((22,86),f"{report['eligiblePixels']:,} eligible bare rock samples ({report['eligibleScreenPercent']:.1f}% of frame) | moderate {moderate['changedRGBPixels']:,} RGB changed | strong {strong['changedRGBPixels']:,} changed",font=small,fill=(225,230,234))
 dr.text((22,112),f"Near <=90m, windows, built city and background exact in CPU frame • stock mean pass {report['stockMeanPassEligible']:.3f}",font=small,fill=(225,230,234))
 layers=[(images[0],'01  STOCK ROCK'),(images[2],'02  STRONG COARSE RELIEF   •   stock substrate only')]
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
 for i,(im,txt) in enumerate(zip(images,['STOCK DETAIL','MODERATE 0.5','STRONG 1.0'])):
  X=20+630*i;dr.text((X,786),txt,font=font,fill=(218,201,177));crop=Image.fromarray(im).crop((x0,y0,x1,y1));crop.thumbnail((610,380));fac=min(610/crop.width,380/crop.height);crop=crop.resize((max(1,int(crop.width*fac)),max(1,int(crop.height*fac))),Image.Resampling.LANCZOS);canvas.paste(crop,(X,822))
 dr.text((20,1212),'Eligible native geometry in gold | unchanged in dark blue',font=small,fill=(190,205,215));mask=Image.fromarray(np.where(eligible[...,None],np.array([239,168,66]),np.array([30,42,56])).astype(np.uint8));canvas.paste(mask.resize((192,120),Image.Resampling.NEAREST),(20,1240))
 dr.text((240,1245),'No building, rock window, roof, or collision geometry changed.',font=font,fill=(215,221,227));dr.text((240,1280),'Not a screenshot of the live game. Actual city-source model + baked-light diagnostic.',font=small,fill=(165,188,204));dr.text((240,1310),'No district dressing/occlusion, offshore sky, dynamic shading, AA, bloom or gameplay shown.',font=small,fill=(165,188,204))
 canvas.save(P/f"{rec['id0']}-{hour}-rock.jpg",quality=89,optimize=True)

for rec in info['result']:
 reports=preview(rec)
 path=P/(rec['id0']+'-receipt.json');path.write_text(json.dumps({'nativeInfo':info['nativeInfo'],'sourceHashes':info['sourceHashes'],'results':reports},indent=2)+'\n')
