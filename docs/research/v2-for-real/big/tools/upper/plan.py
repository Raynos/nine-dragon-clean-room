"""plan.py out.jpg y0 y1 [x0 x1 z0 z1]: map of everything between two heights, 25 m grid"""
import sys; sys.dont_write_bytecode=True
from PIL import Image, ImageDraw
import json, math, numpy as np
from ground import ground
F=json.load(open('fixed.json')); PC=json.load(open('pieces.json'))
def draw(out,y0,y1,x0=-250,x1=250,z0=-250,z1=250,S=None):
    S=S or 1500/max(x1-x0,z1-z0); W,H=int((x1-x0)*S),int((z1-z0)*S); g=np.linspace(x0,x1,W),np.linspace(z0,z1,H); X,Z=np.meshgrid(*g); Y=ground(np.clip(X,-250,250),np.clip(Z,-250,250))
    c=np.zeros((H,W,3),np.uint8); c[...]=(28,30,36)
    for t,k in ((-120,(40,44,52)),(-2,(70,78,70)),(12,(92,98,84)),(74,(120,120,92)),(79,(126,116,86)),(144,(160,140,104)),(149,(166,150,112)),(199,(200,180,140)),(204,(206,186,146))): c[Y>=t-.5]=k
    c[(Y>y1)]=(c[Y>y1]*.35+np.array((20,20,20))).astype(np.uint8)
    im=Image.fromarray(c); d=ImageDraw.Draw(im,'RGBA'); P=lambda x,z:((x-x0)*S,(z-z0)*S)
    def box(cx,cz,hw,hd,yaw,**k): a=math.radians(yaw); co,s=math.cos(a),math.sin(a); d.polygon([P(cx+u*hw*co+v*hd*s,cz-u*hw*s+v*hd*co) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))],**k)
    COL=dict(skeleton=(90,160,255,120),band=(120,220,255,110),under=(160,110,220,90),upper=(255,170,60,120))
    for q in PC:
        if q['c'][1]+q['size'][1]/2>y0 and q['c'][1]-q['size'][1]/2<y1 and q['kind']!='x-haunch': box(q['c'][0],q['c'][2],q['size'][0]/2,q['size'][2]/2,q['yaw'],fill=COL.get(q.get('own'),(255,0,0,100)),outline=COL.get(q.get('own'),(255,0,0,100))[:3]+(255,))
    for q in F['keep']:
        if q[4]>y0 and q[3]<y1: d.rectangle((*P(q[1],q[5]),*P(q[2],q[6])),outline=(255,60,60,200))
    for q in F.get('keepo',[]): 
        if q[7]>y0 and q[6]<y1: box(q[1],q[2],q[3],q[4],q[5],outline=(255,60,60,255))
    for x in range(int(math.ceil(x0/25)*25),int(x1)+1,25): d.line((*P(x,z0),*P(x,z1)),fill=(255,255,255,60)); d.text(P(x+.5,z0+1),str(x),fill=(255,255,255,255))
    for z in range(int(math.ceil(z0/25)*25),int(z1)+1,25): d.line((*P(x0,z),*P(x1,z)),fill=(255,255,255,60)); d.text(P(x0+.5,z+.5),str(z),fill=(255,255,255,255))
    im.save(out,quality=88)
if __name__=='__main__': a=[float(v) for v in sys.argv[2:]]; draw(sys.argv[1],*a)
