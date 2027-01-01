from PIL import Image,ImageDraw,ImageFont
import numpy as np,pathlib,sys,json,hashlib
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(sz,b=False):return ImageFont.truetype(bold if b else font,sz)
def header(d,title,sub):
 d.text((30,22),title,font=F(35,True),fill='#f0f1eb')
 d.text((30,70),sub,font=F(21),fill='#9fbcc4')
def footer(d,y,l1,l2):
 d.text((30,y),l1,font=F(21,True),fill='#f0f1eb')
 d.text((30,y+36),l2,font=F(19),fill='#e5b987')
routes=json.load(open(P/'route-proof.json'))['routes'];stats={}
for i,item in enumerate(routes):
 id=item['id'];a=Image.open(W/(id+'-stock.ppm')).convert('RGB');b=Image.open(W/(id+'-candidate.ppm')).convert('RGB')
 A=np.fromfile(W/(id+'-stock-owners.bin'),np.uint8).reshape(a.height,a.width);B=np.fromfile(W/(id+'-candidate-owners.bin'),np.uint8).reshape(b.height,b.width)
 union=(A>0)|(B>0);diff=np.max(np.abs(np.asarray(a,dtype=np.int16)-np.asarray(b,dtype=np.int16)),axis=-1)>=8
 assert not (diff&~union).any()
 y,x=np.where(union);crop=(max(0,x.min()-18),max(0,y.min()-18),min(a.width,x.max()+19),min(a.height,y.max()+19))
 stat=dict(stockTargetPixels=int((A>0).sum()),candidateTargetPixels=int((B>0).sum()),changedRGBAtLeast8=int(diff.sum()),changedOutsideTargetUnion=int((diff&~union).sum()),framePixels=int(union.size),eligibleTargets=len(item['used']),heldTargets=len(item['held']),visibleStockByFamily={k:int((A==k).sum()) for k in range(1,8)})
 stats[id]=stat
 card=Image.new('RGB',(2100,1370),'#151d23');d=ImageDraw.Draw(card)
 title='ARCHIVE FLIGHT — REMASTER THE EXISTING SUPPORTS' if i==0 else 'HARBOUR FLIGHT — STRUCTURAL DEPTH AT CITY SCALE'
 header(d,title,'Actual prior recorded camera • Current main f34a16e • Native stock/candidate triangle render')
 for j,(im,label) in enumerate([(a,'01  CURRENT CITY SUPPORTS'),(b,'02  PROPOSED RELIEF IN EXISTING SUPPORTS')]):
  xx=30+j*1035;ww=1005;hh=628
  d.rounded_rectangle((xx,112,xx+ww,154),radius=7,fill='#32434a');d.text((xx+14,120),label,font=F(22,True),fill='#efefe6')
  card.paste(im.resize((ww,hh),Image.Resampling.LANCZOS),(xx,154))
  box=(xx+crop[0]*ww/a.width,154+crop[1]*hh/a.height,xx+crop[2]*ww/a.width,154+crop[3]*hh/a.height)
  d.rectangle(box,outline='#f5be71',width=3)
  d.text((xx+10,799),'SAME CAMERA DETAIL',font=F(21,True),fill='#a3bfc6')
  detail=im.crop(crop);scale=min(ww/detail.width,440/detail.height)
  dp=detail.resize((int(detail.width*scale),int(detail.height*scale)),Image.Resampling.LANCZOS)
  x0=xx+(ww-dp.width)//2;y0=840+(440-dp.height)//2
  card.paste(dp,(x0,y0));d.rectangle((x0,y0,x0+dp.width,y0+dp.height),outline='#63747b',width=1)
 footer(d,1290,f'{stat["stockTargetPixels"]:,} stock target pixels  •  {stat["changedRGBAtLeast8"]:,} changed RGB ≥8  •  zero changed pixels off target union','CPU geometry & stock palette proxy, no live game shader or district dressing. Exact stock geometry retained elsewhere; candidate not installed.')
 card.save(P/f'{i+1:02}-{id}-pier-relief.jpg',quality=92,optimize=True,subsampling=0)
# isolated group view with full existing paired native structures (selected and protected), same framing.
for g,i in [('10',3),('198',4)]:
 a=Image.open(W/('isolated-'+g+'-stock.png')).convert('RGB');b=Image.open(W/('isolated-'+g+'-candidate.png')).convert('RGB')
 card=Image.new('RGB',(1680,1250),'#151d23');d=ImageDraw.Draw(card)
 title='EXISTING GROUP 10 — THREE CAST PIER TIERS' if g=='10' else 'EXISTING GROUP 198 — TWIN SHAFT BANK AND CROWN'
 desc='Three native supports remastered; other shaft and prior commissioned ties shown stock.' if g=='10' else 'Ten native structural pieces fitted, including eight tall shaft sections and two original crown ties.'
 header(d,title,desc)
 for j,(im,label) in enumerate([(a,'01  STOCK NATIVE GROUP'),(b,'02  PROPOSED SOURCE-FITTED RELIEF')]):
  x=30+j*824;d.rounded_rectangle((x,115,x+794,155),radius=6,fill='#32434a');d.text((x+11,123),label,font=F(22,True),fill='#efefe6')
  im=im.resize((794,953),Image.Resampling.LANCZOS);card.paste(im,(x,155))
 footer(d,1129,'Actual native positions and exact upper/lower structural plane geometry. No invented building or added silhouette.','128-sample CPU ray-traced isolation; same model camera/light, no other city geometry. No live integration.')
 card.save(P/f'{i:02}-group-{g}-isolated.jpg',quality=91,optimize=True,subsampling=0)
photo=[dict(file=f.name,dimensions=Image.open(f).size,sha256=hashlib.sha256(f.read_bytes()).hexdigest()) for f in sorted(P.glob('*.jpg'))]
(P/'raster-receipt.json').write_text(json.dumps(dict(scope='Native current-model geometry. Two actual prior recorded camera poses in full current stock triangle context (CPU source palette proxy) plus two 128-sample matched isolated native structural groups. Not live gameplay.',results=stats,photos=photo),indent=2)+'\n')
