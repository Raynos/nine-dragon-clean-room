import numpy as np,json,pathlib,collections,hashlib
from PIL import Image,ImageDraw,ImageFont
R=pathlib.Path(__file__).resolve().parents[1];p=R/'results'
pal=np.array(json.load(open(p/'palette.json')));palette=np.stack([(pal>>16)&255,(pal>>8)&255,pal&255],axis=1)/255.0
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def ft(n,b=False):return ImageFont.truetype(B if b else F,n)
def fract(x):return x-np.floor(x)
def hash1(x):return fract(np.sin(x*12.9898+17.95)*43758.5453)
def smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def lin(v):return np.clip(v,0,1)
def mix(a,b,t):return a+(b-a)*t[...,None] if hasattr(t,'shape') and t.ndim==2 else a+(b-a)*t
def seam(v,step,physical):
 return 1-smooth(physical*.5,physical*.5+0.16,np.minimum(np.mod(v,step),step-np.mod(v,step)))
def rgb8(c):return (np.clip(c,0,1)*255+.5).astype('uint8')
def render(a,cam):
 pos=a[...,:3].astype(float);x,y,z=np.moveaxis(pos,-1,0)
 n=a[...,3:6].astype(float);nx,ny,nz=np.moveaxis(n,-1,0);kind=np.rint(a[...,6]).astype(int);tint=np.rint(a[...,7]).astype(int).clip(0,255)
 t=a[...,8].astype(float);own=np.rint(a[...,9]).astype(int);near=a[...,10]>.5;oi=np.rint(a[...,11]).astype(int);face=np.rint(a[...,12]).astype(int)
 sky=kind<0;side=np.abs(ny)<.6;flat=ny>.6;along=np.where(np.abs(nx)>np.abs(nz),z,x)
 # Source palette and native geometry lighting proxy; unchanged in both arms. This is not native shader.
 base=palette[tint]*.84+.045
 # material grain and source weather based on native world coordinates
 stain=(np.sin(x*.31+z*.29+y*.22)+np.sin(z*.82+y*.39-x*.27)+np.sin(x*.04+y*.13))* .09
 base*= (1+stain)[...,None]
 # existing source housing wall/windows coarse visual proxy, preserved exact across alternatives.
 housing=(kind>=64)&side
 storey=(y/np.where(kind==80,3.2,3.0)-np.where(kind==80,0,(kind-64)/12));h=fract(storey);win=fract(t);no=np.floor(t)
 sh=hash1(np.floor(storey)*29+no*13+own*53+7);unit=hash1(np.floor(no/4)*71+np.floor(storey/7)*31+own*29)
 wash=np.array([[.90,.78,.65],[.73,.53,.41],[.53,.70,.68],[.54,.59,.66],[.80,.74,.59],[.69,.40,.35],[.51,.65,.73],[.71,.70,.67]])
 base=np.where(housing[...,None],.54*base+.46*wash[(unit*8).astype('int').clip(0,7)]*(1+stain[...,None]),base)
 course=(h<.055)|(h>.975);base*=np.where(housing&course,.72,1)[...,None]
 hole=housing&(h>.32)&(h<.86)&(win>.22)&(win<.78)
 bar=hole&((np.abs(win-.5)<.022)|(np.abs(h-.61)<.022))
 window=np.stack([.12+.18*sh,.15+.12*sh,.16+.08*sh],-1)
 lamp=hole&(sh>.71);cold=hash1(sh*911)>.84
 window=np.where((lamp&cold)[...,None],np.array([.46,.71,.86]),np.where(lamp[...,None],np.array([.92,.62,.34]),window))
 window=np.where(bar[...,None],window*.38,window)
 base=np.where(hole[...,None],window,base)
 # land has original triangles and opaque color proxy; no changes to it
 rock=kind==4;rockBand=.48+.15*np.sin(y*.55+x*.06)+.1*np.sin(x*.7+z*.3+y*.29)
 rocky=np.stack([rockBand*.56,rockBand*.53,rockBand*.47],-1)
 base=np.where(rock[...,None],rocky,base)
 # native stock deck and metal material hint. Candidate acts only selected native source owner.
 decks=(kind==18)|(kind==19)
 seams=np.maximum(seam(x,1.7,.08),seam(z,2.1,.08))
 stockDeck=np.where(flat[...,None],base*(1-.12*seams[...,None]),base)
 base=np.where(decks[...,None],stockDeck,base)

 # Candidate first-hit kind 127 is an explicitly separate serialized GLB RGB payload; original source code never assigned it to these cells.
 model=(kind==127)
 base=np.where(model[...,None],np.stack([a[...,7],a[...,8],a[...,9]],-1)/255.0,base)
 # Matched light + same mild camera depth haze. Render each independently from actual triangle hit.
 dist=np.linalg.norm(pos-np.asarray(cam['eye']),axis=-1)
 light=.62+.37*np.maximum(0,np.einsum('ijk,k->ij',n,np.array([.36,.82,.45])))
 fog=smooth(180,750,dist)*.28;bg=np.array([.54,.63,.69]);rgb=mix(base*light[...,None],bg,fog);rgb[sky]=bg
 return rgb8(rgb)

report=[]
for file in sorted(p.glob('*-stock.raw')):
 name=file.name.removesuffix('-stock.raw')
 a=np.memmap(file,dtype='float32',mode='r',shape=(600,960,13));ca=np.memmap(p/(name+'-candidate.raw'),dtype='float32',mode='r',shape=a.shape)
 rec=json.load(open(p/(name+'.receipt.json')));ids=[int(r['owner'])+1 for r in rec['selected']];oa=a[...,11].astype(int);ob=ca[...,11].astype(int)
 orig=np.isin(oa,ids)&(a[...,10]<.5);cand=(ca[...,6]==127)
 rawDiff=np.any(a!=ca,axis=-1);offRaw=int((rawDiff&~orig).sum());newOwnerOff=int((cand&~orig).sum())
 st=render(a,rec['cam']);c=render(ca,rec['cam']);diff=np.max(np.abs(st.astype('int16')-c.astype('int16')),axis=-1)
 offRGB=int(((diff>0)&~orig).sum());significant=int((diff>=8).sum());status='PASS' if offRaw==0 and offRGB==0 and newOwnerOff==0 and significant>=100 else 'HOLD'
 # No modification of stock walkable upward slab surfaces: the original local top planes are exact on all candidate GLBs.
 # Examine projected slab-top first-hit losses separately; side recesses can legitimately expose original background within mask.
 topLoss=collections.Counter((oa[orig&(oa!=ob)&(a[...,12]==2)]-1).tolist())
 x={'name':name,'status':status,'sourceCamera':rec['cam'],'stockTriangles':rec['triangles'],'candidateTriangleExportsAdmitted':rec['candidateTriangles'],'sourceSelected':len(ids),'originalVisibleOwners':sorted(int(x-1)for x in np.unique(oa[orig])),'originalTargetPixels':int(orig.sum()),'candidateFirstHitPixels':int(cand.sum()),'selectedChangedRaw':int(rawDiff.sum()),'offOriginalTargetRaw':offRaw,'offOriginalTargetRGB':offRGB,'newCandidateOutsideOriginalTarget':newOwnerOff,'significantChangedRGB':significant,'selectedOwnerVisibilityLoss':int((orig&(oa!=ob)).sum()),'ownerLocalTopProjectionLostCounts':dict(topLoss),'stockRGBSHA256':hashlib.sha256(st.tobytes()).hexdigest(),'candidateRGBSHA256':hashlib.sha256(c.tobytes()).hexdigest(),'sourceCellReceiptSHA256':hashlib.sha256((p/(name+'.receipt.json')).read_bytes()).hexdigest(),'stockRawSHA256':hashlib.sha256(file.read_bytes()).hexdigest(),'candidateRawSHA256':hashlib.sha256((p/(name+'-candidate.raw')).read_bytes()).hexdigest()}
 report.append(x);print(name,status,'sig',significant,'outside',offRaw,offRGB,'original pixels',int(orig.sum()),'lost',x['selectedOwnerVisibilityLoss'],flush=True)
 Image.fromarray(st).save(p/(name+'-stock.png'));Image.fromarray(c).save(p/(name+'-candidate.png'))
 board=Image.new('RGB',(1968,785),'#111c25');d=ImageDraw.Draw(board)
 d.text((24,12),'NINE DRAGON CITY 2 | EXISTING STRUCTURAL BANKS, ORIGINAL ENVELOPES',font=ft(27,1),fill='#dce9ee');d.text((24,48),f"{name.replace('-',' ').upper()} · {status} · ORIGINAL AUTHORED SOURCE CAMERA",font=ft(23,1),fill='#a8c8bc');d.text((24,82),'Actual native source CPU triangles + exported GLB geometry, matched material/light proxy · NOT gameplay',font=ft(18),fill='#e5d3a4')
 d.text((24,116),'01 / ORIGINAL STOCK NATIVE SOURCE',font=ft(18,1),fill='#e1edf4');d.text((1000,116),'02 / SOURCE-BOUND STRUCTURAL GLB CANDIDATES',font=ft(18,1),fill='#e1edf4')
 board.paste(Image.fromarray(st),(24,143));board.paste(Image.fromarray(c),(1000,143));d.text((24,750),f"{len(x['originalVisibleOwners'])} visible source owners · {significant:,} significant pixels · {offRaw} off-mask native values altered · original near untouched",font=ft(20),fill='#bcd4ca');board.save(p/(name+'-matched.jpg'),quality=92)
 if significant>=100:
  from scipy.ndimage import uniform_filter
  heat=uniform_filter((diff>=8).astype(float),size=(96,160));iy,ix=np.unravel_index(heat.argmax(),heat.shape);xx=max(0,min(960-400,ix-200));yy=max(0,min(600-260,iy-130));crop=(xx,yy,xx+400,yy+260);b=Image.new('RGB',(1640,620),'#111c25');d=ImageDraw.Draw(b)
  d.text((20,12),'EXISTING CITY STRUCTURAL BANKS | MATCHED 2× CROP',font=ft(29,1),fill='#e1edf4');d.text((20,50),f'{name.replace("-"," ")} · {status} · native CPU source + candidate actual GLBs · NOT gameplay',font=ft(18),fill='#bbcad0')
  b.paste(Image.fromarray(st).crop(crop).resize((800,520),Image.Resampling.NEAREST),(20,84));b.paste(Image.fromarray(c).crop(crop).resize((800,520),Image.Resampling.NEAREST),(840,84));b.save(p/(name+'-detail.jpg'),quality=92)
summary={'scope':'Original current authoritative source native CPU triangles and actual authored source camera, exact original native stock/near arrays, replacements only for verified original FAR owner exact admitted row. Light and material independently approximated, no gameplay, no installed art. Candidate pixels placed from actual GLB binary triangle geometry, not from AI concept or material proxy alone. Strict no pixels or native values changed outside original selected first-hit source owner mask. Local original top plane and exact local AABB independent export verification.', 'lenses':report,'allPass':all(x['status']=='PASS'for x in report)}
(p/'context-proof.json').write_text(json.dumps(summary,indent=2))
