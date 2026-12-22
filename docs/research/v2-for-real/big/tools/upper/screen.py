"""python screen.py picture.png: turn a painting into the tiles of Shing's giant screen, and write them to upper_0.py. A tile is one colour; neighbours of nearly one colour in a row become one tile."""
import sys, base64, zlib, numpy as np
from PIL import Image
W,H=168,104                                              # tiles across and up the screen: 38 by 23.4 m, so each is 23 cm, about a real screen's module
im=Image.open(sys.argv[1]).convert('RGB'); w,h=im.size; nh=int(w*H/W)
if nh<=h: im=im.crop((0,0,w,nh))
else: nw=int(h*W/H); im=im.crop(((w-nw)//2,0,(w+nw)//2,h))
a=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(int); R=[]
for y in range(H):
    x=0
    while x<W:
        n=1
        while x+n<W and n<12 and np.abs(a[y,x:x+n+1]-a[y,x:x+n+1].mean(0)).max()<7: n+=1
        R.append((x,y,n,*a[y,x:x+n].mean(0).round().astype(int))); x+=n
t=base64.b85encode(zlib.compress(np.array(R,np.uint8).tobytes(),9)).decode()
open('upper_0.py','w').write(f'# Shing\'s screen, made by screen.py from city/art/shing-screen.jpg: x, y, length, red, green, blue of each lit tile\nSHING_WH=({W},{H})\nSHING_PIC={t!r}\n'); print(len(R),'tiles',len(t),'characters')
