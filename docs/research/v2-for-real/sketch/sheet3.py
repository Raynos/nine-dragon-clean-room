from city3 import *
from PIL import Image, ImageDraw, ImageFont
W=2100; M='docs/mockups/day/'
def F(z,b=False): return ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',z,index=1 if b else 0)
INK=(34,32,30); PAPER=(246,242,234); GREY=(104,98,90); WHT=(255,255,255)
RED_,ORA,TEA,BLU,PUR=(206,62,44),(222,138,28),(24,138,128),(38,100,190),(140,58,120)
def tag(d,x,y,t,f,fill=INK,bg=(255,253,247),pad=10,anchor='mm'):
    b=d.textbbox((x,y),t,font=f,anchor=anchor); d.rounded_rectangle([b[0]-pad,b[1]-pad*.7,b[2]+pad,b[3]+pad*.7],9,fill=bg); d.text((x,y),t,font=f,fill=fill,anchor=anchor); return b
def plan():
    x0,x1,z0,z1=-190,125,-122,226; s=W/(x1-x0); H=int((z1-z0)*s)
    sh=np.clip((np.roll(T,-1,1)-T)*.05+(T-np.roll(T,-1,0))*.05,-.3,.3); h=np.clip((T-200)/140,0,1); v=.84+.08*h+sh*.35
    img=np.stack([v*226,v*220,v*208],2); img=np.where((~real)[...,None],img*.25+np.array([196,204,210])*.75,img)
    im=Image.fromarray(np.clip(img[z0+250:z1+250,x0+250:x1+250],0,255).astype(np.uint8)).resize((W,H),Image.BICUBIC); d=ImageDraw.Draw(im); P=lambda x,z:((x-x0)*s,(z-z0)*s)
    q={n[0]:n for n in ST}
    def road(nm,c,edge=0):
        _,p,w,_,_=q[nm]; pts=[P(a,b) for a,b,_ in p]; r=w*s/2+edge
        for a,b in zip(pts,pts[1:]): d.line([a,b],fill=c,width=int(2*r))
        for a in pts: d.ellipse([a[0]-r,a[1]-r,a[0]+r,a[1]+r],fill=c)
    for e in (6,0):                                       # thin streets, then the three streets, the stair and the bridge
        for nm in [n[0] for n in ST[:8]]: road(nm,(150,143,132) if e==0 else (226,221,210),e-6)
    for nm in ('The Ramp','Laundry Street','Laundry Stair','Train Street','Yard Stair','Drain Stair','Kite Stair','West Road','Herbalists Court','Underdeck Terrace'): road(nm,(118,110,100))
    groups=[(ORA,('Middle Lane','Long Landing','Hall Lane')),(TEA,('Valve Floor','Warm Row','Pipe Gate','The Foot','Water Gate','Dentist Row','Noodle Court')),(RED_,('Covered Road','Dragon Gate Square','Temple Row','Stair Head','Cloth Way','Gate Hall')),(PUR,('Gauge Yard',))]
    for c,g in groups:
        for nm in g: road(nm,WHT,7)
        for nm in g: road(nm,c)
    for nm in ('Upper Flights','Lower Flights'): road(nm,WHT,7)
    for nm in ('Upper Flights','Lower Flights'):
        road(nm,BLU); _,p,w,_,_=q[nm]; (ax,az,_),(bx,bz,_)=p; l=math.hypot(bx-ax,bz-az)
        for t in np.arange(1,l,2.6): cx,cz=ax+(bx-ax)*t/l,az+(bz-az)*t/l; nx,nz=-(bz-az)/l*w/2,(bx-ax)/l*w/2; d.line([P(cx-nx,cz-nz),P(cx+nx,cz+nz)],fill=(150,190,236),width=5)
    _,p,w,_,_=q['South Bridge']; pts=[P(a,b) for a,b,_ in p]
    for wd,c in ((w*s+14,INK),(w*s,(250,240,205))):
        d.line(pts,fill=c,width=int(wd),joint='curve')
    for nm in ('Dragon Gate Square','Temple Row','Stair Head'): road(nm,RED_)
    for a,b in zip(RAIL+[RAIL[-1]],RAIL[1:]+[RAIL[0]]):
        p_,r_=P(a[0],a[1]),P(b[0],b[1]); d.line([p_,r_],fill=(70,72,80),width=5); L=math.hypot(r_[0]-p_[0],r_[1]-p_[1]); ux,uz=(r_[0]-p_[0])/L,(r_[1]-p_[1])/L
        for t in np.arange(10,L,30): c=(p_[0]+ux*t,p_[1]+uz*t); d.line([c[0]-uz*13,c[1]+ux*13,c[0]+uz*13,c[1]-ux*13],fill=(70,72,80),width=5)
    f=F(66,1)
    for t,x,z,c in [('1  Halfway Street, 250 m',-84,-34,RED_),('2  Middle Lane, 230 m',44,56,ORA),('3  Lower Street, 210 m',-118,146,TEA)]: tag(d,*P(x,z),t,f,WHT,c,16)
    tag(d,*P(-86,40),'Eighteen Steps',f,WHT,BLU,16); tag(d,*P(-86,53),'the long stair',f,WHT,BLU,16)
    tag(d,*P(26,184),'the bridge',f,INK,(250,240,205),16)
    f2=F(62)
    for t,x,z in [('Station',14,-93),('Dragon Gate Square',72,-49),('West Market',-124,14),('Taiping Ward',82,102),('Dragon Vein',-122,166),('Gauge Yard, 190 m',-64,211),('railway',90,212)]: tag(d,*P(x,z),t,f2)
    for t,x,z,lx,lz in [('Kite Loft',68,-70,92,-84),('Tower Garden',-4,-93,-42,-104)]: d.line([P(x,z),P(lx,lz)],fill=PUR,width=7); a=P(x,z); d.ellipse([a[0]-17,a[1]-17,a[0]+17,a[1]+17],fill=PUR,outline=WHT,width=5); tag(d,*P(lx,lz),t,f2,PUR)
    a=P(112,-8); d.polygon([(a[0]-46,a[1]-30),(a[0]+6,a[1]-46),(a[0]-4,a[1]+18)],fill=INK); tag(d,*P(100,8),'start',f2,WHT,INK)
    a=P(-182,-112); d.line([a[0],a[1]+40,a[0],a[1]-10],fill=INK,width=9); d.polygon([(a[0]-20,a[1]-6),(a[0]+20,a[1]-6),(a[0],a[1]-44)],fill=INK); d.text((a[0]+44,a[1]+4),'uphill',font=f2,fill=INK,anchor='lm')
    return im
WARM=(250,206,110)
def cutdraw(z0,z1,lo,hi,WW,x=36,big=False):
    i=int(x+250); s=WW/(z1-z0); H=int((hi-lo)*s); im=Image.new('RGB',(WW,H),(208,224,236)); d=ImageDraw.Draw(im); Y=lambda h:H-(h-lo)*s; XX=lambda z:(z-z0)*s
    gz=np.array([max(G[k,i],208 if k-250<150 else 206) for k in range(N)]); gz=np.where((xs>150),206,gz)
    for far in range(76,4,-6):                              # houses standing behind the cut, far to near
        ii=min(N-1,i+far); q=far/76; k=max(0,int(z0+250))
        while k<min(N,int(z1+250)+1):
            j=k
            while j+1<N and lot[j+1,ii]==lot[k,ii] and abs(T[j+1,ii]-T[k,ii])<1.5 and (S[j+1,ii]>0)==(S[k,ii]>0): j+=1
            if (S[k,ii]==0 or T[k,ii]>G[k,ii]+6) and T[k:j+1,ii].max()>lo+1:
                c0=[(206,178,146),(190,166,142),(214,190,158),(196,158,134),(178,172,158),(208,184,136)][int(lot[k,ii]*37%6)]; c=tuple(int(v*(1-.62*q-.12)+u*(.62*q+.12)) for v,u in zip(c0,(208,224,236))); a,b=k-250,j-249; tp=float(T[k:j+1,ii].max())
                d.rectangle([XX(a),Y(tp),XX(b)-1,H],fill=c); d.line([XX(a),Y(tp),XX(b),Y(tp)],fill=tuple(int(v*.8) for v in c),width=max(2,int(s*.25))); n=max(1,int((b-a)/3.4))
                for st in range(26):
                    for w in range(n):
                        wx=a+(b-a)*(w+.5)/n; y=tp-1.4-st*3.2; d.rectangle([XX(wx-.6),Y(y),XX(wx+.6),Y(y-1.4)],fill=tuple(int(v*.86) for v in c) if (k*7+st*13+w*29)%6 else (244,214,150))
            k=j+1
    k=0; runs=[]
    while k<N:
        j=k
        while j+1<N and (S[j+1,i]==0)==(S[k,i]==0) and (S[k,i]>0 or (abs(T[j+1,i]-T[k,i])<2 and real[j+1,i]==real[k,i])): j+=1
        runs.append((k,j)); k=j+1
    for k,j in runs:
        if S[k,i]>0 and float(T[k:j+1,i].min())<gz[k]+3: continue
        a,b=k-250,j-249
        if b<z0 or a>z1: continue
        tp=float(T[k:j+1,i].max()); gr=float(gz[k:j+1].min()); rl=real[k,i]; q=int(lot[k,i]*37%6); c=[(206,178,146),(190,166,142),(214,190,158),(196,158,134),(178,172,158),(208,184,136)][q] if rl else (188,200,208); 
        d.rectangle([XX(a),Y(tp),XX(b)-(2 if b-a>2 else 0),Y(gr)],fill=c); d.line([XX(a),Y(tp),XX(b),Y(tp)],fill=tuple(int(v*.6) for v in c),width=max(3,int(s*.35)))
        n=int((b-a)/3.4)
        for st in range(int((tp-gr)/3.2)):
            for w in range(n):
                wx=a+(b-a)*(w+.5)/n; y=tp-1.2-st*3.2
                if y-1.6<gr+.5: continue
                lit=((k*7+st*13+w*29)%5==0); d.rectangle([XX(wx-.7),Y(y),XX(wx+.7),Y(y-1.5)],fill=(WARM if lit else tuple(int(v*.55) for v in c)) if rl else (168,182,192))
    # indoor public floors
    for nm,y,m,_ in ROOMS:
        ks=np.nonzero(m[:,i])[0]
        if len(ks) and nm!='Cut Flats, gallery': a,b=ks.min()-250,ks.max()-249; d.rectangle([XX(a),Y(y+4),XX(b),Y(y)],fill=WARM,outline=(120,70,30),width=max(2,int(s*.25)))
    pts=[(XX(q-250+e),Y(gz[q])) for q in range(max(0,int(z0+250)),min(N,int(z1+250)+1)) for e in (0,1)]; d.polygon(pts+[(WW,H),(0,H)],fill=(112,92,76)); d.line(pts,fill=(70,56,46),width=max(4,int(s*.5)))
    for nm,y,m,_ in ROOMS:                                # floors cut into the ground
        ks=np.nonzero(m[:,i])[0]
        if len(ks) and nm in ('Underdeck','Station concourse','Station upper hall'): a,b=ks.min()-250,ks.max()-249; d.rectangle([XX(a),Y(y+4),XX(b),Y(y)],fill=WARM,outline=(120,70,30),width=max(2,int(s*.25)))
    for k in range(N):
        if S[k,i]>0 and z0<=k-250<=z1:
            c={'Dragon Gate Square':RED_,'Middle Lane':ORA,'Noodle Court':TEA,'Dentist Row':TEA}.get(ST[SID[k,i]][0] if SID[k,i]>=0 else '',(90,82,74)); d.rectangle([XX(k-250),Y(T[k,i]),XX(k-249),Y(T[k,i]-1.6)],fill=c)
    for zc,posts in ((-94,0),(220,1)):                      # the railway: posts, deck, train
        if posts:
            for sg in (-2.1,2.1): d.rectangle([XX(zc+sg-.8),Y(259),XX(zc+sg+.8),Y(206)],fill=(120,116,110))
            d.rectangle([XX(zc-3.6),Y(259.6),XX(zc+3.6),Y(258)],fill=(120,116,110)); d.rectangle([XX(zc-3),Y(261),XX(zc+3),Y(259.2)],fill=(84,80,78))
        else: d.rectangle([XX(zc-4),Y(266),XX(zc+4),Y(260.6)],fill=(60,54,52))
        d.rectangle([XX(zc-1.5),Y(264.6),XX(zc+1.5),Y(261)],fill=(232,226,210)); d.rectangle([XX(zc-1.5),Y(262),XX(zc+1.5),Y(261.2)],fill=RED_); d.rectangle([XX(zc-1),Y(264),XX(zc+1),Y(262.6)],fill=(70,90,110))
    def man(z,y,c=(20,30,90)): d.rectangle([XX(z-.26),Y(y+1.35),XX(z+.26),Y(y)],fill=c); r=max(2,.2*s); d.ellipse([XX(z)-r,Y(y+1.6)-r,XX(z)+r,Y(y+1.6)+r],fill=(180,120,90))
    for z,y in ((-23.6,250),(-29,250),(-34,250),(-38,250),(-27,244),(-33,244),(43,T[293,i]),(80,214),(84,214),(77,214),(-50,259),(-46,250)): man(z,y,[(20,30,90),(150,40,34),(40,90,84)][int(abs(z))%3])
    if big: d.line([XX(-22.2),Y(251.1),XX(-22.2),Y(250)],fill=RED_,width=int(s*.18))
    return im,XX,Y
def section():
    lo,hi=134,345; im,XX,Y=cutdraw(-114,232,lo,hi,W); d=ImageDraw.Draw(im); f=F(58,1)
    ins,ix,iy=cutdraw(-41,-14,241,257,640,big=True); di=ImageDraw.Draw(ins); tag(di,ix(-23.6)-60,iy(254.6),'a person',F(54,1)); di.line([ix(-23.6),iy(253.6),ix(-23.6),iy(252)],fill=INK,width=6)
    X_,Y_=30,im.size[1]-ins.size[1]-30; a,b=XX(-41),XX(-14); d.line([a,Y(241),X_,Y_],fill=WHT,width=5); d.line([b,Y(241),X_+ins.size[0],Y_],fill=WHT,width=5); im.paste(ins,(X_,Y_)); d.rectangle([X_-6,Y_-6,X_+ins.size[0]+6,Y_+ins.size[1]+6],outline=WHT,width=8); d.rectangle([a,Y(257),b,Y(241)],outline=WHT,width=6)
    def call(t,z,h,tx,ty,c=INK): d.line([XX(z),Y(h),XX(tx),Y(ty)],fill=c,width=7); tag(d,XX(tx),Y(ty),t,f,WHT,c,12)
    call('Station and its train',-92,300,-60,336); call('Dragon Gate Square',-34,251,-14,282,RED_); call('Middle Lane',42,225,44,202,ORA); call('Noodle Court',82,213,98,188,TEA); call('railway on posts',220,263,186,292); tag(d,XX(150),Y(172),'solid hill',f,WHT,(112,92,76)); tag(d,XX(118),Y(148),'yellow boxes are indoor streets you can walk',F(52),WHT,(112,92,76))
    return im
if __name__=='__main__':
    p=plan(); q=section(); cw=(W-30*3)//2; ch=int(cw/1.6); parts=[]
    def head(s_,sub,big=66): t=Image.new('RGB',(W,big+112),PAPER); d=ImageDraw.Draw(t); d.text((36,24),s_,font=F(big,1),fill=INK); d.text((36,big+40),sub,font=F(48),fill=GREY); return t
    parts.append(head('Nine Dragon City: the whole city from the train','Rough test boxes at the game’s own lens. Judge the shape, not the finish.',84))
    parts.append(Image.open('v1.ppm').resize((W,int(W/1.6)),Image.LANCZOS))
    rows=[('Arriving in Dragon Gate Square','2','dragon-gate-square/01-covered-road.jpg','A covered street with gaps that let the sun in.'),
          ('Over the Square’s rail','3','dragon-gate-square/05-the-rim.jpg','A stage and a street below, a wall of homes across.'),
          ('Up the Eighteen Steps from the Foot','4','eighteen-steps/08-look-back-up.jpg','40 m of climb, shops on both sides.'),
          ('West Market, Gate Hall','5','west-market/01-gate-hall.jpg','The Market’s street. Three floors of halls stand behind it.'),
          ('Noodle Court','6','taiping-ward/03-noodle-court.jpg','36 m below the Square. The stair at the back climbs to it.'),
          ('Gauge Yard, the lowest street','7','dragon-vein/08-gauge-yard.jpg','60 m below the Square. Sun now reaches a fifth of the floor.')]
    for a_,n_,m,sub in rows:
        parts.append(head(a_,sub)); r_=Image.new('RGB',(W,ch+74),PAPER); d=ImageDraw.Draw(r_); r_.paste(Image.open(f'v{n_}.ppm').resize((cw,ch),Image.LANCZOS),(30,0)); k=Image.open(M+m).convert('RGB'); w_,h_=k.size; nh=int(w_/1.6)
        if nh<=h_: k=k.crop((0,(h_-nh)//2,w_,(h_-nh)//2+nh))
        else: nw=int(h_*1.6); k=k.crop(((w_-nw)//2,0,(w_-nw)//2+nw,h_))
        r_.paste(k.resize((cw,ch),Image.LANCZOS),(60+cw,0)); d.text((30,ch+8),'New layout, test boxes',font=F(42),fill=GREY); d.text((60+cw,ch+8),'Approved picture, same place',font=F(42),fill=GREY); parts.append(r_)
    parts+= [head('Map','Three streets across a hill, one long stair down the middle, one bridge beside it.'),p,head('Cut through the hill','Houses touch and stand on the ground. Only bridges and the railway have air under them.'),q]
    H=sum(z.size[1] for z in parts)+30; out=Image.new('RGB',(W,H),PAPER); y=0
    for z in parts: out.paste(z,(0,y)); y+=z.size[1]
    out=out.resize((1680,int(H*.8)),Image.LANCZOS); out.save('look-1b.png',optimize=True); print(out.size); q.save('b-section.png'); p.save('b-plan.png')
