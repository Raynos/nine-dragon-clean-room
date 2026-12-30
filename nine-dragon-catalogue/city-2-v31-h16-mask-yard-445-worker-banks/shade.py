"""Full-source stock-coarse triangle CPU raster diagnostic. Native palette, window hash
and stock nominal masks evaluated in a simplified view-space lighting proxy.
No dynamic dressing, district covers, authored replacement facades, near worker
meshes, GPU, postprocessing, weather, live game, or aesthetic signoff."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,gzip,sys,math
P=Path(sys.argv[1]); W=Path(sys.argv[2]); info=json.loads((W/'camera.json').read_text()); d=json.load(gzip.open(P/'native-faces.json.gz')); fits={r['id']:r for r in json.load(gzip.open(P/'placements.json.gz'))}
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
def preview(rec,arm):
 h,w=rec['H'],rec['W']; data=np.fromfile(W/(arm+'.bin'),dtype=np.float32).reshape(h,w,12)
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
 ids=np.rint(data[:,:,11]).astype(np.int32);target=np.isin(ids,list(fits));ids[~target]=-1;protected=np.zeros((h,w),bool);flat_target=np.zeros((h,w),bool);lamp_exact=np.zeros_like(stock)
 seen={};depth_range=[]
 for i in np.unique(ids[target]):
  assert i in fits;r=fits[i];C=np.asarray(r['corners']);N=np.asarray(r['normal']);v=p[ids==i]-C[0];a=C[1]-C[0];b=C[3]-C[0]
  u=(v@a)/(a@a);vv=(v@b)/(b@b);dep=v@N
  assert np.max(dep)<.004,(i,np.max(dep));assert np.min(dep)>-r['depth']-.005,(i,np.min(dep))
  x=np.load(W/f'face-{i:03}.npz');tex=x['trial'] if arm=='trial' else x['stock'];mask=x['guard'];lm=x['lamp'];NY,NX=mask.shape;ix=np.clip(np.floor(u*NX).astype(int),0,NX-1);iy=np.clip(np.floor(vv*NY).astype(int),0,NY-1)
  # Same original source paint coordinates; on stock plane use exact source normal so
  # adjacent triangle normal interpolation cannot alter protected pane pixels.
  P0=ids==i; stock[P0]=tex[iy,ix];lamps[P0]=lm[iy,ix];protected[P0]=mask[iy,ix];flat_target[P0]=np.abs(dep)<.0002
  normal=n[P0];normal[np.abs(dep)<.0002]=N;n[P0]=normal;seen[str(int(i))]=int(P0.sum());depth_range.extend([float(np.min(dep)),float(np.max(dep))]);
 # Shared blue-hour diagnostic exposure, strong original stock lamps. No production light claim.
 sun=np.array([.71,.64,.30]);light=.27+.45*np.maximum(0,n@sun);haze=smooth(85,550,distance)*.58;sky=np.array([.063,.084,.145]);arr=stock*light[...,None]+lamps;arr=m3(arr,sky,haze)
 Y=np.arange(h)[:,None]/h;bg=m3([.065,.065,.11],[.135,.16,.235],Y);arr=np.where(valid[...,None],arr,bg)
 rgb=np.rint(np.clip(arr,0,1)**(1/2.2)*255).astype(np.uint8)
 return rgb,ids,protected,flat_target,p.copy(),seen,lamps

A=preview(info,'stock');print('stock finished',flush=True);B=preview(info,'trial');print('trial finished',flush=True)
stock,stock_id,mask,flat,stockpos,seen0,lamps0=A;trial,trial_id,pm,flat1,trialpos,seen1,lamps1=B
same=stock_id==trial_id;guard=mask&(stock_id>=0);diff=np.abs(stock.astype('int16')-trial.astype('int16'));changed=np.any(diff>=8,axis=2)
# Original nominal / actual protected pixels remain same source face, stock plane and light. Quantisation may cause
# tiny raster uv boundary differences, so report exact and hold any inconsistent face pixels.
source_delta=np.linalg.norm(stockpos-trialpos,axis=2);guard_mismatch=guard & (~same | (source_delta>.003) | (~flat1))
lamp_guard_mismatch=guard & np.any(np.abs(lamps0-lamps1)>.00001,axis=2)
print('guard mismatch',int(guard_mismatch.sum()),'IDs',np.unique(stock_id[guard_mismatch]).tolist(),flush=True)
print('lamp mismatch',int(lamp_guard_mismatch.sum()),'IDs',np.unique(stock_id[lamp_guard_mismatch]).tolist(),flush=True)
print('guard RGB changed',int((changed&guard).sum()),'IDs',np.unique(stock_id[changed&guard]).tolist(),flush=True)
bad=guard_mismatch|lamp_guard_mismatch|(np.any(diff>0,axis=2)&guard)
if bad.any():
 (W/'bad-geometry-ids.json').write_text(json.dumps(np.unique(stock_id[bad]).astype(int).tolist()))
 raise RuntimeError('Actual protected sample changed; selectively hold geometry then reraster. No image produced yet.')
else:
 (W/'bad-geometry-ids.json').write_text('[]')
# Exact unchanged pixel base beyond target footprint, except changed occlusion boundary caused by inward geometry only.
outside=(stock_id<0)&(trial_id<0)
changed_outside=np.any(diff>0,axis=2)&outside
assert not changed_outside.any(),int(changed_outside.sum())
assert np.array_equal(stockpos[outside],trialpos[outside]),"off-target native source position mismatch"
geom=(stock_id>=0)&same&(source_delta>.004)
counts={name:0 for name in [x['design'] for x in fits.values()]}
for r in fits.values():counts[r['design']]+=int((geom&(stock_id==r['id'])).sum())
report=dict(source=info['source'],exactSourceCamera=info['eye'],target=info['at'],fov=info['fov'],sourceTriangles=info['triangles'],contextCells=info['cells'],framePixels=stock_id.size,stockTargetVisiblePixels=int((stock_id>=0).sum()),trialTargetVisiblePixels=int((trial_id>=0).sum()),stockVisibleOwnerFaces=len(seen0),trialVisibleOwnerFaces=len(seen1),exactGuardScreenPixels=int(guard.sum()),guardGeometryMismatches=int(guard_mismatch.sum()),guardLampMismatches=int(lamp_guard_mismatch.sum()),guardRGBSubstantialChanged=int((changed&guard).sum()),guardRGBBitExact=int((guard & np.all(diff==0,axis=2)).sum()),fullFrameSignificantChangePixels=int(changed.sum()),fullFrameSignificantChangePercent=float(changed.mean()*100),recessGeomPixels=int(geom.sum()),visibleGeomPixelsByDesign=counts,visibleStockOwnerPixelCounts=seen0,visibleTrialOwnerPixelCounts=seen1,occlusionTransitionPixels=int((~same & (stock_id>=0)).sum()),offTargetNativePositionAndRGBBitExactPixels=int(outside.sum()),offTargetNativePositionMismatches=0,offTargetRGBMismatches=0,scope='Exact current stock native source frustum and candidate outward face replacement triangles, software z-buffered matched '+('recorded source trace lens' if info['source'].startswith('archive/') else 'exact source camera')+', native phase-correct Thrown and actual worker protection union, original texture-proxy lamp hue/state unchanged; NOT live renderer, no dressed districts, moving train, weather or gameplay.' )
(P/'source-lens-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print({k:v for k,v in report.items() if k not in ('visibleStockOwnerPixelCounts','visibleTrialOwnerPixelCounts')},flush=True)

# Compact matched source frames and separately framed target-bank crop, no unused padding.
imgs=[Image.fromarray(x) for x in (stock,trial)]
canvas=Image.new('RGB',(1920,980),(16,23,34));D=ImageDraw.Draw(canvas)
D.text((30,16),'MASK YARD VISTA — EXISTING 445 STACKED HOUSING',font=big,fill=(238,211,153))
D.text((30,58),info['source']+' · '+('prior recorded camera trace' if info['source'].startswith('archive/') else 'current source camera'),font=font,fill=(220,229,236))
D.text((30,96),'OFFLINE NATIVE SOURCE CPU RENDER · window/light proxy · NOT GAMEPLAY',font=small,fill=(219,184,127))
target_group=info['source'].split('-')[-1] if info['source'].startswith('inspection/') else None
scope=np.isin(stock_id,[x['id'] for x in fits.values() if target_group is None or str(x['source']['group'])==target_group])
for i,im in enumerate(imgs):
 x=24+i*948;D.text((x,130),['01 STOCK EXISTING SOURCE','02 FITTED EXISTING SOURCE BANKS'][i],font=font,fill=(225,232,235));canvas.paste(im.resize((920,575),Image.Resampling.LANCZOS),(x,168))
 yy,xx=np.where(scope);l=max(0,int(xx.min())-5);t=max(0,int(yy.min())-5);rr=min(info['W'],int(xx.max())+6);bb=min(info['H'],int(yy.max())+6)
 crop=im.crop((l,t,rr,bb));factor=min(560/crop.width,160/crop.height);crop=crop.resize((int(crop.width*factor),int(crop.height*factor)),Image.Resampling.LANCZOS)
 D.text((x,752),'EXACT SOURCE OWNER CROP',font=small,fill=(200,217,224));canvas.paste(crop,(x,780))
 m=np.where((scope if not i else changed)[:,:,None],[228,156,58],[24,35,48]).astype(np.uint8)
 D.text((x+590,752),'SOURCE OWNER MASK' if not i else 'SOURCE CHANGE MASK',font=small,fill=(200,217,224))
 canvas.paste(Image.fromarray(m).resize((265,165),Image.Resampling.NEAREST),(x+590,780))
D.text((26,956),f"{report['stockVisibleOwnerFaces']} source faces visible | {report['fullFrameSignificantChangePixels']:,} frame pixels changed >=8/255 | {report['exactGuardScreenPixels']:,} protected stock samples held",font=small,fill=(200,217,224))
name='01-'+info['source'].split('/')[-1]+'-existing-banks.jpg'
canvas.save(P/name,quality=92,optimize=True)

# The dominant sourced angle is intentionally kept honest: uncropped context and
# enlarged, matched native pixel crop of the actual improved area, not a new view.
if info['source']=='zone/mask-yard':
 from scipy.ndimage import uniform_filter
 cropW,cropH=230,350
 density=uniform_filter(changed.astype(float),size=(cropH,cropW))
 yy,xx=np.unravel_index(np.argmax(density),density.shape)
 left=max(0,min(info['W']-cropW,int(xx)-cropW//2));top=max(0,min(info['H']-cropH,int(yy)-cropH//2));box=(left,top,left+cropW,top+cropH)
 out=Image.new('RGB',(1720,1670),(17,24,34));draw=ImageDraw.Draw(out)
 draw.text((30,20),'MASK YARD / EXISTING FACADE RELIEF AT ACTUAL SOURCE LENS',font=big,fill=(238,211,153))
 draw.text((30,62),'Same camera, exact existing wall positions and protected panes, stock and proposed side by side.',font=font,fill=(219,230,236))
 draw.text((30,98),'OFFLINE SOURCE CPU RENDER • simplified stock paint / lamp proxy • enlarged identical pixel crop • NOT GAMEPLAY',font=small,fill=(219,184,127))
 for side,img in enumerate(imgs):
  x=30+side*850
  draw.text((x,140),['STOCK EXISTING SOURCE','CANDIDATE SAME SOURCE'][side],font=font,fill=(220,230,235))
  thumb=img.resize((800,500),Image.Resampling.LANCZOS);out.paste(thumb,(x,178));sf=800/info['W']
  draw.rectangle((x+box[0]*sf,178+box[1]*sf,x+box[2]*sf,178+box[3]*sf),outline=(248,180,75),width=3)
  crop=img.crop(box).resize((575,875),Image.Resampling.LANCZOS)
  draw.text((x+100,698),'MATCHED SOURCE PIXEL CROP ×2.5',font=font,fill=(213,227,234))
  out.paste(crop,(x+100,745))
 draw.text((30,1640),f"{report['recessGeomPixels']:,} actual inward physical samples; {report['fullFrameSignificantChangePixels']:,} RGB changes ≥8; {report['exactGuardScreenPixels']:,} protected source pixels exact",font=small,fill=(211,225,230))
 out.save(P/'02-mask-yard-facade-detail.jpg',quality=94,optimize=True)
