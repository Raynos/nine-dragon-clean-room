"""Full-source stock-coarse triangle CPU raster diagnostic. Native palette, window hash
and stock nominal masks evaluated in a simplified view-space lighting proxy.
No dynamic dressing, district covers, authored replacement facades, near worker
meshes, GPU, postprocessing, weather, live game, or aesthetic signoff."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,gzip,sys,math
P=Path(__file__).parent; W=Path(sys.argv[1]); info=json.loads((W/'lens-manifest.json').read_text())
d=json.load(gzip.open(P/'source-carriers.json.gz')); known={(r['cell'],r['row'],r['piece'],r['group']):r for r in d['rows']}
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
 h,w=rec['H'],rec['W']; data=np.fromfile(W/(rec['id'].replace('/','-')+'.bin'),dtype=np.float32).reshape(h,w,13)
 p=data[:,:,:3];n=data[:,:,3:6];kind=data[:,:,6].round().astype(int);tint=data[:,:,7].round().astype(int);coord=data[:,:,8];own=data[:,:,9].round().astype(int)
 raw=kind.copy();tag=(raw>=96)&(raw<=111);kind=np.where(tag,raw-32,kind);owner=data[:,:,11].round().astype(int);face=data[:,:,12].round().astype(int);original_rows=json.load(gzip.open(W/(rec['id'].replace('/','-')+'-owners.json.gz')));
 for oi in np.unique(owner[tag]):
  r=original_rows[oi];assert (r[0],r[1],r[2],r[3]) in known, r
 assert (~tag|(data[:,:,10]==0)).all();assert (~tag|np.isin(face,[0,1,4,5])).all();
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
 # No new lamp or change of existing light identity. For daytime proxy a small
 # unchanged contribution from original near household lamp hue.
 flatid=pcg(np.floor(no/2)+storey*29+ow*53+7);l=lambda v:fract(flatid*np.float32(v))
 awake=st(.67-up*.03,flatid);hue=np.where((l(91)<.62)[:,None],m3([1,.48,.17],[1,.72,.4],l(37)),np.where((l(91)<.8)[:,None],[.62,.86,1],np.where((l(91)<.9)[:,None],[1,.24,.12],[.5,1,.74])))
 lamp=hue*(awake*hole*(1-np.maximum(bar,grid*.8))*(1-rail*bars)*(1-hung))[:,None]*.055
 bounce=smooth(.32,-.015,border)*(1-hole)*.093*some
 protected=maxall(hole,rim,wing,rail,slab,hung,over,cooler,drip,hood,pipes,wept,gap,bounce,repairMax)>.000001
 # Exact carrier derived by patched native Cells.make; all masks derive from original phase.
 selected=tag[wallmask]
 r4=fract(storey/4+high/12)*12;r12=fract(storey/12+high/36)*36
 shadowBand=box(r4,.15,1.3,np.maximum(soft,.16));coping=box(r4,1.32,2.15,np.maximum(soft,.16));thermal=box(r12,24,28.3,np.maximum(soft,.38))
 spine=smooth(8.3,9.5,np.abs(front))*smooth(12,11.1,np.abs(front));style=b(19);copper=smooth(.58,.86,b(71))
 plasterArt=m3([.52,.44,.33],[.28,.36,.38],style);deepArt=m3([.105,.073,.047],[.042,.085,.105],style);edgeArt=m3([.79,.64,.43],[.53,.64,.56],copper)
 field=m3(plasterArt,deepArt,maxall(shadowBand*.90,spine*.96,thermal*.82));structure=m3(field,edgeArt,coping*.83)
 tone0=structure*wet*(1-leak-lip)[:,None]*(1-stain*.24)[:,None];tone=tone0*(1-course*.26)[:,None]
 found=selected.astype(float)
 bygroup={'2700':int(selected.sum())}
 weight=found*smooth(90,140,distance[wallmask])*.94
 strict=m3(q,tone,weight*(~protected))
 # Change wall substrate only, before superimposing every unchanged fixture.
 # All remaining source operations are affine in q, so carry the difference
 # through the exact product of their transmission weights.
 spill=smooth(.32,-.015,border)*(1-hole)*some
 trial0=m3(q0,tone0,weight*(1-repair)*(1-spill))
 G=(1-wept*.34)*(1-course*(far*.24+.26))*(1-pipes)*(1-rim)*(1-hole)*(1-wing*(1-far*.8))*(1-over*(1-hole)*.38)*(1-rail*bars*(1-far*.6))*(1-slab)*(1-hung*here)*(1-drip*.4)*(1-cooler)*(1-hood*(1-far*.8))
 candidate=q+(trial0-q0)*G[:,None]
 stock_q=np.minimum(m3(q,q*.09,gap),.9);strict_q=np.minimum(m3(strict,strict*.09,gap),.9);candidate_q=np.minimum(m3(candidate,candidate*.09,gap),.9)
 # Keep quantized RGB protected pixels exact after same lighting, lamp, and haze.
 assert np.array_equal(stock_q[protected],strict_q[protected]);assert np.array_equal(stock_q[G<=0],candidate_q[G<=0]);assert np.array_equal(stock_q[distance[wallmask]<=90],candidate_q[distance[wallmask]<=90]);assert np.array_equal(stock_q[~selected],candidate_q[~selected]);assert (found<=1).all()
 stock[wallmask]=stock_q;strictFrame=stock.copy();strictFrame[wallmask]=strict_q;trial=stock.copy();trial[wallmask]=candidate_q
 # World-normal key/fill plus physically plausible distance haze, not source dynamic
 # lighting/bloom. Both arms share identical scalar light and unchanged stock lamp.
 sun=np.array([.71,.64,.30]);light=.56+.62*np.maximum(0,n@sun);haze=smooth(80,550,distance)*.64
 sky=np.array([.18,.27,.37]);images=[]
 for arr in [stock,strictFrame,trial]:
  arr=arr*light[...,None];arr[wallmask]+=lamp;arr=m3(arr,sky,haze)
  Y=np.arange(rec['H'])[:,None]/rec['H']
  bg=m3([.28,.42,.56],[.52,.64,.72],Y);arr=np.where(valid[...,None],arr,bg)
  rgb=np.round(np.clip(arr,0,1)**(1/2.2)*255).astype(np.uint8);images.append(rgb)
 strictChanged=np.any(images[0]!=images[1],axis=2);changed=np.any(images[0]!=images[2],axis=2);targetPix=(found>0);changedGate=((weight>0)&(~protected));# raster coverage, not live frame
 assert strictChanged.sum()<=changedGate.sum()
 assert changed.sum()<=selected.sum()
 mask=np.zeros((rec['H'],rec['W']),bool);mask[wallmask]=targetPix
 cy,cx=np.where(mask); xmin,ymin,xmax,ymax=(int(cx.min()),int(cy.min()),int(cx.max()),int(cy.max())) if len(cx) else (0,0,1,1)
 report={**rec,'faceGatePixels':int(targetPix.sum()),'gateProtectedPixels':int((targetPix&protected).sum()),'gateNearPixels':int((targetPix&(distance[wallmask]<=90)).sum()),'gateOpaqueCandidatePixels':int(changedGate.sum()),'strictChangedRGBPixels':int(strictChanged.sum()),'changedRGBPixels':int(changed.sum()),'fullOcclusionUnchanged':int((selected&(G<=0)).sum()),'transmittedPartialRGBChanges':int((changed[wallmask]&protected).sum()),'fullFrameCoveragePercent':float(changed.sum()/changed.size*100),'maxChannelDelta':int(np.max(np.abs(images[2].astype(np.int16)-images[0].astype(np.int16)))),'gateBox':[xmin,ymin,xmax,ymax],'byGroupPixels':bygroup,'strictProtectedExact':True,'near90Exact':True,'liveRendererTested':False}
 # Source lens full frame and same crop. For phone readability put side-by-side
 # images in one high res comparison and provide unannotated matched thumbs.
 L=Image.new('RGB',(1680,1240),(16,25,35));dr=ImageDraw.Draw(L)
 title={'zone/hanging-village':'Hanging Village | New Tower housing group 2700','zone/mill-roofs':'Mill Roofs | New Tower housing group 2700','golden/mills':'Golden Mills | New Tower housing group 2700'}[rec['id']]
 dr.text((20,18),title,font=big,fill=(236,220,180));dr.text((20,60),'CURRENT SOURCE CAMERA • native stock triangle CPU projection • NOT GAMEPLAY',font=small,fill=(191,207,219))
 dr.text((20,93),f"Material substrate | unchanged aperture/fixture layers | {changed.sum():,} pixels changed ({changed.sum()/changed.size*100:.2f}% of frame); strict {strictChanged.sum():,}",font=small,fill=(220,230,234))
 pad=30;xx0=[16,848];imgs=[Image.fromarray(images[0]),Image.fromarray(images[2])]
 for i,im in enumerate(imgs):
  dr.text((xx0[i],124),['01  STOCK PALETTE / WINDOW PROXY','02  COMPOSITED WALL SUBSTRATE'][i],font=font,fill=(235,228,214))
  L.paste(im.resize((816,510),Image.Resampling.LANCZOS),(xx0[i],158))
  # same crop bounded by actual gate raster, make targeted buildings readable.
  l=max(0,xmin-pad);t=max(0,ymin-pad);rr=min(w,xmax+pad);bb=min(rec['H'],ymax+pad)
  if not len(cx): l,t,rr,bb=0,0,w,rec['H']
  crop=im.crop((l,t,rr,bb));crop.thumbnail((610,450),Image.Resampling.LANCZOS);cw,ch=crop.size
  factor=min(610/cw,450/ch);crop=crop.resize((max(1,int(cw*factor)),max(1,int(ch*factor))),Image.Resampling.LANCZOS)
  dr.text((xx0[i],690),('MATCHED SOURCE-CAMERA CROP' if len(cx) else 'NO ADMITTED FAR CARRIERS • IDENTICAL FRAME'),font=small,fill=(209,220,224));L.paste(crop,(xx0[i],720))
  dr.text((xx0[i]+636,690),'160 px',font=small,fill=(209,220,224));L.paste(im.resize((160,100),Image.Resampling.LANCZOS),(xx0[i]+636,720))
  # bare pixel comparison of scope mask
  if i==1:
   maskimg=Image.fromarray(np.where(mask[:,:,None],np.array([246,165,53]),np.array([24,32,43])).astype(np.uint8));L.paste(maskimg.resize((160,100),Image.Resampling.NEAREST),(xx0[i]+636,850));dr.text((xx0[i]+636,830),'scope mask',font=small,fill=(209,220,224))
 dr.text((18,1198),'Source geometry, original lens, shared proxy lighting. No live shader, district dressing, movement or production signoff. Proxy noise / derivative footprints.',font=small,fill=(173,192,204))
 dest=P/({'zone/hanging-village':'01-newtower-hanging-village.jpg','zone/mill-roofs':'02-newtower-mill-roofs.jpg','golden/mills':'03-newtower-golden-mills.jpg'}[rec['id']]);L.save(dest,quality=88,optimize=True)
 print(rec['id'],{k:report[k] for k in ['faceGatePixels','gateProtectedPixels','gateOpaqueCandidatePixels','strictChangedRGBPixels','changedRGBPixels','transmittedPartialRGBChanges','fullFrameCoveragePercent','maxChannelDelta','gateBox','byGroupPixels']})
 return report
result=[]
for r in info['result']:result.append(preview(r))
(P/'source-lens-receipt.json').write_text(json.dumps({'nativeInfo':info['nativeInfo'],'result':result,'sourceHashes':info['sourceHashes']},indent=2)+'\n')
