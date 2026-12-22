"""The shared building kit of the one city: helpers, and the lists that every file adds to.
P = pieces that carry load (each names what it stands on), DR = dressing that is only seen, LAMP = lights, WALK = floors people can walk on,
VOID = rooms cut in the rock (for the section picture), KEEP = space that must stay clear. begin(owner) must be called first by each file."""
import numpy as np, math, random, json, sys
from ground import *
R=random.Random(9)
P=[]; IX={}; DR=[]; LAMP=[]; WALK=[]; VOID=[]; KEEP=[]; OWNER=['skeleton']
from districts import DIST,TOWER,RIM,where
CONC=(.40,.385,.365); OLD=(.33,.31,.285); STONE=(.36,.33,.28); PAVE=(.20,.20,.205); RED=(.42,.07,.05); WOOD=(.22,.12,.07); TIN=(.17,.19,.20)
HOME=[(.46,.44,.40),(.38,.37,.34),(.52,.50,.46),(.33,.34,.33),(.44,.40,.35),(.36,.40,.38),(.50,.45,.40),(.30,.29,.28),(.42,.43,.44),(.47,.41,.38)]
def add(kind,id,c,size,yaw=0,on=(),mat=0,col=CONC,g=None,dist=None,walk=False,arch=None,em=0,p=(),**k):
    """one structural piece: middle c, size (along, up, across), yaw in degrees, on = ids of what carries it ('rock' = the hill itself)"""
    if kind=='shell' and min(size)<.6: return on if isinstance(on,str) else (list(on) or ['rock'])[0]          # no room for it: whatever would stand on it stands on what is below
    if id in IX: id=f'{id}~{len(P)}'
    on=[on] if isinstance(on,str) else list(on); d=dist if dist is not None else where(*c)
    q=dict(id=id,kind=kind,c=tuple(float(v) for v in c),size=tuple(float(v) for v in size),yaw=float(yaw),on=on,mat=mat,col=col,g=g or id,dist=d,em=em,arch=arch,p=tuple(p),own=OWNER[0],**k); IX[id]=len(P); P.append(q)
    if walk: WALK.append((c[0],c[1]+size[1]/2,c[2],size[0]/2,size[2]/2,yaw,d,id))
    return id
def dress(c,size,yaw=0,mat=0,col=CONC,em=0,t=0,p=(),dist=None,seed=None): DR.append((t,c,size,yaw,mat,col,em,p,dist if dist is not None else where(*c),seed))
def pipe(a,b,r,col=RED,mat=0,em=0): DR.append((2,a,b,r,mat,col,em,(),where(*a),None))
def lamp(x,y,z,c=(1.,.58,.26),i=3.,d=None,r=14.): i*=1.5; LAMP.append((x,y,z,c[0]*i,c[1]*i,c[2]*i,d if d is not None else where(x,y,z),r))
NEON=[(1.,.10,.16),(1.,.14,.55),(.06,.92,.78),(1.,.42,.10),(.55,.22,1.),(.10,.85,.35)]
TX,TZ=LANTERN                                            # the great tower
def begin(owner):
    """call this first in each file: it seeds the dice, so one file never changes another, and marks every piece with its owner"""
    OWNER[0]=owner; R.seed(owner)
def keep(name,x0,x1,y0,y1,z0,z1): KEEP.append((name,x0,x1,y0,y1,z0,z1))
KEEPO=[]
def keepo(name,cx,cz,hw,hd,yaw,y0,y1): KEEPO.append((name,cx,cz,hw,hd,yaw,y0,y1))       # the same, for a box turned by yaw: half length along, half width across
CAPS=[]
def cap(name,x0,x1,z0,z1,top): CAPS.append((name,x0,x1,z0,z1,top))             # ground where nothing may rise past a height
def front(k,s,y,dep=12.5):
    """the street line on wall k: how far behind the wall's foot a house front stands at height y, 12.5 m out from the cliff it leans on"""
    T=TOPS[k]; j=next((q for q,t in enumerate(T) if y<=t+.01),len(T)-1); lo=T[j-1] if j else FLOOR
    return B[k].p(s,j)-(T[j]-lo)*LEAN-dep
def ledge_foot(k,s,y): T=TOPS[k]; j=next((q for q,t in enumerate(T) if y<=t+.01),len(T)-1); return T[j-1] if j else FLOOR
def at_z(k,z,near_x=None):
    """distance along wall k where its foot crosses this z (S crosses twice: say which x)"""
    b=B[k]; m=np.abs(b.P[:,1]-z)+(0 if near_x is None else np.abs(b.P[:,0]-near_x)*.5); return float(b.q[np.argmin(m)])
# ------------------------------------------------------------------ cliff buildings: streets stacked up a cliff, piers to the foot of it
STK={}
def stack(name,b,s0,s1,lv,dout,face,bay=7.,ledge=5.,style=None,dist=None,base=None,top='roof',lit=.32,shopw=1.,skip=(),pw=1.2,col=None,first_on='rock',vary=.5,open=False,grp=None,crown=.8,posts=None,wallt=.75,lining=0.):
    """b: a Bank. lv: street heights. dout: where the outer piers stand. face(s,y): where the rock (or wall) behind is. style(i,j) picks the bay's front."""
    n=max(1,round((s1-s0)/bay)); g=grp or name; df=dout if callable(dout) else (lambda q:dout); STK[name]=dict(lv=lv,n=n,pt={},b=b); rn=random.Random(name); under={}; tone=[rn.choice(HOME) for _ in range(40)]
    first_=first_on                                     # what the lowest storey stands on: the hill, or bay by bay the roof of the stack below
    for i in range(n):
        first_on=first_(i) if callable(first_) else first_
        a=s0+(s1-s0)*i/n; c=s0+(s1-s0)*(i+1)/n; m=(a+c)/2; A=b.at(a,df(a)); C=b.at(c,df(c)); yw=b.yaw(m) if n>1 or True else 0; w=math.hypot(C[0]-A[0],C[1]-A[1])
        tx,tz=(C[0]-A[0])/w,(C[1]-A[1])/w; yw=math.degrees(math.atan2(-tz,tx)); nx,nz=-tz,tx; mx,mz=(A[0]+C[0])/2,(A[1]+C[1])/2; at=lambda u,d:(mx+tx*u+nx*d,mz+tz*u+nz*d)
        house=i//max(1,rn.choice((2,3,3,4))); hc=tone[(i//3)%40]
        for j in range(len(lv)-1):
            y0,y1=lv[j],lv[j+1]; H=y1-y0
            if (i,j) in skip: continue
            D=max(face(m,y0),face(m,(y0+y1)/2) if first_on!='rock' else 0)-df(m)+.8; st=style(i,j) if style else 'L'; st=dict(F='L',B='H').get(st,st) if open else st; k=len(lv)-1-j; pt=pw+.11*k; dd=dist; op=ledge-.5 if open else 0.; tp=wallt+.07*k; hz_=.25
            fl=add('slab',f'{name}.{i}.{j}.floor',(*at(0,(ledge+D)/2)[:1],y0-.4,at(0,(ledge+D)/2)[1]),(w+.05,.8,D-ledge),yw,on=under.get(i,[first_on])+[f'{name}.{i}.{j-1}.wall' if j else first_on],mat=2,col=PAVE,g=g,dist=dd); dd=P[-1]['dist']
            sl=add('slab',f'{name}.{i}.{j}.street',(*at(0,ledge/2)[:1],y0-.4,at(0,ledge/2)[1]),(w+.05,.8,ledge),yw,on=([f'{name}.{i}.{j-1}.pier'] if not open else [f'{name}.{i}.{j}.bracket2'])+[fl] if j else [first_on],mat=2,col=PAVE,g=g,dist=dd,hinge=None if open else True); WALK.append((*[q for q in (at(0,ledge/2)[0],y0,at(0,ledge/2)[1])],w/2,ledge/2,yw,P[-1]['dist'],sl)); dd=P[-1]['dist']
            pr=fl
            if not open: pr=add('column',f'{name}.{i}.{j}.pier',(*at(-w/2,pt*.45+op)[:1],y0+(H-.8)/2,at(-w/2,pt*.45+op)[1]),(pt,H-.8,pt*.9),yw,on=[sl],col=OLD if (i//4)%3 else CONC,g=g,dist=dd)
            if i==n-1 and not open: add('column',f'{name}.{i}.{j}.pier2',(*at(w/2,pt*.45+op)[:1],y0+(H-.8)/2,at(w/2,pt*.45+op)[1]),(pt,H-.8,pt*.9),yw,on=[sl],col=OLD,g=g,dist=dd)
            if lining: x,z=at(0,D-.75-lining/2); add('wall',f'{name}.{i}.{j}.lining',(x,y0+(H-.8)/2,z),(w-tp+.04,H-.8,lining),yw,on=[f'{name}.{i}.{j-1}.lining' if j else first_on,fl],col=CONC,g=g,dist=dd)      # a thin wall against the rock, nailed to it all over
            if posts:                                    # columns that carry the front of the next stack, which stands further back than this one's
                for e_,u_ in (((0,-w/2),(1,w/2)) if i==n-1 else ((0,-w/2),)): x,z=at(u_,(posts+ledge)/2+.02); add('column',f'{name}.{i}.{j}.post{e_ or ""}',(x,y0+(H-.8)/2,z),(max(pt,1.4),H-.8,ledge-posts+.04),yw,on=[sl],col=OLD,g=g,dist=dd)
            STK[name]['pt'][(i,j)]=(at(-w/2,0),(nx,nz),yw,y0,y1)
            f0=ledge+.02; f1=max(f0+3,D-.75)
            for e_,u_ in (((0,-w/2),(1,w/2)) if i==n-1 else ((0,-w/2),)): x,z=at(u_,(f0+f1)/2); add('wall',f'{name}.{i}.{j}.wall{e_ or ""}',(x,y0+(H-.8)/2,z),(f1-f0,H-.8,tp),yw+90,on=[f'{name}.{i}.{j-1}.wall{e_ or ""}' if j else first_on,fl],col=OLD,g=g,dist=dd)
            ah=min(w*.5,H*.42); f=dict(L=ledge,F=0,H=ledge+3.5,B=ledge+3.)[st]; hb=0; sh=4.2; seed=rn.randrange(9999); q=[pr]
            if st=='F': hb=min(7.,H*.4); x,z=at(0,(D+1.1)/2); q=[add('shell',f'{name}.{i}.{j}.homes',(x,y0+hb+(H-.8-hz_-hb)/2,z),(w-tp-.03,H-.8-hz_-hb,D-1.1),yw,on=[pr],mat=1,col=hc,em=lit,p=(hb,),g=g,dist=dd,seed=seed)]; x,z=at(0,(D+ledge)/2); q.append(add('shell',f'{name}.{i}.{j}.shops',(x,y0+hb/2,z),(w-tp-.03,hb,D-ledge),yw,on=[sl],mat=1,col=hc,em=lit,g=g,dist=dd,seed=seed)); add('beam',f'{name}.{i}.{j}.arch',(*at(0,.55)[:1],y0+hb-ah/2+.4,at(0,.55)[1]),(w,ah+.8,1.1),yw,on=[pr],col=CONC,arch=(w/2-pt/2,0,ah-.1),g=g,dist=dd)
            elif st=='B':
                nf=max(4,round(H/3.7)); hu=w/2-pt/2-.9
                for k_ in range(nf):
                    e=1 if k_%2 else -1; d_=ledge+.9+1.5*(k_%2)
                    for q_ in range(6): u=e*(-hu+(q_+.5)*2*hu/6); yy=y0+H*(k_+(q_+1)/6)/nf; x,z=at(u,d_); dress((x,yy-.35,z),(2*hu/6+.03,.7,1.35),yw,2,STONE,dist=dd)
                    x,z=at(e*(hu+.45),ledge+1.6); dress((x,y0+H*(k_+1)/nf-.1,z),(1.1,.2,3.),yw,2,STONE,dist=dd); lamp(x,y0+H*(k_+1)/nf+2.4,z,i=1.5,d=dd) if k_%2 else None
                x,z=at(0,ledge+.15); dress((x,y0+H/2,z),(w-pt,H-3,.08),yw,3,(.13,.12,.11),t=3,p=(1.7,3.7),dist=dd)
                add('beam',f'{name}.{i}.{j}.arch',(*at(0,.55)[:1],y1-.8-ah/2,at(0,.55)[1]),(w,ah,1.1),yw,on=[pr],col=CONC,arch=(w/2-pt/2,0,ah-crown),g=g,dist=dd)
            else:
                x,z=at(0,(D+f)/2); q.append(add('shell',f'{name}.{i}.{j}.homes',(x,y0+(H-.8-hz_)/2,z),(w-tp-.03,H-.8-hz_,D-f),yw,on=[sl],mat=1,col=hc,em=lit,g=g,dist=dd,seed=seed))
                if open:
                    if j:
                        for e_,u_ in (((0,-w/2),(1,w/2)) if i==n-1 else ((0,-w/2),)):
                            for q_,(f1_,h0,h1) in enumerate(((.38,-5.2,-3.7),(.68,-3.8,-2.3),(.97,-2.4,-.75))): x1,z1=at(u_,ledge+.3-(ledge*f1_+.3)/2); add('beam',f'{name}.{i}.{j}.bracket{q_}{"e" if e_ else ""}',(x1,y0+(h0+h1)/2,z1),(1.1,h1-h0,ledge*f1_+.3),yw,on=[f'{name}.{i}.{j-1}.wall{e_ or ""}'],col=CONC,g=g,dist=dd)
                elif (i+j)%5!=4: add('beam',f'{name}.{i}.{j}.arch',(*at(0,.55)[:1],y1-.8-ah/2,at(0,.55)[1]),(w,ah,1.1),yw,on=[pr],col=CONC,arch=(w/2-pt/2,0,ah-crown),g=g,dist=dd)
            under[i]=q
            x,z=at(0,.12); dress((x,y0+.55,z),(w-pt,1.1,.08),yw,3,(.10,.10,.11),t=3,p=(1.7,0),dist=dd)
            if st!='B' and rn.random()<shopw: x,z=at(0,(ledge if st in 'LF' else f)-.12); dress((x,y0+1.8,z),(w-.3,3.6,.3),yw,8,WOOD,p=(w/2,),dist=dd,seed=seed); street_things(at,w,y0,ledge if st in 'LF' else f,H,yw,dd,rn)
            else: lamp(*[(at(0,ledge*.5)[0]),y0+4.,at(0,ledge*.5)[1]],i=1.6,d=dd)
            facade_things(at,w,y0+(hb if st=='F' else 4.4),y1-.8,0 if st=='F' else f,yw,dd,rn)
        if (i,len(lv)-2) in skip: continue
        y=lv[-1]; D=face(m,y)-df(m)+.8; x,z=at(0,D/2); tt=1.2 if posts else .8; sl=add('slab',f'{name}.{i}.top',(x,y-tt/2,z),(w+.05,tt,D),yw,on=under.get(i,[first_on]),mat=2,col=PAVE,g=g,dist=dist,walk=True); x,z=at(0,.12); dress((x,y+.55,z),(w,1.1,.1),yw,3,(.12,.12,.12),t=3,p=(1.7,0)); under[i]=[sl]
    return g
def street_things(at,w,y,f,H,yw,dd,rn):
    x,z=at(rn.uniform(-w/4,w/4),f-1.1); deep=y<-60; c=(1.,.62,.30); lamp(x,y+3.1,z,c,3.4,dd)
    if rn.random()<.55: x,z=at(rn.uniform(-w*.2,w*.2),f-1.0); dress((x,y+3.55,z),(w*rn.uniform(.45,.8),.09,1.9),yw,14,rn.choice([(.35,.05,.05),(.10,.16,.20),(.30,.16,.05),(.13,.16,.13)]),dist=dd)
    if rn.random()<(.62 if deep else .38):
        c=rn.choice(NEON if deep else NEON[:4]); h=rn.uniform(2.6,5.4); u=rn.uniform(-w*.4,w*.4); x,z=at(u,f-.95); dress((x,y+4.4+h/2,z),(1.5 if h>3.4 else 1.3,h,.22),yw+90,4,c,dist=dd,seed=rn.randrange(999)); x,z=at(u,f-1.6); lamp(x,y+4.4+h/2,z,c,4.2,dd)
    if y<-170 and rn.random()<.34:
        c=rn.choice(NEON[:3]); h=rn.uniform(8,13); u=rn.choice((-1,1))*w*.42; x,z=at(u,.3); dress((x,y+5.5+h/2,z),(2.4,h,.4),yw+90,4,c,dist=dd,seed=rn.randrange(999))
        for q in (.2,.5,.8): x,z=at(u,-1.4); lamp(x,y+5.5+h*q,z,c,13,dd,22.)
    if rn.random()<.5: u,v=rn.uniform(-w*.4,w*.4),f-rn.uniform(1.6,3.6); x,z=at(u,max(v,.6) if f>0 else v); person(x,y,z,rn)      # f over 0: the shops stand f back from an edge at 0. Nobody stands nearer than 0.6 m to it: on the narrow galleries they stood in the air
def person(x,y,z,rn=R,col=None,umb=None):
    c=col or rn.choice([(.05,.05,.06),(.10,.08,.07),(.16,.15,.14),(.07,.09,.13),(.2,.06,.05)]); yw=rn.uniform(0,180); b=lambda cy,s,k,m=12: DR.append((0,(x,y+cy,z),s,yw,m,k,0,(),0,None))
    b(.41,(.30,.82,.20),(.04,.04,.045)); b(1.08,(.44,.62,.26),c); b(1.02,(.56,.44,.20),c); DR.append((4,(x,y+1.60,z),(.10,.14,.11),0,12,(.30,.20,.15),0,(),0,None))
    if umb if umb is not None else rn.random()<.25: DR.append((4,(x,y+2.02,z),(.62,.24,.62),0,12,rn.choice([(.03,.03,.035),(.10,.02,.02),(.05,.06,.09)]),0,(),0,None)); DR.append((2,(x,y+1.2,z),(x,y+2.2,z),.012,12,(.1,.1,.1),0,(),0,None))
def person_old(x,y,z,rn=R,col=None):
    c=col or rn.choice([(.05,.05,.06),(.10,.08,.07),(.16,.15,.14),(.07,.09,.13),(.2,.06,.05)]); DR.append((2,(x,y+.28,z),(x,y+1.38,z),.21,12,c,0,(),0,None)); DR.append((4,(x,y+1.58,z),(.12,.15,.12),0,12,(.35,.24,.18),0,(),0,None))
CLOTH=[(.55,.50,.45),(.45,.08,.08),(.10,.16,.30),(.55,.42,.12),(.14,.30,.24),(.60,.58,.55),(.35,.12,.25)]
SHED=[TIN,WOOD,(.25,.22,.20),(.30,.17,.12),(.19,.25,.26),(.36,.33,.28),(.12,.20,.19)]
def wash(at,u,y,d,yw,dd,rn):
    n=rn.randint(3,6); x,z=at(u,d); dress((x,y+1.75,z),(n*.62+.3,.05,.05),yw,3,(.3,.3,.3),dist=dd)
    for q in range(n): x,z=at(u+(q-(n-1)/2)*.62,d); h=rn.uniform(.6,1.25); dress((x,y+1.72-h/2,z),(.5,h,.05),yw,14,rn.choice(CLOTH),dist=dd)
def grow(at,w,y0,y1,f,yw,dd,rn,dens=1.,reach=2.1):
    """what a century of tenants bolts on to a wall. at(u,d): u along the wall, d into it; the wall stands at d=f"""
    y=y0; k=max(1,round(w/3.3)); b=w/k; big=set()
    while y<y1-2.2:
        for q in range(k):
            if (q,round(y,1)) in big: continue
            u=-w/2+(q+.5)*b+rn.uniform(-.3,.3); r=rn.random()/dens
            if r<.27:                                                      # a room pushed out over the street, now and then two floors of it
                dep=rn.uniform(.6,reach); ww=b*rn.uniform(.72,1.04); hh=2.7
                if rn.random()<.3 and y+5.7<y1: hh=5.7; big.add((q,round(y+3,1)))
                x,z=at(u,f-dep/2); dress((x,y+hh/2,z),(ww,hh,dep),yw,1,rn.choice(SHED+HOME[:6]),em=.5,dist=dd,seed=rn.randrange(9999)); x,z=at(u,f-dep/2-.15); dress((x,y+hh+.07,z),(ww+.5,.14,dep+.5),yw,3,rn.choice((TIN,(.24,.12,.08),(.14,.15,.15))),dist=dd)
                if rn.random()<.5:
                    for e in (-1,1): x,z=at(u+e*ww*.4,f-.1); x2,z2=at(u+e*ww*.4,f-dep+.1); DR.append((2,(x,y-1.1,z),(x2,y+.02,z2),.06,0,(.12,.12,.12),0,(),dd,None))
            elif r<.45: x,z=at(u,f-.5); W_=min(b*.9,rn.uniform(1.6,2.8)); dress((x,y+1.35,z),(W_,1.9,1.),yw,3,(.17,.15,.13),t=3,p=(.32,1),dist=dd); dress((x,y+.36,z),(W_,.1,1.),yw,0,OLD,dist=dd); dress((x,y+2.4,z),(W_+.3,.08,1.2),yw,3,rn.choice((TIN,(.24,.12,.08))),dist=dd)
            elif r<.57: x,z=at(u,f-.65); dress((x,y+.06,z),(b*.9,.16,1.3),yw,0,OLD,dist=dd); x,z=at(u,f-1.26); dress((x,y+.62,z),(b*.9,1.,.07),yw,3,(.13,.12,.11),t=3,p=(.5,0),dist=dd); wash(at,u,y+.1,f-1.0,yw,dd,rn) if rn.random()<.7 else None
            elif r<.66: x,z=at(u,f-.75); dress((x,y+2.35,z),(b*.85,.08,1.5),yw,14,rn.choice(((.40,.06,.05),(.10,.17,.22),(.33,.20,.06),(.13,.20,.14))),dist=dd)
            elif r<.80: x,z=at(u+rn.uniform(-.6,.6),f-.24); dress((x,y+rn.uniform(.5,1.6),z),(.9,.62,.46),yw,0,(.48,.48,.46),dist=dd)
            elif r<.84: x,z=at(u,f-.35); DR.append((4,(x,y+.7,z),(rn.uniform(.6,1.3),rn.uniform(.5,1.),.6),0,6,(.05,.10,.04),0,(),dd,None))
        y+=3.
    for _ in range(1+(w>6)): u=rn.uniform(-w*.48,w*.48); x,z=at(u,f-.14); DR.append((2,(x,y0-1,z),(x,y1,z),rn.uniform(.06,.15),3,rn.choice(((.16,.16,.16),(.30,.12,.08),(.32,.32,.30))),0,(),dd,None))
def shanty(at,w,y,f,dep,yw,dd,rn,top=9.):
    """small rooms piled on a roof, each a little smaller, each with its own tin lid"""
    h0=y
    for lev in range(rn.choice((0,1,1,2,2,3))):
        if h0+3>y+top: break
        ww=w*rn.uniform(.35,.8)*(1-.12*lev); d_=max(2.,dep*rn.uniform(.4,.85)*(1-.1*lev)); u=rn.uniform(-1,1)*(w-ww)/2; v_=f+rn.uniform(0,max(.1,dep-d_))+d_/2; h=rn.uniform(2.5,3.1); x,z=at(u,v_); dress((x,h0+h/2,z),(ww,h,d_),yw+rn.uniform(-4,4),1,rn.choice(SHED),em=.5,dist=dd,seed=rn.randrange(9999)); dress((x,h0+h+.08,z),(ww+.7,.16,d_+.7),yw+rn.uniform(-4,4),3,rn.choice((TIN,(.24,.12,.08),(.2,.2,.19))),dist=dd)
        if rn.random()<.5: wash(at,u,h0+h,v_-d_/2+.4,yw,dd,rn)
        h0+=h+.16
    if rn.random()<.5: x,z=at(rn.uniform(-w*.4,w*.4),f+dep*.6); DR.append((2,(x,y+.4,z),(x,y+2.2,z),rn.uniform(.6,.95),0,(.45,.46,.47),0,(),dd,None))
def facade_things(at,w,y0,y1,f,yw,dd,rn):
    return grow(at,w,y0,y1,f,yw,dd,rn,.8)
def facade_old(at,w,y0,y1,f,yw,dd,rn):
    y=y0
    while y<y1-2.4:
        r=rn.random()
        if r<.30: x,z=at(rn.uniform(-w*.32,w*.32),f-.5); dress((x,y+1.25,z),(rn.uniform(1.6,2.8),1.9,1.0),yw,3,(.17,.15,.13),t=3,p=(.32,1),dist=dd); dress((x,y+.25,z),(2.2,.1,1.0),yw,0,OLD,dist=dd)
        elif r<.62: x,z=at(rn.uniform(-w*.4,w*.4),f-.22); dress((x,y+1.1,z),(.85,.6,.42),yw,0,(.5,.5,.48),dist=dd)
        elif r<.74: x,z=at(rn.uniform(-w*.3,w*.3),f-.7); dress((x,y+1.9,z),(rn.uniform(1.,2.4),.9,.05),yw,14,rn.choice([(.5,.5,.48),(.30,.07,.07),(.12,.2,.3),(.45,.38,.2)]),dist=dd)
        elif r<.80: x,z=at(rn.uniform(-w*.3,w*.3),f-.35); DR.append((4,(x,y+.7,z),(rn.uniform(.6,1.4),rn.uniform(.5,1.1),.6),0,6,(.05,.10,.04),0,(),dd,None))
        y+=3.
def tree(x,y,z,rn=R,s=1.):
    h=rn.uniform(2.5,6)*s; DR.append((2,(x,y-1,z),(x,y+h*.7,z),.18,0,(.12,.09,.06),0,(),0,None))
    for _ in range(3): DR.append((4,(x+rn.uniform(-1,1)*s,y+h*rn.uniform(.7,1.1),z+rn.uniform(-1,1)*s),(rn.uniform(1.2,2.4)*s,rn.uniform(.9,1.7)*s,rn.uniform(1.2,2.4)*s),0,6,(.045,.085,.035),0,(),0,None))
def roof(at,L,y,f,dep,yw,dd,rn,n):
    x,z=at(0,f+dep/2)
    dress((x,y+.45,z),(L-.3,.9,dep),yw,3,(.20,.19,.18),t=0,dist=dd) if rn.random()<.6 else dress((x,y+.2,z),(L+.8,.4,dep+.8),yw,3,TIN,dist=dd)
    if n<14: shanty(at,L,y+.5,f+1,dep-1.5,yw,dd,rn)
    for _ in range(rn.randint(1,3)):
        u=rn.uniform(-L*.35,L*.35); d=rn.uniform(f+2,f+dep-2) if dep>5 else f+dep/2; x,z=at(u,d); r=rn.random()
        if r<.35: DR.append((2,(x,y+1.6,z),(x,y+3.6,z),1.0,0,(.45,.46,.47),0,(),dd,None)); dress((x,y+1.2,z),(2.2,.9,2.2),yw,3,(.13,.13,.13),t=3,p=(1.,0),dist=dd)
        elif r<.8: h=rn.uniform(2.4,3.); dress((x,y+h/2+.4,z),(rn.uniform(3,6),h,min(4,dep-1)),yw,1,rn.choice([TIN,WOOD,(.25,.22,.2)]),em=.4,dist=dd); dress((x,y+h+.5,z),(6.2,.14,4.4),yw,3,TIN,dist=dd)
        else: tree(x,y+.5,z,rn,.5)
# ------------------------------------------------------------------ towers that stand alone
def tower(name,x,z,w,d,top,yw=0,mat=1,col=None,lit=.3,dist=None,base=None,podium=True,cap=None):
    c,s=math.cos(math.radians(yw)),math.sin(math.radians(yw)); pts=[(x+a*w/2*c+b*d/2*s,z-a*w/2*s+b*d/2*c) for a in (-1,0,1) for b in (-1,0,1)]; gs=[float(ground(*p)) for p in pts]; y0=min(gs) if base is None else base; y1=max(gs); col=col or R.choice(HOME)
    if podium: add('foundation',name+'.raft',(x,(y0-3+y1+4)/2,z),(w+3,y1+4-(y0-3),d+3),yw,on='rock',col=CONC,g=name,dist=dist); b=y1+4
    else: add('foundation',name+'.raft',(x,(y0-3+y1)/2,z),(w+.6,y1-(y0-3),d+.6),yw,on='rock',col=CONC,g=name,dist=dist); b=y1
    add('shell',name,(x,(b+top)/2,z),(w,top-b,d),yw,on=name+'.raft',mat=mat,col=col,em=lit,g=name,dist=dist,strong='mega' if top-b>75 else 'rc')
    if mat==1:
        n=max(2,round(w/7)); 
        for i in range(n+1):
            for q in (-1,1): u=(i/n-.5)*w; v_=q*(d/2+.2); dress((x+u*c+v_*s,(b+top)/2,z-u*s+v_*c),(.7,top-b,.7),yw,0,col,dist=P[-1]['dist'])
        for yy in np.arange(b+24,top-6,30): dress((x,yy,z),(w+1.2,1.0,d+1.2),yw,0,CONC)
        at=lambda u,dd_:(x+u*c+(dd_-d/2)*s,z-u*s+(dd_-d/2)*c); rn=random.Random(name); facade_things(lambda u,q:at(u-w/4,q),w/2,b+2,top-2,0,yw,P[-1]['dist'],rn); facade_things(lambda u,q:at(u+w/4,q),w/2,b+3,top-2,0,yw,P[-1]['dist'],rn); at2=lambda u,q:(x-u*c-(q-d/2)*s,z+u*s-(q-d/2)*c); facade_things(lambda u,q:at2(u-w/4,q),w/2,b+2,top-2,0,yw,P[-1]['dist'],rn); facade_things(lambda u,q:at2(u+w/4,q),w/2,b+3,top-2,0,yw,P[-1]['dist'],rn); roof(at,w,top,0,d,yw,P[-1]['dist'],rn,20)
    if cap: cap(x,top,z,w,d,yw)
    return name
# ------------------------------------------------------------------ bridges
def seat(name,p,q,top,w,on,dep=1.8,out=1.4,into=.6,dist=None):
    """what the end of a bridge lies on: a concrete corbel cast into the wall below the door. p = the bridge's end, q = a point further along it. Returns the names of the seat, or nothing if the bridge ends on rock or on a pier of its own"""
    tw=on.split('.')[0]
    if on.startswith('land.') or on.startswith('prow.'): holds=[on.rsplit('.',1)[0]+'.*'] if on.startswith('land.') else ['prow.*']
    elif tw in TOWER or on.startswith('arch.'): holds=[on] if tw in TOWER else ['arch.deck*']
    else: return [],[]
    L=math.dist(p,q); u=((q[0]-p[0])/L,(q[1]-p[1])/L); m=(out-into)/2; add('beam',name,(p[0]+u[0]*m,top-dep/2,p[1]+u[1]*m),(w,dep,out+into),math.degrees(math.atan2(-u[1],u[0]))+90,on=[on],col=CONC,g=name,dist=dist,fix=holds); return [name],[tw+'.*'] if tw in TOWER else holds
DECK=.45      # metres of concrete
BARE={'drum.5.31.29','drum.5.31.30'}      # galleries outside a tower without hut and things: mission 6 ends on these two (Tao at 165.6, -54, 126.2, Zhen at 162.0, -54, 117.5), about 20 x 4.7 m, with the fallen Red Door across the gorge
LANDINGS={'drum E-54':(4,5,6,7,8),'drum E-147':(1,2,3,4)}      # where the hall of a bridge is left open, about 9 m long, to land there from the air (mission 4). The first and the last length have a low rail; between them, 4.6 to 5.7 m, there is none
def tin(gap,mx,y,mz,L,h,w,yw,dd):
    """a strip of painted tin along a bridge's roof, left out over a landing place"""
    a=math.radians(yw)
    for p,r in (((-L/2,gap[0]),(gap[1],L/2)) if gap else ((-L/2,L/2),)): u=(p+r)/2; dress((mx+math.cos(a)*u,y,mz-math.sin(a)*u),(r-p,h,w),yw,3,TIN,dist=dd)
def roofed(name,mx,mz,y,L,w,yw,dist=None,clear=()):
    """the timber hall of a covered bridge, open at both ends so that one walks through: a latticed wall along each side and a roof across, in lengths of under 3 m with a gap between, so that the bridge can bend under them: at 4 m the walls bent with it and sheared off"""
    q=P[IX[name]]
    if q['kind']=='truss': q['rho']=round(1.1+24.5*DECK/q['size'][1],2)      # under a hall a steel span has a concrete deck, inside the 0.5 m of paving that is drawn. In bare steel the storm from the side tips the empty bridge off its bearings (0.56 to 0.77 by hand); with the deck its weight alone holds it, 1.5 times or more
    # the lengths end where the span is cut into blocks for the test. All the bending of a block sits in the seam between two, and a wall across a seam got 2.2 times what it has in truth (174% for 79%). So the test cannot judge what the bending does to the walls: that is summed by hand in SKELETON.md
    S=q['size'][0]; nb=max(1,math.ceil(S/6-1e-9)) if q['kind']=='truss' else 1
    ends=sorted({-L/2,L/2}|{-S/2+S*m/n_ for n_ in (nb,) for m in range(1,n_) if abs(-S/2+S*m/n_)<L/2-.5}); LEN=[(p+(r-p)*(m+.5)/k,(r-p)/k-.2) for p,r in zip(ends,ends[1:]) for k in (max(1,math.ceil((r-p)/2.8)),) for m in range(k)]; a=math.radians(yw); at=lambda u,v:(mx+math.cos(a)*u+math.sin(a)*v,mz-math.sin(a)*u+math.cos(a)*v)
    for i,(u,l) in enumerate(LEN):
        if i in LANDINGS.get(name,()):
            for e in (-1,1) if i in (LANDINGS[name][0],LANDINGS[name][-1]) else ():
                x,z=at(u,e*(w/2-.1)); dress((x,y+1.,z),(l+.2,.08,.1),yw,11,WOOD,dist=dist)
                for o in (-l/2,0.): x,z=at(u+o,e*(w/2-.1)); dress((x,y+.5,z),(.08,1.,.08),yw,11,WOOD,dist=dist)
            continue
        for e in (-1,1): x,z=at(u,e*(w/2-.125)); add('wall',f'{name}.hall.{"l" if e<0 else "r"}{i}',(x,y+1.675,z),(l,3.35,.25),yw,on=[name],mat=11,col=WOOD,g=name,dist=dist,strong='timber',fix=[name],clear=list(clear)); dress((x,y+.03,z),(l,.06,.31),yw,3,(.015,.014,.013),dist=dist)      # the dark line at its foot is the slip joint: the hall is only fixed after the deck has been poured and has settled, so the sag of the bridge does not shear its walls
        x,z=at(u,0.); add('slab',f'{name}.hall.roof{i}',(x,y+3.475,z),(l,.25,w),yw,on=[f'{name}.hall.l{i}',f'{name}.hall.r{i}'],mat=11,col=WOOD,g=name,dist=dist,strong='timber',clear=list(clear))
    if name in LANDINGS: a_,b_=(LEN[LANDINGS[name][q]] for q in (0,-1)); return a_[0]-a_[1]/2-.1,b_[0]+b_[1]/2+.1      # where the hall is open, along the bridge
def arcbridge(name,a,b,y,w=5.,rise=None,t=1.0,on=('rock','rock'),covered=False,dist=None,col=CONC,lit=.4,shops=False):
    """one stone or concrete arch from a to b (x,z), deck at y"""
    L=math.hypot(b[0]-a[0],b[1]-a[1]); tx,tz=(b[0]-a[0])/L,(b[1]-a[1])/L; yw=math.degrees(math.atan2(-tz,tx)); mx,mz=(a[0]+b[0])/2,(a[1]+b[1])/2; rise=rise or L*.24; dep=rise+t
    # the arch is hinged on a seat at each end; the deck lies on the arch alone, so a tower that sways does not crush it
    ss=[seat(f'{name}.seat{i}',*e,y-.6-dep+.7,w+.6,o,dep=2.8,dist=dist) for i,(e,o) in enumerate((((a,b),on[0]),((b,a),on[1])))]; st=[n for q in ss for n in q[0]]; cl=[c for q in ss for c in q[1]]; ar=add('arch',name+'.arch',(mx,y-.6-dep/2,mz),(L,dep,w),yw,on=[q[0][0] if q[0] else o for q,o in zip(ss,on)],col=col,arch=(L/2-.02,0,rise),g=name,dist=dist,ends=(a,b),rise=rise,ay=y-.6-dep,pin=st,clear=cl); dk=add('bridge',name,(mx,y-.3,mz),(L+1,.6,w+.4),yw,on=[ar],mat=2,col=PAVE,g=name,dist=dist,walk=True,clear=cl,fix=[name+'.arch*']); dd=P[-1]['dist']
    for q in (-1,1): x,z=mx-tz*q*(w/2+.1),mz+tx*q*(w/2+.1); dress((x,y+.55,z),(L,1.1,.1),yw,3,(.13,.13,.13),t=3,p=(1.9,0),dist=dd)
    if covered:
        roofed(name,mx,mz,y,L-.6,w-.8,yw,dist); dress((mx,y+3.9,mz),(L+.6,.5,w+1.6),yw,3,TIN,dist=dd); dress((mx,y+4.5,mz),(L+.2,.7,w*.4),yw,3,TIN,dist=dd)
    else:
        for u in np.arange(-L/2+3,L/2-1,7.): lamp(mx+tx*u,y+3,mz+tz*u,i=1.8,d=dd); 
        for _ in range(int(L/9)): u=R.uniform(-L/2,L/2); v_=R.uniform(-w*.3,w*.3); person(mx+tx*u-tz*v_,y,mz+tz*u+tx*v_)
    return name
def viaduct(name,pts,y,w=9.,piers=None,col=CONC,dist=None,th=2.2,rail=True,train=False,legs=1,stand=None):
    """a deck on piers that stand on the ground, one pier at each inner point; haunched arches between"""
    prev=None
    for i,(x,z) in enumerate(pts):
        nxt=pts[min(i+1,len(pts)-1)]; pv=pts[max(i-1,0)]; yw=math.degrees(math.atan2(-(nxt[1]-pv[1]),nxt[0]-pv[0])); gy=float(min(ground(x+a,z+b_) for a in (-3,3) for b_ in (-3,3))); onp='rock'
        h=y-th-gy; 
        if h>3:
            t=max(2.4,h/24); wd=max(w*.66,h/15)
            add('foundation',f'{name}.pier{i}.foot',(x,gy+.5,z),(t+4,5,wd+4),yw,on='rock',col=CONC,g=f'{name}.pier{i}',dist=dist); k=max(1,round(h/45)); o=f'{name}.pier{i}.foot'
            for q in range(k): f=1+.10*(k-1-q); o=add('wall',f'{name}.pier{i}.{q}',(x,gy+3+(h-3)*(q+.5)/k,z),(t*f,(h-3)/k,wd*f),yw,on=[o],col=col,g=f'{name}.pier{i}',dist=dist)
            add('beam',f'{name}.pier{i}.head',(x,y-th-1.,z),(t+3,2.,w*.95),yw,on=[o],col=col,g=f'{name}.pier{i}',dist=dist); top=f'{name}.pier{i}.head'
        else: top='rock'
        if prev:
            (px,pz,pt)=prev; L=math.hypot(x-px,z-pz); yw=math.degrees(math.atan2(-(z-pz),x-px)); mx,mz=(x+px)/2,(z+pz)/2; rise=min(L*.16,6.); add('bridge',f'{name}.span{i}',(mx,y-th/2,mz),(L,th,w),yw,on=[pt,top],mat=2 if not train else 0,col=PAVE if not train else CONC,g=name,dist=dist,walk=True); P.append(dict(id=f'{name}.haunch{i}',kind='x-haunch',c=(mx,y-th-rise/2,mz),size=(L,rise,w*.7),yaw=yw,on=[f'{name}.span{i}'],mat=0,col=col,g=name,dist=P[-1]['dist'],own=OWNER[0],em=0,arch=(L/2-1.6,0,rise-.3),p=()))
            for q in (-1,1): a=math.radians(yw); x2,z2=mx+q*(w/2-.1)*math.sin(a),mz+q*(w/2-.1)*math.cos(a); dress((x2,y+.55,z2),(L,1.1,.12),yw,3,(.13,.13,.13),t=3,p=(1.9,0))
            if train:
                for q in (-1,1): a=math.radians(yw); x2,z2=mx+q*w*.24*math.sin(a),mz+q*w*.24*math.cos(a); dress((x2,y+.45,z2),(L,.9,.9),yw,0,(.3,.3,.3))
            else:
                for u in (-.33,0,.33): lamp(mx+(x-px)*u,y+3.4,mz+(z-pz)*u,i=2.)
        prev=(x,z,top)
    return name

HOLES=[]                                                  # openings cut in the skin of the rock: (x,y,z, half sizes, cos, sin)
def hole(x0,x1,y0,y1,z0,z1,r=(.6,.4,.2)): VOID.append((x0,x1,y0,y1,z0,z1,*r)); HOLES.append(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,(x1-x0)/2,(y1-y0)/2,(z1-z0)/2,1.,0.))      # a room really cut into the hill: open in the pictures, in the game's file and for the walker. VOID alone is only planned
def roundhole(x,z,r,y0,y1,rgb=(.6,.4,.2),n=8): VOID.append((x-r,x+r,y0,y1,z-r,z+r,*rgb)); [HOLES.append((x,(y0+y1)/2,z,r,(y1-y0)/2,r*math.tan(math.pi/2/n),math.cos(math.pi*i/n),math.sin(math.pi*i/n))) for i in range(n)]      # a round one: eight long boxes, each turned a little further. One square box cut its corners away under the tower's feet
PLACED=[]
def free(x,z,r,y0,y1,pad=1.5):
    """is a round spot clear of the towers, the kept space, the river and everything placed so far?"""
    if max(abs(x),abs(z))+r>248: return False
    for nm,(a,b,q,_) in TOWER.items():
        if math.hypot(x-a,z-b)<q+r+(7 if y0<0 else 5) and y0<RIM[nm]: return False
    for nm,x0,x1,b0,b1,z0,z1 in KEEP:
        if y0<b1 and y1>b0 and x+r>x0 and x-r<x1 and z+r>z0 and z-r<z1: return False
    for nm,cx,cz,hw,hd,yw,b0,b1 in KEEPO:
        if y0<b1 and y1>b0:
            q=math.radians(yw); u=(x-cx)*math.cos(q)-(z-cz)*math.sin(q); v=(x-cx)*math.sin(q)+(z-cz)*math.cos(q)
            if abs(u)<hw+r and abs(v)<hd+r: return False
    if y0<-180:
        from ground import _line
        X_=np.array([x]); Z_=np.array([z]); 
        if _line(RIVER,X_,Z_)[0][0]<RIVW+r+3 or (z>8 and _line(GORGE,X_,Z_)[0][0]<GW+r+3) or (29+36>abs(x) and 78<z<150 and abs(x-1)<30+r): return False
    if any(math.hypot(x-a,z-b)<r+q+pad and y0<t1 and y1>t0 for a,b,q,t0,t1 in PLACED): return False
    if any(x+r>x0 and x-r<x1 and z+r>z0 and z-r<z1 and y1>t for _,x0,x1,z0,z1,t in CAPS): return False
    return True
def ledge_houses(name,k,j,s0,s1,w=(9,15),d=(8,12),h=lambda rn:rn.choice((8,11,14,17,20,26)),dens=.8,street=8.,rows=3,rn=None,**kw):
    """free-standing houses on the ledge above cliff j of wall k, behind an 8 m street on its lip and in front of the next cliff's houses"""
    rn=rn or random.Random(name); y=TOPS[k][j]; b=B[k]; n=0
    for row in range(rows):
        s=s0
        while s<s1:
            ww=rn.uniform(*w); dd_=rn.uniform(*d); hh=h(rn); d0=edge(k,s,j)+street+1.5+row*(d[1]+5); lim=(front(k,s,y+1)-3) if j+1<len(TOPS[k]) else d0+dd_+1
            if d0+dd_<=lim and rn.random()<dens:
                x,z=b.at(s,d0+dd_/2); r=max(ww,dd_)/2
                if free(x,z,r,y,y+hh): PLACED.append((x,z,r,y,y+hh)); tower(f'{name}.{n}',x,z,ww,dd_,y+hh,b.yaw(s),podium=False,**kw); n+=1
            s+=ww+rn.uniform(1.5,6)
ROOMS=[]                                                  # places a mission needs, kept for one designer: dict(name, owner, at, size, why)
STRIP=[]                                                  # (wall, s, half width, from y, to y): lengths of wall kept free of homes
def reserve(k,s,half,y0,y1): STRIP.append((k,s,half,y0,y1))
def cliff_streets(name,k,j,s0,s1,lv=None,step=19.,bay=8.4,open=False,style=None,top=None,lit=.34,**kw):
    """streets stacked against cliff j of wall k (0 = the lowest), from s0 to s1. It leaves out the bays where a landing, a stair or anything reserved stands"""
    T=TOPS[k]; lo=T[j-1] if j else FLOOR; hi=T[j] if top is None else top; b=B[k]
    if lv is None: n=max(1,round((hi-lo)/step)); lv=[lo+(hi-lo)*q/n for q in range(n+1)]
    n=max(1,round((s1-s0)/bay)); sk=set()
    for i in range(n):
        m=s0+(s1-s0)*(i+.5)/n; h=(s1-s0)/n/2; p=b.at(m,front(k,m,lo+1)); q=b.at(m,front(k,m,lo+1)+12)
        if any(max(abs(p[0]),abs(p[1]),abs(q[0]),abs(q[1]))>v for v in (247,)) or any(math.hypot(q[0]-t[0],q[1]-t[1])<t[2]+4 for nm,t in TOWER.items()) or any(l['k']==k and abs(l['s']-m)<h+l['w']/2 and lo<l['y']-.5 and l['y']<=hi+.5 for l in LAND.values()) or any(k_==k and abs(s_-m)<h+w_ and y0<hi and y1>lo for k_,s_,w_,y0,y1 in STRIP): sk|={(i,q) for q in range(len(lv)-1)}
    if len(sk)==n*(len(lv)-1): return
    stack(name,b,s0,s1,lv,lambda s:front(k,s,lo+1),lambda s,y:inv(k,s,max(y,lo+.5)),bay=bay,style=style,open=open,skip=sk,lit=lit,**kw)
# ------------------------------------------------------------------ hollow towers: a concrete drum, a radial wall between every two homes, ring streets on flared brackets
HT={}
RINGS={'lantern','drum','gauge'}                                       # the towers that are poured in level rings by now; one is added when it has passed its test. The others keep the joints they had
def hollow_new(name,TL,rim,n,hd,lg,tw=3.,helix=0.,first=1,fill=.8,lit=.42,bare=(),low=None,windows=(2,3,8,9,14,15,20,21),baseways=(),label=None,hue=(1.,.55,.2),signs={},fin=(1.6,1.2),tie=(1.6,2.4),belts=(),portal=0.,core=0.,freeledge=False,onfloor={},joints=(),mid=False,crown={}):
    x,z,Ro,d=TOWER[name]; HT[name]=dict(crown=crown,mid=mid,joints=joints,onfloor=onfloor,fin=fin,tie=tie,belts=belts,portal=portal,core=core,freeledge=freeledge,name=name,x=x,z=z,Ro=Ro,d=d,TL=TL,rim=rim,n=n,hd=hd,lg=lg,tw=tw,helix=helix,first=first,fill=fill,lit=lit,bare=bare,low=low,win=windows,ways=baseways,doors={},gal={},hue=hue,signs=signs); return HT[name]
def level(T,j,i): return T['TL'][j]+(T['helix']*i/T['n'] if j else 0.)
def sector(T,px,pz): return int(math.floor((math.atan2(pz-T['z'],px-T['x'])%(2*math.pi))/(2*math.pi)*T['n']))%T['n']
def door_open(T,j,i,H): return H<4 and (j,i) in T['doors']
def hut_front(ring,r1,y,hh,i,w,dist):
    """what is seen of a hut's open front: slim posts hinged at top and bottom, a rail over the opening and one under the roof. They carry nothing that is counted. The hut is tested without them, as a box with its front off: the wind goes through its floors into the back wall, which is the tower's own, and into its two sides"""
    c,s,yw=ring(r1,r1+.2,y,y+hh,i,w); a=math.radians(yw); at=lambda u:(c[0]+math.cos(a)*u,c[2]-math.sin(a)*u)
    for e in (-1,1): x,z=at(e*(w/2-.1)); dress((x,y+hh/2,z),(.2,hh,.2),yw,11,WOOD,dist=dist)
    for h in sorted({min(3.6,hh-.15),hh-.15}): dress((c[0],y+h,c[2]),(w-.4,.3,.2),yw,11,WOOD,dist=dist)
def hollow_build(T):
    n,x0,z0,Ro,tw,hd,lg,TL,rim,name=(T[k] for k in ('n','x','z','Ro','tw','hd','lg','TL','rim','name')); rb=Ro-tw; rc=rb-hd; nl=len(TL); top=max(rim(i) for i in range(n)); d_=T['d']; rn=random.Random(name)
    def ring(r0,r1,y0,y1,i,wd=None,edge=False):
        a=2*math.pi*(i+(0 if edge else .5))/n; rm=(r0+r1)/2; L=wd or 2*r1*math.tan(math.pi/n)*1.002; return (x0+math.cos(a)*rm,(y0+y1)/2,z0+math.sin(a)*rm),(L,y1-y0,r1-r0),90-math.degrees(a)
    wt=lambda y:tw+1.9*max(0,(min(top,20)-y))/260 if top<140 else tw+.8*(top-y)/90
    T['ring']=ring; T['rb'],T['rc']=rb,rc; lo_,hi_=TL[0],max(rim(i) for i in range(n)); thick=lambda y:T['fin'][0]+(T['fin'][1]-T['fin'][0])*min(1,max(0,(y-lo_)/(hi_-lo_))); rfo=rb/math.cos(math.pi/n)+T.get('into',.3)      # the inside walls run into the corners of the outer wall
    # every tower is poured in level rings: outer and inside walls have their joints at the same heights right round, at each street, at the head of each doorway, and between them every 20 m at most (9 m where the storeys climb in a spiral). Neighbours whose joints lay at other heights slid past each other in the test as the tower shortens under its load (0.17 mm in each metre), and tore, and as a pair they were far too stiff: SKELETON.md, "Why the towers are poured in level rings"
    new=name in RINGS; op=lambda d:d[1]+.8*d[2]; dr={(level(T,j,i),i):(j,i) for j,i in T['doors']}; ways=[(2.5,7.,2.6)]*bool(T['ways']); step=9.2 if T['helix'] else 20.; SG={}
    for (y,i),k_ in dr.items() if new else ():           # the head of a doorway close under another joint is raised to it, so that no ring is thinner than 2.5 m
        d=T['doors'][k_]; h=y+op(d); up_=min([v-h for v in {v for v,_ in dr}|{v+op(T['doors'][q_]) for (v,_),q_ in dr.items()} if .02<v-h<2.5],default=0.); T['doors'][k_]=(d[0],d[1]+up_,d[2])
    if new: LV=sorted({round(v,2) for (y,i),k_ in dr.items() for v in (y,y+op(T['doors'][k_]))}|{round(v,2) for v in T['joints']}|({round(v,2) for v in TL} if not T['helix'] else {TL[0],TL[0]+16.})|{round(TL[0]+op(d),2) for d in ways}|{round(top,2)}); LV=[v for v in LV if v<=top+.01]; LV=[v for v,w in zip(LV,LV[1:]) for m in (max(1,math.ceil((w-v)/step-1e-6)),) for v in [v+(w-v)*q/m for q in range(m)]]; assert min(w-v for v,w in zip(LV,LV[1:]))>=2.4,(name,LV)
    for i,e in ((i,e) for i in range(n) for e in ('','.fin') if new):
        top_=rim(i) if not e else min(rim(i),rim((i-1)%n))-(.8 if name!='drum' else 0.); heads=[] if e else [(y,y+op(T['doors'][k_])) for (y,i_),k_ in dr.items() if i_==i]+[(TL[0],TL[0]+op(d)) for d in ways if i in T['ways']]; J_=[v for v in LV if v<top_-2.4 and not any(y+.02<v<h+.02 for y,h in heads)]+[top_]; Y=[level(T,j,i) for j in range(nl)]+[1e9]      # in its own bay a doorway and what is over it are one piece, up to the ring above its head
        for j in range(nl): l=[(a,b) for a,b in zip(J_,J_[1:]) if Y[j]-.02<=a<Y[j+1]-.02]; SG[j,i,e]=[(a,b,f'{name}.{j}.{i}{e}'+('' if q==len(l)-1 else f'.low{q}')) for q,(a,b) in enumerate(l)]
    for i,j,e in ((i,j,e) for i in range(n) for j in range(nl) for e in ('','.fin') if not new):      # the old joints: each piece of wall from street to street in as many lengths as it needs
        Y=[level(T,q,i) for q in range(nl)]+[1e9]; y0=Y[j]; y1=min(Y[j+1],rim(i) if not e else min(rim(i),rim((i-1)%n))); y1-=.8 if e and name!='drum' and y1<Y[j+1] else 0.; k=max(1,math.ceil((y1-y0)/26)); SG[j,i,e]=[(y0+(y1-y0)*q/k,y0+(y1-y0)*(q+1)/k,f'{name}.{j}.{i}{e}'+('' if q==k-1 else f'.low{q}')) for q in range(k)]
    def extra(i,j,h1):                                   # a spiral tower's gateways carry the whole tower: the inside walls beside them are thicker, up to the ring above the first street
        if not T['helix'] or j or not any((i-w_)%n in (0,1) for w_ in T['ways']): return 0.
        return 1.3 if h1<=level(T,1,i)+.1 and h1<=level(T,1,i-1 if i else 0)+1.1 else .6
    def wider(i,y): return max(extra(e,q,b) for e in (i,(i+1)%n) for q in range(nl) for a,b,_ in SG[q,e,'.fin'] if a<=y<b) if T['helix'] and y<level(T,1,n-1) else 0.      # how much of that the bay between two of them loses at this height
    def one(y0,y1,*lines):                               # a beam that crosses a joint between two rings is cast to one of them only, to the one that holds its middle, with a soft strip against the other
        return [t for i,e in lines*new for j in range(nl) for a,b,id in SG.get((j,i%n,e),()) if a<y1+.05 and b>y0-.05 and not a<=(y0+y1)/2<b for t in (id,id+'.jamb*')]
    def beside(y0,y1,i):                                 # the walls of the two bays next door at this height: what hangs on its own bay's wall doesn't touch them. A gallery that met a neighbour's door jamb with 6 cm2 tore there (273%)
        return [t for e in (i-1,i+1) if new for j in range(nl) for a,b,id in SG.get((j,e%n,''),()) if a<y1+.05 and b>y0-.05 for t in (id,id+'.jamb*')]
    def stack_on(y0,y1,i,e=''):                          # the ring that holds most of a stack of brackets, and the others at that height, which it doesn't touch. Beside a doorway only the wall over its head counts
        l=[]
        for q in range(nl):
            for a,b,id in SG.get((q,i%n,e),()):
                lo=max([a]+[a+op(T['doors'][k_]) for (yd,i_),k_ in dr.items() if not e and i_==i%n and abs(yd-a)<.02]+[a+op(d) for d in ways if not e and q==0 and a==TL[0] and i%n in T['ways']])
                if a<y1+.05 and b>y0-.05: l.append((min(b,y1)-max(lo,y0),id))
        best=max(l)[1]; return best,[t for _,id in l if id!=best for t in (id,id+'.jamb*')]
    def piece_at(y,j,i,e=''): return next((id for q in range(nl*new) for a,b,id in SG[q,i,e] if a<=y<b),None) or f'{name}.{j}.{i}{e}'      # the wall's piece at this height
    def face(y,j,i): return 1e9 if not new else rb+wt(next(((a+b)/2 for q in range(nl) for a,b,_ in SG[q,i,''] if a<=y<b),y))      # how far out the wall really stands there: each piece is as thick as the wall is at its middle
    def ties(y,i,tag,ft,on):                             # a beam from each inside wall to the next, at the inner edge and against the outer wall: they tie the tower into one, and the street lies on them
        w_,h_=T['tie']; c,s,yw=ring(rc+.5,rc+.5+w_,y-h_,y,i,2*(rc+.5+w_/2)*math.tan(math.pi/n)-ft+(.32 if T['helix'] else .1)); add('beam',f'{name}.{tag}.tie',c,s,yw,on=on,col=CONC,g=name,dist=d_,clear=one(y-h_,y,(i,'.fin'),(i+1,'.fin')))
        if 'belt' in tag: return
        if T['mid'] and new: rm=(rc+rb-.15)/2; c,s,yw=ring(rm-w_/2,rm+w_/2,y-h_,y,i,2*rm*math.tan(math.pi/n)-ft+.1); add('beam',f'{name}.{tag}.mid',c,s,yw,on=on,col=CONC,g=name,dist=d_,clear=one(y-h_,y,(i,'.fin'),(i+1,'.fin')))      # a deep tower gets a third beam under the room floor, where the front house ends and the back one begins: so its houses stand on the floor. Without it the floor sagged and the houses hung by their sides between the inside walls (210%)
        lw=2. if T['mid'] and new else 1.3; c,s,yw=ring(rb-lw,rb+.05,y-2.4,y,i,2*(rb-lw/2)*math.tan(math.pi/n)-ft-.5); add('beam',f'{name}.{tag}.ledge',c,s,yw,on=on[:1],col=CONC,g=name,dist=d_,clear=one(y-2.4,y,(i,''))+([f'{name}.{e}.{q}.fin*' for q in (i,(i+1)%n) for e in (int(tag.split('.')[0])-1,int(tag.split('.')[0]))] if T['freeledge'] else []))
    for i in range(n):
        c,s,yw=ring(max(rc-3.,T['core']),Ro+3.,TL[0]-6.,TL[0],i); raft_=add('foundation',f'{name}.raft{i}',c,s,yw,on='rock',col=CONC,g=name,dist=T['low'] or d_)      # a ring of concrete 6 m deep under the walls, wider than they are
        Y=[level(T,j,i) for j in range(nl)]+[1e9]; pf=pw_=raft_; rm_=rim(i); rf=min(rim(i),rim((i-1)%n))
        for j in range(nl):
            y0,y1=Y[j],min(Y[j+1],rm_); dd=T['low'] if T['low'] and y1<-149 else d_; H=y1-y0
            if H<1.5: break
            gap=door_open(T,j,i,H)                       # a street comes in over the rim here: no wall in the way, but the ring street goes on past it
            sg=SG[j,i,'']; door=T['doors'].get((j,i))
            for q,(a_,b_,id) in enumerate(() if gap else sg):
                t=wt((a_+b_)/2)+(.7 if T['helix'] and any(i==di and dy<0 and dy-7<b_ and a_<dy+3 for (dy,di) in dr) else 0); c,s,yw=ring(rb,rb+t,a_,b_,i)
                pw_=add('wall',id,c,s,yw,on=[pw_],col=CONC,g=name,arch=door if door and q==0 else ((2.5,7.,2.6) if j==0 and i in T['ways'] and q==0 else None),dist=dd,**({'cut':[round(s[0]/4+.03,3),20,20]} if T['helix'] and q==0 and (door or j==0 and i in T['ways']) else {}))
            if j==0 and i in T['ways'] and T['portal']:      # a gateway in front of a street door: the wall over the door carries the whole tower above it
                t=wt(y0+6); c,s,yw=ring(rb+t-.05,rb+t+T['portal'],y0,y0+min(H,16.),i,2*(rb+t)*math.tan(math.pi/n)-.7); add('wall',f'{name}.{j}.{i}.gate',c,s,yw,on=[f'{name}.raft{i}'],col=CONC,g=name,arch=(2.5,7.,2.6),dist=dd,clear=[f'{name}.{j}.{(i+q)%n}{e}' for q in (-1,1) for e in ('','.*','.low*')]+[f'{name}.out*'])      # it touches the wall of its own bay only
            # the radial wall on the near edge of this bay, from rock to rim
            up=min(Y[j+1],rf)
            if up-y0>1.5 and not gap:
                sg=SG[j,i,'.fin']      # each fin stands on the one below: the streets lie between the fins and do not pass through them. The Drum's run right up to the ring that the New Tower stands on
                for h0,h1,id in sg: ft=thick((h0+h1)/2)+extra(i,j,h1); c,s,yw=ring(rc,rfo+(.5 if T['helix'] and j==0 else 0.),h0,h1,i,ft,True); pf=add('wall',id,c,s,yw,on=[pf],col=OLD,g=name,dist=dd)
            if j<T['first'] or rm_<y0+2: continue
            c,s,yw=ring(rc-lg,rb+.05,y0-.8,y0,i); ft=thick(y0)+wider(i,y0-1.5); fins_=[piece_at(y0-1.5,j-1,i_,'.fin') for i_ in (i,(i+1)%n)]; ties(y0-.82,i,f'{j}.{i}',ft,fins_); bw_=min(1.15,ft-.12); cl_,sl_,yl_=ring(rc-lg*.93,rc-lg*.93+1.,y0-2.1,y0-.82,i,2*(rc-lg*.93+.5)*math.tan(math.pi/n)-.04); add('beam',f'{name}.{j}.{i}.lip',cl_,sl_,yl_,on=[f"{T['onfloor'][j]}{i}" if j in T['onfloor'] else f'{name}.{j}.{i}.bracket2'],col=CONC,g=name,dist=dd,**({'fix':[f'{name}.{j}.{i}.bracket2']} if new and T['helix'] else {'fix':[f'{name}.{j}.{i}.bracket2'],'pin':[f'{name}.{j}.{(i+1)%n}.bracket2']} if new and T['mid'] and j not in T['onfloor'] else {}));      # where the street climbs, the next bracket stands a step higher and holds the edge beam's far end in its side only: so the near end is cast to its own bracket, or it rocks off (281%)
            sl=add('slab',f'{name}.{j}.{i}.street',c,s,yw,on=[f'{name}.{j}.{i}.tie',f'{name}.{j}.{i}.ledge',f'{name}.{j}.{i}.lip']+([f'{name}.{j}.{i}.mid'] if T['mid'] and new else []),gap=ft+.14,split=lg+.5+T['tie'][0]/2,mat=2,col=PAVE,g=name,dist=dd); a=math.radians(90-yw); rr=rc-lg/2; WALK.append((x0+math.cos(a)*rr,y0,z0+math.sin(a)*rr,(rr*math.tan(math.pi/n)),lg/2,yw,dd,sl))
            so_=stack_on(y0-6.5,y0-2.1,i,'.fin') if T['helix'] else None
            for q,(f1,h0,h1) in enumerate(() if j in T['onfloor'] else ((.38,-6.5,-4.8),(.68,-4.95,-3.4),(.97,-3.8,-2.03))): c,s,yb=ring(rc-lg*f1,rc+.25,y0+h0,y0+h1-.09,i,min(1.6 if T['helix'] else 1.15,ft-.12),True); add('beam',f'{name}.{j}.{i}.bracket{q}',c,s,yb,on=[so_[0] if so_ else piece_at(y0+(h0+h1)/2,j-1,i,'.fin')],col=CONC,g=name,dist=dd,clear=[f'{name}.{j-1}.{e}.homes*' for e in (i,(i-1)%n)]+(so_[1] if so_ else one(y0+h0,y0+h1-.09,(i,'.fin'))))      # it stands on the inside wall alone. The homes beside it end 3 to 9 cm short of it: they carry no street
            if T['helix'] and i==n-1 and j==nl-1:        # the spiral street ends here, so the last edge beam needs a bracket of its own at the far end
                for q,(f1,h0,h1) in enumerate(((.38,-6.5,-4.8),(.68,-4.95,-3.4),(.97,-3.8,-2.03))): c,s,yb=ring(rc-lg*f1,rc+.25,y0+h0,y0+h1-.09,i+1,min(1.15,ft-.12),True); add('beam',f'{name}.{j}.{i}.end{q}',c,s,yb,on=[piece_at(y0+(h0+h1)/2,j,0,'.fin')],col=CONC,g=name,dist=dd,clear=one(y0+h0,y0+h1-.09,(0,'.fin')))
            c,s,yr=ring(rc-lg+.02,rc-lg+.12,y0,y0+1.1,i); dress(c,s,yr,3,(.10,.09,.09),t=3,p=(1.7,0),dist=dd)
            ft=thick(y0)+wider(i,y0+.5); a=math.radians(90-yw); ca,sa=math.cos(a),math.sin(a); W=2*(rc+hd/2)*math.tan(math.pi/n)-ft-.06; Wf=2*rc*math.tan(math.pi/n); at=lambda u,d,ca=ca,sa=sa:(x0+ca*(rc-lg+d)-sa*u,z0+sa*(rc-lg+d)+ca*u)
            if T['helix']: x_,z_=at(-Wf/2+.5,lg/2); st=T['helix']/n; dress((x_,y0-st*.5-.02,z_),(1.,st,lg),yw,2,STONE,dist=dd)
            if door or i in T['bare'] or T['helix'] and j==1 and i<=T['ways'][0]: lamp(*[at(0,lg+2)[0],y0+4.,at(0,lg+2)[1]],i=5,d=dd); lamp(*[at(0,lg-2)[0],y0+4.,at(0,lg-2)[1]],i=4,d=dd); continue
            hx=random.Random(f'{name}{j}.{i//2}'); room=min(Y[j+1]-max(T['tie'][1],2.4)-.95,rm_-1.05,y0+24)-y0
            up_=T['crown'].get(i) if j==nl-1 else None      # houses on the top street, open to the sky: they rise over the rim
            if up_: room=up_
            elif room<3.5 or hx.random()>T['fill']: tree(*[at(0,lg+3)[0],y0,at(0,lg+3)[1]]) if room>3 and y0>-60 else None; lamp(at(0,lg+1)[0],y0+4,at(0,lg+1)[1],i=2.,d=dd); continue
            hh=room if up_ or random.Random(f'h{name}{j}.{i//3}').random()<.45 else min(room,hx.choice((4.2,7.2,7.2,10.2,13.2))); rm2=(rc+rb-.15)/2; wd_=lambda r:2*r*math.tan(math.pi/n)-ft-.06; hc=rn.choice(HOME)      # the bay widens outwards, so the back half of a home is wider than the front: both touch the walls that carry them
            c,s,yw=ring(rc,rm2,y0,y0+hh,i,wd_((rc+rm2)/2)); add('shell',f'{name}.{j}.{i}.homes',c,s,yw,on=[sl],clear=[sl],mat=1,col=hc,em=T['lit'],g=name,dist=dd)
            c,s,yw=ring(rm2,rb-.15,y0,y0+hh,i,wd_((rm2+rb-.15)/2)); add('shell',f'{name}.{j}.{i}.homes2',c,s,yw,on=[sl],mat=1,col=hc,em=T['lit'],g=name,dist=dd)      # a house of its own on the room floor, behind the joint in the street. Its front 1.2 m reaches over the street slab and does not load it. At its sides it may lean on the inside walls and is cast to neither
            if hh<room-1: c,s,yq=ring(rc-.5,rb,y0+hh,y0+hh+.3,i,W+.3); dress(c,s,yq,3,TIN,dist=dd); shanty(at,W,y0+hh+.3,lg+.3,hd-.8,yw,dd,rn,room-hh-.6)
            x_,z_=at(0,lg-.12); dress((x_,y0+1.8,z_),(Wf*.86,3.6,.3),yw,8,WOOD,p=(Wf*.43,),dist=dd,seed=i*3+j); street_things(at,Wf*.8,y0,lg,min(Y[j+1]-y0,20),yw,dd,rn); facade_things(at,Wf*.8,y0+4.6,y0+hh-1,lg,yw,dd,rn)
        if i in T['signs']:
            for y in T['signs'][i]: t=wt(y); a=2*math.pi*(i+.5)/n; r=rb+t+1.6; dress((x0+math.cos(a)*r,y,z0+math.sin(a)*r),(3.,26,.5),180-math.degrees(a),4,T['hue'],dist=d_,seed=i*13+int(y)); [lamp(x0+math.cos(a)*(r+2)+q*math.sin(a)*2.4,y+u,z0+math.sin(a)*(r+2)-q*math.cos(a)*2.4,T['hue'],11,d_,26.) for u in (-9,0,9) for q in (-1,1)]
        for (jd,sd),(g0,g1) in T['gal'].items():
            u_=(i-sd+n//2)%n-n//2
            if u_==0 or not g0<=u_<=g1: continue
            y=Y[jd]; t=wt(y-3); r0=rb+t; w_=4.6; gt=(.9 if abs(u_)==1 else .7) if T['helix'] else .5; c,s,yw=ring(r0-.1,r0+w_,y-gt,y,i); id=add('slab',f'{name}.out{jd}.{sd}.{i}.gallery',c,s,yw,on=[f'{name}.{jd-1}.{i}'],mat=2,col=PAVE,g=name,dist=d_,clear=one(y-gt,y,(i,''))+beside(y-gt,y,i)); a=2*math.pi*(i+.5)/n; ca,sa=math.cos(a),math.sin(a); WALK.append((x0+ca*(r0+w_/2),y,z0+sa*(r0+w_/2),(r0+w_/2)*math.tan(math.pi/n),w_/2,yw,d_,id))
            sg_=stack_on(y-4.6,y-.65,i) if T['helix'] else None; sh_=.56*n/(2*math.pi*r0) if T['helix'] else 0.
            for e in ((0,1) if u_ in (g1,-1) or T['helix'] else (0,)):
                for q,(f1,h0,h1) in enumerate(((.42,-4.6,-3.1),(.72,-3.2,-1.8),(.97,-1.9,-.45))): c,s,yb=ring(r0-.25,r0+w_*f1,y+h0,y+(min(h1,-.65) if T['helix'] else h1),i+e+(sh_ if e==0 else -sh_),.95,True); add('beam',f'{name}.out{jd}.{sd}.{i}.b{q}{e or ""}',c,s,yb,on=[sg_[0] if sg_ else piece_at(y+(h0+h1)/2,jd-1,i)],col=CONC,g=name,dist=d_,clear=sg_[1]+beside(y+h0,y+h1,i) if T['helix'] else one(y+h0,y+h1,(i+e-1,''),(i+e,'')))
            Lw=2*(r0+1.6)*math.tan(math.pi/n); atx=lambda u,d,ca=ca,sa=sa,r0=r0,w_=w_:(x0+ca*(r0+w_-d)-sa*u,z0+sa*(r0+w_-d)+ca*u); rx=random.Random(f'{name}{jd}{sd}{i}'); nf=rx.choice((1,2,2,3,4)); hh=min(nf*3.+1.,rm_-y-2)
            c,s,yr=ring(r0+w_-.12,r0+w_-.02,y,y+1.1,i); dress(c,s,yr,3,(.10,.09,.09),t=3,p=(1.7,0),dist=d_)
            if f'{name}.{jd}.{sd}.{i}' in BARE: continue
            if hh>3 and rx.random()<.85: c,s,yw=ring(min(r0,face(y+hh-.85,jd,i))-.02,r0+.25,y+hh-1.1,y+hh-.6,i,.8); tie_=[add('beam',f'{name}.out{jd}.{sd}.{i}.huttie{e}',(c[0]-sa*e*Lw/4,c[1],c[2]+ca*e*Lw/4),s,yw,on=[piece_at(y+hh-.85,jd,i)],pin=[piece_at(y+hh-.85,jd,i)],strong='steel',col=(.12,.12,.13),mat=3,g=f'{name}.out{jd}.{sd}.{i}.huttie{e}',dist=d_,clear=one(y+hh-1.1,y+hh-.6,(i,''))+beside(y+hh-1.1,y+hh-.6,i)) for e in (-1,1)]; c,s,yw=ring(r0+.25,r0+1.9,y,y+hh,i,Lw-.2); add('shell',f'{name}.out{jd}.{sd}.{i}.hut',c,s,yw,on=[id],mat=1,col=rx.choice(SHED+HOME),em=.5,g=name,dist=d_,strong='timber',pin=tie_,clear=[f'{name}.{jd}.{i}*']+[f'{name}.out{jd}.{sd}.{(i+q)%n}.hut' for q in (-1,1)]+[f'{name}.{jd+e}.{(i+q)%n}{t_}' for e in ((-2,-1,0,1) if SG else (-1,0)) for q in (-1,1) for t_ in ('','.low*','.jamb*')]+[f'{name}.{jd-1}.{i}{t_}' for t_ in ('','.low*','.jamb*')]+[f'{name}.out{jd}.{sd}.{(i+q)%n}.gallery' for q in (-1,1)]); hut_front(ring,r0+1.9,y,hh,i,Lw-.2,d_); x_,z_=atx(0,w_-2.0); dress((x_,y+1.6,z_),(Lw*.86,3.2,.25),yw,8,WOOD,p=(Lw*.43,),dist=d_,seed=i*7+jd); street_things(atx,Lw*.8,y,w_-1.9,12,yw,d_,rx); grow(atx,Lw*.9,y+3.6,y+hh,w_-1.9,yw,d_,rx,1.1,1.5); shanty(atx,Lw*.9,y+hh,w_-1.9,1.9,yw,d_,rx,5.)      # a hut stands on its own gallery and is tied to its own wall at one height, by two short steel links under its roof, hinged at both ends: they hold it against push and pull, and let the wall behind it sink or shrink without tearing the hut: up to 13 m high and 2 m deep, it cannot stand free in the wind. Tied along its whole height it would carry the tower's own sway, and shear; with a gap to the next hut
        # outside: buttress ribs, and strips of windows cut through the drum
        if i%2==0: t=wt(-120); a=2*math.pi*i/n; r=rb+wt(rf)+.8; dress((x0+math.cos(a)*r,(rf+TL[0])/2,z0+math.sin(a)*r),(1.7,rf-TL[0],1.9),90-math.degrees(a),0,CONC,dist=d_)
        rx=random.Random(f'w{name}{i}'); y=TL[0]+8+rx.uniform(0,20); a=2*math.pi*(i+.5)/n; ca,sa=math.cos(a),math.sin(a)
        while y<rm_-9:                                      # windows broken through where someone wanted one, and rooms hung outside them
            nf=rx.choice((1,1,2,3,4,6)); h=nf*3.; y1=min(y+h,rm_-5); t=wt((y+y1)/2); busy=any((((i-sd+n//2)%n-n//2)>=g0-.5 and ((i-sd+n//2)%n-n//2)<=g1+.5) and Y[jd]-6<y1 and Y[jd]+15>y for (jd,sd),(g0,g1) in T['gal'].items())
            if not busy and y1-y>2.5 and rx.random()<(.85 if i in T['win'] else .45):
                ww=rx.choice((2.6,3.4,5.2)); u=rx.uniform(-1,1)*max(0,(rb+t)*math.tan(math.pi/n)-ww/2-.9); r0=rb+t; atx=lambda u,d,ca=ca,sa=sa,r0=r0:(x0+ca*(r0+4-d)-sa*u,z0+sa*(r0+4-d)+ca*u); x_,z_=atx(u,4.); dress((x_,(y+y1)/2,z_),(ww,y1-y,.5),90-math.degrees(a),1,OLD,em=.55,dist=d_,seed=i*31+int(y)); grow(lambda q,d,u=u,atx=atx:atx(u+q,d),ww+1.4,y,y1,3.75,90-math.degrees(a),d_,rx,1.5,2.4)
            y=y1+rx.choice((3,6,9,15,24))
        if i%3==1: t=wt(-100); r=rb+wt(-200)+.5; DR.append((2,(x0+ca*r-sa*2,TL[0]+2,z0+sa*r+ca*2),(x0+ca*r-sa*2,rx.uniform(-60,rm_-6),z0+sa*r+ca*2),rx.choice((.22,.35,.5)),3,rx.choice(((.30,.10,.07),(.2,.2,.2),(.28,.27,.25))),0,(),d_,None))
        t=wt(rm_); c,s,yw=ring(rb+t+.02,rb+t+.35,rm_-2.6,rm_-1.7,i); any(i_==i and level(T,j_,i_)<rm_-1.7 and level(T,j_,i_)+4.>rm_-2.6 for j_,i_ in T['doors']) or dress(c,s,yw,13,T['hue'],em=2.6,dist=d_); a=2*math.pi*(i+.5)/n
        if i%2: lamp(x0+math.cos(a)*(rb+t+4),rm_-3,z0+math.sin(a)*(rb+t+4),T['hue'],9,d_,24.)
        for y in range(int(TL[0])+8,int(rm_)-8,24):
            if random.Random(f'{name}{i}{y}').random()<(.55 if y<-60 else .25): c_=T['hue'] if random.Random(f'q{name}{i}{y}').random()<.5 else (1.,.55,.22); lamp(x0+math.cos(a)*(rb+t+3.2),y+(i*7)%20,z0+math.sin(a)*(rb+t+3.2),c_,9 if y<-60 else 5,d_,24.)
        # the rim: a walk round the top with a parapet
        c,s,yw=ring(rb-.4,rb+wt(rm_)+.7,rm_-.05,rm_+.45,i); dress(c,s,yw,0,CONC,dist=d_); WALK.append((c[0],rm_+.45,c[2],s[0]/2*.9,(wt(rm_))/2,yw,d_,f'{name}.rim.{i}'))
        c,s,yw=ring(rb+wt(rm_)+.4,rb+wt(rm_)+.6,rm_+.45,rm_+1.5,i); dress(c,s,yw,3,(.1,.1,.1),t=3,p=(1.7,0),dist=d_)
    for q_,y_ in enumerate(T['belts']):
        for i in range(n): j_=max(j for j in range(nl) if TL[j]<y_); ties(y_,i,f'belt{q_}.{i}',thick(y_),[piece_at(y_-1.,j_,i__,'.fin') for i__ in (i,(i+1)%n)])
    for k,i in enumerate(T['bare']):                    # lifts up a bare bay
        a=2*math.pi*(i+.5)/n; r=rc-lg-1.4; ty=min(rim(i),TL[-2]+8) ; by=T['TL'][T['first']]; 
        for q in (-1.6,1.6): x_,z_=x0+r*math.cos(a)-q*math.sin(a),z0+r*math.sin(a)+q*math.cos(a); dress((x_,(ty+by)/2,z_),(2.2,ty-by,2.2),math.degrees(-a),3,(.08,.08,.09),t=3,p=(2.2,1),dist=d_); dress((x_,by+(ty-by)*(.35 if q<0 else .7),z_),(1.9,3,1.9),math.degrees(-a),13,(1.,.8,.5),em=2.,dist=d_)
def truss(name,a,b_,y,w,dep,on,dist=None,train=False,rails=True,street=False,into=.6,big=(),deep=0.):
    """a steel lattice from a to b (x,z), its top at y"""
    # it lies on a seat at each end, held at the far one and free to slide at the tower. deep: how far the corbel goes into a landing wall. On the Drum 1.8 m: a wall there may stand askew to the bridge, and then 0.6 m holds one corner only (S -80, 109%)
    L=math.hypot(b_[0]-a[0],b_[1]-a[1]); tx,tz=(b_[0]-a[0])/L,(b_[1]-a[1])/L; yw=math.degrees(math.atan2(-tz,tx)); mx,mz=(a[0]+b_[0])/2,(a[1]+b_[1])/2; ss=[seat(f'{name}.seat{i}',*e,y-dep,w,o,dist=dist,into=deep if deep and o.startswith('land.') else into,**(dict(dep=big[0],out=big[1]) if big else {})) for i,(e,o) in enumerate((((a,b_),on[0]),((b_,a),on[1])))]; free_=ss[0][0] if on[0].split('.')[0] in TOWER else []; id=add('truss',name,(mx,y-dep/2,mz),(L,dep,w),yw,on=[q[0][0] if q[0] else o for q,o in zip(ss,on)],mat=22,g=name,dist=dist,walk=True,clear=[c for q in ss for c in q[1]],pin=[n for q in ss for n in q[0] if n not in free_]); P[-1]['truss']=True; k=max(4,round(L/dep)); st=(.16,.10,.08); dd=P[-1]['dist']
    for q in (-1,1):
        off=lambda u,h:(mx+tx*u-tz*q*(w/2-.3),y+h,mz+tz*u+tx*q*(w/2-.3))
        for h in (-.5,-dep+.4): DR.append((2,off(-L/2,h),off(L/2,h),.36,0,st,0,(),dd,None))
        for i in range(k): u0,u1=-L/2+L*i/k,-L/2+L*(i+1)/k; DR.append((2,off(u0,-dep+.4 if i%2 else -.5),off(u1,-.5 if i%2 else -dep+.4),.24,0,st,0,(),dd,None)); DR.append((2,off(u0,-dep+.4),off(u0,-.5),.20,0,st,0,(),dd,None))
    dress((mx,y-.25,mz),(L,.5,w),yw,2,(.13,.13,.13) if train else PAVE,dist=dd)
    for q in (-1,1): dress((mx-tz*q*w/2,y+.55,mz+tx*q*w/2),(L,1.1,.1),yw,3,(.12,.1,.1),t=3,p=(1.9,0),dist=dd)
    if train:
        for q in (-1,1): dress((mx-tz*q*w*.24,y+.45,mz+tx*q*w*.24),(L,.7,.9),yw,0,(.3,.3,.3),dist=dd)
    else:
        n=max(1,int(L/9)); rn=random.Random(name)
        for i in range(n): u=-L/2+(i+.5)*L/n; lamp(mx+tx*u-tz*(w/2-.4),y+3.2,mz+tz*u+tx*(w/2-.4),i=2.4,d=dd); person(mx+tx*(u+2)-tz*rn.uniform(-1.5,1.5),y,mz+tz*(u+2)+tx*rn.uniform(-1.5,1.5),rn)
    return id
def landing(name,k,s,y,w=7.,t=2.6,out=0.,dist=None,top=None,face=None):
    """where a bridge meets the wall: a solid concrete fin, bolted to the rock from the ledge below it up to the street, with a square of street on top. Returns the point the bridge lands on"""
    b=B[k]; d0=(face if face is not None else front(k,s,y))-out; lo=ledge_foot(k,s,y); d1=inv(k,s,y)+1.; yw=b.yaw(s); L=d1-d0; n=max(1,math.ceil((y-.9-lo)/24)); o='rock'; mid=b.at(s,(d0+d1)/2)
    g0=min(float(ground(*b.at(s,q))) for q in np.linspace(d0+.5,d1,5)); lo=min(lo,g0)
    for q in range(n): h0,h1=lo-.5+(y-.4-lo)*q/n,lo-.5+(y-.4-lo)*(q+1)/n; o=add('wall',f'land.{name}.{q}',(mid[0],(h0+h1)/2,mid[1]),(L,h1-h0,t),yw+90,on=[o],col=CONC,g=f'land.{name}',dist=dist); P[-1]['bars']=0      # cast into its notch in the rock, not bolted: summed by hand in SKELETON.md, "The landings in the rock"
    add('slab',f'land.{name}.top',(mid[0],y-.45,mid[1]),(w,.9,L),yw,on=[o],mat=2,col=PAVE,g=f'land.{name}',dist=dist,walk=True); P[-1]['cliff']=(k,s)
    a=b.at(s,(d0-4+d1)/2); keepo(f'landing {name}',a[0],a[1],w/2,(d1-d0+4)/2,yw,lo,y+4.5); LAND[name]=dict(k=k,s=s,y=y,w=w,d=(d0,d1),x=b.at(s,d0)); return b.at(s,d0)
LAND={}
def span_keep(name,a,c,w,y,dep): keepo(name,(a[0]+c[0])/2,(a[1]+c[1])/2,math.dist(a,c)/2,w/2+.5,math.degrees(math.atan2(-(c[1]-a[1]),c[0]-a[0])),y-dep,y+5)
def hop(T,k,y,a,cov=False,w=5.,name=None,face=None,flat=False):
    """a bridge from a hollow tower straight out to wall k at height y, leaving the tower at angle a (degrees, 0 = east, 90 = south)"""
    n=T['n']; s_=int((a%360)/360*n); j=min(range(1,len(T['TL'])),key=lambda q:abs(level(T,q,s_)-y)); y=level(T,j,s_); a=2*math.pi*(s_+.5)/n; u=(math.cos(a),math.sin(a)); b=B[k]; r=T['Ro']+1.9*max(0,20-y)/260-.15+(.7 if T['helix'] else 0.)
    best=min(np.arange(0,b.len,.5),key=lambda s:(lambda p:abs((p[0]-T['x'])*u[1]-(p[1]-T['z'])*u[0])+(1e6 if (p[0]-T['x'])*u[0]+(p[1]-T['z'])*u[1]<0 else 0)+.02*math.hypot(p[0]-T['x'],p[1]-T['z']))(b.at(s,face if face is not None else front(k,s,y))))
    name=name or f"{T['name']} {k}{int(round(y))}"; e=landing(name,k,best,y,w=max(7.,w),face=face); A=(T['x']+r*u[0],T['z']+r*u[1]); T['doors'][(j,s_)]=((2.2 if T['helix'] else w/2+.1),3.4,2.); rg=random.Random(name); T['gal'][(j,s_)]=(-rg.choice((1,2,3)),rg.choice((1,2,3))); L=math.hypot(e[0]-A[0],e[1]-A[1]); on=(f"{T['name']}.{j-1}.{s_}",f'land.{name}.top'); SPANS.append((name,round(y,1),round(L,1)))
    span_keep(f'bridge {name}',A,e,w,y,9.)
    if flat and cov:      # a flat span can carry the same timber hall
        r_=truss(name,A,e,y,w,2.8,on,deep=1.8 if T['name']=='drum' else 0.); t=math.degrees(math.atan2(-(e[1]-A[1]),e[0]-A[0])); mx,mz=(A[0]+e[0])/2,(A[1]+e[1])/2; dd=P[IX[name]]['dist']
        gap=roofed(name,mx,mz,y,L-5.,w-.8,t,dd,[f'land.{name}.*']); tin(gap,mx,y+3.9,mz,L-3.8,.5,w+1.6,t,dd); tin(gap,mx,y+4.5,mz,L-4.2,.7,w*.4,t,dd); P[IX[name]]['street']=name; return r_
    r_=arcbridge(name,A,e,y,w,on=on,covered=cov) if L<37 and not flat else truss(name,A,e,y,w,(1.4 if L<14 else 2.8) if flat else 4.2,on,**(dict(big=(1.8,.8)) if L<14 else {}))      # flat: a steel span that slides at the tower, where the tower sinks too far for an arch
    P[IX[name]]['street']=name
    if T['name']=='gauge' and 'gauge' in RINGS and P[IX[name]]['kind']=='truss': P[IX[name]]['rho']=round(1.1+24.5*.2/P[IX[name]]['size'][1],2)      # its paving is 20 cm of concrete, inside the 0.5 m that is drawn. In bare steel the storm rocked it on its bearings (218%)
    return r_
SPANS=[]
def escalator(k,x,z,y0,y1,name,w=3.4):
    """a covered moving stair straight up the hillside, bank k, from height y0 to y1"""
    b=B[k]; s=float(b.near(x,z)); y=y0; n=0
    while y<y1:
        d=inv(k,s,y+1e-3); 
        if d>900: break
        X_,Z_=b.at(s,d); g=float(ground(X_,Z_)); yw=b.yaw(s); L=math.hypot(*(np.array(b.at(s,inv(k,s,y+1.) if inv(k,s,y+1.)<900 else d+1.2))-np.array((X_,Z_)))); h=max(1.,y+1.-g+.6)
        add('stair',f'{name}.{n}',(X_,y+1.-h/2,Z_),(w,h,L+.1),yw,on='rock',mat=2,col=STONE,g=name,walk=False); dd=P[-1]['dist']; dress((X_,y+3.9,Z_),(w+.8,.14,L+.25),yw,3,(.42,.10,.07),dist=dd)
        if n%4==0: 
            for q in (-1,1): a=math.radians(yw); dress((X_+q*(w/2+.1)*math.cos(a),y+2.4,Z_-q*(w/2+.1)*math.sin(a)),(.14,3.,.14),yw,3,(.2,.07,.05),dist=dd)
            lamp(X_,y+3.4,Z_,(1.,.7,.4),2.4,dd)
        if n%6==0: WALK.append((X_,y+1.,Z_,w/2,L*3,yw,dd,name))
        y+=1.; n+=1
