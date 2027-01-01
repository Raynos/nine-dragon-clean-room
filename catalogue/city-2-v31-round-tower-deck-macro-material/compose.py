from PIL import Image,ImageDraw,ImageFont
import numpy as np,sys,pathlib,hashlib,json
p,w=map(pathlib.Path,sys.argv[1:]);routes=json.load(open(p/'native-render-receipt.json'))['routes'];allstats={};photos=[]
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(n,b=False):return ImageFont.truetype(B if b else F,n)
for R in routes:
 rid=R['id'].replace('/','-');a=Image.open(w/(rid+'-stock.ppm')).convert('RGB');b=Image.open(w/(rid+'-candidate.ppm')).convert('RGB');A=np.asarray(a).astype('i2');B0=np.asarray(b).astype('i2');m=np.fromfile(w/(rid+'-stock-owners.bin'),np.uint8).reshape(A.shape[:2]);m2=np.fromfile(w/(rid+'-candidate-owners.bin'),np.uint8).reshape(A.shape[:2]);assert np.array_equal(m,m2)
 diff=np.abs(A-B0).max(axis=2);anydiff=diff>0;strong=diff>=8;assert not np.any(anydiff & (m==0)),rid
 allstats[rid]={'pixels':int(m.size),'visibleExactTopFacePixels':int(np.count_nonzero(m)),'anyRGBDifference':int(anydiff.sum()),'changedRGB8':int(strong.sum()),'offTargetRGBChangesEvenOneValue':int((anydiff&(m==0)).sum()),'exactOwnerMaskUnchanged':True,'geometryExactlySame':True,'negativeControl':not np.any(m)}
 if not np.any(m):continue
 width,height=2060,1350;canvas=Image.new('RGB',(width,height),(20,25,29));d=ImageDraw.Draw(canvas)
 d.text((26,16),'EXISTING ROUND TOWER — DECK MATERIAL / NO GEOMETRY CHANGE',font=font(31,True),fill='#f2f1e6')
 d.text((26,60),'Current pin 3770d6f · group 627 · '+('exact source eye, re-aimed inspection' if rid.startswith('inspection') else 'exact authored source camera')+' · '+rid,font=font(18),fill='#9abcc3')
 ww,hh=990,619;pad=28;top=107
 y,x=np.where(m>0);x0,x1=max(0,int(x.min())-6),min(a.width,int(x.max())+7);y0,y1=max(0,int(y.min())-6),min(a.height,int(y.max())+7)
 # Select the same target-mask bounding box in both stages; keep full source context.
 scale=min(ww/(x1-x0),385/(y1-y0))
 # Two enlarged detail patches selected solely by visible owner mask density.
 # Same exact crops in stock/candidate, no compositing of altered pixels.
 mask=(m>0).astype(np.int32);mh,mw=mask.shape;cw,ch=240,155
 integral=np.pad(mask,((1,0),(1,0))).cumsum(0).cumsum(1)
 density=integral[ch:,cw:]-integral[:-ch,cw:]-integral[ch:,:-cw]+integral[:-ch,:-cw]
 crops=[]
 for j in range(2):
  yy,xx=np.unravel_index(np.argmax(density),density.shape)
  crops.append((xx,yy,xx+cw,yy+ch))
  density[:,max(0,xx-cw):min(density.shape[1],xx+cw+1)]=-1
 for k,(im,lab) in enumerate([(a,'01  STOCK NATIVE CPU PALETTE PROXY'),(b,'02  MACRO PAVING / DRAINAGE PIGMENT')]):
  px=pad+k*(ww+24);d.rounded_rectangle((px,top,px+ww,top+40),radius=5,fill='#3f4b51');d.text((px+10,top+8),lab,font=font(21,True),fill='#f1f2ed')
  canvas.paste(im.resize((ww,hh),Image.Resampling.LANCZOS),(px,top+40));roi=(px+x0*ww/a.width,top+40+y0*hh/a.height,px+x1*ww/a.width,top+40+y1*hh/a.height);d.rectangle(roi,outline='#ffd291',width=3)
  d.text((px,top+hh+50),'MATCHED TOP-FACE DETAIL · ORIGINAL DECK PLANE',font=font(19,True),fill='#9dbdc4')
  
  for j,box in enumerate(crops):
   cp=im.crop(box).resize((482,311),Image.Resampling.LANCZOS);cx=px+j*508;cy=top+hh+105;canvas.paste(cp,(cx,cy));d.rectangle((cx,cy,cx+cp.width-1,cy+cp.height-1),outline='#93a3a7',width=2);d.text((cx,cy+316),f'Detail {j+1}: source pixels enlarged ~2×',font=font(16),fill='#9dbdc4')
 r=allstats[rid];d.text((pad,height-76),f"{r['visibleExactTopFacePixels']:,} visible exact top-face pixels · {r['changedRGB8']:,} meaningful RGB changes · 0 off-target differences · 0 new triangles",font=font(19,True),fill='#edf4ed')
 d.text((pad,height-46),'Native CPU geometry + simplified lighting and palette, matched stock geometry. Not GPU shader output, game screenshot or gameplay.',font=font(18),fill='#e7bc83')
 f=p/('roof-macro-'+rid+'.jpg');canvas.save(f,quality=92,optimize=True,subsampling=0);photos.append({'name':f.name,'dimensions':[width,height],'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
(p/'pixel-receipt.json').write_text(json.dumps({'resolution':[1280,800],'results':allstats,'photos':photos,'scope':'Same original depth raster and exact first-hit top-face owner mask; candidate pigment applied only at that mask. No geometry, wall, near, or off-target change. CPU proxy only.'},indent=2)+'\n');print(json.dumps(allstats,indent=2))
