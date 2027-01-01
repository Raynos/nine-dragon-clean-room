from PIL import Image,ImageDraw,ImageFont
import pathlib,sys,json,hashlib,math
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(bold if b else regular,n)
bg=(19,28,33);ink=(231,237,233);quiet=(176,193,193);accent=(133,221,204)
def labels(d,x,y,s,clr=ink,n=22,b=True):d.text((x,y),s,font=font(n,b),fill=clr)
imgs=[]
receipt=json.load(open(P/'raster-delta-receipt.json'))
def load(mode,kind):
 paths=[W/(mode+'-'+s+('-raster' if kind=='raster' else '')+'.png') for s in ['stock','candidate']]
 if not all(x.exists() for x in paths):return None,None
 return [Image.open(x).convert('RGB') for x in paths],paths
def save(c,name,paths,desc):
 c.save(P/name,quality=93,optimize=True);imgs.append({'photo':name,'sha256':hashlib.sha256((P/name).read_bytes()).hexdigest(),'dimensions':list(c.size),'sourceArms':[hashlib.sha256(x.read_bytes()).hexdigest() for x in paths],'scope':desc})
I,paths=load('wide','raster');x0,y0,x1,y1=receipt['results']['wide']['targetProjectedBounds1220x760']
crop=(max(0,x0-30),max(0,y0-25),min(1220,x1+30),760)
width=1860;C=Image.new('RGB',(width,1085),bg);d=ImageDraw.Draw(C)
labels(d,24,17,'GOLDEN BRIDGES / EXISTING GROUP 100',ink,36);labels(d,26,64,'Authored 54° camera · exact source-native triangle context · offline CPU paint proxy',quiet,23,False)
for i,(im,s) in enumerate(zip(I,['01 / STOCK','02 / ARCHITECTURAL KIT'])):
 x=22+i*920;labels(d,x,106,s,ink if i==0 else accent,25)
 frame=im.resize((896,558),Image.Resampling.LANCZOS);C.paste(frame,(x,145))
 # Mark the actual target bounds identically in both full frames; no re-aim.
 bx=[x+round(v*896/1220) for v in (x0,x1)];by=[145+round(v*558/760) for v in (y0,y1)]
 d.rectangle([bx[0]-3,by[0]-3,bx[1]+3,min(702,by[1]+3)],outline=accent,width=3)
 detail=im.crop(crop);detail.thumbnail((340,270));detail=detail.resize((round(detail.width*1.7),round(detail.height*1.7)),Image.Resampling.LANCZOS)
 detail.thumbnail((520,296),Image.Resampling.LANCZOS);C.paste(detail,(x,739));labels(d,x+detail.width+25,762,'SAME LENS',quiet,17);labels(d,x+detail.width+25,789,'ENLARGED TARGET CROP',quiet,17)
 labels(d,x+detail.width+25,823,'Existing wall + roof',quiet,16,False)
labels(d,25,1045,'24 guarded reliefs + cap · 110 closed views, 2 walk doors and 49 fixture bays protected · NOT LIVE GAMEPLAY',quiet,20,False)
save(C,'01-bridges100-authored-wide.jpg',paths,'Same fixed actual 54° source lens, enlarged crop marked, native stock triangles/nominal material proxy; not gameplay')
for kind in ['raster','cycles']:
 I,paths=load('detail',kind)
 if I is None:continue
 crop=(423,105,852,760)
 # Detail is a different lens from the actual camera but same source eye.
 C=Image.new('RGB',(1430,1210),bg);d=ImageDraw.Draw(C)
 labels(d,24,13,'GROUP 100 / STRUCTURAL BANK INSPECTION',ink,34);labels(d,26,61,'Same authored camera position · re-aimed 18° detail lens · '+('matched Cycles model light' if kind=='cycles' else 'exact native CPU raster'),quiet,21,False)
 for i,(im,s) in enumerate(zip(I,['01 / STOCK','02 / FIVE FAMILIES FITTED'])):
  x=16+i*712;labels(d,x,105,s,ink if i==0 else accent,23)
  q=im.crop(crop).resize((692,1056),Image.Resampling.LANCZOS); C.paste(q,(x,143))
 # bottom strip is a caption, not painted on the render.
 C2=Image.new('RGB',(1430,1265),bg);C2.paste(C,(0,0));d=ImageDraw.Draw(C2)
 labels(d,24,1215,'Recessed transfer ledges · shear slots · diamond coffers · raked masonry · bearing cap',quiet,20,False)
 labels(d,24,1239,'Native existing city geometry and matched material approximation — NOT GAMEPLAY',quiet,15,False)
 save(C2,'02-bridges100-inspection-'+kind+'.jpg',paths,'Same actual camera eye, re-aim 18 degree crop for architecture comparison, '+kind+' offline reconstruction; not gameplay')
(P/'render-receipt.json').write_text(json.dumps({'currentPin':receipt['currentPin'],'images':imgs},indent=2)+'\n')
