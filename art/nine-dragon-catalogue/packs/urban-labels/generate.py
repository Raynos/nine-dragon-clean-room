"""Original fictional Nine Dragon signage decalable paper/plate atlas.
Noto Sans CJK HK font (OFL) used only for rasterized glyphs. No real branding.
Python, numpy, Pillow. All content decorative and fictional.
"""
import argparse,json,random,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
p=argparse.ArgumentParser();p.add_argument('--out',default='out');p.add_argument('--cell',type=int,default=256);a=p.parse_args();N=a.cell
assert N in (256,512);O=Path(a.out);O.mkdir(exist_ok=True)
FN='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FB='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
FE='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def font(s,b=False,english=False):return ImageFont.truetype(FE if english else FB if b else FN,int(s*N/256),index=0 if english else 4)
# original local, fictional shop content; no official endorsements
# ID, heading, smaller lines, color scheme, nominal size meters, composition type
specs=[
('community-notice','龍城街坊公告',['星期一清理樓梯','請勿阻塞通道','多謝合作'],'cream',[.32,.42],'notice'),
('flat-number','龍城 17號',['三樓 3/F','住宅入口'],'teal',[.2,.16],'plate'),
('wet-floor','小心濕滑',['CAUTION','地面濕滑'],'yellow',[.24,.33],'warning'),
('delivery-ticket','送貨單',['茶葉　六箱','電器　兩件','收貨：龍門電器','單號 0391'],'paper',[.18,.24],'receipt'),
('rent-notice','二樓出租',['聯絡街坊管理室','勿撕下告示'],'cream',[.24,.35],'notice'),
('repair-tag','維修暫停',['機件待換','請勿移動'],'red',[.13,.20],'plate'),
('laundry','公共洗衣區',['請清理水槽','洗衣後關水'],'teal',[.24,.30],'plate'),
('market-price','本日特價',['菜心','每斤 $8'],'cream',[.13,.16],'price'),
('market-pickup','取貨處',['已放好貨物','請按單據領取'],'yellow',[.22,.32],'notice'),
('tea-tin-label','龍城茶葉',['茉莉花茶','淨重 100克'],'red',[.10,.13],'label'),
('repair-receipt','電器維修',['收據','檢查：待修','號碼 0207'],'paper',[.14,.18],'receipt'),
('water-meter','水錶箱',['WATER','請保持通道暢通'],'teal',[.18,.22],'plate'),
('door-reminder','請關門',['小心夾手','THANK YOU'],'cream',[.17,.22],'notice'),
('book-shop','舊書交換',['歡迎街坊','星期六下午'],'cream',[.20,.30],'notice'),
('storage-sticker','易碎物品',['FRAGILE','向上 ↑'],'red',[.13,.18],'warning'),
('station-boarding','往穿樓站',['行人通道','←'],'teal',[.24,.18],'direction'),
]
pal={
 'cream':((219,209,169),(38,63,57),(133,70,47)),
 'paper':((224,218,187),(63,52,39),(105,72,48)),
 'teal':((41,84,78),(236,223,183),(226,187,100)),
 'red':((130,49,41),(238,222,169),(227,174,82)),
 'yellow':((220,171,49),(39,41,29),(120,42,25))
}
def ct(draw,text,y,f,fill):
 draw.text((N//2,int(y*N/256)),text,font=f,fill=fill,anchor='mt')
def fit(text,maxpx=200,size=30,b=True):
 f=font(size,b)
 while f.getlength(text)>maxpx*N/256 and size>10:
  size-=1;f=font(size,b)
 return f
def noise(seed,scales):
 rng=np.random.default_rng(seed);out=np.zeros((N,N));w=0
 for i,n in enumerate(scales):
  small=rng.integers(0,256,(n,n),dtype=np.uint8);im=Image.fromarray(small).resize((N,N),Image.Resampling.BICUBIC)
  ww=.63**i;out+=(np.array(im)/127.5-1)*ww;w+=ww
 return out/w
atlas=Image.new('RGBA',(4*N,4*N));preview=Image.new('RGB',(1024,1120),'#252f30');pd=ImageDraw.Draw(preview);manifest=[]
for i,(id,heading,lines,scheme,meters,kind) in enumerate(specs):
 bg,fg,accent=pal[scheme];rng=random.Random(200+i);seed=200+i
 layer=Image.new('RGBA',(N,N),(*bg,255));d=ImageDraw.Draw(layer)
 s=N/256
 def box(coords,fill=None,outline=None,width=1):
  d.rectangle(tuple(int(x*s) for x in coords),fill=fill,outline=outline,width=max(1,int(width*s)))
 if kind in ('plate','direction','label'):
  box((13,13,243,243),outline=accent,width=3);box((20,20,236,236),outline=accent,width=1)
  for x,y in ((24,24),(232,24),(24,232),(232,232)):
   d.ellipse((int((x-3)*s),int((y-3)*s),int((x+3)*s),int((y+3)*s)),fill=fg)
 elif kind=='receipt':
  box((18,16,238,240),outline=accent)
  for y in range(94,220,29):box((22,y,234,y+1),fill=accent)
 elif kind=='warning':
  box((0,0,256,22),fill=fg);box((0,234,256,256),fill=fg)
  for x in range(-16,280,32):d.line([(int(x*s),0),(int((x+24)*s),int(22*s))],fill=accent,width=max(1,int(12*s)))
 else:
  box((12,12,244,244),outline=accent,width=2)
  box((12,12,244,22),fill=accent)
 headsize=38 if kind=='price' else 32
 ct(d,heading,38 if kind!='label' else 32,fit(heading,210,headsize),fg)
 if kind=='price':
  ct(d,lines[0],98,fit(lines[0],200,34),fg);ct(d,lines[1],151,fit(lines[1],210,41),accent)
 else:
  start=102;spacing=32 if len(lines)>=3 else 42
  if kind=='receipt':spacing=30;start=96
  for j,line in enumerate(lines):
   ct(d,line,start+j*spacing,fit(line,200,23 if len(lines)>2 else 27,b=False),accent if kind=='cream' and j==0 else fg)
 # damaged faded edge and paper fibres
 ar=np.array(layer,dtype=float);f=noise(seed,(5,11,25,64));fine=noise(seed+22,(64,128,256))
 y,x=np.mgrid[:N,:N]/(N-1);dist=np.minimum.reduce([x,y,1-x,1-y])
 if kind in ('receipt','notice','price','warning'):
  edge=.035+.022*f
  alpha=np.clip((dist-edge)*N/3,0,1)
  # little missing wedge or tear on one edge
  kx,ky=(rng.choice([.12,.86]),rng.choice([.05,.95]))
  tear=np.exp(-((x-kx)/.07)**2-((y-ky)/.08)**2)
  alpha*=1-np.clip((tear-.38)*2.8,0,1)
 else:
  alpha=np.clip((dist-.025)*N/2,0,1)
 stain=np.clip((noise(seed+77,(5,11,20))+.18)*.30,0,.2)
 ar[:,:,:3]=ar[:,:,:3]*(1-stain[:,:,None])+np.stack([stain*57,stain*43,stain*20],axis=-1)
 ar[:,:,:3]+=fine[:,:,None]*8
 ar[:,:,3]=alpha*255
 out=Image.fromarray(np.uint8(np.clip(ar,0,255)),'RGBA')
 ax=(i%4)*N;ay=(i//4)*N;atlas.paste(out,(ax,ay))
 thumb=out.resize((230,230),Image.Resampling.LANCZOS)
 preview.paste(thumb,(12+(i%4)*256,8+(i//4)*280),thumb)
 pd.text((12+(i%4)*256,242+(i//4)*280),id,font=ImageFont.truetype(FE,13),fill='white')
 manifest.append({'id':id,'heading':heading,'fictionalTextLines':lines,'atlasPixelRect':[ax,ay,N,N],'uvRectTopLeft':[i%4/4,i//4/4,.25,.25],'suggestedSizeMetres':meters,'type':kind})
atlas.save(O/'label-atlas.png',optimize=True);preview.save(O/'label-swatches.jpg',quality=94)
(O/'manifest.json').write_text(json.dumps({'originalContent':True,'font':'Noto Sans CJK HK (OFL, rasterized only; do not bundle font files); DejaVu Sans used only in preview labels','atlasSize':[N*4,N*4],'sha256':hashlib.sha256((O/'label-atlas.png').read_bytes()).hexdigest(),'maps':['label-atlas.png'],'alpha':'straight sRGB RGBA','notes':'Fictional decorative typography, not real companies, authentic government notices or medical/pricing advice. Suggested metre dimensions only; atlas aspect square, crop or fit within source plane. UV rect top-left image convention.','labels':manifest},ensure_ascii=False,indent=2))
print('16 distinct fictional sign/receipt/notice label decals, actual RGBA atlas')
