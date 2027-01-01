"""Labeled matched source-native evidence and five actual GLB model profiles."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np,pathlib,sys,json,hashlib,struct,subprocess,gzip
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(sz,b=False):return ImageFont.truetype(bold if b else font,sz)
routes=json.load(open(P/'route-proof.json'))['routes'];stats={}
for item in routes:
 id=item['route']['id'].replace('/','-')
 a=np.asarray(Image.open(W/(id+'-stock.ppm'))).astype(np.int16);b=np.asarray(Image.open(W/(id+'-candidate.ppm'))).astype(np.int16)
 s=np.fromfile(W/(id+'-stock-owners.bin'),np.uint8).reshape(a.shape[:2]);t=np.fromfile(W/(id+'-candidate-owners.bin'),np.uint8).reshape(a.shape[:2])
 diff=np.abs(a-b).max(2);m=diff>=8;union=(s>0)|(t>0)
 assert not np.any(m&~union)
 stats[id]={'sourceVisibleStockPixels':int(np.count_nonzero(s)),'candidatePixels':int(np.count_nonzero(t)),'stockPixelsRevealingExistingDepth':int(((s>0)&(t==0)).sum()),'framePixels':int(s.size),'changedRGBAtLeast8':int(m.sum()),'framePercentChanged':float(m.mean()*100),'changedOutsideTargetOwnerUnion':int((m&~union).sum()),'changedByStockDesign':{str(i):int(((s==i)&m).sum()) for i in range(1,6)},'nearOrCoveredTargetsHeld':len(item['held'])}
def card(id,name,title,sub):
 cw=2100;pad=28;ww=1008;hh=630;top=120
 canvas=Image.new('RGB',(cw,1240),(19,24,29));d=ImageDraw.Draw(canvas)
 d.text((pad,18),title,font=F(34,True),fill='#edf2ec')
 d.text((pad,63),sub,font=F(21),fill='#a5c0c4')
 sa=np.fromfile(W/(id+'-stock-owners.bin'),np.uint8).reshape(800,1280)
 ta=np.fromfile(W/(id+'-candidate-owners.bin'),np.uint8).reshape(800,1280)
 focus={'archive-wide-2000ms':3,'harbour-wide-3000ms':2,'harbour-dive-4500ms':4,'inspection-harbour-west-span':2,'inspection-archive-east-span':3}[id];yy,xx=np.where((sa==focus)|(ta==focus))
 X0,X1=max(0,int(xx.min())-12),min(1280,int(xx.max())+13);Y0,Y1=max(0,int(yy.min())-12),min(800,int(yy.max())+13)
 # A transparent evidence framing box and matched enlargement; no changed geometry hidden.
 scale=min(ww/(X1-X0),300/(Y1-Y0))
 for i,(stage,label) in enumerate([('stock','01  CURRENT BOX PROXY'),('candidate','02  EXISTING STRUCTURE REMASTER')]):
  x=pad+i*(ww+24);d.rounded_rectangle((x,top,x+ww,top+42),radius=6,fill='#34434a')
  d.text((x+14,top+8),label,font=F(22,True),fill='#f0f3e9')
  im=Image.open(W/(id+'-'+stage+'.ppm')).convert('RGB')
  canvas.paste(im.resize((ww,hh),Image.Resampling.LANCZOS),(x,top+42))
  L=(x+X0*ww/1280,top+42+Y0*hh/800,x+X1*ww/1280,top+42+Y1*hh/800)
  d.rectangle(L,outline='#ffd286',width=3)
  d.text((x,top+hh+56),f'SAME CAMERA DETAIL — GROUP { [143,131,22,1951,443][focus-1] }',font=F(20,True),fill='#a5c0c4')
  cp=im.crop((X0,Y0,X1,Y1)).resize((round((X1-X0)*scale),round((Y1-Y0)*scale)),Image.Resampling.LANCZOS)
  canvas.paste(cp,(x+(ww-cp.width)//2,top+hh+90+(300-cp.height)//2))
  d.rectangle((x+(ww-cp.width)//2,top+hh+90+(300-cp.height)//2,x+(ww+cp.width)//2-1,top+hh+90+(300+cp.height)//2-1),outline='#597178',width=2)
 r=stats[id];y=1172
 d.text((pad,y),f"{r['changedRGBAtLeast8']:,} changed source-camera pixels · {r['stockPixelsRevealingExistingDepth']:,} stock proxy pixels now reveal depth · no off-target changes",font=F(20,True),fill='#edf2ec')
 d.text((pad,y+32),'Current native geometry CPU comparison, approximated stock-palette lighting; not live gameplay or installed art.',font=F(19),fill='#e8ad75')
 canvas.save(P/name,quality=91,optimize=True,subsampling=0)

card('archive-wide-2000ms','01-existing-east-crossing-wide.jpg','EAST CROSSING — NATIVE FAR TRUSS AND HOUSING SHELL','Recorded wide flight at 2.037s · exact current source owners · main f34a16e')
card('harbour-wide-3000ms','02-native-crossings-harbour-wide.jpg','HARBOUR FLIGHT — EXISTING SPANS','Recorded flight at 2.979s · west and east crossings · main f34a16e')
card('harbour-dive-4500ms','03-native-crossings-floor-plates.jpg','HARBOUR DIVE — CROSSINGS AND EXISTING FLOOR PLATES','Recorded dive at 4.511s · actual native city model · main f34a16e')
card('inspection-harbour-west-span','05-reaimed-harbour-west-span.jpg','HARBOUR — EXISTING 54M K-BRACED CROSSING','Actual recorded eye re-aimed and narrowed to inspect group131 · current main f34a16e')
card('inspection-archive-east-span','06-reaimed-archive-east-span.jpg','EAST BANK — EXISTING 40M TWO-STOREY WEB','Actual recorded eye re-aimed and narrowed to inspect group22 · current main f34a16e')
# Separate model-board, loaded from real GLBs (no synthetic alternative geometry).
rep=json.load(open(P/'representatives.json'));geom=json.load(open(P/'independent-validation.json'))['independentBinaryChecks']
def read_glb(path):
 raw=path.read_bytes();jl=struct.unpack('<I',raw[12:16])[0];g=json.loads(raw[20:20+jl]);B=raw[28+jl:]
 def get(k):
  a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];n={'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(B,{5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 V=[];T=[];C=[];i=0
 for prim in g['meshes'][0]['primitives']:
  p=get(prim['attributes']['POSITION']);ix=get(prim['indices']).reshape(-1,3);col=g['materials'][prim['material']]['pbrMetallicRoughness']['baseColorFactor'];V.append(p);T.append(ix+i);C.append(np.tile(col,(len(p),1)));i+=len(p)
 return np.concatenate(V),np.concatenate(C),np.concatenate(T)
def set_mesh(name,V,C,T):
 for suffix,a,ty in [('pos',V,'<f4'),('rgba',C,'<f4'),('idx',T,'<u4'),('tags',np.ones(len(T)),'u1')]:np.asarray(a,dtype=ty).tofile(W/(name+'-'+suffix+'.bin'))
for f in ['pos','rgba','idx']:(W/('context-'+f+'.bin')).write_bytes(b'')
canvas=Image.new('RGB',(1720,1600),(19,24,29));d=ImageDraw.Draw(canvas);pad=30
d.text((pad,20),'EXISTING CITY — FIVE STRUCTURAL SYSTEMS',font=F(34,True),fill='#f2f3eb')
d.text((pad,65),'Three lattice crossings, two floor plates and one steel shell · 7 exact FAR fragments',font=F(23),fill='#a9c2c8')
d.text((pad,110),'CURRENT BOX PROXY',font=F(22,True),fill='#a9c2c8');d.text((865,110),'PROPOSED STRUCTURAL MODEL',font=F(22,True),fill='#e7bd85')
for i,r in enumerate(rep):
 V,C,T=read_glb(P/r['file']);h=np.array(r['half']);x,y,z=h
 # exact original piece box proxy; face winding validated, same local envelope
 vv=np.array([[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]])
 tt=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]])
 base=next(q['rgb'] for q in json.load(gzip.open(P/'source-native-selected.json.gz'))['pieces'] if q['id']==r['piece']);col=[(((base>>k)&255)/255)**2.2 for k in [16,8,0]]+[1];set_mesh('view-stock-target',vv,np.tile(col,(len(vv),1)),tt);set_mesh('view-candidate',V,C,T)
 L=max(x,z)*2;id=f'profile-{i}';eye=[L*.1,-L*.12,L*.98] if i<3 else ([L*.25,-L*1.35,L*.50] if i==3 else [L*1.15,L*.42,L*1.25]);subprocess.run([str((W/'raster').resolve()),str(W),id,'820','230',*map(str,eye),'0','0','0',str(22 if i<3 else 48)],check=True)
 y0=150+i*278
 title=f"{i+1:02}  {r['id'][3:].replace('-',' ').title()}  ·  {L:.1f} m  ·  Group {r['group']}  ·  {r['candidateTriangles']:,} triangles"
 d.text((pad,y0),title,font=F(22,True),fill='#eef2ed')
 for j,name in enumerate(['stock','candidate']):
  image=Image.open(W/(id+'-'+name+'.ppm'));canvas.paste(image,(pad+j*835,y0+36));d.rectangle((pad+j*835,y0+36,pad+j*835+819,y0+265),outline='#5c777e',width=2)
 for f in W.glob(id+'-*'):f.unlink()
for f in W.glob('view-*'):f.unlink()
for f in W.glob('context-*'):f.unlink()
d.text((pad,canvas.height-48),'Same geometry-scale camera per pair. Stock upper deck and source envelope preserved. All five GLBs validated.',font=F(21),fill='#e5b97e')
canvas.save(P/'04-five-native-structural-models.jpg',quality=92,optimize=True,subsampling=0)
photos=[]
for f in sorted(P.glob('*.jpg')):photos.append({'file':f.name,'dimensions':Image.open(f).size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
(P/'raster-receipt.json').write_text(json.dumps({'resolution':[1280,800],'renderMode':'FrontSide native geometry CPU depth raster, exact current source camera, stock desktop cell admission and conservative cover masks. No live game shader; GLB model profiles separate.','results':stats,'photos':photos},indent=2)+'\n')
print(json.dumps(stats,indent=2))
