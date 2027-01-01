"""Full-source stock-coarse triangle CPU raster diagnostic. Native palette, window hash
and stock nominal masks evaluated in a simplified view-space lighting proxy.
No dynamic dressing, district covers, authored replacement facades, near worker
meshes, GPU, postprocessing, weather, live game, or aesthetic signoff."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,gzip,sys,math
ROOT=Path(sys.argv[1]); P=ROOT/'publish'; W=ROOT/'work'; native=json.loads((P/'office-native-source-receipt.json').read_text()); d=json.load(gzip.open(P/'office-owner-and-pane-register.json.gz')); rows=d['rows']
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


 # Native code25 actual source material logic, unlike a flat palette proxy.
 # The original pane and 2-pane desk phases are evaluated from source tone coordinates.
 office=(kind==25)&(~flat)&valid
 wx,wy,wz=p[office].T;nx,ny,nz=n[office].T
 along=np.where(np.abs(nx)>np.abs(nz),wz,wx);ownO=own[office]; dist=distance[office];fp=md[office]
 col=np.floor(along/1.6);row=np.floor(wy/3.8);u=fract(along/1.6);v=fract(wy/3.8);tone=pcg(col+row*131+ownO*17+500);desk=pcg(np.floor(along/3.2)+9000+row*37+ownO*13)
 afar=smooth(40,220,dist)
 # Source look.ts line() (integer grid) with analytic pixel footprint proxy, not native derivatives.
 off=np.abs(fract(along/1.6-.5)-.5);ww=np.maximum(.004,fp/1.6)
 line0=(1-smooth(.04,ww+.04,off))*(1-smooth(.12,.5,ww))
 frames=st(.1,v)*(1-line0)
 glass=m3([.026,.034,.044],[.13,.125,.16],smooth(.35,1,v)*(tone*.8+.2))
 # Exact source candidate requires original desk unlit, source physical floor/mullion edges held.
 ids=np.rint(data[:,:,11]).astype(np.int32);target=ids>=0;assert not np.any(target&(~office|(data[:,:,10]>0))),"target scope leaked"
 selected=target[office]
 edgeX=np.minimum(u,1-u)*1.6;edgeY=np.minimum(v*3.8-.38,(1-v)*3.8);margin=np.maximum(.11,.064+fp*.5)
 physical=(edgeX>margin)&(edgeY>margin)
 alpha=smooth(margin,margin+.10,edgeX)*smooth(margin,margin+.10,edgeY)*smooth(75,135,dist)*selected*(desk<.88)*physical
 if style:
  cl=np.floor(col/6);major=np.floor(row/4);recess=(col%6==0)|(col%6==5)
  transfer=row%4==0
  # Reflection gradient follows world vertical storey rather than new painted windows. Grouped dark glass reads as a real recessed curtain wall.
  bank=fract(cl*.25+major*.125)
  if style==1:
   # Mineral/celadon green-blue glass banks with copper reflections on broad tiers.
   cold=m3([.018,.044,.058],[.20,.30,.36],smooth(.15,.95,v))
   amber=m3([.034,.027,.022],[.30,.205,.106],smooth(.10,.92,v))
   reflected=m3(cold,amber,st(.75,bank)*.80)
   reflected=reflected*(.64+tone*.46)[:,None]
   reflected*=np.where(recess,.34,1)[:,None]
   reflected*=np.where(transfer,.55+v*.28,1)[:,None]
   reflected+=((v>.82)*(.03+.035*tone)*(~recess))[:,None]*[.92,.96,1]
  else:
   cold=m3([.042,.085,.108],[.47,.61,.72],smooth(.05,.95,v))
   amber=m3([.10,.064,.027],[.76,.43,.18],smooth(.05,.88,v))
   reflected=m3(cold,amber,st(.50,bank)*.90)
   reflected=reflected*(.58+tone*.55)[:,None]
   reflected*=np.where(recess,.19,1)[:,None]
   reflected*=np.where(transfer,.38+v*.30,1)[:,None]
   reflected+=((v>.82)*(.03+.04*tone)*(~recess))[:,None]*[1,.88,.70]
  # Same source glass original identity and phase; explicit daylight reflected energy, not light emission.
  trial=m3(glass,reflected,.6425 if style==1 else .92)
  glass=m3(glass,trial,alpha*.92)
 # Preserve source frame/glass weighting and original paint material.
 paint=palette[np.clip(tint[office],0,len(palette)-1)]
 stock[office]=m3(paint*(1-afar*.55)[:,None],glass,mix(frames,.95,afar*.6)*.88)
 un=np.floor(coord[office]);floor0=np.floor(wy/3-(25-64)/12);who=pcg(np.floor(un/2)+floor0*29+ownO*53+7)
 hue=pcg(who*911);bright=pcg(who*377);warm=m3([1,.5,.2],[1,.7,.4],bright)
 lamp=m3(warm,[.6,.85,1],st(.84,hue))*(bright*1.5+.7)[:,None]
 # Simplified source room lamp display proxy, same emission in stock and trial; source GPU path is unchanged.
 officeLight=st(.88,desk)*frames;lamps[office]=lamp*officeLight[:,None]*.55*.55
 am=np.zeros((h,w),np.float32);am[office]=alpha
 litmask=np.zeros((h,w),bool);litmask[office]=desk>=.88
 physmask=np.zeros((h,w),bool);physmask[office]=physical
 assert not np.any((am>0)&(litmask|~physmask|~target))
 sourceTone=np.zeros((h,w),np.float32);sourceTone[office]=tone;sourceDesk=np.zeros((h,w),np.float32);sourceDesk[office]=desk
 sun=np.array([.71,.64,.30]);light=.34+.54*np.maximum(0,n@sun);haze=smooth(85,760,distance)*.33;sky=np.array([.075,.112,.18]);arr=stock*light[...,None]+lamps;arr=m3(arr,sky,haze)
 Y=np.arange(h)[:,None]/h;bg=m3([.13,.19,.28],[.27,.33,.39],Y);arr=np.where(valid[...,None],arr,bg)
 rgb=np.rint(np.clip(arr,0,1)**(1/2.2)*255).astype(np.uint8)
 return rgb,ids,am,litmask,physmask,lamps,sourceTone,sourceDesk
def sheet(rec,stock,cand,ids,label):
 h,w=stock.shape[:2];m=ids>=0;yy,xx=np.where(m)
 if not len(xx):return
 delta=(np.max(np.abs(stock.astype(np.int16)-cand.astype(np.int16)),axis=2)>=8)
 integ=np.pad(delta.cumsum(axis=0).cumsum(axis=1),((1,0),(1,0)));cw,ch=min(w,320),min(h,260)
 S=integ[ch:,cw:]-integ[:-ch,cw:]-integ[ch:,:-cw]+integ[:-ch,:-cw]
 t,l=np.unravel_index(np.argmax(S),S.shape);rr=l+cw;bb=t+ch
 imgs=[Image.fromarray(z) for z in (stock,cand)];canvas=Image.new('RGB',(2112,1280),(15,23,33));D=ImageDraw.Draw(canvas)
 D.text((25,15),'ORIGINAL OFFICE TOWERS / GLAZED STRUCTURAL BAYS',font=big,fill=(235,222,186));D.text((25,60),f"{rec['id']} | unchanged original authored FOV {rec['fov']}° | exact current native geometry",font=font,fill=(223,233,242));D.text((25,92),'OFFLINE NATIVE SOURCE CPU PALETTE + LIGHT PROXY — not gameplay',font=small,fill=(212,177,125))
 for i,im in enumerate(imgs):
  x=22+i*1056;D.text((x,127),('01 ORIGINAL NATIVE OFFICE GLASS PROXY','02 '+label)[i],font=font,fill=(225,232,235));canvas.paste(im.resize((1020,637),Image.Resampling.LANCZOS),(x,160));D.rectangle((x+l*1020/w,160+t*637/h,x+rr*1020/w,160+bb*637/h),outline=(220,182,90),width=2)
  crop=im.crop((l,t,rr,bb));factor=min(860/crop.width,395/crop.height);crop=crop.resize((int(crop.width*factor),int(crop.height*factor)),Image.Resampling.NEAREST if factor>1 else Image.Resampling.LANCZOS)
  D.text((x,809),'MATCHED SOURCE PIXEL CROP · zoomed ×1.5 for review · no camera re-aim',font=small,fill=(220,230,234));canvas.paste(crop,(x,842))
  if i==1:
   mask=Image.fromarray(np.where(delta[:,:,None],[228,156,58],[16,25,39]).astype(np.uint8)).resize((151,95),Image.Resampling.NEAREST);D.text((x+870,823),'delta ≥ 8',font=small,fill=(220,230,234));canvas.paste(mask,(x+870,850))
 canvas.save(P/f"{rec['id'].replace('/','-')}-matched-office.jpg",quality=92,optimize=True)
reports=[]
for rec in native['receipts']:
 stock,ids,alpha,lit,physical,lamps,tone,desk=preview(rec,0)
 a,id1,aa,l1,p1,m1,t1,d1=preview(rec,1);b,id2,ab,l2,p2,m2,t2,d2=preview(rec,2)
 target=ids>=0;off=~target;guard=target&(alpha==0);stats={}
 for name,cand,ii,aaa,ll,pp,mm,tt,dd in [('A',a,id1,aa,l1,p1,m1,t1,d1),('B',b,id2,ab,l2,p2,m2,t2,d2)]:
  diff=np.max(np.abs(stock.astype(np.int16)-cand.astype(np.int16)),axis=2)
  assert np.array_equal(ii,ids) and np.array_equal(aaa,alpha) and np.array_equal(ll,lit) and np.array_equal(pp,physical) and np.array_equal(mm,lamps) and np.array_equal(tt,tone) and np.array_equal(dd,desk)
  assert not np.any(diff[guard]) and not np.any(diff[off]) and not np.any(diff[target&lit])
  stats[name]={'changed':int((diff>0).sum()),'significant':int((diff>=8).sum()),'peak':int(diff.max()),'offTarget':0,'guard':0,'litPixelsChanged':0}
 name=rec['id'].replace('/','-')
 if int(target.sum())>=1000:sheet(rec,stock,b,ids,'STACKED CURTAIN WALL: BRONZE / STEEL REFLECTIONS')
 for label,z in [('stock',stock),('A',a),('B',b)]:Image.fromarray(z).save(W/(name+'-'+label+'.jpg'),quality=93)
 report={'lens':rec['id'],'eye':rec['eye'],'target':rec['at'],'fov':rec['fov'],'sourceTriangles':rec['triangles'],'contextCells':rec['cells'],'nearCells':rec['nearCells'],'nativeTargetFirstHitOwners':len(np.unique(ids[target])),'nativeTargetFirstHitPixels':int(target.sum()),'sourceStockLitTargetPixels':int((target&lit).sum()),'sourcePhysicalFrameGuardPixels':int((target&~physical).sum()),'allProtectedStockTargetPixels':int(guard.sum()),'opaqueAdmittedUnlitPanePixels':int((alpha>0).sum()),'candidates':stats,'scope':'Current actual original source triangles and same authored camera, CPU stock officePane material/desk/pane phase approximation, same unchanged source lamp proxy, no actual WebGPU or gameplay'}
 reports.append(report);print(report,flush=True)
(P/'office-cpu-native-render-proof.json').write_text(json.dumps(reports,indent=2))
