"""Full-source stock-coarse triangle CPU raster diagnostic. Native palette, window hash
and stock nominal masks evaluated in a simplified view-space lighting proxy.
No dynamic dressing, district covers, authored replacement facades, near worker
meshes, GPU, postprocessing, weather, live game, or aesthetic signoff."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,gzip,sys,math
ROOT=Path(sys.argv[1]); P=ROOT/'publish'; W=ROOT/'work'; native=json.loads((P/'native-source-receipt.json').read_text()); d=json.load(gzip.open(P/'owner-register.json.gz')); rows=d['candidates']; layout=json.load(open(P/'ward-mask-layout.json')); A=np.frombuffer(gzip.open(P/'ward-opacity-mask.r8.gz').read(),np.uint8).reshape(layout['height'],layout['width']); T=layout['tileSize']; NN=layout['columns']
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
def preview(rec,style):
 h,w=rec['H'],rec['W']; data=np.fromfile(W/(rec['id'].replace('/','-')+'.bin'),dtype=np.float32).reshape(h,w,12)
 p=data[:,:,:3];n=data[:,:,3:6];kind=data[:,:,6].round().astype(int);tint=data[:,:,7].round().astype(int);coord=data[:,:,8];own=data[:,:,9].round().astype(int)
 valid=kind>=0;indoor=(kind>=48)&(kind<=63);kind=np.where(indoor,kind-32,kind);eye=np.array(rec['eye']);distance=np.linalg.norm(p-eye,axis=2);md=distance/(h*.5/math.tan(rec['fov']*math.pi/360));look=(p-eye)/np.maximum(distance[...,None],1e-5);face_angle=np.clip(np.abs((look*n).sum(axis=2)),.15,1);md=md/face_angle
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
 painted=m3(base*(h1(19)*.35+.62)[:,None],np.maximum(grey,.16)[:,None]*wash*(h1(23)*.5+.95)[:,None],up*.6+.32);paint=m3(painted,block,far*.85)
 course=np.maximum(box(high,-.1,.14,soft),box(high,tall-.05,tall+1,soft))
 inhouse=fract((no+shift+across)/4)*4;pipe=box(inhouse,-1,.035,side);pipe2=box(inhouse,2.02,2.05,side)*st(.5,h1(41));pipes=np.maximum(pipe,pipe2)*.75
 wept=box(across,x0+.04,x1-.04,side+.03)*smooth(0,1.1,high)*st(high,y0-.08)*some
 q=paint*(1-wept[:,None]*.34)*(1-course[:,None]*(far*.24+.26)[:,None]);q=m3(q,[.1,.09,.085],pipes);q=m3(q,m3([.3,.29,.27],paint*1.25,h1(29)),rim)
 pane=m3([.022,.028,.036],[.1,.125,.15],smooth(y0,y1,high)*c(97))
 bar=np.maximum(np.maximum(box(k,.32,.35,side),box(k,.65,.68,side))*wide,np.maximum(box(k,.485,.515,side),box(high,1.86,1.92,soft))*np.maximum(shut,balcony))
 grid=np.maximum(line(k*7,.2,side*7),line(high/.5,.1,soft/.5))*barred;blind=st(.64,c(211))*st(mix(y0,y1,c(311)*.7+.1),high);cloth=ls(GAY,c(401))*.55+.12
 reveal=np.maximum(box(high,y1-.16,y1+.1,soft),box(k,-.1,.06,side));q=m3(q,m3(m3(pane,cloth,blind*here),[.16,.14,.12],np.maximum(bar,grid*.8))*(1-reveal[:,None]*.6),hole)
 wing=np.maximum(box(across,x0-.17,x0-.02,side),box(across,x1+.02,x1+.17,side))*box(high,y0-.03,y1+.03,soft)*shut*some;gay=ls(GAY,h1(61));q=m3(q,gay*(up*.5+.5)[:,None]*.85,wing*(1-far*.8))
 shade=balcony*some;span=box(across,.06,.94,side);solid=st(.45,h1(83));rail=span*box(high,.14,1.06,soft)*shade;slab=span*box(high,-.02,.16,soft)*shade;bars=maxall(line(across*26,.24,side*26),box(high,.98,1.06,soft),solid);over=span*box(high,1.06,2.75,soft)*shade
 q=q*(1-over[:,None]*(1-hole[:,None])*.38);q=m3(q,m3([.07,.075,.075],m3(paint*1.2,gay,st(.5,h1(89))),solid),rail*bars*(1-far*.6));q=m3(q,[.33,.32,.3],slab)
 piece=np.floor(across*6);what=fract(cc*77+piece*.37);hung=box(fract(across*6),.1,.9,side*6)*box(high,1.02-what*.6,1.12,soft)*st(.45,fract(what*13))*st(.5,c(173))*span*shade;q=m3(q,ls(GAY,fract(what*29))*1.15+.08,hung*here)
 cools=st(.74,c(229))*(barred+wide)*some;cooler=box(across,.52,.8,side)*box(high,.3,.76,soft)*cools;drip=box(across,.6,.64,side+.01)*box(high,-1,.3,soft)*cools;q=m3(q*(1-drip[:,None]*.4),[.46,.46,.43],cooler)
 hood=box(across,x0-.06,x1+.06,side)*box(high,y1+.06,y1+.24,soft)*st(.62,h1(101))*(1-balcony)*some;q=m3(q,m3([.3,.33,.32],gay*.8,st(.5,h1(103))),hood*(1-far*.8))
 # No new lamp or change of existing light identity. For daytime proxy a small
 # unchanged contribution from original near household lamp hue.
 flatid=pcg(np.floor(no/2)+storey*29+ow*53+7);l=lambda v:fract(flatid*np.float32(v))
 awake=st(.67-up*.03,flatid);hue=np.where((l(91)<.62)[:,None],m3([1,.48,.17],[1,.72,.4],l(37)),np.where((l(91)<.8)[:,None],[.62,.86,1],np.where((l(91)<.9)[:,None],[1,.24,.12],[.5,1,.74])))
 lamp=hue*(awake*hole*(1-np.maximum(bar,grid*.8))*(1-rail*bars)*(1-hung))[:,None]*.055
 protected=maxall(hole,rim,wing,rail,slab,hung,over,cooler,drip,hood,pipes,wept,gap)>.000001

 stock[wallmask]=m3(q,q*.09,gap)
 lamps=np.zeros_like(stock);lamps[wallmask]=lamp

 # Actual source first-hit owner tag and opaque worker + semantic mask, same geometry all styles.
 ids=np.rint(data[:,:,11]).astype(np.int32);target=ids>=0
 assert not np.any(target&((kind!=80)|flat|(data[:,:,10]>0))),"target escapes exact outward far wall"
 semantic=np.zeros((h,w),bool);semantic[wallmask]=protected
 alpha=np.zeros((h,w),np.float32); seen={}; radiusErrors=[]
 for i in np.unique(ids[target]):
  r=rows[i];m=ids==i;f=r['front'];x,y,z=p[m].T; theta=f['turn']*np.pi/180
  uu=((x-f['at'][0])*np.cos(theta)-(z-f['at'][2])*np.sin(theta))/f['wide']
  vv=(y-f['at'][1])/f['high']
  if np.any((uu<-.002)|(uu>1.002)|(vv<-.002)|(vv>1.002)):raise AssertionError((i,uu.min(),uu.max(),vv.min(),vv.max()))
  ui=np.clip(np.floor(uu*T).astype(int),0,T-1);vi=np.clip(np.floor(vv*T).astype(int),0,T-1);tile=i+1;tx=tile%NN*T;ty=tile//NN*T
  alpha[m]=A[ty+vi,tx+ui]/255.
  seen[str(i)]=int(m.sum())
 alpha*=~semantic
 alpha*=smooth(75,125,distance)
 opaque=(alpha>0)&target
 assert not np.any(opaque&semantic)
 # exact same stock painter/exposure all arms. Alternative material is coherent over 6-storey main transfer groups and radial pilaster spacing.
 if style:
  m=opaque;x,y,z=p[m].T;dist=distance[m];footprint=md[m];ang=np.arctan2(x,z+140);u=ang*12/(2*np.pi);span=2*np.pi*29/12
  du=np.minimum(footprint*.55,.65);dy=np.minimum(footprint*.55,.65)
  pil=np.abs(fract(u+.5)-.5)*span
  pier=1-smooth(.75-du,.75+du,pil); arris=smooth(.58-du,.58+du,pil)*(1-smooth(1.05-du,1.05+du,pil))
  tier=np.floor(y/19.2);cl=np.floor(u+.5)
  height=fract(y/19.2)*19.2
  belt=box(height,.0,1.65,dy);shadow=box(height,17.25,19.1,dy);crest=box(height,1.53,1.98,dy)
  drift=fract(y/6.4)*6.4; minor=box(drift,0,.38,dy)
  # continuous panel rhythm on broad masonry only; ornamental detail fades before subpixel size.
  a=fract((u+.5)*4)*span/4;vertical=1-smooth(.045,.045+du,np.minimum(a,span/4-a));h0=fract(y/1.6)*1.6;horizontal=1-smooth(.045,.045+dy,np.minimum(h0,1.6-h0));thin=np.maximum(vertical,horizontal)*smooth(.7,.2,footprint)
  if style==1:
   baseA=np.array([.43,.33,.216]);baseB=np.array([.19,.31,.285]);sideA=np.array([.08,.13,.15]);sideB=np.array([.30,.15,.08]);highlight=np.array([.60,.44,.27]); dark=np.array([.055,.08,.09]);
   variation=st(.5,fract(cl*.25+123.25));field=m3(baseA,baseB,variation*.66)
   field=field*(.83+.25*st(.5,fract(tier/4)))[:,None]
   field=m3(field,sideA,pier*.88);field=m3(field,highlight,arris*.65);field=m3(field,sideB,belt*.92);field=m3(field,dark,shadow*.91);field=m3(field,highlight,crest*.9)
  else:
   baseA=np.array([.34,.13,.065]);baseB=np.array([.30,.29,.25]); sideA=np.array([.09,.19,.18]);sideB=np.array([.14,.19,.21]);highlight=np.array([.56,.41,.23]);dark=np.array([.065,.07,.09]);
   field=m3(baseA,baseB,st(.5,fract(tier*.25+cl*.125))*.86);field=m3(field,sideA,pier*.88);field=m3(field,highlight,arris*.60);field=m3(field,sideB,belt*.9);field=m3(field,dark,shadow*.88);field=m3(field,highlight,crest*.92)
  field=field*(1-minor[:,None]*.26)*(1-thin[:,None]*.15);field=field*(.91+.09*np.cos(x*.14+z*.11+y*.08))[:,None]
  stock[m]=m3(stock[m],field,alpha[m]*.88)
 # Equal neutral diagnostic shared palette light, lamp hue and atmosphere. Not production native shader.
 sun=np.array([.71,.64,.30]);light=.34+.54*np.maximum(0,n@sun);haze=smooth(85,760,distance)*.33;sky=np.array([.075,.112,.18]);arr=stock*light[...,None]+lamps;arr=m3(arr,sky,haze)
 Y=np.arange(h)[:,None]/h;bg=m3([.13,.19,.28],[.27,.33,.39],Y);arr=np.where(valid[...,None],arr,bg)
 rgb=np.rint(np.clip(arr,0,1)**(1/2.2)*255).astype(np.uint8)
 return rgb,ids,alpha,semantic,seen,lamps
def sheet(rec,stock,one,two,ids,chosen,label):
 h,w=stock.shape[:2];m=ids>=0;yy,xx=np.where(m)
 if not len(xx):return
 # Choose the same unmodified source-camera crop around densest meaningful target changes.
 # This is a pixel crop, not a narrower/re-aimed camera.
 delta=(np.max(np.abs(stock.astype(np.int16)-chosen.astype(np.int16)),axis=2)>=8)
 integral=np.pad(delta.cumsum(axis=0).cumsum(axis=1),((1,0),(1,0)))
 cw,ch=min(w,300),min(h,260)
 S=integral[ch:,cw:]-integral[:-ch,cw:]-integral[ch:,:-cw]+integral[:-ch,:-cw]
 t,l=np.unravel_index(np.argmax(S),S.shape);rr=l+cw;bb=t+ch
 name=rec['id'].replace('/','-')
 imgs=[Image.fromarray(z) for z in (stock,chosen)]
 canvas=Image.new('RGB',(2112,1280),(15,23,33));D=ImageDraw.Draw(canvas)
 D.text((25,15),'WHITE WARDS / ORIGINAL CYLINDRICAL BANK — MATERIAL REMASTER',font=big,fill=(235,222,186));D.text((25,60),f"{rec['id']} | unchanged original authored FOV {rec['fov']}° | exact current native geometry",font=font,fill=(223,233,242));D.text((25,92),'OFFLINE NATIVE SOURCE CPU PALETTE + LIGHT PROXY — not a gameplay screenshot',font=small,fill=(212,177,125))
 for i,im in enumerate(imgs):
  x=22+i*1056;D.text((x,127),('01 ORIGINAL NATIVE SOURCE','02 '+label)[i],font=font,fill=(225,232,235));canvas.paste(im.resize((1020,637),Image.Resampling.LANCZOS),(x,160));D.rectangle((x+l*1020/w,160+t*637/h,x+rr*1020/w,160+bb*637/h),outline=(220,182,90),width=2)
  crop=im.crop((l,t,rr,bb)); factor=min(860/crop.width,395/crop.height);crop=crop.resize((int(crop.width*factor),int(crop.height*factor)),Image.Resampling.NEAREST if factor>1 else Image.Resampling.LANCZOS)
  D.text((x,809),'MATCHED SOURCE PIXEL CROP · zoomed ×1.5 for review · no camera re-aim',font=small,fill=(220,230,234));canvas.paste(crop,(x,842))
  if i==1:
   diff=np.max(np.abs(stock.astype(np.int16)-chosen.astype(np.int16)),axis=2)>=8
   mask=Image.fromarray(np.where(diff[:,:,None],[228,156,58],[16,25,39]).astype(np.uint8)).resize((151,95),Image.Resampling.NEAREST);D.text((x+870,823),'delta ≥ 8',font=small,fill=(220,230,234));canvas.paste(mask,(x+870,850))
 canvas.save(P/f'{name}-matched-opaque-ward.jpg',quality=92,optimize=True)
reports=[]
for rec in native['receipts']:
 stock,ids,alpha,protect,seen,lamps=preview(rec,0)
 A1,id1,a1,p1,se1,l1=preview(rec,1);A2,id2,a2,p2,se2,l2=preview(rec,2)
 exact=(ids>=0)&(alpha==0);off=ids<0
 stats={}
 for name,cand,ii,aa,pp,ll in [('A',A1,id1,a1,p1,l1),('B',A2,id2,a2,p2,l2)]:
  diff=np.max(np.abs(stock.astype(np.int16)-cand.astype(np.int16)),axis=2)
  assert np.array_equal(ii,ids) and np.array_equal(aa,alpha) and np.array_equal(ll,lamps) and np.array_equal(pp,protect)
  assert not (diff[exact]>0).any() and not (diff[off]>0).any()
  stats[name]={'changed':int((diff>0).sum()),'significant':int((diff>=8).sum()),'max':int(diff.max()),'offTarget':0,'protected':0}
 label='CERAMIC WARD: JADE SPINES / OCHRE TRANSFER BELTS'
 sheet(rec,stock,A1,A2,ids,A1,label)
 nn=rec['id'].replace('/','-')
 for name,z in [('stock',stock),('A',A1),('B',A2)]:Image.fromarray(z).save(W/(nn+'-'+name+'.jpg'),quality=93)
 report={'lens':rec['id'],'eye':rec['eye'],'target':rec['at'],'fov':rec['fov'],'sourceTriangles':rec['triangles'],'sourceContextCells':rec['cells'],'sourceNearCells':rec['nearCells'],'rasterPixelCount':ids.size,'originalFirstHitOwners':len(seen),'originalFirstHitTargetPixels':int((ids>=0).sum()),'sourceProtectedStockPixels':int(exact.sum()),'semanticGuardPixels':int(((ids>=0)&protect).sum()),'opaqueAdmittedPixels':int((alpha>0).sum()),'candidates':stats,'scope':'Matched CPU source first-hit native geometry. Original tint, nominal window and light proxy, actual packed worker guard atlas. Same source eye/geometry/exposure all arms, no gameplay/actual WebGPU claim.'}
 reports.append(report);print(report,flush=True)
(P/'cpu-native-render-proof.json').write_text(json.dumps(reports,indent=2))
