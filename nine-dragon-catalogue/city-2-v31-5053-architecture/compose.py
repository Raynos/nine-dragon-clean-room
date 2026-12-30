from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys,json,math
p=Path(sys.argv[1]);w=p/'work';out=p/'publish'
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
def text(d,xy,s,size=18,b=False,fill='#bad0d9'):d.text(xy,s,font=font(size,b),fill=fill)
def pane(canvas,d,img,x,y,label,width):
    text(d,(x,y),label,23,True,'#eddfbe' if label.startswith('A') else '#a5e5db')
    h=round(img.height*width/img.width);canvas.paste(img.resize((width,h),Image.Resampling.LANCZOS),(x,y+34));return y+34+h
def crop(img,box):return img.crop(box)
# Local model inspection crop of actual existing group.
def local():
    imgs=[Image.open(w/(n+'-960-local.png')).convert('RGB') for n in ('stock','candidate')]
    boxes=[crop(im,(320,0,755,1030)) for im in imgs]
    a=Image.new('RGB',(1200,1215),'#122129');d=ImageDraw.Draw(a)
    text(d,(24,17),'EXISTING HUM STREET / GROUP 5053',36,True,'#ebf3ee')
    text(d,(24,62),'Matched source model side review; crop from identical native boxes and camera.',21)
    for i,im in enumerate(boxes):
      pane(a,d,im,24+585*i,102,['A / STOCK STRUCTURE','B / FITTED SYSTEMS + TONE'][i],431)
    # Keep full unedited view inset for crop context.
    for i,im in enumerate(imgs):
      ih=im.resize((142,163),Image.Resampling.LANCZOS);a.paste(ih,(24+585*i+432,136))
    text(d,(24,1173),'108 fitted rows; 1,050 closed views preserved. Model only, not gameplay.',24,True,'#f3d695')
    a.save(out/'01-group5053-side-review.jpg',quality=94,subsampling=0,optimize=True)
def route():
    imgs=[Image.open(w/(n+'-1280-route.png')).convert('RGB') for n in ('stock','candidate')]
    a=Image.new('RGB',(1376,1220),'#122129');d=ImageDraw.Draw(a)
    text(d,(24,16),'GOLDEN / TRAIN BRIDGE · ACTUAL SOURCE LENS',34,True,'#ebf3ee')
    text(d,(24,58),'Native packed frustum • 113 cells • eye 70,290,60 • FOV 54°',21)
    boxes=(890,500,1034,800)
    for i,img in enumerate(imgs):
      x=24+676*i; end=pane(a,d,img,x,100,['A / STOCK NATIVE CELL PROXY','B / MASS + MASKED OPAQUE BANDS'][i],652)
      # mark exact inspected crop on a copy of whole frame; inset magnified only.
      q=[x+boxes[0]*652/1280,100+34+boxes[1]*652/1280,x+boxes[2]*652/1280,100+34+boxes[3]*652/1280]
      d.rectangle(q,outline='#ffdc80',width=3)
      text(d,(x,570),'Magnified actual target region',21,True,'#ffdc80')
      ic=img.crop(boxes);ic=ic.resize((round(ic.width*1.65),round(ic.height*1.65)),Image.Resampling.BICUBIC)
      a.paste(ic,(x+5,604))
      # zoomed first-hit grid markers as digital evidence, not actual pixel visibility.
      for hit in json.load(open(out/'route-proof.json'))['hitTests']:
       rx=(hit['i']+.5)*1280/36;ry=(hit['j']+.5)*800/22
       u=x+5+(rx-boxes[0])*1.65;v=604+(ry-boxes[1])*1.65
       if x+5<=u<=x+5+ic.width and 604<=v<=604+ic.height:d.ellipse((u-5,v-5,u+5,v+5),outline='#ffd472',width=2)
    text(d,(964,690),'6 re-hit rays',25,True,'#f6db99')
    text(d,(964,730),'5 opaque CPU texels changed',19,True,'#9de0cc')
    text(d,(964,762),'1 protected texel unchanged',19,True,'#e2bfb0')
    text(d,(24,1148),'Native stock model and palette/window proxies, not released gameplay. Source geometry only; actual shader/occlusion still pending.',18)
    text(d,(24,1180),'Source-level candidate; no live integration. Group coverage is small at this lens.',22,True,'#ffdc80')
    a.save(out/'02-group5053-train-bridge.jpg',quality=93,subsampling=0,optimize=True)
local()
if all((w/(n+'-1280-route.png')).exists() for n in ('stock','candidate')):route()

def mask_diagnostic():
    at=[Image.open(w/('atlas-'+q+'.png')).convert('RGB') for q in ('stock','trial')]
    atlas=json.load(open(w/'atlas-map.json'));rc=json.load(open(out/'sample-material-receipt.json'));rows=[303653,303654,303655,303661]
    rr=[next(x for x in atlas['faces'] if x['row']==r and x['nativeFace']==1) for r in rows]
    im=Image.new('RGB',(1190,790),'#122129');d=ImageDraw.Draw(im)
    text(d,(22,20),'EXACT EXPOSED BLIND-BACK FACES',36,True,'#ecf3ed')
    text(d,(22,63),'Four stable native faces confirmed by six train-bridge rays, 165–181m from camera',21)
    for i,r in enumerate(rr):
        x=22+i*290;t=192;col=r['column'];row=r['atlasRow'];box=(col*t,row*t,(col+1)*t,(row+1)*t)
        for j,s in enumerate(at):
            y=142+j*278
            text(d,(x,y-30),['A / Stock CPU mask','B / Broad opaque bands'][j],20,True,'#d8e8e8' if j==0 else '#8ae9c8')
            im.paste(s.crop(box).resize((240,240),Image.Resampling.NEAREST),(x,y))
            for h in rc['sampleRows']:
                if h['row']!=r['row']:continue
                u,v=h['faceUV'];a0=x+u*240;b0=y+v*240;color='#f8dfa0' if h['changedCPUAtlasColor'] else '#f3aaa5'
                d.ellipse((a0-7,b0-7,a0+7,b0+7),outline=color,width=2)
        text(d,(x,671),f"Piece {r['piece']}",22,True,'#ddf0ec')
        text(d,(x,700),f"Row {r['row']}",17,False,'#8fadb7')
    text(d,(22,751),'Five sampled texels change; one protected stays equal. UV-space material diagnostic, NOT gameplay.',20,True,'#efd198')
    im.save(out/'03-group5053-opaque-face-diagnostic.jpg',quality=94,subsampling=0,optimize=True)
mask_diagnostic()
