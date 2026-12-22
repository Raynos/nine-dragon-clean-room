"""python shot.py name out.jpg [w h spp K]"""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys, subprocess, numpy as np, struct, os
from PIL import Image
LOOK=dict(
 day=dict(sun=(.34,.80,.50),sc=(3.3,2.9,2.35),top=(.30,.46,.74),hor=(.74,.82,.90),fog=(.00035,.0010,70),ex=.60,vg=1.0,dl=.10),
 dusk=dict(sun=(-.90,.20,.38),sc=(1.15,.55,.30),top=(.055,.095,.21),hor=(.27,.215,.26),fog=(.00030,.0014,60),ex=1.25,vg=1.1,dl=.85),
 night=dict(sun=(-.5,.7,.38),sc=(.05,.07,.12),top=(.018,.028,.06),hor=(.05,.06,.10),fog=(.0004,.0018,60),ex=1.7,vg=1.2),
 rain=dict(sun=(.3,.9,.3),sc=(0,0,0),top=(.62,.80,1.02),hor=(.70,.86,1.02),fog=(.0010,.0026,80),ex=.95,vg=1.5),
 flat=dict(sun=(.34,.80,.50),sc=(2.6,2.4,2.1),top=(.45,.55,.7),hor=(.8,.84,.9),fog=(.0001,.0001,70),ex=.62,vg=1.0,dl=.35))
CAM={}
GENTLE=(_ROOT+'/gentle-pic')
WORDS='茶樓酒家藥房麵館旅社當鋪理髮牙醫書店燒臘'+'車站'      # tea house, wine house, chemist, noodles, inn, pawnshop, barber, dentist, books, roast meat; the last word only where a sign asks for it (seed 1000): station
# my words: the shared ones first, the under city's own behind them from place 32
def glyphs():
    """signs carry whole words of two letters, never single letters by chance: people look at these pictures"""
    from PIL import ImageDraw, ImageFont
    out=b''; F=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',30)
    for c in WORDS.ljust(32)+'市燈夜市晚安樓梯街河底湯即將開幕紅門戲院紅門大廈第一發電站非工作人員禁止入內貨梯後門往電梯請勿攜帶刀具閘門'.ljust(64): im=Image.new('L',(32,32)); ImageDraw.Draw(im).text((16,16),c,font=F,fill=255,anchor='mm'); out+=im.tobytes()
    return out
def scene(path,look,off=(),cut=None,axis=2,haze=1,seg=None,ex=None,far=1.):
    a=np.load('prims.npy') if seg is None else seg; l=np.load('lamps.npy'); v=np.load('voids.npy') if cut is not None else np.zeros((0,9),np.float32); from ground import G
    if cut is not None and axis==2: v=v[(v[:,4]<=cut)&(v[:,5]>=cut)]
    ho=np.load('holes.npy') if os.path.exists('holes.npy') else np.zeros((0,8),np.float32)
    s=LOOK[look]; pa=np.zeros(32,np.float32); pa[:20]=[*s['sun'],*s['sc'],*s['top'],*s['hor'],*s['fog'],s['ex'],s['vg'],cut if cut is not None else -1e9,axis,haze]; pa[20]=s.get('dl',1.); dl=np.ones(64,np.float32)
    dl[22]=far
    if ex: pa[15]=ex
    for d in off: dl[d]=.015
    with open(path,'wb') as f: f.write(struct.pack('4i',len(a),len(l),len(v),len(ho))); f.write(pa.tobytes()); f.write(dl.tobytes()); f.write(a.astype(np.float32).tobytes()); f.write(l.tobytes()); f.write(v.tobytes()); f.write(G.astype(np.float32).tobytes()); f.write(glyphs()); f.write(ho.astype(np.float32).tobytes())
def shoot(out,eye,look,fov,mode='day',w=1600,h=900,spp=9,K=3,ortho=0,**k):
    t=f'/tmp/_{os.getpid()}'; p=os.path.join(os.path.dirname(os.path.abspath(__file__)),f'_{os.getpid()}'); scene(p+'.bin',mode,**k); r=subprocess.run([*([] if os.environ.get('IN_GENTLE') else [GENTLE]),'./look',p+'.bin',p+'.ppm',*map(str,(w,h,spp,K,*eye,*look,fov)),*([str(ortho)] if ortho else [])],capture_output=True,text=True); print(out,r.stdout.strip(),r.stderr[-300:]); Image.open(p+'.ppm').save(out,quality=90); os.remove(p+'.bin'); os.remove(p+'.ppm')
