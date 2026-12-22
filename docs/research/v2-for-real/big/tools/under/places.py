"""places.py: the places the missions ask for by name, one function each. under.py calls them where their ground is still free.
Rooms cut in the rock are only drawn: their walls are the rock, and the hand sums for their roofs are in UNDER-CITY.md. Whatever hangs in the air or stands on the ground is a piece the tester sees."""
from kit import *
import life, os
from life import Bay
PALE=(.72,.86,1.); WARM=life.WARM; COLD=(.70,.85,.95); STEEL=(.30,.33,.35); IRON=(.16,.15,.15); BRICK=(.21,.13,.10); WETROCK=(.13,.125,.115); RUST=(.25,.13,.08)
def use(g): globals().update({k:v for k,v in g.items() if k in ('bed','B','frame','front','inv','at_z','edge','add','glow','tower','near_line','GEN')})
def rock(x0,x1,y0,y1,z0,z1): VOID.append((x0,x1,y0,y1,z0,z1,.6,.35,.2))
def hole(b,L,h0,h1,d0,d1):
    """take the skin of the rock away inside this box"""
    x,_,z=b.p(0,0,(d0+d1)/2); a=math.radians(b.yw); HOLES.append((x,b.y+(h0+h1)/2,z,L/2,(h1-h0)/2,(d1-d0)/2,math.cos(a),math.sin(a)))
def cave(b,L,H,D,col=WETROCK,skip='',mat=0,floor=(2,(.15,.145,.135))):
    """the inside of a room in the rock: u -L/2..L/2, height 0..H, d 0..D. skip: sides left open (f front, b back, l left, r right, t top; B: back, drawn by the caller, because every wall runs 0.4 m past the room and this one stood 0.4 m into a doorway)"""
    b.box(0,-.15,D/2,(L+.6,.3,D+.6),*floor); hole(b,L+.7,-.3,H+.35,-.35-(2.6 if 'f' in skip else 0),D+.35+(2.6 if 'b' in skip else 0))
    if 't' not in skip: b.box(0,H+.2,D/2,(L+.8,.4,D+.8),mat,col)
    l_,r_,f_,b_=(0. if k in skip else .4 for k in 'lrfb')      # a wall runs on past the corner only where the side beside it is closed. Where that one is open its end stood 0.4 m in the doorway, on every storey of the shafts
    for k,u,d,s in (('f',(r_-l_)/2,-.2,(L+l_+r_,H,.4)),('b',(r_-l_)/2,D+.2,(L+l_+r_,H,.4)),('l',-L/2-.2,(D+b_-f_)/2,(.4,H,D+f_+b_)),('r',L/2+.2,(D+b_-f_)/2,(.4,H,D+f_+b_))):
        if k not in skip and not (k=='b' and 'B' in skip): b.box(u,H/2,d,s,mat,col)
    x,_,z=b.p(0,0,D/2); r=max(L,D)/2+.4; rock(x-r,x+r,b.y,b.y+H,z-r,z+r)
def doorway(b,u,d,w=1.6,h=2.4,col=STEEL,t=.3,turn=0):
    for e in (-1,1): b.box(u+(e*(w/2+.15) if not turn else 0),h/2,d+(e*(w/2+.15) if turn else 0),(.3,h,t),3,col,turn=turn)
    b.box(u,h+.15,d,(w+.6,.3,t),3,col,turn=turn)
def ladder(b,u,d,h0,h1,side=1,w=.5,col=RUST):
    """rungs let into the wall, one every 0.4 m"""
    y=h0
    while y<h1: b.rod((u-w/2,y,d),(u+w/2,y,d),.018,3,col); [b.rod((u+e*w/2,y,d),(u+e*w/2,y,d+.14*side),.018,3,col) for e in (-1,1)]; y+=.4
def tubeshaft(b,h0,h1,L,D,col=BRICK,bands=4.,skip='',pillar=0.):
    """four walls of an upright shaft, a ring of darker brick every few metres. pillar: the side of a square pillar of rock that stands in its middle"""
    H=h1-h0; m=(h0+h1)/2
    if not pillar: hole(b,L+.7,h0,h1,-.35,D+.35)
    else:                                                                                                                # four strips round the pillar
        t=(L-pillar)/2; hole(b,L+.7,h0,h1,-.35,t); hole(b,L+.7,h0,h1,D-t,D+.35)
        for e in (-1,1): hole(Bay(lambda u,d,e=e:b.at(u+e*(L-t+.35)/2,d),b.y,b.yw,b.dd,b.rn),t+.35,h0,h1,t,D-t)
    for k,u,d,s in (('f',0,-.2,(L+.8,H,.4)),('b',0,D+.2,(L+.8,H,.4)),('l',-L/2-.2,D/2,(.4,H,D+.8)),('r',L/2+.2,D/2,(.4,H,D+.8))):
        if k not in skip: b.box(u,m,d,s,0,col)
    y=h0+2.
    while y<h1-.5:
        for k,u,d,s in (('f',0,.06,(L,.35,.12)),('b',0,D-.06,(L,.35,.12)),('l',-L/2+.06,D/2,(.12,.35,D)),('r',L/2-.06,D/2,(.12,.35,D))):
            if k not in skip: b.box(u,y,d,s,0,tuple(v*.6 for v in col))      # no ring where the wall is left open: it hung across 36 doorways, 1.73 m over the floor
        y+=bands
    x,_,z=b.p(0,0,D/2); r=max(L,D)/2+.4; rock(x-r,x+r,b.y+h0,b.y+h1,z-r,z+r)
def stairs(b,u0,d0,h0,h1,run,w,axis='d',col=(.17,.16,.15)):
    """one straight flight from h0 up or down to h1, along d or u"""
    n=max(2,round(abs(h1-h0)/.18));
    for i in range(n):
        t=(i+.5)/n; h=h0+(h1-h0)*t; s=run*t; b.box(u0+(s if axis=='u' else 0),h-.12,d0+(s if axis=='d' else 0),(abs(run)/n+.03,.24,w) if axis=='u' else (w,.24,abs(run)/n+.03),0,col)
def switchback(b,h0,h1,L,W,rise=3.6,lamps=0,wear=None):
    """a stair that turns back on itself inside a shaft L long (u) and W wide (d), from h0 (top) down to h1"""
    n=max(1,round((h0-h1)/rise)); r=(h0-h1)/n; run=L-2.4
    for i in range(n):
        e=1 if i%2==0 else -1; dl=W*.25 if e>0 else W*.75; stairs(b,-e*run/2,dl,h0-i*r,h0-(i+1)*r,e*run,W/2-.1,'u'); b.box(e*(run/2+.6),h0-(i+1)*r-.12,W/2,(1.2,.24,W),0,(.16,.15,.14)); b.rod((-e*run/2,h0-i*r+.95,W/2),(e*run/2,h0-(i+1)*r+.95,W/2),.03,3,IRON)
        if lamps and i%lamps==0: b.ball(e*(run/2+.9),h0-(i+1)*r+2.1,W/2,(.09,.12,.09),13,WARM,2.); b.lamp(e*(run/2+.5),h0-(i+1)*r+2.,W/2,WARM,2.2,7.)
        else: b.ball(e*(run/2+.9),h0-(i+1)*r+2.1,W/2,(.09,.12,.09),12,(.20,.20,.19))                # dead
def hung(N,at,yw,y,w,reach,face,dd,dr=6.6,steel=(.20,.20,.21),fl=(2,(.17,.165,.16)),rail=True):
    """one deck on a cliff, hung as the streets are: two needles 2.5 m into the rock, a strut under each, a pad bolted to the rock. face(u,y) is how deep the rock lies. Returns where its outer edge is"""
    d=min(face(u,y-.2) for u in (-w/2,0,w/2)); bm=[]
    for q_,u_ in (('a',-w*.256),('b',w*.256)):
        f0=max(face(u_+e,y-dr) for e in (-1,1)); fd=bed(at,u_,face(u_,y-.9),y-.9); L=reach+2.5+(fd-d); x,z=at(u_,fd+2.5-L/2); bm.append(add('beam',f'{N}.needle{q_}',(x,y-.9,z),(L,.8,.7),yw+90,on='rock',col=steel,g=N,peg=2.5,tm='steel',mat=3,dist=dd)); p0=at(u_,f0+.5); p1=at(u_,d-reach+1.1); x2,z2=at(u_,f0+3.1); xp,zp=at(u_,f0+.65)
        DR.append((2,(p0[0],y-dr,p0[1]),(p1[0],y-1.4,p1[1]),.42,3,steel,0,(),dd,None)); add('raker',f'{N}.strut{q_}',((p0[0]+p1[0])/2,y-(dr+1.4)/2,(p0[1]+p1[1])/2),(math.dist(p0,p1),.9,.8),yw+90,on='rock',col=steel,g=N,dist=dd,raw=[dict(kind='beam',mat='steel',cell=[2.4,9,9],**{'from':[p0[0],y-dr+.25,p0[1]],'to':[p1[0],y-1.25,p1[1]]},size=[.8,.9]),dict(id=f'pad.{N}{q_}',group=N,kind='wall',mat='rc',mid=[xp,y-dr,zp],size=[1.2,1.2,1.],yaw=yw,bolt=f'rock.{N}{q_}',cell=[9,9,9]),dict(id=f'rock.{N}{q_}',group=f'rock.{N}{q_}',kind='ground',mat='rock',mid=[x2,(y-dr+1.2-262)/2,z2],size=[2.,y-dr+1.2+262,4.],yaw=yw)])
    x,z=at(0,d-reach/2+.05); add('slab',N+'.deck',(x,y-.25,z),(w-.1,.5,reach-.1),yw,on=bm,mat=fl[0],col=fl[1],g=N,walk=True,dist=dd)
    if rail: x,z=at(0,d-reach+.1); dress((x,y+.55,z),(w,1.1,.08),yw,3,(.10,.10,.11),t=3,p=(1.7,0),dist=dd)
    return d-reach

# ---- M3: the old stair behind the theatre, the first shut gate, and the dark street below it
def first_gate(rd,RY):
    dd=26; rn=random.Random('first gate'); o=Bay(lambda u,d:rd(u,11.5+d),-58.,RY,dd,rn); H=-108.
    tubeshaft(o,H+4.3,-.1,9.,5.); switchback(o,-.1,H,9.,5.); [o.box(e*4.6,.55,2.5,(.12,1.1,5.4),3,IRON) for e in (-1,1)]; o.box(0,.55,5.2,(9.2,1.1,.12),3,IRON)      # a hole in the floor behind the theatre, with a rail round it
    lob=Bay(lambda u,d:rd(u,7.32+d),-58.,RY,dd,rn); cave(Bay(lambda u,d:lob.at(u-2.4,d),-58.,RY,dd,rn),4.2,3.,4.1,BRICK,'fb'); top=Bay(o.at,-58.,RY,dd,rn)      # the back door's lobby, 4.2 m wide, and the head of the shaft with a roof over it
    top.box(0,3.2,2.5,(9.8,.4,5.8),0,BRICK); [top.box(e*4.7,1.5,2.5,(.4,3.,5.8),0,BRICK) for e in (-1,1)]; top.box(0,1.5,5.2,(9.8,3.,.4),0,BRICK); top.box(2.2,1.5,-.2,(5.4,3.,.4),0,BRICK); hole(top,9.7,-.3,3.35,-.35,5.35); a_,_,b_=top.p(0,0,2.5); rock(a_-5,a_+5,-58.,-55.,b_-5,b_+5)
    [lob.box(-1.25,.35-(q+1)*.175,.02+(q+.5)*.3,(1.5,.7,.3),0,(.17,.16,.15)) for q in range(3)]; top.box(-3.95,-.22,1.25,(1.3,.24,2.5),0,(.16,.15,.14)); top.rod((-4.5,.85,2.5),(-3.3,.85,2.5),.03,3,IRON); top.box(-1.3,.5,.06,(1.9,1.,.06),3,IRON); lob.lamp(-3.,2.6,2.,WARM,2.4,8.)      # three steps down from the theatre's floor, and the landing the first flight starts from
    hall=Bay(lambda u,d:rd(u,11.5+d),-58.+H,RY,dd,rn); cave(hall,9.,4.3,5.,BRICK,'ft')      # the only light is the one they bring
    [hall.box(e*4.25,2.15,-.2,(1.1,4.3,.4),0,BRICK) for e in (-1,1)]
    fr_=Bay(lambda u,d:rd(u,2.6+d),-58.+H,RY,dd,rn); cave(fr_,6.8,5.4,8.9,(.16,.13,.11),'br'); fr_.box(3.6,2.7,8.05,(.4,5.4,2.1),0,(.16,.13,.11)); fr_.lamp(.3,.75,5.2,WARM,7.,16.); fr_.box(.3,.03,5.2,(.24,.06,.24),3,IRON); fr_.box(.3,.17,5.2,(.13,.20,.13),13,WARM,em=1.2); fr_.box(.3,.30,5.2,(.24,.05,.24),3,IRON); [fr_.rod((.3+a_*.1,.05,5.2+b_*.1),(.3+a_*.1,.30,5.2+b_*.1),.012,3,IRON) for a_ in (-1,1) for b_ in (-1,1)]; fr_.rod((.22,.42,5.2),(.38,.42,5.2),.012,3,IRON); [fr_.rod((.3+e*.08,.32,5.2),(.3+e*.08,.42,5.2),.010,3,IRON) for e in (-1,1)]; life.body(fr_,1.7,4.4,turn=95,bag=False); life.body(fr_,1.3,5.5,turn=85,bag=False)
    s=Bay(lambda u,d:rd(2.2+d,6.2-u),-58.+H,RY+90,dd,random.Random('dark street')); W=6.4; N=10; ST_=3.; FL_=5.; D0=4.; L=N*(ST_+FL_); F=16.; r_=F/N/10      # it runs along the cliff, inside the hill: straight ahead the cliff's face is only 30 m away. 80 m long, and 16 m down in ten flights of ten steps, 16 cm high and 30 deep, with 5 m of level street and a house on either side between them
    new=(.42,.45,.47); s.box(0,2.6,1.2,(W+.4,5.2,.35),3,new); [s.box(u,2.6,.98,(.16,5.2,.10),3,(.34,.37,.39)) for u in (-2.6,-1.3,0,1.3,2.6)]; [s.ball(u+e*.22,h,.99,(.035,.035,.02),3,(.5,.52,.54)) for u in (-2.6,-1.3,0,1.3,2.6) for h in np.arange(.3,5.1,.5) for e in (-1,1)]
    s.ball(-.65,1.42,1.0,(.34,.24,.035),3,(.92,.94,.95)); s.box(2.,4.2,.96,(1.9,.42,.04),12,(.62,.60,.52),em=0)                                        # one patch at the height of a shoulder, polished bright by hands
    def tube(d0,d1,h,h1):
        """a length of the street: roof and two walls, and the rock taken away. h: its lower floor, h1: its upper one"""
        m,l=(d0+d1)/2,d1-d0+.05; s.box(0,h1+7.4,m,(W+1,.5,l),0,WETROCK); [s.box(e*(W/2+.2),(h+h1)/2+3.4,m,(.4,8.4+h1-h,l),0,rn.choice([(.12,.10,.09),(.09,.10,.10)])) for e in (-1,1)]
        if h1>h: s.box(0,(h+h1)/2+7.4,d1+.1,(W+1,h1-h+.5,.2),0,WETROCK)      # where the roof steps down with the stairs
        hole(Bay(s.at,s.y+h,RY+90,dd,rn),W+.7,-.5,h1-h+7.3,d0-.05,d1+.05); x,_,z=s.p(0,0,m); rock(x-7,x+7,s.y+h-.4,s.y+h1+7.,z-7,z+7)
    s.box(0,-.25,(D0+.9)/2,(W,.5,D0-.9+.02),2,(.10,.10,.105)); tube(.9,D0,0,0); s.box(0,6.4,.95,(W+1,2.5,.2),0,WETROCK)
    for q in range(N):                                                                                                       # both sides: doors shut, washing still on the line, tables laid. The third door on the left is blue
        d0=D0+q*(ST_+FL_); h1=-q*F/N; h=-(q+1)*F/N; d=d0+ST_+FL_/2; tube(d0,d0+ST_,h,h1); tube(d0+ST_,d0+ST_+FL_,h,h)
        [s.box(0,h1-(i+1)*r_-.25,d0+(i+.5)*ST_/10,(W,.5,ST_/10+.02),0,(.13,.13,.125) if i%2 else (.105,.105,.105)) for i in range(10)]; s.box(0,h-.25,d,(W,.5,FL_+.02),2,(.10,.10,.105)); s.rod((W/2-.25,h1+.95,d0),(W/2-.25,h+.95,d0+ST_),.03,3,IRON)
        for e in (-1,1):
            b=Bay(lambda u,v,d=d,e=e:s.at(e*(W/2-v),d+e*u),s.y+h,RY+90-90*e,dd,random.Random(f'dark{q}{e}')); blue=e>0 and q==2; b.box(-.9,1.05,.04,(1.1,2.1,.10),12,(.05,.16,.42) if blue else rn.choice([(.12,.09,.07),(.10,.12,.11),(.13,.07,.06)])); b.box(-.9,2.2,.05,(1.4,.14,.12),0,(.13,.12,.11)); b.box(0,2.85,.5,(4.6,.07,1.),3,rn.choice([(.16,.17,.17),(.17,.12,.09),(.12,.15,.14)]))
            if rn.random()<.5: life.shutter(b,1.2,1.9,.1,2.5,.06)
            else: b.box(1.2,1.6,.05,(1.5,1.3,.08),12,(.035,.04,.05)); [b.rod((1.2+k*.3,.95,.12),(1.2+k*.3,2.25,.12),.014,3,IRON) for k in range(-2,3)]
            rn.choice((life.plant,life.bucket,life.crates,life.stool,life.bike))(b,.2 if not blue else 2.,.55)
            b.box(.2,3.6,.35,(.7,1.4,.12),12,rn.choice([(.10,.035,.035),(.03,.07,.066),(.09,.075,.035)]))                    # signs, all dead
        if q%2: s.wire((-W/2,h+3.8,d+1),(W/2,h+3.9,d+1),.01,.25); [s.box(-W/2+.8+k*.62,h+3.2-rn.random()*.12,d+1,(.44,.8,.03),14,rn.choice(life.RAG)) for k in range(8)]
    e_=Bay(s.at,s.y-F,RY+90,dd,rn); m=D0+L; e_.box(0,3.2,m+.2,(W+.8,8.,.4),3,IRON); e_.box(0,.03,m-2.,(W,.04,4.),7,(.02,.02,.025)); e_.ball(-1.2,2.6,m-1.6,(.10,.14,.10),13,PALE,1.5); e_.lamp(-1.2,2.6,m-1.6,PALE,9.,26.)      # black water at the bottom, and a ghost lamp over it, by the second gate
    g_=Bay(s.at,s.y-F*.5,RY+90,dd,rn); m=D0+4*(ST_+FL_)+ST_+2.5; g_.rod((.5,7.1,m),(.5,4.6,m),.012,12,IRON); g_.ball(.5,4.45,m,(.10,.14,.10),13,PALE,1.5); g_.lamp(.5,4.2,m,PALE,6.,18.);      # from the roof, over the middle: beside a wall it lit one sign so brightly that nobody saw the stair
    s.lamp(-1.,2.2,3.,WARM,5.,14.)

# ---- M11: the pump pit, the hatch, the hoist shaft with four rings, nine metres of floor, one iron door and a dry stair down to the station
PIT_=(-30.,-101.); PIT_S=(14.,18.)
def cistern(rd,RY,g='d.block'):
    """the old cistern under the theatre, 6.6 by 9 m and 6.1 m high, with two columns and a brick vault, and the storm drain that runs through it: a bed 2.5 m wide and 2 m deeper, a dry bank beside it, down a shaft in the rock with a stair, out at the foot of the cliff between two buttresses.
    Columns, landings and flights are pieces. The rock's face, the vault and the water are only drawn"""
    import stairs as ST
    rn=random.Random('cistern'); dd=14; a=math.radians(RY); fr=ST.Fr(*rd(0,0),RY,(math.sin(a),math.cos(a))); TOP=-59.9; FL=-66.; BED=-68.; BLACK=(.02,.02,.025); DR_=(.20,.15,.13); b=Bay(lambda u,d:rd(u,d),0.,RY,dd,rn); GR=(.17,.16,.15)
    bx=lambda u0,u1,v0,v1,y0,y1,mat=0,col=BRICK,em=0:b.box((u0+u1)/2,(y0+y1)/2,(v0+v1)/2,(u1-u0,y1-y0,v1-v0),mat,col,em=em)
    for u0,u1,v0,v1,y0,y1 in ((-10.9,-4.1,-4.6,4.6,BED-.3,TOP),(-4.2,4.5,-4.6,-.6,BED-.3,-63.5),(4.3,10.54,-4.6,.7,-127.,-63.5)): x,z=rd((u0+u1)/2,(v0+v1)/2); HOLES.append((x,(y0+y1)/2,z,(u1-u0)/2,(y1-y0)/2,(v1-v0)/2,math.cos(a),math.sin(a)))      # the rooms in the rock, for the pictures and for whoever walks there
    # the room. The channel runs along its front side
    bx(-10.8,4.4,-2.,-.7,-66.3,FL,2,GR); bx(-10.8,-4.2,-.7,4.5,-66.3,FL,2,GR); bx(-10.8,4.4,-4.5,-2.,-68.3,BED,0,GR); bx(-10.8,4.4,-2.,-1.9,-68.,-66.02,0,BRICK); bx(-10.8,4.4,-4.48,-2.02,-67.1,-67.05,7,BLACK)
    bx(-11.2,-10.8,-4.9,4.9,-68.3,TOP); bx(-10.8,-4.2,4.5,4.9,FL,TOP); bx(-10.8,-4.2,-4.9,-4.5,-68.3,TOP); bx(-4.2,-3.8,-.7,4.9,FL,TOP); bx(-4.2,-3.8,-4.5,-.7,-63.6,TOP); bx(-10.85,-10.75,-4.1,-2.4,-67.9,-66.4,13,(.01,.01,.01))      # the last: where the drain comes in, a low dark mouth
    for v in (-1.9,1.9): b.box(-7.5,TOP-.25,v,(1.7,.5,1.7),0,DR_); b.box(-7.5,FL+.25,v,(1.5,.5,1.5),0,DR_)
    for side in (-1,1):                                                                                                  # two barrels of brick, side by side on the columns; the front half of the right one is open, under the lobby
        m=-7.5+side*1.65
        for i in range(7):
            q=math.pi*(i+.5)/7; v0=0. if side>0 else -4.5; b.box(m+1.65*math.cos(q),TOP-1.55+1.35*math.sin(q),(v0+4.5)/2,(.2,.86,4.5-v0),0,tuple(k*rn.uniform(.9,1.1) for k in BRICK),turn=0) if i in (0,6) else b.box(m+1.65*math.cos(q),TOP-1.55+1.35*math.sin(q),(v0+4.5)/2,(.80,.24,4.5-v0),0,tuple(k*rn.uniform(.9,1.1) for k in BRICK))
    for h in (-61.6,-63.4): bx(-10.79,-10.7,-4.5,4.5,h,h+.12,0,DR_); bx(-10.8,-4.2,4.42,4.5,h,h+.12,0,DR_)               # tide marks of a hundred years
    ladder(Bay(lambda u,d:rd(-10.7+d,3.4+u),FL,RY,dd,rn),0,.05,0,5.6); b.ball(-5.2,-63.,3.9,(.09,.12,.09),13,life.WARM,3.); b.lamp(-5.2,-63.2,3.6,life.WARM,5.,13.); b.lamp(-7.5,-64.6,-3.6,COLD,2.2,9.)
    bx(-6.9,-4.3,-4.4,-.4,-57.34,-57.28,12,(.20,.12,.07)); [bx(-6.9,-4.3,-4.4+k*.95,-4.4+k*.95+.16,-57.6,-57.34,12,(.16,.10,.06)) for k in range(5)]      # the lobby's floor over the hole in the raft: boards on joists
    for i,v in enumerate((-1.9,1.9)):
        fr.box('foundation',f'{g}.cistpad{i}',(-8.4,-6.6),(v-.9 if i else -2.8,v+.9),(-69.2,FL-.02 if i else -67.2),on='rock',mat=0,col=DR_,g=g,dist=dd); fr.box('column',f'{g}.cist{i}',(-8.05,-6.95),(v-.55,v+.55),(FL-.02 if i else -67.2,TOP),on=[f'{g}.cistpad{i}'],mat=0,col=DR_,g=g,dist=dd,tm='rc')
    # the way on: bank and channel under 2.4 m of air, then the shaft: water falls on the cliff's side, two flights a storey on the other
    bx(-3.8,4.4,-4.9,-4.5,-68.3,-63.2); bx(-3.8,4.4,-.7,-.3,-66.3,-63.2); bx(-3.8,4.4,-4.9,-.3,-63.6,-63.2)
    U0,U1,V0,V1=4.4,10.44,-4.5,.6; Y1=-126.; n_=12; p=(FL-Y1)/n_; n=math.ceil(p/2/.176); W=1.2; run=(n-1)*.26; S0=-1.9; H=-63.6-Y1
    s=Bay(lambda u,d:rd((U0+U1)/2+u,V0+d),Y1,RY,dd,rn); s.box(-(U1-U0)/2-.2,H/2-1.3,(V1-V0)/2,(.4,H-2.6,V1-V0+.8),0,GR) ; s.box((U1-U0)/2+.2,H/2,(V1-V0)/2,(.4,H,V1-V0+.8),0,GR); s.box(0,H/2,V1-V0+.2,(U1-U0+.8,H,.4),0,GR); s.box(0,H/2+1.3,-.2,(U1-U0+.8,H-2.6,.4),0,GR); s.box(-1.9,1.3,-.2,(2.6,2.6,.4),0,GR); s.box(2.2,1.3,-.2,(2.,2.6,.4),0,GR); s.box(0,H+.2,(V1-V0)/2,(U1-U0+.8,.4,V1-V0+.8),0,GR); s.box(0,-1.2,1.25,(U1-U0,.4,2.5),0,GR)
    bx(U0,U0+1.3,-4.4,-2.1,Y1-.9,-67.2,7,(.05,.07,.08)); bx(U0,U1,-4.48,-2.02,Y1-.45,Y1-.4,7,BLACK); g2='d.drain'; sk=dict(step=(.20,.19,.175),rail='iron',hand=IRON); k_=dict(on='rock',mat=0,col=GR,g=g2,dist=dd,walk=True); ids=[]
    fr.box('slab',f'{g2}.bank',(-4.2,U0),(-2.,-.7),(FL-.3,FL),**k_); w=U0+W
    for q in range(n_+1):
        y=Y1+p*q; ids.append(fr.box('slab',f'{g2}.{q}.land',(U0,w),(S0-.1 if q==n_ else S0,V1),(y-.3,y),**k_))
        if q:
            ym=y-p/2; h=fr.box('slab',f'{g2}.{q}.half',(w+run,w+run+W),(S0,V1),(ym-.3,ym),**k_); s.lamp(1.,ym-Y1+2.1,3.9,life.WARM if q%3 else PALE,2.6,9.)
            ST.flight(fr,f'{g2}.{q}.up0',(w,S0+W/2),(w+run,S0+W/2),y-p,ym,W-.04,n,g2,dd,[ids[q-1],h],sk); ST.flight(fr,f'{g2}.{q}.up1',(w+run,V1-W/2),(w,V1-W/2),ym,y,W-.04,n,g2,dd,[h,ids[q]],sk)
            m=s.p(0,0,0); mx,mz=rd(w+run/2,S0+.02); dress((mx,ym+.55,mz),(run,1.1,.06),RY,3,IRON,t=3,p=(1.7,0),dist=dd)
    # out at the bottom: over the water on a slab, through the cliff, between two buttresses of the terrace
    fr.box('slab',f'{g2}.sill',(7.5,9.1),(-4.5,S0-.02),(Y1-.3,Y1),**k_); fr.box('slab',f'{g2}.join',(w+.02,9.1),(S0,S0+W),(Y1-.3,Y1),**k_); o=Bay(lambda u,d:rd(8.3+u,-14.+d),Y1,RY,dd,rn); cave(o,2.2,2.4,9.5,GR,'fb'); fr.box('slab',f'{g2}.out',(7.5,9.1),(-14.,-4.52),(Y1-.3,Y1),**k_); doorway(o,0,.5,1.7,2.2,STEEL); o.lamp(0,2.,6.,life.WARM,2.6,9.)
    print(f'  drain: {n_} storeys of 2x{n} steps, {p/2/n:.3f} m high, .26 deep, from {FL} to {Y1}')
def drains():
    import stairs as ST
    dd=10; X,Z=PIT_; L,D=PIT_S; g='d.pit'; rn=random.Random('pump pit'); top=-181.4
    for nm,x0,x1,z0,z1,lo_,hi_,on in (('w',X-9.4,X-7.,Z-8.78,Z+11.4,-186.8,top,'rock'),('e',X+7.,X+9.4,Z-11.4,Z+11.4,-186.8,top,'rock'),('n',X-3.9,X+7.,Z-11.4,Z-9.,-186.8,top,'rock'),('n2',X-6.28,X-3.92,Z-11.4,Z-9.,-186.8,-182.5,'rock'),('n3',X-7.45,X-6.3,Z-11.38,Z-8.8,-186.1,-182.5,['d.arc1.foot1']),('s',X-7.,X+7.,Z+9.,Z+11.4,-186.8,top,'rock')): add('wall',f'{g}.{nm}',((x0+x1)/2,(lo_+hi_)/2,(z0+z1)/2),(x1-x0,hi_-lo_,z1-z0),0,on=on,col=(.17,.16,.15),g=f'{g}.{nm[0]}',dist=dd,walk=True); PLACED.append(((x0+x1)/2,(z0+z1)/2,max(x1-x0,z1-z0)/2.4,-187,top+3))
    # the bridge comes in 0.8 m lower than the rim: a landing level with it, five steps up to the rim, and two flights down to the floor
    fr=ST.Fr(0,0,0,(0,1)); sk=dict(step=(.20,.19,.17),rail='iron',hand=IRON); k_=dict(mat=0,col=(.17,.16,.15),g=f'{g}.n',dist=dd,walk=True); ld=fr.box('slab',f'{g}.land',(X-7.45,X-3.92),(Z-11.38,Z-9.),(-182.5,-182.2),on=[f'{g}.n2',f'{g}.n3'],clear=['d.arc1*'],**k_)
    hf=fr.box('foundation',f'{g}.half',(X-6.7,X-5.1),(Z-6.1,Z-4.9),(-187.,-184.1),on='rock',**k_); ft=fr.box('foundation',f'{g}.pad',(X-6.7,X-5.1),(Z-2.,Z-1.2),(-187.,-186.),on='rock',**k_)
    for nm,a,b_,y0,y1,w,n,on in (('rim',(X-5.06,Z-10.2),(X-3.9,Z-10.2),-182.2,top,2.2,5,[f'{g}.land',f'{g}.n']),('upper',(X-5.9,Z-6.1),(X-5.9,Z-9.),-184.1,-182.2,1.5,11,[f'{g}.half',f'{g}.land']),('lower',(X-5.9,Z-2.),(X-5.9,Z-4.9),-186.,-184.1,1.5,11,[f'{g}.pad',f'{g}.half'])): ST.flight(fr,f'{g}.{nm}',a,b_,y0,y1,w,n,f'{g}.n',dd,on,sk)
    for x,z,w,yw in ((X-9.3,Z+1.3,20.2,90),(X+9.3,Z,22.8,90),(X+1.6,Z-11.3,15.4,0),(X,Z+11.3,18.8,0),(X-6.8,Z-7.4,3.2,90),(X-5.05,Z-7.4,3.2,90)): dress((x,top+.55,z),(w,1.1,.08),yw,3,IRON,t=3,p=(1.7,0),dist=dd)
    b=Bay(lambda u,d:(X+u,Z-D/2+d),-186.,0,dd,rn); b.box(0,.03,D/2,(L,.06,D),0,(.10,.095,.09));
    q=0
    for i in range(4):
        for j in range(3):
            if (i,j)==(3,1): continue                                                                                        # eleven clean squares, a dead fan and a wet pipe by each
            u,d=-2.6+j*4.2,2.8+i*4.; b.box(u,.075,d,(2.3,.03,2.3),0,(.33,.32,.30)); [b.box(u+e*1.0,.10,d+f*1.0,(.22,.05,.22),3,RUST) for e in (-1,1) for f in (-1,1)]
            b.rod((u+1.6,.55,d-.18),(u+1.6,.55,d+.18),.5,3,(.10,.22,.16)); [b.box(u+1.6,.55,d-.2,(.9,.12,.03),3,(.24,.25,.25),turn=0) for _ in (0,)]; b.rod((u-1.45,.12,d-1.),(u-1.45,.12,d+1.2),.11,3,(.22,.14,.10)); b.rod((u-1.45,.12,d+1.2),(u-1.45,2.2,d+1.2),.11,3,(.22,.14,.10)); q+=1
            if q in (3,6,8,11): b.ball(u,.10,d,(rn.uniform(.9,1.6),.022,rn.uniform(.8,1.3)),7,(.03,.03,.03))
    b.box(1.6,.10,D-3.2,(2.0,.10,2.0),11,(.22,.14,.08)); [b.box(1.6,.16,D-3.2+e*.6,(2.0,.06,.16),3,RUST) for e in (-1,1)]; b.rod((2.1,.2,D-3.6),(2.1,.2,D-3.3),.10,3,IRON)      # the hatch they are sitting on
    for u,d in ((.2,D-2.6),(3.2,D-3.),(1.6,D-1.6)): life.sitter(b,u,d)
    b.ball(-L/2+2.8,3.4,2.4,(.07,.10,.07),13,WARM,3.); b.lamp(-L/2+2.8,3.2,2.6,WARM,9.,22.); b.lamp(2.,2.4,D-5.,(1.,.7,.42),7.,18.)
    # under it: a brick drain to the old hoist shaft
    hx,hz=X+1.6,Z+D/2-3.2; dr=Bay(lambda u,d:(hx+u,hz-1.+d),-191.,0,dd,random.Random('drain')); cave(dr,2.4,2.3,17.,BRICK,'b',floor=(2,(.09,.09,.09))); ladder(dr,0,.1,0,5.); dr.ball(0,.02,8,(.5,.02,7.),7,(.02,.02,.02)); dr.box(0,.5,16.7,(2.4,1.,.08),3,(.24,.14,.09)); [dr.rod((-1.1,1.7+q_*.2,0),(-1.1,1.7+q_*.2,17.),.06,3,RUST) for q_ in range(2)]; dr.lamp(.4,1.6,3.,WARM,2.6,9.)
    sz=hz+16.; s=Bay(lambda u,d:(hx+u,sz+d),-227.,0,dd,random.Random('hoist')); W=5.4; tubeshaft(s,3.6,40.,W,5.4); s.box(0,41.,2.7,(6.6,.5,6.6),11,(.20,.13,.08)); ladder(s,1.9,5.35,0,39.8,1,.55)      # forty metres, rungs up one side, hatch boards over the top
    for q_,h in enumerate((38.,28.,18.,8.)): s.ball(-1.2,h,5.2,(.22,.22,.05),3,(.36,.30,.20)); s.rod((-1.2,h,5.05),(-1.2,h-9.6 if q_<3 else .6,4.9),.03,12,(.38,.30,.18)); s.lamp(-.6,h-.5,3.6,WARM if q_<3 else PALE,8.,16.)
    for h in (33.,24.,13.): s.rod((-W/2,h,1.2),(W/2,h,1.2),.28,3,(.20,.14,.10)); s.rod((-W/2,h+.7,1.7),(W/2,h+.7,1.7),.14,3,(.14,.18,.17))                              # the pipes the slingers shoot from
    s.box(0,20.,.05,(1.2,40.,.03),7,(.05,.08,.09))                                                                           # the river, thrown against one wall
    f=Bay(lambda u,d:(hx+u,sz+d),-227.,0,dd,random.Random('nine metres')); cave(f,W,3.6,14.6,BRICK,'t',floor=(2,(.08,.08,.08))); f.box(0,3.8,10.,(W+.8,.4,9.6),0,BRICK); f.ball(0,.03,6.,(2.3,.022,5.),7,(.02,.02,.02)); f.lamp(.8,2.2,12.8,WARM,4.2,12.); f.ball(.95,1.55,13.9,(.07,.1,.07),13,WARM,3.); life.body(f,1.1,13.8,turn=180,bag=False)
    doorway(f,0,14.45,.95,2.1,(.24,.13,.08),.35); f.box(-.75,1.05,14.0,(.09,2.1,.95),3,(.26,.14,.09)); [f.ball(-.69,h,14.0+e*.3,(.02,.04,.04),3,RUST) for h in (.3,1.05,1.8) for e in (-1,1)]      # one iron door, one person wide
    t=Bay(lambda u,d:(hx+u,sz+14.8+d),-227.,0,6,random.Random('dry stair')); FALL_=15.6; RUN_=17.
    n=26
    for i in range(n): d=(i+.5)*RUN_/n; h=-(i+1)*FALL_/n; t.box(0,h-.3,d,(1.8,.6,RUN_/n+.04),0,(.24,.22,.19)); t.box(0,h+2.9,d,(2.4,.4,RUN_/n+.04),0,BRICK); [t.box(e*1.1,h+1.3,d,(.4,3.4,RUN_/n+.04),0,(.25,.18,.13)) for e in (-1,1)]
    x,_,z=t.p(0,0,RUN_/2); rock(x-1.5,x+1.5,-243,-224,z-RUN_/2,z+RUN_/2); [t.lamp(0,-FALL_*q_/3+2.2,RUN_*q_/3+1.,(1.,.62,.30),2.4+q_,9.) for q_ in range(4)]
    p=Bay(lambda u,d:(hx+.9-d,sz+14.8+RUN_+1.1-u),-242.6,0,6,random.Random('to the station')); cave(p,2.2,2.8,hx+.9+36.5,(.25,.19,.14),'bf'); p.lamp(0,2.3,4.,(1.,.62,.30),4.,12.)      # and a passage west, into the First Station
    PLACED.append((hx,sz+2.7,4.,-187,-182)); dress((hx,-185.6,sz+2.7),(7.2,.7,7.2),0,0,(.18,.17,.16),dist=dd); dress((hx,-185.2,sz+2.7),(5.4,.12,5.4),0,11,(.20,.13,.08),dist=dd)
    return dict(pit=(X,-186,Z),shaft=(hx,-227,sz+2.7),door=(hx,-227,sz+14.45))

# ---- M11 to M13: the pump shaft, the one way up from the river. The rock is its wall; its top opens behind the last street
def pump_shaft(s0):
    dd=11; at,yw=frame('W',s0); f=front('W',s0,-185); b=Bay(lambda u,d:at(u,f+20.+d),-186.,yw,dd,random.Random('pump shaft')); tubeshaft(b,3.4,36.4,6.,6.,(.17,.16,.155),3.,''); foot=Bay(lambda u,d:at(u,f+12.4+d),-186.,yw,dd,random.Random('shaft foot')); cave(foot,3.4,3.4,13.8,(.16,.15,.14),'bf'); cave(b,6.,3.4,6.,(.16,.15,.14),'ft')
    for u in (-2.2,2.2): b.rod((u,0,.4),(u,41.,.4),.12,3,RUST); b.rod((u,0,5.6),(u,41.,5.6),.12,3,RUST)                       # the guide rails of the hoist, and the rope they left hanging on purpose
    b.rod((.3,.8,3.),(.3,40.4,3.),.035,12,(.44,.36,.22)); ladder(b,-1.4,5.95,0,36.,1); [b.box(1.2,h,5.6,(2.6,.3,.8),0,(.2,.19,.18)) for h in (9.,18.,27.)]      # three ledges to get your breath on
    for h,c in ((2.4,PALE),(12.,WARM),(24.,PALE),(35.,WARM)): b.lamp(1.8,h,4.6,c,8.,18.)
    t=Bay(lambda u,d:at(u,f+13.2+d),-149.95,yw,dd,random.Random('guard post')); cave(t,7.6,4.4,14.,(.20,.19,.18),'f',floor=(2,(.17,.165,.16)))
    t.box(0,.06,9.8,(5.6,.10,5.6),7,(.01,.01,.01)); [t.box(e*3.1,.5,9.8,(.12,1.,6.2),3,(.42,.33,.05)) for e in (-1,1)]; t.box(0,.5,12.9,(6.2,1.,.12),3,(.42,.33,.05)); t.box(0,.5,6.7,(6.2,1.,.12),3,(.42,.33,.05)); t.rod((-3.,3.9,9.8),(3.,3.9,9.8),.18,3,(.30,.12,.07)); t.rod((-.5,3.6,9.8),(.5,3.6,9.8),.5,3,(.16,.15,.15))
    t.box(-3.1,.95,2.4,(1.6,.9,.8),12,(.22,.24,.24)); [life.body(t,u,d,turn=a,bag=False) for u,d,a in ((-3.2,3.4,180),(-1.4,5.2,20),(2.9,4.6,200),(3.4,2.2,90),(1.3,2.8,0))]; t.box(0,4.1,5.,(1.4,.06,.12),13,(.85,.93,1.),em=2.6); t.lamp(0,3.5,5.,(.85,.93,1.),9.,16.); t.box(3.,2.4,.35,(2.6,.34,.06),4,PALE)
    b.box(0,3.,-7.7,(3.6,3.1,.12),3,IRON); return dict(foot=at(0,f+12.4),top=at(0,f+14.))
SHUT=os.environ.get('SHUT','0')=='1'                      # ONE SWITCH for every gate of the under city: SHUT=1 draws them down (M11, and before M8 the burial wall), otherwise all are open
def burial(s=1260.,u0=-1.,d1=30.):
    """the burial wall at the back of the temple court (-140) and behind it the burial stair (M8), cut in the rock: four times round a pillar, wide and shallow, down to the river street at -186, with two greased rails for the coffins"""
    import stairs as ST
    g='d.burial'; dd=9; at,yw=frame('W',s); a=math.radians(yw); n_=(math.sin(a),math.cos(a)); f=ST.Fr(*at(0,0),yw,n_); rn=random.Random(g); GR=(.21,.205,.195); W=2.4; S_=8.8; Y1,Y0=-140.,-186.; M=16; dy=(Y1-Y0)/M; q_=round(dy/.144)      # an easy pace for people who carry: 14 cm up, 34 cm on
    # the wall between two columns of the court: niches with names, and an opening. Its stone door stands beside it, or in it
    ja=[f.box('wall',f'{g}.jamb{e}',(u0+e*1.65-.55,u0+e*1.65+.55),(24.2,24.9),(Y1,Y1+5.4),on='rock',col=GR,g=g,dist=dd) for e in (-1,1)]; f.box('beam',f'{g}.lintel',(u0-1.1,u0+1.1),(24.2,24.9),(Y1+2.7,Y1+5.4),on=ja,pin=ja,col=GR,g=g,dist=dd,tm='rc')
    for i in range(7):
        for j in range(9):
            u,y=u0-1.92+i*.64,Y1+.35+j*.56
            if abs(u-u0)<1.25 and y<Y1+2.8: continue
            f.dress((u-.25,u+.25),(24.1,24.2),(y,y+.46),0,tuple(v*rn.uniform(.6,.85) for v in GR),dist=dd); rn.random()<.3 and glow(*(lambda q,y_:(q[0],y_,q[1]))(f.at(u,24.05),y+.08),(1.,.5,.2),.5,1.6,dd)
    f.dress((u0-1.1,u0+1.1) if SHUT else (u0+1.3,u0+3.3),(24.3,24.75) if SHUT else (23.7,24.1),(Y1,Y1+2.65),0,(.17,.165,.155),dist=dd)
    top=Bay(lambda u,d:at(u0+u,24.95+d),Y1,yw,dd,rn); cave(top,2.5,2.8,d1-24.95,WETROCK,'fb'); top.lamp(0,2.3,3.4,WARM,3.,9.); top.ball(0,2.45,3.4,(.07,.10,.07),13,WARM,3.)
    # the shaft and its pillar
    c=Bay(lambda u,d:at(u0+S_/2+u,d1+d),Y0,yw,dd,rn); T=S_+W; H=Y1-Y0+3.4; tubeshaft(c,-.3,H,T,T,(.20,.185,.165),dy*4,'f',S_-W); c.box(W/2+.2,H/2,-.2,(S_+.4,H,.4),0,(.20,.185,.165)); c.box(-S_/2,(2.8+Y1-Y0)/2,-.2,(W,Y1-Y0-2.8,.4),0,(.20,.185,.165)); c.box(0,H/2,T/2,(S_-W,H,S_-W),0,(.185,.17,.15)); c.box(0,H+.2,T/2,(T+.8,.4,T+.8),0,WETROCK)
    C=[(u0,d1+W/2),(u0,d1+W/2+S_),(u0+S_,d1+W/2+S_),(u0+S_,d1+W/2)]; ids=[]; f.dress((u0-1.2,u0+1.2),(d1-.6,d1+.3),(Y1-.05,Y1+.02),0,(.17,.16,.145),dist=dd)      # a worn sill, 2 cm high, where the passage meets the first landing
    for k in range(M+1): (u,d),y=C[k%4],Y1-k*dy; ids.append(f.box('slab',f'{g}.land{k}',(u-W/2,u+W/2),(d-W/2,d+W/2),(y-.35,y),on='rock',mat=0,col=(.19,.18,.165),g=g,dist=dd,walk=True))
    for k in range(M):
        (ua,da),(ub,db_)=C[k%4],C[(k+1)%4]; y=Y1-(k+1)*dy; eu,ed=(ub-ua)/S_,(db_-da)/S_; lo,hi=(ub-eu*W/2,db_-ed*W/2),(ua+eu*W/2,da+ed*W/2)
        ST.flight(f,f'{g}.f{k}',lo,hi,y,y+dy,W-.06,q_,g,dd,[ids[k+1],ids[k]],dict(step=(.20,.19,.17),rail='iron',hand=IRON),clear=[f'{g}.land*'] if 0 else [])
        for e in (-.42,.42):
            if (k,e)==(9,.42): continue                                                                                 # the place where a rail is missing
            p,q=f.at(lo[0]-ed*e,lo[1]+eu*e),f.at(hi[0]-ed*e,hi[1]+eu*e); pipe((p[0],y+.2,p[1]),(q[0],y+dy+.2,q[1]),.06,(.26,.15,.07),11)
        if k%2==0: m=((ua+ub)/2,(da+db_)/2); x,z=f.at(*m); glow(x,y+dy/2+2.6,z,(1.,.6,.28),2.6,10.,dd)
        for v in range(5): m=(ua+(ub-ua)*(.2+.15*v)+ed*1.17,da+(db_-da)*(.2+.15*v)-eu*1.17); f.dress((m[0]-(.4 if eu else .03),m[0]+(.4 if eu else .03)),(m[1]-(.4 if ed else .03),m[1]+(.4 if ed else .03)),(y+dy/2+.7,y+dy/2+2.1),0,tuple(w_*rn.uniform(.55,.8) for w_ in GR),dist=dd)      # a hundred years of names
    # the way out: a passage to the river street
    d0=inv('W',s+u0,Y0+1.2)-.4; low=Bay(lambda u,d:at(u0+u,d0+d),Y0,yw,dd,rn); cave(low,2.5,2.8,d1-d0,WETROCK,'fb'); [low.lamp(0,2.3,v,WARM,2.6,10.) for v in np.arange(3,d1-d0,8.)]; PLACED.append((*at(u0,d0-1.5),2.2,Y0,Y0+3.))
    print(f'burial stair: {M} flights of {q_} steps, {dy/q_:.3f} m high and {(S_-W)/(q_-1):.2f} m deep; passage out {d1-d0:.0f} m long, mouth at',[round(float(v),1) for v in at(u0,d0)])
def shut_gate(N,x,z,yw,w,h,dd,y=-186.,on='rock'):
    """steel leaves in a steel frame, down and bolted. It stands on its own feet"""
    b=Bay(lambda u,d:(x+u*math.cos(math.radians(yw))+d*math.sin(math.radians(yw)),z-u*math.sin(math.radians(yw))+d*math.cos(math.radians(yw))),y,yw,dd,random.Random(N)); ids=[]
    for e in (-1,1):
        p=b.p(e*(w/2+.35),h/2,0); o_=add('foundation',f'{N}.foot{"ab"[e>0]}',(p[0],y-1.1,p[2]),(1.8,1.2,3.6),yw,on='rock',col=(.2,.19,.18),g=N,dist=dd) if on=='rock' else on; ids.append(add('column',f'{N}.post{"ab"[e>0]}',(p[0],y+h/2-(.25 if on=='rock' else 0),p[2]),(.7,h+(.5 if on=='rock' else 0),1.4),yw,on=[o_] if on=='rock' else on,col=IRON,g=N,dist=dd,tm='steel',mat=3))
    p=b.p(0,0,0); add('beam',f'{N}.head',(p[0],y+h+.45,p[2]),(w+1.4,.9,1.1),yw,on=ids,col=IRON,g=N,dist=dd,tm='steel',mat=3); b.box(0,h/2 if SHUT else h-.4,0,(w,h if SHUT else .8,.22),3,(.21,.15,.12)); [b.box(0,q,-.16,(w,.16,.12),3,(.15,.11,.09)) for q in np.arange(.6,h,1.1) if SHUT or q>h-.8]; SHUT and b.ball(.4,1.4,-.14,(.4,.3,.03),3,(.55,.55,.55)); b.box(0,h+.45,-.6,(min(3.,w*.7),.3,.05),13,(1.,.10,.06),em=1.2)
def shut_stairs(names):
    """every stair that leaves the riverside has a gate down across its foot"""
    for q in [q for q in P if q['id'].split('.')[0]=='rise' and q['id'].split('.')[1] in names and q['id'].endswith('.0.street')]:
        a=math.radians(q['yaw']); k=q['size'][2]/2+1.1; shut_gate('d.shut.'+q['id'].split('.')[1]+q['id'].split('.')[2],q['c'][0]-k*math.sin(a),q['c'][2]-k*math.cos(a),q['yaw'],q['size'][0]-1.6,4.6,10)
def shut_lid(z):
    """and one across the street on the lid: a low concrete wall on a wide foot, with three steel doors down in it"""
    D_=[q for q in P if q['id'].startswith('d.lid.deck') and q['id'].endswith('.1')]; n=min(D_,key=lambda q:abs(q['c'][2]-z))['id'].split('.')[2][4:]; p1,p2=(P[IX[f'd.lid.deck{n}.{k}']] for k in (1,2)); q=dict(c=[(u+v)/2 for u,v in zip(p1['c'],p2['c'])],yaw=p1['yaw']); yw=q['yaw']+90; a=math.radians(yw); b=Bay(lambda u,d:(q['c'][0]+u*math.cos(a)+d*math.sin(a),q['c'][2]-u*math.sin(a)+d*math.cos(a)),-185.,yw,10,random.Random('lid gate')); p=b.p(0,0,0)
    e_=math.dist((p1['c'][0],p1['c'][2]),(q['c'][0],q['c'][2]))+p1['size'][2]/2-.05; side=lambda k,u:((P[IX[f'd.lid.deck{n}.{k}']]['c'][0]-q['c'][0])*math.cos(a)-(P[IX[f'd.lid.deck{n}.{k}']]['c'][2]-q['c'][2])*math.sin(a))*u>0
    for v_,(u_,w_,ks) in enumerate(((-e_-.75,1.2,(0,3)),(-e_*.75-.02,e_/2-.1,(1,2)),(-e_*.25-.04,e_/2-.1,(1,2)),(e_*.25+.04,e_/2-.1,(1,2)),(e_*.75+.02,e_/2-.1,(1,2)),(e_+.75,1.2,(0,3)))):      # in six lengths, each on one length of the deck, so that it can follow the deck as it bends
        if not SHUT and v_ in (1,2,3,4): continue                                                                        # open: only the two ends stand
        p=b.p(u_,0,0); no_=[f'd.shut.lid{k}.*' for k in range(6) if k!=v_]; to=f"d.lid.deck{n}.{next(k for k in ks if side(k,u_))}"
        f=add('slab',f'd.shut.lid{v_}.foot',(p[0],-184.6,p[2]),(w_,.8,3.4),yw,on=[to],fix=[to],clear=no_,col=(.17,.16,.15),g=f'd.shut.lid{v_}',dist=10); add('wall',f'd.shut.lid{v_}.wall',(p[0],-182.5,p[2]),(w_,3.4,.6),yw,on=[f],clear=no_,col=(.19,.185,.175),g=f'd.shut.lid{v_}',dist=10)
    for u in (-4.9,0,4.9) if SHUT else ():
        for e in (-1,1): b.box(u,2.3,e*.5,(3.6,3.5,.14),3,(.27,.15,.10)); [b.box(u,h,e*.6,(3.6,.14,.1),3,(.16,.11,.09)) for h in (1.,2.1,3.2)]; b.ball(u,1.5,e*.6,(.35,.26,.03),3,(.6,.6,.6))
    b.box(0,4.4,-.3,(2.6,.3,.05),13,(1.,.10,.06),em=1.2)
def kiu():
    """Auntie Kiu's block, between the gate and the queue: five floors, every window dark but one"""
    x,z=-13.,-72.; dd=10; PLACED.append((x,z,8.,-187,-168)); tower('d.kiu',x,z,13.,9.6,-169.4,4,podium=False,lit=.03,dist=dd); b=Bay(lambda u,d:(x+u*math.cos(math.radians(4))+(d-4.8)*math.sin(math.radians(4)),z-u*math.sin(math.radians(4))+(d-4.8)*math.cos(math.radians(4))),-186.,4,dd,random.Random('kiu'))
    doorway(b,-2.,-.1,1.3,2.3,(.24,.10,.07)); b.box(-2.,1.15,.02,(1.3,2.3,.08),12,(.03,.03,.035)); b.box(3.,9.4,-.06,(1.2,1.1,.06),13,WARM,em=1.4); b.lamp(3.,9.2,-.9,WARM,2.8,10.); b.box(-2.,3.1,-.5,(2.6,.08,1.2),3,(.18,.19,.19)); life.stool(b,-.6,-.6); life.plant(b,.3,-.4); life.bike(b,2.4,-.5); b.box(.2,1.8,-.03,(.9,1.3,.03),12,(.34,.31,.23)); life.crates(b,5.2,-.5); b.wire((-6.,6.2,-.6),(6.,6.2,-.6),.012,.2); [b.box(-5.+q*.8,5.6,-.6,(.5,.9,.03),14,b.rn.choice(life.RAG)) for q in range(12)]
def clear_roof(c,size,yaw,y,dd=15):
    """a roof to come down on: nothing on its middle 9 by 9 m, a stair head at one end with a cut hat on its door, one lamp to steer by"""
    a=math.radians(yaw); b=Bay(lambda u,d:(c[0]+u*math.cos(a)+d*math.sin(a),c[1]-u*math.sin(a)+d*math.cos(a)),y,yaw,dd,random.Random('roof')); L,D=size; b.box(0,.05,0,(L-.2,.1,D-.2),2,(.15,.145,.14)); [b.box(u,.3,d,s,0,(.24,.20,.17)) for u,d,s in ((0,-D/2+.15,(L,.6,.3)),(0,D/2-.15,(L,.6,.3)),(-L/2+.15,0,(.3,.6,D)))]
    b.box(L/2-1.5,1.3,0,(2.6,2.6,3.4),0,(.30,.17,.12)); b.box(L/2-2.84,1.1,0,(.08,2.1,1.0),12,(.10,.20,.17)); b.box(L/2-2.9,2.35,0,(.2,.12,1.5),13,WARM,em=2.2); b.lamp(L/2-3.4,2.3,0,WARM,5.,16.); b.rod((L/2-2.97,1.62,0),(L/2-2.92,1.62,0),.24,12,(.46,.36,.18)); b.ball(L/2-2.98,1.64,0,(.07,.11,.11),12,(.42,.32,.16)); b.box(L/2-2.99,1.46,.17,(.05,.16,.18),12,(.10,.20,.17)); b.rod((L/2-1.5,2.6,1.2),(L/2-1.5,6.2,1.2),.05,3,IRON); b.ball(L/2-1.5,6.3,1.2,(.14,.14,.14),13,(1.,.16,.08),4.); [life.plant(b,-L/2+.8,d) for d in (-D/2+1.,D/2-1.)]
def flood_wall(pts,doors,top=-180.7,dd=10,n=0):
    """the wall that shuts the lip and the riverside off from the rest of the valley floor: concrete, in lengths, with steel doors that are down. pts: ends of its straight parts"""
    for (x0,z0),(x1,z1) in zip(pts,pts[1:]):
        L=math.dist((x0,z0),(x1,z1)); k=max(1,round(L/9.)); yw=math.degrees(math.atan2(-(z1-z0),x1-x0))
        for i in range(k):
            x,z=x0+(x1-x0)*(i+.5)/k,z0+(z1-z0)*(i+.5)/k; g=f'd.flood{n}'; n+=1; w=L/k-.08; f=add('foundation',g+'.foot',(x,-186.6,z),(w,1.4,3.4),yw,on='rock',col=(.17,.16,.15),g=g,dist=dd); add('wall',g+'.wall',(x,(-185.9+top)/2,z),(w,top+185.9,1.1),yw,on=[f],col=(.19,.185,.175) if n%3 else (.17,.175,.17),g=g,dist=dd); PLACED.append((x,z,w/2,-187,top)); a=math.radians(yw); at=lambda u,d,x=x,z=z,a=a:(x+u*math.cos(a)+d*math.sin(a),z-u*math.sin(a)+d*math.cos(a)); b=Bay(at,-186.,yw,dd,random.Random(g)); b.box(0,5.2,0,(w,.25,1.5),0,(.24,.23,.21)); b.box(0,5.6*.0+1.9,-.57,(w,.14,.04),0,(.40,.06,.05))
            for q in range(b.rn.randint(1,4)): b.box(b.rn.uniform(-w/2+.5,w/2-.5),b.rn.uniform(1.1,2.2),b.rn.choice((-.57,.57)),(.5,.72,.02),12,b.rn.choice([(.34,.31,.22),(.30,.07,.05),(.10,.17,.22)]))
            if n%4==0: b.box(0,5.6,0,(.3,.5,.3),13,(1.,.12,.06),em=1.6); b.lamp(0,5.4,-1.6,(1.,.25,.12),2.6,11.)
            if any(abs(x-c)<w/2 and abs(z-e)<w for c,e in doors):
                for e in (-1,1): b.box(0,2.2,e*.62,(4.4,4.4,.16),3,(.27,.15,.10)); [b.box(0,h,e*.74,(4.4,.14,.1),3,(.16,.11,.09)) for h in (.6,1.6,2.6,3.6)]; b.ball(0,1.45,e*.72,(.45,.28,.03),3,(.6,.6,.6)); b.box(0,4.8,e*.62,(2.6,.4,.05),4,(1.,.12,.06))
    return n

# ---- M13: the climb beside the fall: two ledges to rest on, a drain mouth half way, bars over the top and a door in them with its bolt inside
def fall_climb():
    dd=11; W=-66.; at=lambda u,d:(W+d,17.-u); b=Bay(at,-240.,90,dd,random.Random('climb'))
    for q,(h,u,w,out) in enumerate(((18.,.6,4.6,2.1),(36.,-.8,4.2,1.9),(2.9,.6,3.4,2.1))): x,z=at(u,1.8/2-out/2); add('beam',f'd.rest{q}.ledge',(x,-240+h-.35,z),(out+1.8,.7,w),180,on='rock',col=WETROCK,g=f'd.rest{q}',dist=dd,peg=1.8,tm='rc',mat=0); b.box(u,h+.02,-out/2,(w-.3,.05,out-.3),2,(.10,.10,.10)); b.ball(u-1.2,h+.5,-.4,(.06,.09,.06),13,WARM,1.6); b.lamp(u-1.,h+.8,-1.,WARM,6.,13.)      # -222 and -204, and one at -237.1, 1.2 m over the river: the only place on 38 m of bare rock where a swimmer gets out
    rn=b.rn; h=1.6
    while h<52: u=rn.uniform(-2.2,2.6); b.box(u,h,-.18,(rn.uniform(.5,1.6),.18,.4),0,(.15,.145,.135),turn=0); h+=rn.uniform(.7,1.3)
    for u in (-2.9,3.4): b.rod((u,0,-.22),(u,53.,-.22),.17,3,RUST); [b.box(u,q,-.2,(.7,.2,.4),3,IRON) for q in range(4,52,6)]
    m=Bay(at,-240.+27.,90,dd,rn); m.rod((-6.6,1.2,-.7),(-6.6,1.2,3.),1.5,0,(.23,.17,.13)); m.rod((-6.6,1.2,-.74),(-6.6,1.2,2.9),1.2,12,(.012,.012,.014)); life.sitter(m,-6.6,-.35); m.box(-5.9,.35,-.5,(.24,.34,.24),3,(.4,.33,.12)); m.ball(-5.9,.7,-.5,(.07,.1,.07),13,WARM,4.); m.lamp(-5.9,.9,-1.1,WARM,7.,16.); [b.lamp(1.,h_,-6.,(.62,.85,1.),7.,18.) for h_ in (8.,26.,44.)]      # the drain mouth half way up, where a boy sits with a lamp and a shutter
    y=-187.
    for q in range(9): z=17.6+q*.42; DR.append((2,(-94,y,z),(-66,y,z),.06,3,RUST,0,(),dd,None)) if not 18.1<z<19.8 else DR.append((2,(-94,y,z),(-69.1,y,z),.06,3,RUST,0,(),dd,None))
    for q in range(56): x=-94+q*.5; DR.append((2,(x,y+.05,17.4),(x,y+.05,21.),.05,3,RUST,0,(),dd,None)) if x<-69.1 else None
    dress((-67.6,y,18.95),(2.8,.16,.16),0,3,(.30,.16,.10),dist=dd); dress((-67.6,y,20.0),(2.8,.16,.16),0,3,(.30,.16,.10),dist=dd); [dress((x,y,19.),(.16,.16,2.2),0,3,(.30,.16,.10),dist=dd) for x in (-69.,-66.4)]; [DR.append((2,(-68.8,y+.1+q*.0,18.2+q*.26),(-66.6,y+.1,18.2+q*.26),.05,3,(.32,.18,.11),0,(),dd,None)) for q in range(7)]; DR.append((2,(-68.9,y-.2,19.7),(-67.4,y-.2,19.7),.06,3,(.62,.60,.56),0,(),dd,None)); lamp(-67.4,-184.6,19.4,WARM,5.,dd,12.); lamp(-68.6,-189.6,21.4,(1.,.75,.5),5.,dd,10.)

# ---- M13 and M19: the valve hall, behind the market at -39
def valve_hall():
    dd=4; b=Bay(lambda u,d:(1.+u,147.6+d),-39.,0,dd,random.Random('valves')); t=Bay(lambda u,d:(1.+u,145.6+d),-39.,0,dd,random.Random('valve door')); cave(t,2.6,3.,2.2,BRICK,'fb'); doorway(t,0,.1,1.5,2.3,(.10,.22,.18))
    L,D,H=16.,7.8,7.6; cave(b,L,H,D,(.19,.125,.095),'f',floor=(2,(.17,.15,.13))); [b.box(e*(L/4+.75),H/2,-.2,(L/2-1.5,H,.4),0,(.19,.125,.095)) for e in (-1,1)]; b.box(0,5.3,-.2,(3.2,4.6,.4),0,(.19,.125,.095))
    for q in range(4): b.box(0,H-.4-q*.0,1.1+q*1.9,(L,.6,.5),0,(.24,.16,.12)); [b.box(e*(L/2-.25),H/2,1.1+q*1.9,(.5,H,.5),0,(.24,.16,.12)) for e in (-1,1)]      # brick ribs, 1.9 m apart, carry the lining. The rock carries itself: no room cut in it is 8 m wide or more without a roof of its own
    rn=b.rn
    def wheel(u,h,d,r,c,ax):
        n=20; p=lambda a:(u+(r*math.cos(a) if ax=='d' else 0),h+r*math.sin(a),d+(r*math.cos(a) if ax=='u' else 0))
        for i in range(n): b.rod(p(2*math.pi*i/n),p(2*math.pi*(i+1)/n),.045,3,c)
        for i in range(3): b.rod(p(math.pi*i/3),p(math.pi*i/3+math.pi),.03,3,c)
        b.ball(u,h,d,(.13,.13,.13),3,(.45,.34,.12))
    RED=(.42,.05,.03); GRN=(.06,.26,.15)
    for i in range(6): u=-L/2+1.7+i*2.52; r=rn.uniform(.24,.42); b.rod((u,0,D-.5),(u,H,D-.5),r,3,rn.choice([(.22,.12,.08),(.10,.17,.15),(.24,.22,.19)])); b.rod((u,1.5+.4*(i%2),D-.5),(u,1.5+.4*(i%2),D-1.15),.07,3,(.42,.32,.12)); wheel(u,1.5+.4*(i%2),D-1.15,rn.uniform(.55,.8),RED,'d'); [b.box(u,h,D-.5,(r*2.7,.16,r*2.7),3,IRON) for h in (.5,3.3,5.6)]; b.box(u,2.95,D-1.0,(.62,.3,.03),12,(.42,.38,.28))      # red wheels: the lamps, street by street
    for i in range(4): d=1.5+i*1.6; b.rod((-L/2+.6,0,d),(-L/2+.6,H,d),.3,3,(.10,.17,.15)); wheel(-L/2+1.35,1.5,d,.60,GRN,'u'); b.rod((-L/2+.6,1.5,d),(-L/2+1.35,1.5,d),.06,3,(.42,.32,.12))      # green wheels: the gates
    for h in (4.2,5.1,6.): b.rod((-L/2,h,D-1.3),(L/2,h,D-1.3),.16,3,rn.choice([(.24,.12,.08),(.16,.18,.17)]))
    x_,y_,z_=b.p(-1.8,3.5,D-1.5); dress((x_,y_,z_),(1.,1.,.08),0,4,(1.,.25,.12),dist=dd,seed=10001); x_,y_,z_=b.p(-L/2+1.5,3.2,4.2); dress((x_,y_,z_),(2.,1.,.08),90,4,(.10,.9,.6),dist=dd,seed=10015)
    for i in range(3): b.box(L/2-.35,1.+i*.9,3.6+0*i,(.5,.05,4.4),12,(.20,.12,.07)); [b.box(L/2-.35,1.03+i*.9+.16,1.8+k*.31,(.32,.30,.05+rn.random()*.14),12,rn.choice(life.CARD+[(.10,.14,.20),(.24,.06,.05)])) for k in range(12)]      # her ledgers
    u,d=1.4,3.6; b.rod((u,.70,d),(u,.74,d),.62,12,(.36,.20,.10)); b.rod((u,0,d),(u,.7,d),.06,12,(.24,.13,.07))              # a small table, laid for two
    for e in (-1,1): b.ball(u+e*.34,.80,d+.05,(.085,.05,.085),12,(.62,.60,.54)); b.ball(u+e*.2,.765,d-.24,(.045,.035,.045),12,(.62,.60,.54)); b.rod((u+e*.42,.76,d-.2),(u+e*.42,.76,d+.16),.008,12,(.25,.12,.06)); life.stool(b,u+e*.95,d)
    b.ball(u,.86,d+.2,(.13,.11,.13),3,(.46,.38,.16)); b.rod((u+.1,.87,d+.2),(u+.27,.95,d+.2),.02,3,(.46,.38,.16)); b.rod((u,H-.4,d),(u,2.4,d),.012,12,(.03,.03,.03)); b.rod((u,2.2,d),(u,2.4,d),.24,3,(.10,.24,.18)); b.ball(u,2.16,d,(.07,.07,.07),13,WARM,5.); b.lamp(u,2.,d,WARM,9.,14.); b.lamp(-4.6,4.4,5.,WARM,9.,16.); b.lamp(4.6,4.4,5.4,WARM,8.,16.); b.lamp(5.,4.6,3.,(1.,.55,.25),6.,12.); life.sitter(b,u+.95,d)
    life.bucket(b,-6.4,1.2); life.gas(b,6.6,6.4); life.cat(b,-.6,4.); [b.ball(rn.uniform(-6,6),.004,rn.uniform(4.6,6.4),(.8,.022,.5),7,(.02,.02,.02)) for _ in range(3)]

# ---- M5: the mouth of the cable tunnel, high over Red Door; side story 10: the medicine store and its yard
def cliff_mouth(N,k,s,y,dd,w=5.2,reach=4.6):
    """a round tunnel mouth with cables coming out of it, and a shelf before it"""
    at,yw=frame(k,s); face=lambda u,h:inv(k,s+u,h); d0=hung(N,at,yw,y,w,reach,face,dd); d=face(0,y+1.4); b=Bay(lambda u,v:at(u,d+v),y,yw,dd,random.Random(N)); rn=b.rn
    n_=18; hole(b,3.7,-.2,3.5,-2.,9.4); x_,y_,z_=b.p(0,2.1,-.7); dress((x_,y_,z_),(5.,4.6,.45),yw,0,(.24,.225,.205),t=1,p=(1.62,1.5,1.62),dist=dd)
    for q in range(n_): a=2*math.pi*(q+.5)/n_; [b.rod((1.72*math.cos(a+e*.18),1.6+1.72*math.sin(a+e*.18),-.6),(1.72*math.cos(a+e*.18),1.6+1.72*math.sin(a+e*.18),9.),.2,0,(.24,.225,.205)) for e in (-.5,.5)]
    b.box(0,1.6,9.2,(3.6,3.6,.3),12,(.02,.02,.022)); b.lamp(0,2.2,4.,(1.,.62,.3),5.,10.); b.box(0,.04,-.7,(3.,.08,1.2),0,(.16,.15,.14)); b.lamp(0,2.6,-1.8,(1.,.62,.3),6.,15.); b.box(0,3.75,-.62,(1.3,.42,.06),3,(.50,.36,.08))
    for q in range(5): a=math.pi*(.15+.175*q); u,h=1.32*math.cos(a),1.6+1.32*math.sin(a)*.9; b.wire((u,h,-.6),(u*2.4+rn.uniform(-.4,.4),h-2.,-reach-3.),.06,.5,5)
    [b.box(e*(w/2-.06),.5,-reach/2+.1,(.08,1.,reach-.3),3,IRON) for e in (-1,1)]; life.crates(b,-1.9,-2.4); life.bucket(b,2.0,-1.6); rock(*[v for q in ((b.p(0,0,4)[0],),) for v in (q[0]-6,q[0]+6)],y,y+3.4,b.p(0,0,4)[2]-6,b.p(0,0,4)[2]+6); return at(0,d0+.6)
def med_store(s,y):
    dd=8; k='W'; face=None
    for e in (-1,1): at,yw=frame(k,s+e*4.2); hung(f'd.medyard{(e+1)//2}',at,yw,y,8.4,7.6,lambda u,h,e=e:inv(k,s+e*4.2+u,h),dd,fl=(2,(.16,.155,.15)))
    at,yw=frame(k,s); d=inv(k,s,y+1.); yd=Bay(lambda u,v:at(u,d+v),y,yw,dd,random.Random('med yard')); rn=yd.rn; r=Bay(lambda u,v:at(u,d-.4+v),y,yw,dd,random.Random('med store'))
    cave(r,13.,3.6,7.2,(.25,.27,.26),'f',floor=(0,(.21,.22,.215))); [r.box(e*4.4,1.8,-.2,(4.6,3.6,.4),0,(.24,.26,.25)) for e in (-1,1)]; r.box(0,3.2,-.2,(4.4,.8,.4),0,(.24,.26,.25)); life.shutter(r,1.3,1.7,1.9,2.9,-.1); doorway(r,0,-.35,4.,2.9,(.30,.36,.36))
    for q in range(5):                                                                                                       # racks in rows, white boxes with a red cross-bar, one lamp
        for i in range(4): u=-5.4+q*2.7; r.box(u,.3+i*.8,4.5,(.7,.04,5.),3,(.34,.36,.36)); [r.box(u,.32+i*.8+.17,2.2+v*.42,(.5,.34*rn.uniform(.7,1.),.34),12,rn.choice([(.52,.52,.49),(.48,.50,.48),(.40,.30,.18),(.16,.30,.28)])) for v in range(12) if rn.random()<.82]
    r.box(-3.6,1.2,-.42,(.5,.5,.04),12,(.5,.05,.04)); r.box(4.4,2.4,-.42,(3.4,.36,.05),13,(.75,.95,.9),em=1.4)
    for u in (-3.,3.): r.box(u,3.4,3.6,(1.3,.06,.12),13,COLD,em=2.4); r.lamp(u,2.9,3.2,COLD,8.,14.)
    [yd.box(e*8.3,.55,-3.7,(.08,1.1,7.2),3,IRON) for e in (-1,1)]; yd.box(0,3.1,-1.5,(9.,.08,2.8),3,(.17,.22,.21)); [yd.box(-7.2+q*.9,1.1,-7.3,(.05,2.2,.05),3,IRON) for q in range(17)]; [yd.rod((-8.2,h,-7.3),(8.2,h,-7.3),.03,3,IRON) for h in (.3,1.2,2.2)]      # the yard: a high fence, a barrow, crates in rows, a brazier, the guard's stool
    for u,v in ((-6.6,-1.),(-5.8,-1.1),(-6.4,-2.2),(5.6,-1.),(6.5,-1.2),(6.,-2.4),(6.8,-5.6),(-7.,-6.)): life.crates(yd,u,v)
    yd.rod((-2.6,.1,-5.2),(-2.6,.75,-5.2),.28,3,(.20,.12,.08)); yd.ball(-2.6,.78,-5.2,(.22,.10,.22),13,(1.,.36,.08),2.6); yd.lamp(-2.6,1.4,-5.2,(1.,.42,.12),4.2,12.); life.sitter(yd,-3.6,-5.); life.stool(yd,-1.7,-5.6); life.body(yd,2.8,-3.4,turn=150,bag=False); yd.box(3.6,.45,-5.8,(1.5,.5,.8),3,(.22,.24,.24)); yd.lamp(4.8,2.8,-2.8,COLD,7.,16.); yd.lamp(-5.,2.6,-3.4,(1.,.8,.55),4.,13.); yd.ball(4.8,3.,-2.6,(.12,.12,.12),13,COLD,3.)

# ---- side story 23: the freight yard at -146, on brick legs with homes between them, and the edge gate where the line leaves the city
def freight_yard():
    dd=11; g='d.yard'; Y=-146.; x0,x1,z0,z1=-203.4,-169.,224.6,246.4; n=5; X=[x0+(x1-x0)*i/(n-1) for i in range(n)]; LV=[-186.,-173.,-160.,Y]; rn=random.Random('freight'); prev={}
    for j in range(3):
        a,b_=LV[j],LV[j+1]; th=1.8 if j==2 else 1.1
        for i,x in enumerate(X): prev[i]=add('wall',f'{g}.leg{i}.{j}',(x,(a+b_-th)/2-(.8 if j==0 else 0),(z0+z1)/2),(1.5,b_-th-a+(1.6 if j==0 else 0),z1-z0),0,on=[prev[i],f'{g}.floor{min(i,n-2)}.{j-1}'] if j else 'rock',col=(.26,.17,.13),g=g,dist=dd,tm='rc_old')
        for i in range(n-1): m=(X[i]+X[i+1])/2; add('slab',f'{g}.floor{i}.{j}',(m,b_-th/2,(z0+z1)/2),(X[1]-X[0]-.02,th,z1-z0),0,on=[prev[i],prev[i+1]],mat=2 if j==2 else 0,col=PAVE if j==2 else CONC,g=g,dist=dd,walk=True)
        for i in range(n-1):                                                                                                 # three storeys of homes and stores between the legs, facing north
            m=(X[i]+X[i+1])/2; w=X[1]-X[0]-1.6; h=4.4 if j else 8.2; add('shell',f'{g}.home{i}.{j}',(m,a+h/2+(0 if j else 0),z0+9.),(w,h,10.),0,on=[f'{g}.floor{i}.{j-1}'] if j else 'rock',mat=1,col=rn.choice([(.24,.20,.17),(.20,.20,.20),(.28,.22,.18)]),em=.45,g=f'{g}.home{i}.{j}',dist=dd,strong='timber' if j else 'rc_old'); dress((m,b_-th-1.2,z0+.3),(X[1]-X[0]-1.5,2.4,.8),0,0,(.24,.16,.12),t=1,p=((X[1]-X[0])/2-1.,0,1.9),dist=dd)
            ok=life.carve(f'{g}.home{i}.{j}'); life.bay(lambda u,d,m=m:(m+u,z0+d),w,a,4.,9. if j else 12.,0,dd,random.Random(f'yard{i}{j}'),[(-w/2+.1,-.1),(.1,w/2-.1)] if ok else [])
    b=Bay(lambda u,d:((x0+x1)/2+u,z0+d),Y,0,dd,rn); W=x1-x0+1.4; D=z1-z0; b.box(0,.55,.1,(W,1.1,.08),3,IRON,turn=0)
    for t in (-10.5,-2.,6.5):                                                                                                # three tracks. Ten cars, each with its number and its weight chalked on the side
        for e in (-.72,.72): b.rod((t+e,.14,.6),(t+e,.14,D),.07,3,(.40,.38,.36))
        for q in range(27): b.box(t,.05,.7+q*.8,(2.4,.1,.26),11,(.16,.11,.08))
    c=0
    for t,ds in ((-10.5,(4.,11.2,18.4)),(-2.,(3.6,10.8,18.)),(6.5,(3.4,10.6,17.8))):
        for d in ds:
            col=rn.choice([(.20,.10,.07),(.10,.16,.17),(.22,.20,.17)]); b.box(t,.75,d,(2.5,.3,6.2),3,IRON); b.rod((t,2.1,d-3.),(t,2.1,d+3.),1.25,3,col); [b.rod((t-1.27*0,2.1,d+q),(t,2.1,d+q+.12),1.29,3,tuple(v*.6 for v in col)) for q in (-2.2,0,2.1)]; b.rod((t,3.2,d-.3),(t,3.6,d-.3),.4,3,IRON); c+=1
            for q in (-2.1,2.1): b.rod((t-1.,.42,d+q),(t+1.,.42,d+q),.36,3,(.10,.10,.10))
            b.box(t-1.28,2.1,d,(.05,.8,1.1),12,(.40,.38,.32)); b.lamp(t-2.6,3.6,d,rn.choice((WARM,COLD)),2.8,10.) if c%2 else None
    k=Bay(lambda u,d:((x0+x1)/2+u,z0+d),Y,0,dd,rn); gx=k.p(6.5,0,D-1.)
    for e in (-1,1): add('wall',f'{g}.gate{(e+1)//2}',(gx[0]+e*3.3,Y+3.6,z1-1.4),(1.8,7.2,2.6),0,on=[f'{g}.floor3.2'],col=(.24,.22,.21),g=g+'.gate',dist=dd)
    add('beam',g+'.gate.head',(gx[0],Y+7.9,z1-1.4),(8.4,1.4,2.6),0,on=[f'{g}.gate0',f'{g}.gate1'],col=(.24,.22,.21),g=g+'.gate',dist=dd); k.box(6.5,3.6,D-1.6,(4.8,7.2,.4),3,(.20,.14,.11)); k.box(6.5,3.6,D-1.9,(.12,7.2,.1),3,(.40,.33,.06)); k.box(6.5,8.,D-2.8,(3.6,.6,.08),4,(1.,.30,.10)); k.lamp(6.5,6.4,D-4.4,(1.,.5,.2),5.,16.)      # the edge gate. The tenth car stands beyond it, in the tunnel
    add('shell',g+'.house',(k.p(12.4,0,0)[0],Y+2.2,z1-4.),(6.4,4.4,6.),0,on=[f'{g}.floor3.2'],mat=1,col=(.27,.24,.20),em=.7,g=g+'.house',dist=dd,strong='timber'); k.box(12.4,.45,D-8.2,(1.4,.9,.7),12,(.22,.13,.08)); k.box(12.4,.93,D-8.2,(.34,.05,.26),12,(.08,.10,.16)); k.lamp(12.4,2.6,D-8.4,WARM,3.2,9.)      # the gate house, and the desk with her book on it
    for u,d in ((-14.6,4.),(-14.8,7.),(-14.4,15.),(1.9,4.4),(2.2,9.),(2.,15.),(10.6,3.),(-6.6,8.4),(-6.2,17.)): life.crates(b,u,d); life.crates(b,u+.7,d+.5)
    for u,d in ((-6.8,5.),(2.4,12.4),(10.4,9.8)): life.body(b,u,d)
    for u in (-14.,-6.2,2.2,11.): b.rod((u,0,1.),(u,6.2,1.),.09,3,IRON); b.ball(u,6.2,1.,(.2,.12,.2),13,WARM,4.); b.lamp(u,5.9,1.4,WARM,4.4,18.)
    PLACED.append(((x0+x1)/2,(z0+z1)/2,20.,-187,Y+8))

# ---- M12: the cables of the First Station go up inside the west rock to the roof of the city, under the tower at +240
def cable_shaft():
    dd=6; b=Bay(lambda u,d:(-70.2-d,-140.+u),-236.,90,dd,random.Random('cable run')); L=121.
    for q in range(int(L/3)): d=q*3+1.5; [b.box(u,h,d,s,0,(.20,.16,.13)) for u,h,s in ((-1.5,1.3,(.3,2.8,3.02)),(1.5,1.3,(.3,2.8,3.02)),(0,2.8,(3.3,.3,3.02)),(0,-.1,(3.3,.2,3.02)))]
    [b.rod((-1.2,.5+q*.3,0),(-1.2,.5+q*.3,L+2),.09,12,(.05,.05,.05)) for q in range(5)]; [b.lamp(.6,2.2,d,(1.,.62,.3),2.8,11.) for d in range(4,int(L),14)]; rock(-70-L,-70,-236,-233,-142,-138)
    s=Bay(lambda u,d:(-194.+u,-142.+d),-236.,0,dd,random.Random('cable shaft')); tubeshaft(s,2.8,385.4,4.,4.,(.18,.15,.13),12.); [s.rod((-1.4+q*.3,0,.3),(-1.4+q*.3,385.,.3),.09,12,(.05,.05,.05)) for q in range(5)]
    for q in range(16): s.box(1.55,12.+q*24,2.,(.5,24.,.06),3,RUST); s.box(.9,23.+q*24,3.3,(2.2,.12,1.3),3,IRON); s.lamp(0,24.+q*24,2.4,WARM if q%3 else PALE,2.6,12.)      # a rung ladder, and a ledge every 24 m

# ==== The Well: the inside of the main tower, seven ring streets over a pool. It runs last, once the skeleton has built the tower
WX,WZ=2.,4.; WR=33.; WC=38.6; WLV=[-150.,-130.,-110.,-90.,-72.,-54.,-39.]
def ringbay(i,n=32):
    a=2*math.pi*(i+.5)/n; ca,sa=math.cos(a),math.sin(a); return (lambda u,d:(WX+ca*(WR+d)+sa*u*1.,WZ+sa*(WR+d)-ca*u*1.)),90-math.degrees(a)
def ringpt(r,i,n=32): a=2*math.pi*(i+.5)/n; return WX+r*math.cos(a),WZ+r*math.sin(a)
def well():
    T=HT['lantern']; dd=T['d']; doors=T['doors']; W=2*WR*math.tan(math.pi/32); cut=set()
    for j,y in enumerate(WLV):                                                                                               # every ring street gets the street kit, and its homes open into shops
        for i in range(32):
            sid=f'lantern.{j+1}.{i}.street'
            if sid not in IX: continue
            at,yw=ringbay(i); h=f'lantern.{j+1}.{i}.homes'; rn=random.Random(f'well{j}.{i}'); ok=h in IX and rn.random()<.72 and (j,i) not in ((1,10),(1,11)) and life.carve(h); door=(j+1,i) in doors or i in T['bare']
            if ok: cut.add((j,i))
            life.bay(at,W-.2,y,5.6,min(14.,(WLV+[-30.])[j+1]-y-2.),yw,dd,rn,[(-W/2+.45,-.1),(.1,W/2-.45)] if ok else [],busy=.25 if door else .9 if j<4 else .7)
            if i%2==0 and not door: b=Bay(at,y,yw,dd,rn); t=rn.choice(((1.,.74,.44),(1.,.74,.44),(.86,.94,1.),(.66,1.,.82))); b.rod((-.6,4.1,2.6),(.6,4.1,2.6),.035,13,t,2.4); b.lamp(0,3.8,2.6,t,3.6,14.)
    def flat(q):                                                                                                             # the painted shop front stands where a real opening is now
        if q[0]!=0 or q[4]!=8 or abs(q[2][1]-3.6)>.02 or not -151<q[1][1]<-30: return False
        r=math.hypot(q[1][0]-WX,q[1][2]-WZ)
        if not 37.5<r<39.: return False
        j=min(range(7),key=lambda k:abs(WLV[k]+1.8-q[1][1])); i=int((math.atan2(q[1][2]-WZ,q[1][0]-WX)%(2*math.pi))/(2*math.pi/32)); return (j,i) in cut
    DR[:]=[q for q in DR if not flat(q)]
    # the wash-house at -130: two bays knocked into one, tubs down the middle, a boiler, sheets to the ceiling
    for i in (10,11):
        h=f'lantern.2.{i}.homes'
        if h not in IX: continue
        q=P[IX[h]]; hh=min(q['size'][1]-.5,4.4); at,yw=ringbay(i); b=Bay(at,-130.,yw,dd,random.Random(f'wash{i}')); rn=b.rn; R=min(6.2,q['size'][2]-.7)
        if not life.carve(h,R,hh): continue
        cut.add((1,i)); F=5.6; w=q['size'][0]; b.box(0,.06,F+R/2,(w,.12,R),2,(.27,.32,.32)); b.box(0,hh/2,F+R-.04,(w,hh,.06),0,(.34,.42,.40)); b.box(0,1.,F+R-.09,(w,2.,.04),0,(.20,.34,.34)); [b.box(e*(w/2-.04),hh/2,F+R/2,(.08,hh,R),0,(.33,.40,.38)) for e in (-1,1)]; b.box(0,hh-.04,F+R/2,(w,.07,R),0,(.30,.32,.31))
        for q_ in range(4):
            for e in (-1,1): d=F+1.+q_*1.35; b.rod((e*1.3,.1,d),(e*1.3,.85,d),.52,3,(.40,.42,.42)); b.rod((e*1.3,.80,d),(e*1.3,.86,d),.46,7 if q_%2 else 12,(.45,.50,.52)); (life.body(b,e*1.3-e*.75,d,busy=True,turn=90*e) if rn.random()<.6 else None)
        for q_ in range(6): d=F+.7+q_*.95; b.rod((-w/2,hh-.5,d),(w/2,hh-.5,d),.012,12,(.5,.5,.48)); [b.box(-w/2+.7+k*1.1,hh-1.2-rn.random()*.15,d,(.95,1.3,.03),14,rn.choice([(.50,.50,.47),(.44,.47,.50),(.50,.46,.38),(.26,.08,.07)])) for k in range(int(w/1.1)) if rn.random()<.8]
        b.rod((w/2-.9,.1,F+R-1.),(w/2-.9,2.5,F+R-1.),.62,3,(.34,.17,.09)) if i==10 else None; b.box(0,hh-.25,F+R*.5,(1.3,.06,.1),13,COLD,em=3.); b.lamp(0,hh-.7,F+R*.45,COLD,7.,12.); b.lamp(w/2-1.2,1.2,F+R-2.,(1.,.45,.15),3.,7.) if i==10 else None; b.box(0,4.9,5.35,(3.4,.8,.1),3,(.12,.30,.30))
        [b.ball(rn.uniform(-2.4,2.4),.004,rn.uniform(3.4,5.4),(rn.uniform(.5,1.2),.022,rn.uniform(.3,.6)),7,(.02,.02,.02)) for _ in range(3)]
        b.wire((-3.,5.4,.2),(3.,5.4,.2),.01,.15); [b.box(-2.6+k*.75,4.7,.2,(.62,1.2,.03),14,rn.choice([(.50,.50,.47),(.44,.47,.50),(.46,.40,.30)])) for k in range(8)]
    at,yw=ringbay(12); b=Bay(at,-130.,yw,dd,random.Random('shings lift')); b.box(-2.,1.3,5.3,(1.8,2.6,.5),3,(.40,.33,.18)); b.box(-2.,1.3,5.02,(1.5,2.3,.06),13,WARM,em=.7); b.box(-2.,2.95,5.2,(1.,.7,.05),12,(.50,.42,.26)); b.ball(-2.,3.,5.16,(.15,.2,.03),12,life.SKIN[1]); b.lamp(-2.,2.,4.4,WARM,2.4,7.)      # the lift next door, with his photograph in it
    # Mrs Yiu's platform in the open middle. It hangs from four cables that meet over the water and run to the rim
    y=-104.; b=Bay(lambda u,d:(WX+u,WZ+d),y,0,dd,random.Random('yiu')); b.box(0,-.2,0,(8.,.3,8.),11,(.22,.15,.09)); b.box(0,-.5,0,(8.4,.4,.5),3,RUST); b.box(0,-.5,0,(.5,.4,8.4),3,RUST)
    for e in (-1,1):
        for f in (-1,1): b.rod((e*3.9,-.2,f*3.9),(e*3.9,2.6,f*3.9),.07,3,(.42,.33,.12)); b.rod((e*3.9,2.6,f*3.9),(0,9.5,0),.045,3,IRON); b.wire((e*3.9,1.,f*3.9),(e*3.9*(1 if e==f else -1),1.,f*3.9*(-1 if e==f else 1)),.035,.22,5); p=ringpt(33.6,[4,12,20,28][(e>0)*2+(f>0)]); b.rod((0,65.,0),(p[0]-WX,67.5,p[1]-WZ),.07,12,(.05,.05,.05))
    b.rod((0,9.5,0),(0,65.,0),.06,12,(.05,.05,.05)); b.rod((3.2,.0,-3.),(3.2,1.1,-3.),.05,3,(.62,.48,.18)); life.body(b,3.2,-2.4,turn=180,bag=False); [life.body(b,u,d) for u,d in ((-2.,1.),(-1.1,1.8),(1.,2.6))]; life.crates(b,-3.,-2.6); b.ball(0,3.2,0,(.12,.16,.12),13,WARM,5.); b.lamp(0,2.9,0,WARM,6.,16.); b.box(5.6,22.,0,(1.,2.6,2.2),3,(.17,.15,.14)); b.rod((5.6,23.,0),(5.6,64.,0),.05,12,(.05,.05,.05))
    # the pool at -150: steps down to it, washing, people, ghost lights under the glass
    for i in range(32):
        a=2*math.pi*(i+.5)/32; rn=random.Random(f'pool{i}'); yw=90-math.degrees(a); at=lambda u,d,a=a:(WX+math.cos(a)*(14.6+d)+math.sin(a)*u,WZ+math.sin(a)*(14.6+d)-math.cos(a)*u); b=Bay(at,-150.,yw,dd,rn); b.box(0,.12,.35,(2.95,.24,.6),0,(.24,.23,.21)); b.box(0,.05,1.1,(3.1,.1,.9),0,(.19,.18,.165))
        if rn.random()<.55: rn.choice((life.sitter,life.bucket,life.body,life.crates))(b,rn.uniform(-.8,.8),rn.uniform(1.4,2.4))
        if i%4==0: b.rod((0,0,3.),(0,3.4,3.),.05,3,IRON); b.ball(0,3.4,3.,(.14,.18,.14),13,life.REDL if i%8 else WARM,3.); b.lamp(0,3.1,3.,(1.,.5,.25),4.,14.)
        if i%5==1: p=ringpt(15.,(i+9)%32); q0=b.p(0,3.2,.6); f=Bay(lambda u,d:(u,d),-150.,0,dd,rn); f.wire((q0[0],3.4,q0[2]),(p[0],3.4,p[1]),.012,.5,8); [f.box(q0[0]+(p[0]-q0[0])*t,2.75-.5*4*t*(1-t),q0[2]+(p[1]-q0[2])*t,(.6,.95,.03),14,rn.choice(life.RAG+[(.45,.45,.42)]),turn=math.degrees(math.atan2(-(p[1]-q0[2]),p[0]-q0[0]))) for t in np.linspace(.1,.9,11)]
    for q in range(7): a=q*2.4; r=3.+q*1.4; x,z=WX+r*math.cos(a),WZ+r*math.sin(a); DR.append((4,(x,-151.4,z),(.3,.2,.3),0,13,PALE,3.,(),6,None)); lamp(x,-151.,z,PALE,3.5,6,9.)
    flooded_hall()
def flooded_hall():
    """under the pool: sixteen pillars, forty metres from the water to the vault, knee deep. The half metre of water weighs what a full crowd does, and the floor was tested with a full crowd"""
    dd=6; rn=random.Random('flooded'); y=-198.; b=Bay(lambda u,d:(WX+u,WZ+d),y,0,dd,rn)
    for i in range(16): a=2*math.pi*i/16; b.box(24.5*math.cos(a),.44,24.5*math.sin(a),(17.,.12,10.4),7,(.01,.014,.016),turn=-math.degrees(a))
    for i in range(16):                                                                                                      # shops drowned to the counter round the wall, signs out but for one, lamps at the height of a knee
        a=2*math.pi*(i+.5)/16; yw=90-math.degrees(a); at=lambda u,d,a=a:(WX+math.cos(a)*(27.+d)+math.sin(a)*u,WZ+math.sin(a)*(27.+d)-math.cos(a)*u); s=Bay(at,y,yw,dd,random.Random(f'drowned{i}')); r2=s.rn
        s.box(0,6.,4.7,(10.8,12.,.4),0,(.17,.145,.12)); s.box(0,2.9,4.4,(9.6,.3,.7),0,(.14,.12,.10)); [s.box(q*3.2,1.5,4.3,(.3,3.,.5),0,(.15,.13,.11)) for q in (-1.5,-.5,.5,1.5)]
        for q in (-1,0,1): k=r2.random(); life.shutter(s,q*3.2,2.7,.9 if k<.4 else 1.9,2.8,4.4) if k<.75 else s.box(q*3.2,1.7,4.5,(2.7,2.,.06),12,(.03,.035,.04)); 
        x_,y_,z_=s.p(r2.uniform(-2,2),4.,4.1); dress((x_,y_,z_),(3.2,.9,.16),yw,4 if i==5 else 12,(1.,.16,.10) if i==5 else r2.choice([(.12,.05,.05),(.05,.11,.11),(.12,.10,.05)]),dist=dd,seed=10005)
        if i==5: s.lamp(0,3.6,2.6,(1.,.2,.12),26.,26.)
        if i%2: s.ball(r2.uniform(-3,3),.95,r2.uniform(-4,1),(.12,.14,.12),13,WARM,3.); s.lamp(0,1.6,-1.,WARM,14.,18.)
        s.box(0,.62,-1.2,(9.8,.07,1.3),11,(.20,.14,.09)) if i%4!=3 else None; [s.rod((u,0,-1.2),(u,.6,-1.2),.06,11,(.16,.11,.07)) for u in (-4,0,4)]; life.table(Bay(at,y+.2,yw,dd,r2),r2.uniform(-3,3),2.4) if r2.random()<.5 else None
        s.box(0,12.6,8.2,(9.,.5,7.6),2,(.16,.155,.15)); s.box(0,13.4,4.5,(9.,1.1,.08),12,(.10,.10,.10)) if 0 else None; x_,y_,z_=s.p(0,13.4,4.5); dress((x_,y_,z_),(10.,1.1,.08),yw,3,IRON,t=3,p=(1.7,0),dist=dd)      # the gallery at -186, behind the pillars
        if i%3==0: s.lamp(0,15.4,2.5,PALE,26.,34.)
        if i%4==1: s.lamp(0,30.,-5.,(.55,.75,1.),34.,42.)
    b.box(15.,.62,-19.,(4.2,.45,1.3),11,(.24,.15,.09),turn=38); b.box(15.,.85,-19.,(3.4,.1,.9),12,(.05,.04,.03),turn=38); b.ball(16.6,1.3,-20.2,(.10,.13,.10),13,WARM,4.); b.lamp(16.6,1.8,-20.2,WARM,14.,18.); life.body(Bay(b.at,y+.6,0,dd,rn),14.2,-18.4,turn=120,bag=False)      # a market boat
    a0=2*math.pi*28.5/32; at=lambda u,d:(WX+math.cos(a0)*(39.4+d)+math.sin(a0)*u,WZ+math.sin(a0)*(39.4+d)-math.cos(a0)*u); s=Bay(at,-186.,90-math.degrees(a0),dd,random.Random('down')); switchback(s,34.,0.,6.4,5.4,3.4,2); s.lamp(0,2.4,-1.,WARM,5.,14.); t=Bay(lambda u,d:(WX+math.cos(a0)*(31.2-d)+math.sin(a0)*u,WZ+math.sin(a0)*(31.2-d)-math.cos(a0)*u),-198.,90-math.degrees(a0),dd,rn); stairs(t,-7.,1.6,12.,.5,14.,2.,'u'); [t.rod((-7+q*2,12-q*1.64+.95,2.6),(-7+q*2,12-q*1.64,2.6),.03,3,IRON) for q in range(8)]
