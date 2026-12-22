"""Two drawings on paper: the ideas compared, and the larger city with the cube marked."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, random, sys
F=lambda s,b=False: ImageFont.truetype('/System/Library/Fonts/Supplemental/'+('Arial Bold.ttf' if b else 'Arial.ttf'),s)
INK=(38,36,34); RED=(178,44,30); BG=(240,236,226); WASH=(214,206,190)
def ideas(out):
    W,H=1600,1130; im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im); d.text((40,24),'Five ways to be 500 m tall, drawn as sections',font=F(30,True),fill=INK)
    cw,ch=500,470; rn=random.Random(3)
    def frame(i,t,why,win=False):
        x=40+(i%3)*(cw+15); y=80+(i//3)*(ch+45); d.rectangle((x,y,x+cw,y+330),outline=RED if win else (150,145,135),width=5 if win else 2); d.text((x,y+342),t,font=F(22,True),fill=RED if win else INK)
        for k,l in enumerate(why): d.text((x,y+372+k*24),l,font=F(18),fill=INK)
        return x,y
    def homes(pts):
        for (x,y) in pts: h=rn.randint(8,26); w=rn.randint(7,13); d.rectangle((x-w/2,y-h,x+w/2,y),outline=INK,fill=WASH)
    def tower(x,y0,y1,r): d.rectangle((x-r,y1,x+r,y0),outline=INK,fill=WASH,width=2); d.rectangle((x-r+7,y1,x+r-7,y0-4),fill=(120,112,100)); [d.line((x-r+7,y,x-r+14,y),fill=BG,width=2) or d.line((x+r-14,y,x+r-7,y),fill=BG,width=2) for y in range(int(y1)+10,int(y0)-6,13)]
    x,y=frame(0,'1. Nine towers on a plain',['Easy to read, but it is only a structure:','no hill, so nothing explains the height.']); d.line((x+10,y+300,x+cw-10,y+300),fill=INK,width=3); [tower(x+60+q*76,y+300,y+300-rn.randint(110,260),24) for q in range(6)]
    x,y=frame(1,'2. Stacked viaducts',['Streets on streets, all the same.','Reads as floating decks from inside.']); d.line((x+10,y+310,x+cw-10,y+310),fill=INK,width=3)
    for k in range(5):
        yy=y+70+k*50; d.line((x+20,yy,x+cw-20,yy),fill=INK,width=4); [d.line((x+40+q*60,yy,x+40+q*60,yy+48),fill=INK,width=3) for q in range(8)]; homes([(x+50+q*46,yy) for q in range(9) if rn.random()<.5])
    x,y=frame(2,'3. One lived-in bridge',['One great picture and one street.','No bottom half worth walking in.']); d.polygon([(x+2,y+80),(x+90,y+90),(x+120,y+328),(x+2,y+328)],fill=(150,142,128)); d.polygon([(x+cw-2,y+80),(x+cw-90,y+90),(x+cw-120,y+328),(x+cw-2,y+328)],fill=(150,142,128)); d.arc((x+90,y+110,x+cw-90,y+520),180,360,fill=INK,width=8); d.line((x+60,y+104,x+cw-60,y+104),fill=INK,width=5); homes([(x+90+q*20,y+102) for q in range(17)])
    x,y=frame(3,'4. A dam with eight lived-in ribs',['Strong, and says why the city is here.','But all one wall: one face, one view.','Its dam and waterworks were kept.']); d.polygon([(x+cw-150,y+40),(x+cw-110,y+40),(x+cw-60,y+328),(x+cw-230,y+328)],fill=(160,152,138),outline=INK); d.rectangle((x+cw-108,y+60,x+cw-4,y+328),fill=(150,170,180)); 
    for k in range(9): yy=y+50+k*30; d.line((x+cw-155-k*9,yy,x+cw-230-k*22,yy+4),fill=INK,width=3); homes([(x+cw-175-k*11-q*13,yy) for q in range(2+k)])
    x,y=frame(4,'5. The Valley of Towers',['The valley is too wide for one leap, so','people built hollow towers in the middle','and hopped: bank, tower, bank.'],True)
    d.polygon([(x+3,y+70),(x+60,y+95),(x+108,y+150),(x+128,y+327),(x+3,y+327)],fill=(150,142,128)); d.polygon([(x+cw-3,y+50),(x+cw-60,y+85),(x+cw-108,y+140),(x+cw-128,y+327),(x+cw-3,y+327)],fill=(150,142,128)); homes([(x+10+q*13,y+72+q*4+max(0,q-4)*5) for q in range(8)]+[(x+cw-10-q*13,y+54+q*5+max(0,q-4)*5) for q in range(8)])
    tower(x+cw/2,y+327,y+110,52); [d.line((x+124-k*3,y+160+k*34,x+cw/2-52,y+160+k*34),fill=RED,width=4) or d.line((x+cw/2+52,y+176+k*34,x+cw-124+k*3,y+176+k*34),fill=RED,width=4) for k in range(5)]
    x=40+2*(cw+15); y=80+ch+45; d.text((x,y),'Why the fifth won',font=F(22,True),fill=INK)
    for k,l in enumerate(['The ground gives the reason. Nobody','builds in mid-air for fun: they needed','somewhere to rest the bridges.','','A tower is a pier you can live in, so what','holds the city up is also the best view in it.','','Every crossing has three parts, so there is','always a street above, below and across.','','Four rims at four heights, each with its own','ring of light, tell you where you are.','','A stranger can draw it: a Y, a wall across','the top arm, four rings, one big arch.']): d.text((x,y+34+k*25),l,font=F(18),fill=INK)
    im.save(out,quality=90)
def bigmap(out):
    from ground import height
    n=520; R=1300; g=np.linspace(-R,R,n); X,Z=np.meshgrid(g,g); Y,K,D=height(X,Z,False); Y=Y+np.where(Y>-60,40*np.sin(X/170+1)*np.cos(Z/140)*np.clip((np.maximum(abs(X),abs(Z))-270)/300,0,1),0); gy,gx=np.gradient(Y,g[1]-g[0]); sh=np.clip(.72-.45*(gx*.7+gy*.7)/np.sqrt(1+gx**2+gy**2),.2,1.15); t=np.clip((Y+240)/420,0,1)[...,None]; c=np.array([92,88,84])*(1-t)+np.array([226,216,196])*t; a=c*sh[...,None]
    lake=(Z<-240)&(Y<-4); a[lake]=[112,142,158]; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).resize((1300,1300),Image.LANCZOS); W=Image.new('RGB',(1600,1300),BG); W.paste(im,(0,0)); d=ImageDraw.Draw(W); P=lambda x,z:((x+R)/(2*R)*1300,(z+R)/(2*R)*1300); rn=random.Random(5)
    for _ in range(5200):
        x,z=rn.uniform(-R,R),rn.uniform(-R,R); i=int((x+R)/(2*R)*(n-1)); k=int((z+R)/(2*R)*(n-1))
        if Y[k,i]>-105 and not lake[k,i] and max(abs(x),abs(z))>255: px,py=P(x,z); s=rn.uniform(2,4.5); d.rectangle((px-s,py-s,px+s,py+s*.7),fill=(150,142,130) if rn.random()<.7 else (120,114,106))
    T=[(2,20,47,'Lantern'),(0,-126,31,'Gauge'),(-134,126,34,'Well'),(128,144,34,'Drum')]; far=[(-342,282,34),(-590,468,38),(-850,662,34),(283,379,34),(452,634,38),(640,890,34)]
    riv=[(0,-200),(-60,20),(-134,126),(-342,282),(-590,468),(-850,662),(-1300,990)],[(0,-60),(70,40),(128,144),(283,379),(452,634),(640,890),(950,1300)]
    for r in riv: d.line([P(*p) for p in r],fill=(70,96,112),width=5)
    for x,z,r in far: a0,b0=P(x-r*1.3,z-r*1.3); a1,b1=P(x+r*1.3,z+r*1.3); d.ellipse((a0,b0,a1,b1),outline=(250,246,236),width=5,fill=(70,66,62))
    for (p,q) in (((-560,-20),(-250,2)),((250,4),(620,-30)),((-700,130),(-250,108)),((250,130),(700,120)),((0,250),(-10,560))): d.line([P(*p),P(*q)],fill=(236,226,200),width=5)
    d.line([P(-96,-190),P(-50,-216),P(0,-224),P(50,-216),P(96,-190)],fill=(250,246,236),width=9)
    for x,z,r,nm in T: a0,b0=P(x-r*1.3,z-r*1.3); a1,b1=P(x+r*1.3,z+r*1.3); d.ellipse((a0,b0,a1,b1),outline=RED,width=6,fill=(60,40,36))
    a0,b0=P(-250,-250); a1,b1=P(250,250); d.rectangle((a0,b0,a1,b1),outline=RED,width=6)
    def lab(x,z,s,col=(255,252,244),sz=22): px,py=P(x,z); w=d.textlength(s,font=F(sz,True)); d.rectangle((px-w/2-6,py-sz*.7,px+w/2+6,py+sz*.7),fill=(30,28,26)); d.text((px-w/2,py-sz*.6),s,font=F(sz,True),fill=col)
    lab(0,-680,'THE LAKE, level 0'); lab(0,-290,'dam'); lab(-860,-420,'WEST HILL'); lab(870,-420,'EAST HILL'); lab(-60,860,'SOUTH HILL'); lab(-760,770,'the chain goes on'); lab(690,690,'the chain goes on')
    x=1325; d.text((x,30),'The larger city',font=F(28,True),fill=INK); 
    for k,(l,b) in enumerate([('Red square: the 500 m cube.',0),('Map is 2.6 km across.',0),('',0),('Why here',1),('Two valleys meet under',0),('the old dam. The first',0),('towers went up here, so',0),('the city grew out from',0),('this point.',0),('',0),('The four sides',1),('North: the dam, then lake.',0),('A ferry pier at 0.',0),('West: the hill climbs on.',0),('Gate road at 0; the',0),('railway runs on at -28.',0),('East: the same, higher.',0),('South: ridge street at 0.',0),('The two valley floors end',0),('at water gates, shut.',0),('',0),('Outside the square is',0),('seen, never walked.',0)]): d.text((x,76+k*28),l,font=F(19,bool(b)),fill=RED if b else INK)
    d.line((x,1230,x+250,1230),fill=INK,width=4); d.text((x,1240),'500 m',font=F(19),fill=INK); W.save(out,quality=90)
if __name__=='__main__': ideas('ideas.jpg'); bigmap('map.jpg')
