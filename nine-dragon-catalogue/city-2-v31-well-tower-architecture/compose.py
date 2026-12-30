from PIL import Image,ImageDraw,ImageFont
import pathlib,sys
work=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);N=int(sys.argv[3]) if len(sys.argv)>3 else 900
a,b=[Image.open(work/f'{name}-{N}.png').convert('RGB') for name in ('stock','candidate')]
assert a.size==b.size
w,h=a.size; gap=18; pad=28; width=w+2*pad; header=128; section=52; foot=96
im=Image.new('RGB',(width,header+2*(section+h)+gap+foot),(22,31,38));d=ImageDraw.Draw(im)
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def draw(x,y,t,n=16,bold_=False,col=(225,235,239)):
    d.text((x,y),t,font=ImageFont.truetype(bold if bold_ else f,n),fill=col)
draw(pad,19,'NINE DRAGON CITY 2  /  WELL · TOWER LIFT',27,True)
draw(pad,57,'938 exact existing structural rows • 5 model designs • 10 representative GLBs',16)
draw(pad,84,'Current source 6918843  /  fixed route-based inspection camera  /  offline render',15,col=(166,186,195))
y=header
for title,sub,img in [
 ('01  STOCK PACKED GEOMETRY','Existing ring support beams, floor plates and opaque structural boxes.',a),
 ('02  SOURCE-FITTED CASING TRIAL','Layered slab edges, gallery channels and support relief inside stock envelopes.',b)]:
    draw(pad,y,title,20,True);draw(pad,y+28,sub,14,col=(166,186,195))
    im.paste(img,(pad,y+section));y+=section+h+gap
draw(pad,y-2,'OFFLINE NATIVE MODEL COMPARISON  ·  NOT GAMEPLAY',16,True,col=(244,199,132))
draw(pad,y+24,'Existing window-address proxy, camera and neutral shaft lighting held identical.',14)
draw(pad,y+48,'11,256 → 30,168 far-tier candidate tris across the fitted rows; no physical changes.',14)
im.save(out/'01-well-tower-lift-comparison.jpg',quality=94,optimize=True)
