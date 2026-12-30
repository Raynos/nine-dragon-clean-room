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
 cw=1336;ww=1280;hh=800;pad=28;top=126;rowH=852;foot=135
 canvas=Image.new('RGB',(cw,top+2*rowH+foot),(19,24,29));d=ImageDraw.Draw(canvas)
 d.text((pad,18),title,font=F(30,True),fill='#edf2ec');d.text((pad,62),sub,font=F(19),fill='#a5c0c4')
 for i,(stage,label) in enumerate([('stock','STOCK SOURCE — solid far proxy bars'),('candidate','CANDIDATE — lattice openings, original deck / crossing positions')]):
  y=top+i*rowH;d.rounded_rectangle((pad,y,pad+ww,y+44),radius=6,fill='#34434a');d.text((pad+14,y+9),label,font=F(20,True),fill='#f0f3e9')
  canvas.paste(Image.open(W/(id+'-'+stage+'.ppm')).convert('RGB'),(pad,y+44))
  # Draw subtle corners around each real owner component. No colored overlays hiding art.
  a=np.fromfile(W/(id+'-'+stage+'-owners.bin'),np.uint8).reshape(hh,ww)
  for k in range(1,6):
   yy,xx=np.where(a==k)
   if len(yy)<45:continue
   X0,X1=int(xx.min()),int(xx.max());Y0,Y1=int(yy.min()),int(yy.max())
   if X1-X0<25:continue
   c='#f5bd76';L=12
   for x,y0,sx,sy in [(X0,Y0,1,1),(X1,Y0,-1,1),(X0,Y1,1,-1),(X1,Y1,-1,-1)]:
    x+=pad;y0+=y+44;d.line((x,y0,x+sx*L,y0),fill=c,width=2);d.line((x,y0,x,y0+sy*L),fill=c,width=2)
 y=top+2*rowH;r=stats[id]
 d.text((pad,y+4),f"{r['changedRGBAtLeast8']:,} pixels changed · {r['stockPixelsRevealingExistingDepth']:,} stock-truss pixels expose existing depth",font=F(22,True),fill='#edf2ec')
 d.text((pad,y+41),f"Exact owner union only; {r['nearOrCoveredTargetsHeld']} whole-piece candidate rows held in this lens.",font=F(19),fill='#b4c2c4')
 d.text((pad,y+79),'Native geometry CPU render; stock palette / proxy lighting. Not gameplay or installed art.',font=F(19),fill='#e8ad75')
 canvas.save(P/name,quality=92,optimize=True,subsampling=0)
card('golden-train-bridge','01-source-train-bridge-open-trusses.jpg','TRAIN BRIDGE — OPEN THE EXISTING STEEL WEB','Authored golden/train-bridge lens · 54° FOV · current main 5d502e8')
card('golden-mills','02-source-mill-roofs-service-frame.jpg','MILL ROOFS — EXISTING SERVICE FRAME','Authored golden/mills lens · 52° FOV · exact existing group 6833')
# Separate model-board, loaded from real GLBs (no synthetic alternative geometry).
rep=json.load(open(P/'representatives.json'));geom=json.load(open(P/'geometry-independent.json'))['independentBinaryChecks']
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
d.text((pad,20),'FIVE EXISTING CROSSINGS — OPEN STRUCTURAL SYSTEMS',font=F(34,True),fill='#f2f3eb')
d.text((pad,65),'Five native source piece envelopes · 9 exact FAR cell fragments · isolated GLB models, not new structures',font=F(23),fill='#a9c2c8')
d.text((pad,110),'CURRENT BOX PROXY',font=F(22,True),fill='#a9c2c8');d.text((865,110),'PROPOSED OPEN-WEB MODEL',font=F(22,True),fill='#e7bd85')
for i,r in enumerate(rep):
 V,C,T=read_glb(P/r['file']);h=np.array(r['half']);x,y,z=h
 # exact original piece box proxy; face winding validated, same local envelope
 vv=np.array([[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]])
 tt=np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]])
 set_mesh('view-stock-target',vv,np.tile(C[0],(len(vv),1)),tt);set_mesh('view-candidate',V,C,T)
 L=x*2;id=f'profile-{i}';subprocess.run([str((W/'raster').resolve()),str(W),id,'820','230',str(L*.06),str(-L*.15),str(L*.84),'0','0','0','22'],check=True)
 y0=150+i*278
 title=f"{i+1:02}  {r['id'][3:].replace('-',' ').title()}  ·  {L:.1f} m  ·  Group {r['group']}  ·  {geom[i]['sideProjectedOpenFraction']*100:.0f}% open side projection"
 d.text((pad,y0),title,font=F(22,True),fill='#eef2ed')
 for j,name in enumerate(['stock','candidate']):
  image=Image.open(W/(id+'-'+name+'.ppm'));canvas.paste(image,(pad+j*835,y0+36));d.rectangle((pad+j*835,y0+36,pad+j*835+819,y0+265),outline='#5c777e',width=2)
 for f in W.glob(id+'-*'):f.unlink()
for f in W.glob('view-*'):f.unlink()
for f in W.glob('context-*'):f.unlink()
d.text((pad,canvas.height-48),'Same geometry-scale camera per pair. Stock upper deck and source envelope preserved. All five GLBs validated.',font=F(21),fill='#e5b97e')
canvas.save(P/'03-five-native-truss-models.jpg',quality=92,optimize=True,subsampling=0)
photos=[]
for f in sorted(P.glob('*.jpg')):photos.append({'file':f.name,'dimensions':Image.open(f).size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
(P/'raster-receipt.json').write_text(json.dumps({'resolution':[1280,800],'renderMode':'FrontSide native geometry CPU depth raster, exact current source camera, stock desktop cell admission and conservative cover masks. No live game shader; GLB model profiles separate.','results':stats,'photos':photos},indent=2)+'\n')
print(json.dumps(stats,indent=2))
