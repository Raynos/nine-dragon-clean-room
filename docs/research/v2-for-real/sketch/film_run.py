# Renders the film: raw frames from the ray tracer, a caption in the corner, H.264 out.
import sys,struct,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
from film3 import *
F=frames(); step=int(sys.argv[2]) if len(sys.argv)>2 else 1; W,H=(960,600) if step==1 else (480,300); F=F[::step]
C=np.array([f[1:] for f in F],np.float32)
open('cams.bin','wb').write(struct.pack('i',len(F))+C.tobytes())
p=subprocess.Popen(['./look3','film.bin','-','film','cams.bin',str(W),str(H),'2'],stdout=subprocess.PIPE)
def ft(z,b=0): return ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',z,index=b)
SP={0:'Shown at about 3 times walking pace',1:'Shown at about 6 times walking pace',2:'Shown at about 2 times walking pace',3:'From the train, at eye height'}
def label(j):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); a,b=LEGS[j][0],SP[j]; w=max(d.textlength(a,font=ft(24,1)),d.textlength(b,font=ft(19)))
    d.rounded_rectangle([16,H-80,16+w+28,H-16],8,fill=(20,20,24,170)); d.text((30,H-74),a,font=ft(24,1),fill=(255,255,255,255)); d.text((30,H-45),b,font=ft(19),fill=(235,226,206,255))
    d.text((W-16,H-24),'Rough test boxes',font=ft(18),fill=(255,255,255,210),anchor='rm',stroke_width=2,stroke_fill=(0,0,0,150)); return im
LB=[label(j) for j in range(len(LEGS))]
if step==1: enc=subprocess.Popen(['/opt/homebrew/bin/ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-preset','slow','-crf',sys.argv[3] if len(sys.argv)>3 else '22','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
sheet=[]
for f in F:
    b=p.stdout.read(W*H*3); im=Image.frombytes('RGB',(W,H),b)
    if step==1: im.paste(LB[f[0]],(0,0),LB[f[0]]); enc.stdin.write(im.tobytes())
    else: sheet.append(im)
if step==1: enc.stdin.close(); enc.wait()
else:
    cols=6; rows=-(-len(sheet)//cols); s=Image.new('RGB',(cols*320,rows*200)); [s.paste(im.resize((320,200)),((i%cols)*320,(i//cols)*200)) for i,im in enumerate(sheet)]; s.save(sys.argv[1])
