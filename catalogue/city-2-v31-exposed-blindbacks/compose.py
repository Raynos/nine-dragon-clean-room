from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
p=Path(sys.argv[1]); w=p/'work'; out=p/'publish'
def f(n,b=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
def panel(imgs,path,title,subtitle,labels,foots,wide=False):
    # 1200px per full image, vertical is intended for in-chat exact comparison
    src=[Image.open(x).convert('RGB') for x in imgs]
    n=2
    if wide:
        target=930; src=[im.resize((target,round(target*im.height/im.width)),Image.Resampling.LANCZOS) if im.width!=target else im for im in src]; W=2*target+80; H=max(im.height for im in src)+220
    else: 
        W=max(im.width for im in src)+48; H=sum(im.height+48 for im in src)+200
    im=Image.new('RGB',(W,H),'#152128'); d=ImageDraw.Draw(im)
    d.text((24,15),title,font=f(31,True),fill='#e9f2f4')
    d.text((24,57),subtitle,font=f(19),fill='#a4c1ce')
    y=95
    for i,s in enumerate(src):
        x=24+(i*(target+32) if wide else 0)
        d.text((x,y),labels[i],font=f(22,True),fill='#8de0db' if i else '#dfbfa5')
        im.paste(s,(x,y+34))
        if not wide:y+=s.height+48
    if wide:y+=max(s.height for s in src)+56
    for j,line in enumerate(foots):
        d.text((24,y+5+30*j),line,font=f(19,j==len(foots)-1),fill='#a4c1ce' if j<len(foots)-1 else '#f0ce8d')
    im.save(path,quality=94,optimize=True,subsampling=0)
panel([w/'casing-stock.png',w/'casing-trial.png'],out/'02-group1443-blindback-material.jpg',
      'GROUP 1443 / NATIVE BLIND-BACK MASK TRIAL','51 existing source rows • 204 actual wall faces • both images isolated, with no city backdrop',
      ['A / STOCK CPU PHASE & MASK PROXY','B / OPAQUE BAND TONING'],
      ['Nine exact prior sampling hits included • 3,458,398 protected texels identical • 4,061,858 opaque texels changed',
       'OFFLINE SOURCE-FACE MASK TEST / NOT GAMEPLAY • zero new triangles • not the full production shader'],True)
if (w/'candidate-1200.png').exists():
    panel([w/'stock-1200.png',w/'candidate-1200.png'],out/'01-group1443-architecture-comparison.jpg',
          'GROUP 1443 / EXISTING WEST CLIFF ARCADE','Current main f6f01b6 • Market eye, re-aimed local crop',
          ['A / STOCK NATIVE GEOMETRY','B / FIVE FITTED STRUCTURAL SYSTEMS'],
          ['288 exact source rows • 586 existing closed views unchanged • 9 directly sampled blind backs left intact',
           'OFFLINE SOURCE MODEL / NOT GAMEPLAY • matched camera and light; source window geometry proxy'])
