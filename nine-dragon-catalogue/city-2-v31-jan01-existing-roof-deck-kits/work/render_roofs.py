import numpy as np, json, pathlib, collections, hashlib
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
ROOT=pathlib.Path(__file__).resolve().parents[1];p=ROOT/'results'
eligible={x['owner']:x for x in json.load(open(p/'eligible.json'))};pal=np.array(json.load(open(p/'palette.json')))
palette=np.stack([(pal>>16)&255,(pal>>8)&255,pal&255],axis=1)/255.0
roofrows=json.load(open(p/'roof-rows.json'))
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
def render(a,cam,selected):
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
 # Roof tops / fascia material candidate: local owner coordinates, exact source geometry unchanged.
 # All selected source owners independently first-hit. Native roofTag will carry exact source dimensions.
 scope=np.isin(oi,np.array(list(selected))+1)&~near&decks&(np.isin(face,[0,1,2,4,5]))
 candidate=base.copy();u=np.zeros_like(x);v=np.zeros_like(y);width=np.zeros_like(x);height=np.zeros_like(x);seed=np.zeros_like(x)
 for owner in np.unique(oi[scope]):
  m=(oi==owner)&scope;e=eligible[owner-1];cx,cy,cz=e['center'];hx,hy,hz=e['half'];angle=np.deg2rad(e['yaw']);cs,sn=np.cos(angle),np.sin(angle)
  lx=(x[m]-cx)*cs-(z[m]-cz)*sn; lz=(x[m]-cx)*sn+(z[m]-cz)*cs;ly=y[m]-cy;f=face[m]
  u[m]=np.where((f==0)|(f==1),lz+hz,lx+hx);v[m]=np.where(f==2,lz+hz,ly+hy)
  width[m]=np.where((f==0)|(f==1),2*hz,2*hx);height[m]=np.where(f==2,2*hz,2*hy)
  seed[m]=hash1(owner*.083+e['tint']*1.09)
 # Antialias style at the actual source pixel footprint (local mesh metric). For CPU, conservative blur 0.18–0.8m. Use max derivative only on same owner.
 du=np.zeros_like(u);dv=np.zeros_like(v)
 for axis in [0,1]:
  for step in [-1,1]:
   equal=np.roll(oi,step,axis)==oi;equal&=np.roll(face,step,axis)==face
   du=np.maximum(du,np.where(equal,np.abs(u-np.roll(u,step,axis)),0))
   dv=np.maximum(dv,np.where(equal,np.abs(v-np.roll(v,step,axis)),0))
 def sline(coord,spacing,width0,foot):
  d=np.minimum(np.mod(coord,spacing),spacing-np.mod(coord,spacing))
  return (1-smooth(width0*.5,width0*.5+np.clip(foot,.08,.85),d))*(1-smooth(spacing*.18,spacing*.43,foot))
 def stripe(a,b,q,aa):return smooth(a-aa,a+aa,q)*(1-smooth(b-aa,b+aa,q))
 top=scope&(face==2)&flat
 fascia=scope&(face!=2)&side
 # Vary the construction material by the stock owner's original palette/seed, not arbitrary luminous colors.
 # Meter-sized slates with broad waterproofing sections, darker drainage rails, warmer old patches.
 pattern=hash1(np.floor(u/5.4)*15+np.floor(v/7.1)*73+seed*137)
 deepPattern=hash1(np.floor(u/16.2)*33+np.floor(v/21.3)*89+seed*167)
 su=sline(u+.8,5.4,.24,du);sv=sline(v+.4,7.1,.28,dv)
 deep=np.maximum(sline(u,16.2,.52,du),sline(v,21.3,.52,dv))
 edgeDist=np.minimum.reduce([u,width-u,v,height-v]);edge=(1-smooth(.12,.66+np.maximum(du,dv),edgeDist))
 edge2=(1-smooth(.62,.86+np.maximum(du,dv),edgeDist))*(1-edge)
 paletteRoof=np.array([[.39,.55,.47],[.72,.62,.43],[.36,.49,.62],[.63,.55,.41],[.39,.57,.51],[.70,.49,.34]])
 dye=paletteRoof[np.clip((seed*6).astype(int),0,5)]
 # field only: maintain stock color identity, but roof becomes legible patchwork of bands.
 field=.46*base+.54*dye
 field*=((.73+.48*pattern)*(1+.30*(deepPattern-.5)))[...,None]
 field=np.where(((pattern>.83)&(deepPattern>.45))[...,None],.55*field+.45*np.array([.64,.58,.46]),field)
 field=field*(1-.32*np.maximum(su,sv)[...,None])
 field=field*(1-.34*deep[...,None])
 field=field*(1-.46*edge[...,None])+edge2[...,None]*np.array([.075,.07,.058])
 # oxidized standing seam panels with a continuous rain channel and repaired large 8.4m runs
 metal=(kind==19)
 metalRow=hash1(np.floor(u/4.2)*41+np.floor(v/8.4)*17+seed*149)
 metalSeam=sline(u,2.1,.19,du);metalRun=sline(v,8.4,.31,dv)
 metalColor=np.array([[.30,.48,.48],[.40,.49,.60],[.55,.32,.23],[.48,.49,.43],[.36,.46,.52],[.48,.36,.27]])[np.clip((seed*6).astype(int),0,5)]
 mf=(.48*base+.52*metalColor)*(.71+.57*metalRow)[...,None]
 mf=mf*(1-.39*metalSeam[...,None])*(1-.38*metalRun[...,None])*(1-.43*edge[...,None])
 field=np.where(metal[...,None],mf,field)
 # fascia: broad lower shadow, top coping/edge trim, large expansion-joint bays. No fake holes.
 hv=np.clip(v/np.maximum(height,.001),0,1);fseam=sline(u,7.2,.22,du)
 fbay=hash1(np.floor(u/7.2)*17+seed*53);coping=smooth(.76,.95,hv);soffit=1-smooth(.05,.29,hv)
 fasciaField=(.63*base+.37*dye)*(.64+.42*fbay)[...,None]
 fasciaField=fasciaField*(1-.39*fseam[...,None])*(1-.36*soffit[...,None])+coping[...,None]*np.array([.09,.086,.073])
 facadeMetal=.77*base+.23*metalColor
 fasciaField=np.where(metal[...,None],facadeMetal*(1-.24*fseam[...,None])*(1-.23*soffit[...,None])+coping[...,None]*np.array([.07,.07,.064]),fasciaField)
 dist=np.linalg.norm(pos-np.asarray(cam['eye']),axis=-1)
 fade=smooth(62,102,dist)*.98
 candidate=np.where(top[...,None],mix(base,field,fade),candidate)
 candidate=np.where(fascia[...,None],mix(base,fasciaField,fade*.9),candidate)
 # common directional source approximation and mild camera depth haze. Stock masks stay exact.
 light=.62+.37*np.maximum(0,np.einsum('ijk,k->ij',n,np.array([.36,.82,.45])))
 fog=smooth(180,750,dist)*.28
 bg=np.array([.54,.63,.69])
 stock=mix(base*light[...,None],bg,fog);cand=mix(candidate*light[...,None],bg,fog)
 stock[sky]=bg;cand[sky]=bg
 stock=rgb8(stock);cand=rgb8(cand)
 diff=np.max(np.abs(stock.astype(int)-cand.astype(int)),axis=-1)
 assert not np.any(diff[~(top|fascia)])
 # All material masks exclude source kinds other than exact original far roofs; no new geometry.
 return stock,cand,top,fascia,diff,oi,near,kind,face

allRaw=[]; selected=set(); roofVis=collections.defaultdict(collections.Counter); lensCounts={}
ids=set(eligible)
for f in sorted(p.glob('*.raw')):
 a=np.fromfile(f,dtype='float32').reshape(600,960,13);oi=np.rint(a[...,11]).astype('int64');face=np.rint(a[...,12]).astype('int64');near=a[...,10]>.5;kind=np.rint(a[...,6]).astype(int)
 rec=json.load(open(p/(f.stem+'.receipt.json')))
 admitted={r['owner'] for r in rec['selected']};mask=np.isin(oi,np.array(list(admitted))+1)&~near&np.isin(face,[0,1,2,4,5])&np.isin(kind,[18,19]);selected.update((np.unique(oi[mask])-1).tolist())
 rv=(oi>=1000000)&~near
 for i,n in zip(*np.unique(oi[rv],return_counts=True)):
  ri=int(i-1000000)
  if 0<=ri<len(roofrows):roofVis[ri][f.stem]+=int(n)
 allRaw.append((f,rec))
print('exact visible source owner union',len(selected))
result=[]
for f,rec in allRaw:
 a=np.fromfile(f,dtype='float32').reshape(600,960,13)
 admitted={r['owner'] for r in rec['selected']};actual=selected&admitted
 st,ca,top,fa,diff,oi,near,kind,face=render(a,rec['cam'],actual)
 stem=f.stem;Image.fromarray(st).save(p/(stem+'-stock.png'));Image.fromarray(ca).save(p/(stem+'-candidate.png'))
 scopes=top|fa
 stats={'camera':rec['cam'],'stock_source_hashes':hashlib.sha256((p/(stem+'.receipt.json')).read_bytes()).hexdigest(),'stock_source_triangles':rec['triangles'],'targetOwners':len(np.unique(oi[scopes])),'topFirstHitPixels':int(top.sum()),'fasciaFirstHitPixels':int(fa.sum()),'changed':int((diff>0).sum()),'significant':int((diff>=8).sum()),'offTargetChanged':int((diff[~scopes]>0).sum()),'offTargetPixels':int((~scopes).sum()),'maxAbsRgb':int(diff.max()),'stockRGBSHA256':hashlib.sha256(st.tobytes()).hexdigest(),'candidateRGBSHA256':hashlib.sha256(ca.tobytes()).hexdigest()}
 result.append(stats);print(stem,stats['changed'],stats['significant'],stats['targetOwners'],stats['offTargetChanged'])
 # actual source comparison full authored FOV in both arms; large diff crop only if positive.
 W=1968;H=785;board=Image.new('RGB',(W,H),'#111c25');d=ImageDraw.Draw(board)
 d.text((24,11),'NINE DRAGON CITY 2  |  EXISTING ROOF & TERRACE BANKS',font=ft(30,1),fill='#dce9ee')
 d.text((24,52),f'{stem.replace("golden-","").replace("-"," ").upper()}  •  Current original authored source view / no camera zoom',font=ft(21),fill='#adc1c9')
 d.text((24,86),'CPU native-source first-hit geometry + material proxy  |  NOT gameplay or actual WebGPU',font=ft(18),fill='#e5d3a4')
 d.text((24,116),'01 / ORIGINAL SOURCE MATERIAL (CPU PROXY)',font=ft(18,1),fill='#e1edf4');d.text((1000,116),'02 / ROOF & TERRACE MATERIAL REMASTER (CPU PROXY)',font=ft(18,1),fill='#e1edf4')
 board.paste(Image.fromarray(st),(24,143));board.paste(Image.fromarray(ca),(1000,143))
 d.text((24,750),f"{stats['targetOwners']} original visible owners; {stats['significant']:,} significantly changed pixels; zero changes outside selected exact first-hit masks; no geometry alterations",font=ft(20),fill='#bcd4ca')
 board.save(p/(stem+'-matched.jpg'),quality=91)
 # candidate mask detail and paired crop if enough effect.
 if np.count_nonzero(diff>=8)>300:
  from scipy.ndimage import uniform_filter
  density=uniform_filter((diff>=8).astype(float),size=(90,130));iy,ix=np.unravel_index(np.argmax(density),density.shape)
  xx=max(0,min(960-360,ix-180));yy=max(0,min(600-240,iy-120))
  crop=(xx,yy,xx+360,yy+240);board=Image.new('RGB',(1480,565),'#111c25');d=ImageDraw.Draw(board)
  d.text((20,14),'ROOF BANK DETAIL  |  MATCHED CROP / 2× DISPLAY SCALE',font=ft(27,1),fill='#e1edf4')
  d.text((20,49),f'{stem.replace("-"," ")}; exact original source geometry; CPU material proxy, not gameplay',font=ft(18),fill='#bbcad0')
  board.paste(Image.fromarray(st).crop(crop).resize((720,480),Image.Resampling.NEAREST),(20,81))
  board.paste(Image.fromarray(ca).crop(crop).resize((720,480),Image.Resampling.NEAREST),(740,81))
  board.save(p/(stem+'-detail.jpg'),quality=90)
json.dump({'sourcePin':'9354cb494088c0af2cf7a01f7832feefa5a6b6a3','scope':'Exact current source native geometry and actual authored camera CPU first-hit only. Material/lighting is independently approximated; no native GPU, complete gameplay, or installed art claim. Conservative possible-card cover gate; no dynamic district dressing. Exact first-hit owner and source surface membership, original geometry untouched.','ownerCount':len(selected),'topAreaSquareM':sum(4*eligible[i]['half'][0]*eligible[i]['half'][2] for i in selected),'selectedOwners':[eligible[i] for i in sorted(selected)],'lenses':result},open(p/'roof-material-proof.json','w'),separators=(',',':'))
json.dump({str(i):dict(v) for i,v in sorted(roofVis.items())},open(p/'roof-row-visible.json','w'),separators=(',',':'))
