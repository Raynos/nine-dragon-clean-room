"""The under city: everything that stands on ground below -12 m. Thirteen districts, each built in its own way.
Coffin Row hangs on pegs, Hum Street is machine halls, Sparrow Town is thin towers, the Foundry is sheds and flues, Temple Street is a court under giant
arches, Red Door is brick and stairs, Riverside is quays and a road on legs, the Black Streets lie under a lid of arches, the First Station is a nave.
Order: 1 main streets, 2 story places, 3 what makes each district itself. tm = the tester's material, peg = metres of a beam that sit in the rock."""
import os, re
from kit import *
import skeleton as K, life, places, kit as KIT_
from life import bay as live, carve
_grow=grow
def grow(at,w,y0,y1,f,yw,dd,rn,dens=1.,reach=2.1):
    n=len(DR); _grow(at,w,y0,y1,f,yw,dd,rn,dens,reach); o=[]
    for q in DR[n:]:
        if q[0]==4 and q[4]==6: o+=[(4,(q[1][0]+rn.uniform(-.5,.5),q[1][1]+rn.uniform(-.7,.3),q[1][2]+rn.uniform(-.25,.25)),(rn.uniform(.08,.2),.06,rn.uniform(.08,.16)),0,12,rn.choice(life.GREEN),0,(),q[8],None) for _ in range(9)]      # a bush is leaves, not a ball
        else: o.append(q)
    DR[n:]=o
def facade_things(at,w,y0,y1,f,yw,dd,rn): return grow(at,w,y0,y1,f,yw,dd,rn,.8)
FLOORS=[(2,(.20,.20,.205)),(2,(.17,.165,.16)),(0,(.13,.127,.122)),(2,(.24,.20,.17)),(0,(.15,.138,.122)),(3,(.13,.13,.135))]
begin('under')
keep('the great arch, west leg, through the under city',-124,-98,-70,0,-73,-49); keep('the great arch, east leg, through the under city',88,110,-58,0,-73,-49)
HOME0=list(HOME)
def tones(*c): HOME[:]=list(c) if c else HOME0
def mx(seed,w):
    """which front a house gets: L plain, F arcade, H set back, B stair"""
    def f(i,j): r=random.Random(f'{seed}.{i//3}.{j}').random(); return 'L' if r<w[0] else 'F' if r<w[0]+w[1] else 'H' if r<w[0]+w[1]+w[2] else 'B'
    return f
# ---- streets stacked up a cliff, the under city's own frame. Every bay is two old houses 4 m wide with a party wall between them, so no floor carries homes over more than half a bay.
# Every wall and pier has a footing cut 1.7 m into the rock, and only where there is rock: where there is none, it stands on the wall of the street below.
PROP=int(os.environ.get('PROP','1')); SLIT=1.2                                                                                                                  # the slit between a wall of streets and its cliff: drains, pipes, washing, and a way round for the thin and the brave
PALEW=(.86,.94,1.); WARMW=(1.,.74,.44); GREENW=(.66,1.,.82)
FEET={'d.kit0':2.6,'d.kit1':2.6,'d.temn0':3.2}                                                                           # strips so wide that the rock under them is asked for no more than 0.5 MPa with the whole load, floor and crowd in a full storm (cliff check, 22 December)
def footing(id,b,s,d0,d1,y,wd,g,step=2.6,own=None):
    """a strip footing across the ledge, in lengths, each only where its whole underside is on rock. own: the place and the turn of the wall it carries. Without it the strip follows the cliff, and where a street bends it lay up to 27 degrees askew, beside its wall and not under it (found from outside, 22 December)"""
    pt=own[0] if own else lambda u,d:b.at(s+u,d)
    n=max(1,round((d1-d0)/step)); h=1.7
    for q in range(n):
        a,e=d0+(d1-d0)*q/n,d0+(d1-d0)*(q+1)/n
        if all(float(ground(*pt(u*wd/2,d)))>=y-1.9 for u in (-1,1) for d in (a+.1,(a+e)/2,e-.1)): x,z=pt(0,(a+e)/2); add('foundation',f'{id}{q}',(x,y-.8-h/2,z),(e-a-.02,h,wd),own[1]+90 if own else b.yaw(s)+90,on='rock',col=OLD,g=g)
def tubes(at,yw,w,y,d,dd,rn,h=3.7,i=4.6,r=15.):
    """the street's own light: tubes on the ceiling, white, warm or green, one every four metres"""
    for u in (-w/4,w/4):
        c=rn.choice((PALEW,PALEW,WARMW,WARMW,GREENW)); k=rn.random(); q=rn.random(); v=d+rn.uniform(-.7,.7); x,z=at(u+rn.uniform(-.6,.6),v); turn=90+rn.uniform(-8,8) if q<.62 else rn.uniform(-30,30) if q<.8 else rn.uniform(50,75)      # most hang across the street, so that few point at you
        em=0 if k<.14 else .7 if k<.26 else 2.4; L_=rn.choice((.9,1.2,1.2)); dress((x,y+h+.05,z),(L_+.1,.05,.14),yw+turn,3,(.30,.30,.29),dist=dd); pipe_=(math.cos(math.radians(yw+turn))*L_/2,-math.sin(math.radians(yw+turn))*L_/2)
        DR.append((2,(x-pipe_[0],y+h-.03,z-pipe_[1]),(x+pipe_[0],y+h-.03,z+pipe_[1]),.03,13 if em else 12,c if em else (.30,.30,.28),em,(),dd,None))      # one in seven is dead, one in eight is failing
        if em: lamp(x,y+h-.35,z,c,i*(1.1 if em>1 else .35),dd,r)
def sock(at,u,d,y,half,dep,most=3.):
    """how deep a foot must be let in before the rock behind it is whole: the hill is at least y high under all of a block 2*half wide and dep deep. The rock face is rough, so a foot set at its first touch may have air under a corner"""
    e=d
    while e<d+most and min(float(ground(*at(u+a*half,e+dep*b))) for a in (-.92,0,.92) for b in (.04,.5,.96))<y: e+=.1
    return e
def hits(at,u0,u1,d0,d1,y0,y1,of=None,m=.2):
    """would a box in the frame `at` stand in, or within m of, anything built so far? Boxes only; rock, arches and trusses don't count"""
    if min(abs(u1-u0),abs(d1-d0))<1e-3: print('A BOX WITHOUT WIDTH:',u0,u1,d0,d1,y0,flush=True)
    U,D=(np.linspace(a,b,1+max(1,min(60,math.ceil(abs(b-a)/.8)))) for a,b in ((u0,u1),(d0,d1))); X=np.array([at(u,d) for u in U for d in D]); a0,a1=X.min(0)-m,X.max(0)+m
    for q in P:
        if q['kind'] in ('ground','arch','truss','ring') or q['id'].startswith('rock') or of and not of(q): continue
        c,(L,H,W)=q['c'],q['size']
        if c[1]-H/2-m>y1 or c[1]+H/2+m<y0: continue
        e=math.hypot(L,W)/2
        if c[0]+e<a0[0] or c[0]-e>a1[0] or c[2]+e<a0[1] or c[2]-e>a1[1]: continue
        if q.get('ends3') or q['kind']=='raker': L=min(L,W)
        r=math.radians(q.get('yaw',0)); dx,dz=X[:,0]-c[0],X[:,1]-c[2]
        if ((np.abs(dx*math.cos(r)-dz*math.sin(r))<L/2+m)&(np.abs(dx*math.sin(r)+dz*math.cos(r))<W/2+m)).any(): return q['id']
    return None
def stack(name,b,s0,s1,lv,dout,face,bay=7.,ledge=5.,style=None,dist=None,lit=.32,shopw=1.,pw=1.5,first_on='rock',open=False,grp=None,mid=True,tm_=.55,lip=None):
    """b: a Bank. lv: street heights. dout: where the outer piers stand. face(s,y): where the rock behind is. style(i,j) picks the bay's front.
    It stands free of the cliff behind it, a slit off, so it can settle. lip: how far behind the foot its own rock begins; in front of that the roof of the street below is its ground"""
    n=max(1,round((s1-s0)/bay)); g=grp or name; df=dout if callable(dout) else (lambda q:dout); STK[name]=dict(lv=lv,n=n,pt={},b=b); bk=range(len(lv)-1) if name in ('d.tem0','d.kit0') else [j_ for j_ in range(len(lv)-1) if lv[j_+1]-lv[j_]>9] if name in ('d.red0','d.red1','d.redm0') else []; rn=random.Random(name); tone=[rn.choice(HOME) for _ in range(40)]; rock=first_on=='rock'
    def props(N,ends,y,j,foreign=lambda q:not q['id'].startswith('d.')):                                                                                               # steel props across the slit from the end of each cross wall, right under the floor, so that the push runs along the wall. Pinned at both ends: they stop the wall leaning, and let it settle beside the rock
        if int(N.rsplit('.',1)[1])%PROP: return
        for e_,u_,s_ in ends:
            f1,tp=F1[i,j]; y_=y-.8-.8; to=f'{name}.{i}.{j}.wall{e_ or ""}'; d1=face(s_,y_)-df(s_)+.35; pw_=min(1.6,tp*.85)
            if hits(at,u_-.5,u_+.5,f1,d1,y_-.6,y_+.6,foreign): continue                                                 # a leg of the railway or a stair stands there: the props above and below do it
            if d1-f1<6.5: d1=sock(at,u_,d1,y_+.1,1.2,4.); x,z=at(u_,(f1-.02+d1)/2); add('beam',f'{N}.prop{e_ or ""}',(x,y_,z),(d1-f1+.02,1.2,pw_),yw-90,on=[to,'rock'],mat=3,col=(.20,.12,.09),g=g,dist=dist,pend=to,tm='steel')
    F1={}
    B1={}; FM1={}
    for i in range(n):
        a=s0+(s1-s0)*i/n; c=s0+(s1-s0)*(i+1)/n; m=(a+c)/2; A=b.at(a,df(a)); C=b.at(c,df(c)); w=math.hypot(C[0]-A[0],C[1]-A[1]); tx,tz=(C[0]-A[0])/w,(C[1]-A[1])/w; yw=math.degrees(math.atan2(-tz,tx)); nx,nz=-tz,tx; mx_,mz_=(A[0]+C[0])/2,(A[1]+C[1])/2
        at=lambda u,d,mx_=mx_,mz_=mz_,tx=tx,tz=tz,nx=nx,nz=nz:(mx_+tx*u+nx*d,mz_+tz*u+nz*d); hc=[tone[(i//3)%40],tone[(i*2+7)%40]]; ends=((0,-w/2,a),(1,w/2,c)) if i==n-1 else ((0,-w/2,a),)
        for j in range(len(lv)-1):
            y0,y1=lv[j],lv[j+1]; H=y1-y0; D=min(face(q_,y0)-df(q_) for q_ in (a,m,c))-SLIT; st=style(i,j) if style else 'L'; st=dict(F='L',B='H').get(st,st) if open else st; k=len(lv)-1-j; pt=pw+.13*k; tp=.85+.10*k; tm=tm_+.07*k; N=f'{name}.{i}.{j}'; M=f'{name}.{i}.{j-1}'
            d0_=ledge if lip is None or j else max(ledge,max(lip(q_)-df(q_) for q_ in (a,m,c))+.15); x,z=at(0,(d0_+D)/2); fl=add('slab',N+'.floor',**(dict(links=True) if j and len(lv)-1-j>=3 else {}),c=(x,y0-(.4 if j else .65),z),size=(w+.05,.8 if j else 1.3,D-d0_),yaw=yw,on=[M+'.wall',M+'.mid'] if j and mid else [M+'.wall'] if j else [first_on],mat=2,col=PAVE,g=g,dist=dist) if j or rock else first_on; dd=P[-1]['dist'] if j or rock else dist if dist is not None else where(*at(0,2)[:1],y0+1,at(0,2)[1])
            FM=random.Random(f'{name}{(i+j)//2}.{j}').choice(FLOORS); x,z=at(0,ledge/2); ts=.8+max(0,w-9)*.3 if j else 1.3; sl=add('slab',N+'.street',(x,y0-ts/2,z),(w+.05,ts,ledge),yw,on=([M+'.pier'] if not open else [N+'.bracket2'])+[fl] if j else [first_on],mat=FM[0],col=FM[1],g=g,dist=dd,hinge=None if open else True,clear=[f'{name}.{i+a_}.{j-1}.arch' for a_ in (-1,1)] if j else [],**(dict(links=True) if j and not open and len(lv)-1-j>=3 else {})) if j or (rock and lip is None) else fl; WALK.append((x,y0,z,w/2,ledge/2,yw,dd,sl))
            f0=max(ledge+.02,d0_); f1=max(f0+3,min(D-.1,B1.get(i,99.)+.15)); bk0=bk0 if j and name in ('d.tem0','d.kit0') else f1; B1[i]=f1; F1[i,j]=(f1,tp); f=dict(L=max(ledge,d0_),F=0,H=ledge+3.5,B=ledge+3.2)[st]; hb=min(7.,H*.4) if st=='F' else 0; seed=rn.randrange(9999); hw=H-.8
            if j==0 and rock:
                if mid: footing(N+'.fm',b,m,max(ledge,f),D-.1,y0-.5,max(tm+.9,FEET.get(name,0)),g,own=(at,yw))
                for e_,u_,s_ in ends:
                    footing(N+f'.fw{e_ or ""}.',b,s_,f0,f1,y0-.5,max(tp+1.,FEET.get(name,0)),g,own=(lambda u,d,u_=u_:at(u_+u,d),yw))
                    if not open: footing(N+f'.fp{e_ or ""}.',b,s_,-.35,pt*.9+.35,y0,pt+.9,g,own=(lambda u,d,u_=u_:at(u_+u,d),yw))
            for e_,u_,s_ in ends:
                x,z=at(u_,(f0+f1)/2); add('wall',N+f'.wall{e_ or ""}',(x,y0+hw/2,z),(f1-f0,hw,tp),yw+90,on=[M+f'.wall{e_ or ""}' if j else first_on,fl],col=OLD,g=g,dist=dd)
                if not open: x,z=at(u_,pt*.45); add('column',N+f'.pier{2 if e_ else ""}',(x,y0+hw/2,z),(pt,hw,pt*.9),yw,on=[sl],col=OLD if (i//4)%3 else CONC,g=g,dist=dd)
            if j: props(N,ends,y0,j-1)
            pr=N+'.pier' if not open else fl; STK[name]['pt'][(i,j)]=(at(-w/2,0),(nx,nz),yw,y0,y1); fm=max(f if st=='B' else max(ledge,d0_)-.12,FM1.get(i,0.)-.15); fm=min(fm,f1-2.6); FM1[i]=fm      # a middle wall never reaches out past the one it stands on: the floor between them would have to carry its end
            if mid:                                                                                                       # the party wall in the middle of the bay
                x,z=at(0,(fm+f1)/2); add('wall',N+'.mid',(x,y0+hw/2,z),(f1-fm,hw,tm),yw+90,on=[M+'.mid' if j else first_on,fl],col=OLD,g=g,dist=dd)
                if st=='F' and hw-hb>1.5: x,z=at(0,(1.15+fm)/2); add('wall',N+'.midf',(x,y0+hb+(hw-hb)/2,z),(fm-1.15,hw-hb,tm),yw+90,on=[N+'.mid'],col=OLD,g=g,dist=dd)
            ah=min(w*.5,H*.42); arch=lambda y_,h_,ri:add('beam',N+'.arch',(at(0,.55)[0],y_,at(0,.55)[1]),(w,h_,1.1),yw,on=[pr],col=CONC,arch=(w/2-pt/2,0,max(.3,ri-.5)),g=g,dist=dd)
            def rooms(tag,d0,d1,y_,h_,on_,p=()):
                for e,nm in (((-1,'a'),(1,'b')) if mid else ((0,''),)): ww=(w-tp-tm)/2-.05 if mid else w-tp-.03; x,z=at(e*(tm/2+.025+ww/2),(d0+d1)/2); nh=2 if h_>9 else 1; o_=on_; [o_:=[add('shell',N+f'.{tag}{nm}'+('' if q==0 else '2'),(x,y_+h_*(q+.5)/nh,z),(ww,h_/nh,d1-d0),yw,on=o_,mat=1,col=hc[e>0],em=lit,p=p,g=g,dist=dd,seed=seed+(e>0)*37,lean=[f'{name}.{i+a_}.{j}.{b_}' for a_ in (0,1) for b_ in ('wall','wall1','mid','midf')])] for q in range(nh)]      # over 9 m high they are two houses with a floor of their own between: as one box the push of the walls beside them sheared three of them through      # a home stands on its floor. It leans on the walls beside it and does not hang on them
            if j in bk:                                                                                                    # d.tem0, 15 m of street and 70 m high, has no neighbour to lean on: a back wall of 50 cm between its cross walls takes the push along the street. The homes end in front of it. The same in d.kit0, where the arches over the street took that push and sheared at 146%. In the wall beside the Red Door every storey over 9 m high has one: there the homes took that push, up to 92% of what they hold
                for nm_,u0_,u1_ in (('backa',-w/2+tp/2,-tm/2),('backb',tm/2,w/2-tp/2)): x,z=at((u0_+u1_)/2,bk0-.25); add('wall',f'{N}.{nm_}',(x,y0+hw/2,z),(u1_-u0_-.01,hw,.5),yw,on=[f'{M}.{nm_}' if j-1 in bk else fl,fl],col=OLD,g=g,dist=dd)
                D=bk0-.3
            if st=='F': rooms('homes',1.1,D-.25,y0+hb,hw-.25-hb,[N+'.wall']); rooms('shops',ledge,D-.25,y0,hb,[fl]); arch(y0+hb-ah/2+.4,ah+.8,ah-.1)
            elif st=='B':
                nf=max(4,round(H/3.7)); hu=w/2-pt/2-.9
                for k_ in range(nf):
                    e=1 if k_%2 else -1; d_=ledge+.9+1.5*(k_%2)
                    for q_ in range(6): u=e*(-hu+(q_+.5)*2*hu/6); yy=y0+H*(k_+(q_+1)/6)/nf; x,z=at(u,d_); dress((x,yy-.35,z),(2*hu/6+.03,.7,1.35),yw,2,STONE,dist=dd)
                    x,z=at(e*(hu+.45),ledge+1.6); dress((x,y0+H*(k_+1)/nf-.1,z),(1.1,.2,3.),yw,2,STONE,dist=dd); lamp(x,y0+H*(k_+1)/nf+2.4,z,WARMW,3.,dd)
                x,z=at(0,ledge+.15); dress((x,y0+H/2,z),(w-pt,H-3,.08),yw,3,(.13,.12,.11),t=3,p=(1.7,3.7),dist=dd); arch(y1-.8-ah/2,ah,ah-.8)
            else:
                rooms('homes',f,D-.25,y0,hw-.25,[fl])
                if not open and (i+j)%5!=4: arch(y1-.8-ah/2-max(0,w-9),ah+max(0,w-9)*2,ah-.8)
            if open and j:                                                                                                # the street hangs on three-step corbels, one from every wall
                for e_,u_,wn in [(('','e')[e_],u_,f'wall{e_ or ""}') for e_,u_,_ in ends]+([('m',0,'mid')] if mid else []):
                    q_=P[IX[f'{M}.{wn}']] if f'{M}.{wn}' in IX else None
                    n_=max(3,round((q_['size'][1] if q_ else 5.4)/1.8)); c_=(q_['size'][1] if q_ else 5.4)/n_
                    if q_: q_['cut']=(6.,c_+.01,6.)                                               # the wall's level joints and those of its corbel lie at the same heights
                    for q_,(f1_,h0,h1) in enumerate(((.40,-.8-3*c_,-.8-2*c_),(.70,-.8-2*c_,-.8-c_),(.97,-.8-c_,-.8))): L_=ledge*f1_; x,z=at(u_,ledge-L_/2); add('beam',N+f'.bracket{q_}{e_}',(x,y0+(h0+h1)/2,z),(.8 if e_=='m' else 1.2,h1-h0,L_),yw,on=[f'{M}.{wn}'],col=CONC,g=g,dist=dd)
            x,z=at(0,.12); dress((x,y0+.55,z),(w-(0 if open else pt),1.1,.08),yw,3,(.10,.10,.11),t=3,p=(1.7,0),dist=dd); tubes(at,yw,w,y0,ledge*.45,dd,rn,min(3.7,H-1.4))
            sf=max(ledge,d0_) if st in 'LF' else f; tg='shops' if st=='F' else 'homes'; ww=(w-tp-tm)/2-.05; op_=[(e*(tm/2+.025+ww/2)-ww/2,e*(tm/2+.025+ww/2)+ww/2) for e,nm in ((-1,'a'),(1,'b')) if st!='B' and mid and rn.random()<shopw+.001 and carve(N+f'.{tg}{nm}')]
            live(at,w-.3,y0,sf,hb if st=='F' else H,yw,dd,rn,op_)
            facade_things(at,w,y0+(hb if st=='F' else 4.4),y1-.8,0 if st=='F' else f,yw,dd,rn)
        y=lv[-1]; D=min(face(q_,y)-df(q_) for q_ in (a,m,c))-SLIT; props(f'{name}.{i}.{len(lv)-1}',ends,y,len(lv)-2); x,z=at(0,D/2); add('slab',f'{name}.{i}.top',(x,y-.4,z),(w+.05,.8,D),yw,on=[f'{name}.{i}.{len(lv)-2}.wall'],mat=2,col=PAVE,g=g,dist=dist,walk=True); x,z=at(0,.12); dress((x,y+.55,z),(w,1.1,.1),yw,3,(.12,.12,.12),t=3,p=(1.7,0))
    return g
BAY=8.4; GRID={}; SLOTS=[]; SLOTS2=[]                                                                                  # every wall is cut once into lengths of whole bays, and all three cliffs use the same cuts, so that wall stands on wall
def cut_wall(k,s0,s1,fixed,seed):
    rn=random.Random(seed); out=[]; s=s0
    for f0,n in sorted(fixed)+[(s1,0)]:
        while f0-s>3*BAY: m=min(rn.choice((4,5,5,6,7)),int((f0-s-3)/BAY)); out.append((s,m)); s+=m*BAY+rn.uniform(2.6,3.6)
        if n: out.append((f0,n)); s=f0+n*BAY+3.
    GRID[k]=GRID.get(k,[])+out
HEARTH,COURT,SWITCH=1209.4,1246.5,1069.8
cut_wall('W',at_z('W',-197),at_z('W',247),[(HEARTH,3),(COURT,6)],'w'); cut_wall('E',at_z('E',247),at_z('E',-197),[(SWITCH,4)],'e'); cut_wall('S',at_z('S',247,59),at_z('S',152,59),[],'s1') if at_z('S',247,59)<at_z('S',152,59) else cut_wall('S',at_z('S',152,59),at_z('S',247,59),[],'s1'); cut_wall('S',*sorted((at_z('S',247,-59),at_z('S',152,-59))),[],'s2')
def kept(k,s,h,d0,d1,y0,y1):
    """does any part of this bay stand in space that must stay clear?"""
    for u in (-h-.5,-h/2,0,h/2,h+.5):
        for d in np.arange(d0,d1+.1,2.5):
            x,z=B[k].at(s+u,d)
            for nm,x0,x1,b0,b1,z0,z1 in KEEP:
                if y0<b1-.6 and y1>b0+.6 and x0<x<x1 and z0<z<z1: return True
            for nm,cx,cz,hw,hd,yw,b0,b1 in KEEPO:
                if y0<b1-.6 and y1>b0+.6:
                    q=math.radians(yw); dx,dz=x-cx,z-cz
                    if abs(dx*math.cos(q)-dz*math.sin(q))<hw and abs(dx*math.sin(q)+dz*math.cos(q))<hd: return True
    return False
def bay_ok(k,j,s):
    """may a house stand here on cliff j: nothing kept, inside the cube, clear of the towers, and with something under its front"""
    T=TOPS[k]; lo=T[j-1] if j else FLOOR; hi=T[j]; h=BAY/2; f=front(k,s,lo+1); p,q=B[k].at(s,f-1.),B[k].at(s,f+12)
    if any(max(abs(p[0]),abs(p[1]),abs(q[0]),abs(q[1]))>v for v in (246.5,)) or any(math.hypot(q[0]-c[0],q[1]-c[1])<c[2]+4 for c in TOWER.values()): return False
    if any(k_==k and abs(s_-s)<h+w_ and y0<hi and y1>lo for k_,s_,w_,y0,y1 in STRIP): return False
    if kept(k,s,h,f-1.,f+12.,lo+.5,hi-.8): return False
    return True
def run(tag,k,j,z0,z1,lv,w=(.5,.24,.16,.10),opens=.4,lit=.36,near=None,style=None,**kw):
    """streets along cliff j of wall k between two z. Each bay stands on one thing only: all on the ledge, its walls on the ledge with the street hung out in front, or all on the wall of streets below.
    Never half on rock and half on a wall that settles: that tore every joint between the two"""
    a,b=sorted((at_z(k,z0,near),at_z(k,z1,near))); rn=random.Random(tag); T=TOPS[k]; lo=T[j-1] if j else FLOOR; q=0; f=lambda s:front(k,s,lo+1); face=lambda s,y:inv(k,s,max(y,lo+.5)); lip=(lambda s:edge(k,s,j-1)) if j else None
    def base(m):
        S=(m-BAY/2,m,m+BAY/2)
        if not j and any(float(ground(*B[k].at(s,f(s)+d)))<lo-1.5 for s in S for d in (-.4,2.,5.)): return 'cliff'       # the gorge's edge runs in front here, no floor to stand on: these streets hang on the rock
        if not j or all(f(s)>lip(s)+.6 for s in S): return 'own'
        if min(face(s,lo+1)-lip(s) for s in S)>7.4 and max(lip(s)-f(s) for s in S)<6.8: return 'ledge'
        return 'cliff'
    for s0,n in GRID[k]:
        if not a<=s0+n*BAY/2<=b: continue
        op0=rn.random()<opens; ok=[bay_ok(k,j,s0+(e+.5)*BAY) and base(s0+(e+.5)*BAY) for e in range(n)]; i=0
        while i<n:
            e=i
            while e<n and ok[e] and ok[e]==ok[i]: e+=1
            e=max(e,i+1)
            if ok[i]=='cliff': galleries(f'{tag}{q}',k,s0+i*BAY,s0+e*BAY,lv,lit,LOOKS[tag[:3]]); q+=1; i=e; continue
            if not ok[i]: i+=1; continue
            if e-i<2: SLOTS.append((k,j,s0+(i+.5)*BAY,lv)); i+=1; continue                                                 # a gap one bay wide has nothing beside it to push against: plank homes instead
            S0,S1=s0+i*BAY,s0+e*BAY; Lf=sum(math.dist(B[k].at(s,f(s)),B[k].at(s_,f(s_))) for s,s_ in zip(np.linspace(S0,S1,4*(e-i)+1),np.linspace(S0,S1,4*(e-i)+1)[1:])); nb=max(1,math.ceil(Lf/8.7)) if ok[i]=='own' else e-i      # on a wide ledge the bays follow the front, which is longer or shorter than the wall behind it
            ff=(lambda s,F0=TOPF.get((k,round(s0+(i+.5)*BAY),j-1),f):F0(s)+SET) if ok[i]=='wall' else f; op=op0 if ok[i]=='own' or (ok[i]=='wall' and SET<.1) else True; wide=max(5.,max(lip(s)-f(s) for s in np.linspace(S0,S1,9))+.4) if ok[i]=='ledge' else 5.
            if (tag,q)==('kit',1): S0+=2.1                                                                                    # the wall turns a corner here: this row starts clear of the end wall of the one before
            stack(f'd.{tag}{q}',B[k],S0,S1,lv,ff,face,bay=(S1-S0)/nb,ledge=wide,style=style or mx(f'{tag}{q}',w),open=op,lit=lit,first_on='rock' if ok[i]!='wall' else TOPAT[(k,round(s0+(i+.5)*BAY),j-1)],lip=lip if ok[i]=='ledge' else None,**({'grp':P[IX[TOPAT[(k,round(s0+(i+.5)*BAY),j-1)]]]['g']} if ONE and ok[i]=='wall' and TOPAT[(k,round(s0+(i+.5)*BAY),j-1)] in IX else {}),**kw)
            for m in range(e-i): TOPF[(k,round(S0+(m+.5)*BAY),j)]=ff
            if nb==e-i:
                for m in range(nb): TOPAT[(k,round(S0+(m+.5)*BAY),j)]=f'd.{tag}{q}.{m}.top'
            q+=1; i=e
HASH={}; HN=[0]
def solid(pts,g):
    """does any of these points lie in a piece that is already built, by another group"""
    if HN[0]>len(P) or HN[0] and P[HN[0]-1] is not HN[1]: HASH.clear(); HN[0]=0                                              # pieces were taken out of the list since: read it afresh. Until 22 December only its end was read then, two thirds of Coffin Row were never seen, and 24 streets of terraces were drawn right through it
    for q in P[HN[0]:]:
        a=math.radians(q['yaw']); L,H,D=q['size']; L,H,D=(L+2.5,2.4,2.5) if q.get('pend') else (L,H,D); ex=abs(math.cos(a))*L/2+abs(math.sin(a))*D/2; ez=abs(math.sin(a))*L/2+abs(math.cos(a))*D/2; x,y,z=q['c']; t=(x,y,z,math.cos(a),math.sin(a),L/2+.12,H/2+.12,D/2+.12,q['g'])
        if q['kind'] in ('x','truss') or q.get('tilt') or q.get('truss'): continue
        for i in range(int((x-ex)//8),int((x+ex)//8)+1):
            for j in range(int((z-ez)//8),int((z+ez)//8)+1): HASH.setdefault((i,j),[]).append(t)
    HN[:]=[len(P),P[-1]]
    for px,py,pz in pts:
        for x,y,z,c,s,l,h,d,g_ in HASH.get((int(px//8),int(pz//8)),()):
            if abs(py-y)<h and not g_.startswith(g):
                dx,dz=px-x,pz-z
                if abs(dx*c-dz*s)<l and abs(dx*s+dz*c)<d: return True
    return False
def bed(at,u,d,y,cover=.6):
    """where a beam really enters the rock: at a lip the edge is worn, so go on until there is rock over its middle too"""
    e=d
    while e<d+4 and float(ground(*at(u,e+.1)))<y+cover: e+=.25
    return e
PEG=3.8                                                                                                                  # how deep the steel beams of a hung street go into the rock. At 2.5 m 265 of 1,664 pulled on their cone of rock with more than 35 kPa (an assumption of ours), at 3.6 none (air check, 22 December)
def bolts_of(q):
    """how many bars hold this foot, and how deep they go: one number for a family, from the worst foot in it (forces of city c0908e8c, 22 December)"""
    i=q['id']; d=lambda *a:i.startswith(a)
    if '.strut' in i: return (8,1.5) if d('d.fouu') else (6,1.5)
    if q.get('pend'): return (14,4.2) if d('d.switchup','d.last') else (11,3.5) if d('d.courtup','d.temb') else (12,3.) if d('d.redm') else (7,3.)      # a bar 3 m deep or more counts for 270 kN of pull
    if i.endswith('.prop') or i.endswith('.ledge') or d('d.bars.'): return (3,1.5)
def nuts(n,c,s,across,out,dist):
    """the heads of n bars on the face of a block: c the middle of the face, s its width and height, across and out two level directions"""
    dress((c[0]+out[0]*.02,c[1],c[2]+out[1]*.02),(s-.12,s-.12,.04),math.degrees(math.atan2(-across[1],across[0])),3,(.15,.11,.09),dist=dist)      # the steel plate they press on
    k=math.ceil(math.sqrt(n)); rows=math.ceil(n/k); yw=math.degrees(math.atan2(-across[1],across[0]))
    for q in range(n):
        a,b=q%k,q//k; m=min(k,n-b*k); u=(a-(m-1)/2)*(s-.4)/max(1,k-1); v=((rows-1)/2-b)*(s-.4)/max(1,rows-1)
        dress((c[0]+across[0]*u+out[0]*.04,c[1]+v,c[2]+across[1]*u+out[1]*.04),(.15,.15,.09),yw,3,(.17,.13,.10),dist=dist)
# ==== the ways to the hung streets. A stair cut in the rock behind the streets opens on each of them, and leaves the rock where one can already walk: from behind on a landing of the big stairs, on a ledge, or on the rim
# stair name: wall, the columns it opens on (length of streets, bay), its ways out. The home in the middle of that bay gives way to its mouth.
# A way out is a landing's name (a passage runs along behind the wall and comes out at the landing's back; the street next to it is built at that height), ('ledge', height), ('stair', other stair, height) or 'rim'
STAIRS={'spa0':('E',(('spam0',6),('spau0',6)),(('rise.Earm1.0.1.st_l3',-100.5),('rise.Earm2.0.0.st_l3',-48.33)))}
MORE={'spa1':('E',(('spam1',0),('spau1',0)),(('rise.Earm2.0.0.st_floor',-58.),)),'spa2':('E',(('spam2',0),('spau2',0)),(('stair','spa1',-58.),)),'spa3':('E',(('spam3',0),('spau3',0)),(('ledge',-58.),)),'spa4':('E',(('spam4',0),('spau3',3)),(('ledge',-58.),)),
      'hum0':('E',(('humm0',0),),(('ledge',-58.),)),'hum1':('E',(('humm1',0),('humu0',0)),(('rise.Egorge1.0.1.st_l5',-94.83),('rise.Egorge2.0.1.st_l1',-35.44))),'hum2':('E',(('humm2',0),('humu1',0)),(('land.gauge E-102.top',-102.),)),'hum3':('E',(('humm3',0),('humu2',1)),(('land.gauge E-102.top',-102.),('land.gauge E-35.top',-34.92))),'hum4':('E',(('humm4',0),('humu3',0)),(('land.gauge E-35.top',-34.92),)),
      'tem1':('W',(('temn1',1),),(('ledge',-70.),)),'fou0':('W',(('foum0',0),('fouu0',1)),(('ledge',-70.),)),'fou1':('W',(('foum1',0),('fouu1',0)),(('ledge',-70.),)),'fou2':('W',(('foum2',1),('fouu2',1)),(('rise.Warm2.1.0.st_floor',-70.),)),'fou3':('W',(('foum3',0),('fouu3',0)),(('rise.Warm1.1.2.st_l1',-102.08),('rise.Warm2.1.1.st_l1',-49.58))),
      'fos0':('S',(('fosm0',2),('fosu0',2)),('rim',)),'fos1':('S',(('fos1',0),('fosm1',0),('fosu1',0)),('rim',)),'spr0':('S',(('sprm0',3),('spru0',3)),('rim',)),'spr1':('S',(('sprm1',2),('spru1',2)),('rim',))}
if os.environ.get('WAYS','1')=='2': STAIRS.update(MORE)
if os.environ.get('WAYS','1')=='0': STAIRS={}
if os.environ.get('COFFIN','1')=='1': STAIRS.update({'cof0':('W',(('coffin',6),),(('land.gauge W-136.top',-136.54),)),'cof1':('W',(('coffin',12),),(('land.gauge W-91.top',-91.46),)),'cof2':('W',(('coffin',23),),(('land.lantern W-150.top',-150.),('land.lantern W-110.top',-110.)))})      # Coffin Row: a stair behind each of its three groups of roads
MOUTHS={c:n for n,(_,cs,_) in STAIRS.items() for c in cs}; STOP={}; LOST=[]; SNAP={}; PIN=set(); OWED=[65]                                       # OWED: homes to be given back. It begins with the 64 of the terrace that stood inside Coffin Row's upper roads until 22 December, and one of slot 10
#                                        # LOST: the homes given up for the ways
for _,cs_,out_ in STAIRS.values():
    for o_ in out_:
        if o_!='rim' and o_[0]!='ledge':
            for c_ in cs_: SNAP.setdefault(c_[0],[]).append((c_[1],o_[-1]))
def ways(T):
    """the stairs in the rock behind the hung streets"""
    for nm in [n_ for n_,(_,cs,_) in STAIRS.items() if n_[:3]=='slo' and not any(STOP.get(c) for c in cs)]: del STAIRS[nm]; print(f'  stair {nm}: no road at its mouth, so no stair')
    T.env(globals()); A={nm:(sorted(q for c in cs for q in STOP.get(c,()))[0][3],max(q[2] for c in cs for q in STOP.get(c,()))+PEG+.25) for nm,(_,cs,_) in STAIRS.items()}
    for nm,(k,_,out) in STAIRS.items():                                                                                    # the walls of the big stairs press on slots in the rock behind them: a passage keeps five metres of rock behind the deepest of them, three for the bars at its end and two whole
        s,D=A[nm]; at,yw=frame(k,s); a_=math.radians(yw); far=[max((c['c'][0]-at(0,0)[0])*math.sin(a_)+(c['c'][2]-at(0,0)[1])*math.cos(a_)+max(c['size'][0],c['size'][2])/2 for c in P if c['id'].startswith(o[0].rsplit('.',2)[0]+'.') and '.st_heel' in c['id'] and abs(c['c'][1]-o[-1])<c['size'][1]/2+3.) for o in out if o!='rim' and o[0].startswith('rise.')]
        if far and max(far)+5.+1.85>D: print(f'  stair {nm}: {max(far)+6.85-D:.1f} m further back, clear of the big stair\'s walls'); A[nm]=(s,max(far)+6.85)
    for nm,(k,_,out) in STAIRS.items():                                                                                    # and the walls that carry the bridges' landings stand 7 m and more in the rock: a passage that would run into one goes round behind it
        s,D=A[nm]; at,yw=frame(k,s); a_=math.radians(yw); X_,Z_=at(0,0); f_=lambda x,z:((x-X_)*math.cos(a_)-(z-Z_)*math.sin(a_),(x-X_)*math.sin(a_)+(z-Z_)*math.cos(a_))
        for o in out:
            if nm[:3]!='slo' or o=='rim' or not str(o[0]).startswith('land.'): continue
            u1=f_(*B[k].at(float(B[k].near(P[IX[o[0]]]['c'][0],P[IX[o[0]]]['c'][2])),0))[0]; lo_,hi_=min(0,u1),max(0,u1); new=D
            for c in P:
                if c['kind']!='wall' or not c['id'].startswith('land.') or not c['c'][1]-c['size'][1]/2<o[-1]+2.4 or c['c'][1]+c['size'][1]/2<o[-1]-.3: continue
                q_=math.radians(c['yaw']); C_=[f_(c['c'][0]+e*c['size'][0]/2*math.cos(q_)+g_*c['size'][2]/2*math.sin(q_),c['c'][2]-e*c['size'][0]/2*math.sin(q_)+g_*c['size'][2]/2*math.cos(q_)) for e in (-1,1) for g_ in (-1,1)]; us,ds=[t[0] for t in C_],[t[1] for t in C_]
                if max(us)>lo_-1.5 and min(us)<hi_+1.5 and min(ds)<D+3. and max(ds)>D-2.2: new=max(new,max(ds)+2.4)
            if new>D: print(f'  stair {nm}: {new-D:.1f} m further back, round behind the walls of a landing'); D=new; A[nm]=(s,D)
    for nm,(k,cs,out) in STAIRS.items():
        L=sorted(q for c in cs for q in STOP.get(c,())); s,D=A[nm]; at,yw=frame(k,s); S=[(y,max(d-.02,float(inv(k,s,y+2.4))-.3)) for y,d,_,_ in L]; g='d.stair.'+nm; dd=12
        for o in out:
            if o=='rim': S.append((0.,D-.35)); continue
            y=o[-1]
            if o[0]=='ledge': S.append((y,float(inv(k,s,y+2.4))-.3)); continue
            if min(abs(y-q[0]) for q in S)>.02: S.append((y,D-1.55)); print(f'  stair {nm}: no street at {y}, the passage starts from the stair itself')
        S.sort(); [print(f'  stair {nm}: two stops {b_[0]-a_[0]:.1f} m apart at {a_[0]:.1f}') for a_,b_ in zip(S,S[1:]) if b_[0]-a_[0]<2.8]
        for o in {hits(at,-1.4,7.4,D,D+3.,a_,a_+6.) for a_ in np.arange(S[0][0]-.5,S[-1][0]-3.,6.)}-{None}: print(f'  stair {nm}: {o} stands in its shaft')
        sd={}
        for o in out:
            if o!='rim' and o[0]!='ledge': sd[min((q[0] for q in S),key=lambda v:abs(v-o[-1]))]=1 if (A[o[1]][0] if o[0]=='stair' else float(B[k].near(P[IX[o[0]]]['c'][0],P[IX[o[0]]]['c'][2])))>s else -1
        for n_,(_,_,o2) in STAIRS.items():
            for o in o2:
                if o!='rim' and o[:2]==('stair',nm): sd[min((q[0] for q in S),key=lambda v:abs(v-o[-1]))]=1 if A[n_][0]>s else -1
        T.shaft(g,k,s,S,None,dd,D,sd)
        for o in out:                                                                                                     # the passages along behind the wall
            if o=='rim' or o[0]=='ledge': continue
            y=o[-1]
            if o[0]=='stair': q_=None; s1=A[o[1]][0]
            else: q_=P[IX[o[0]]]; s1=float(B[k].near(q_['c'][0],q_['c'][2]))
            x1,z1=B[k].at(s1,0); ax=lambda x,z:((x-at(0,0)[0])*math.cos(math.radians(yw))-(z-at(0,0)[1])*math.sin(math.radians(yw)),(x-at(0,0)[0])*math.sin(math.radians(yw))+(z-at(0,0)[1])*math.cos(math.radians(yw)))
            u1,_=ax(*(B[k].at(s1,D-1.2))); e=1 if u1>0 else -1; at1,yw1=frame(k,s1); v0=float(inv(k,s1,y+2.4))-.35; v1=max(ax(*at1(0,v0+2.))[1],0); sk_=dict(on='rock',mat=0,col=(.21,.20,.185),g=g,dist=dd,walk=True,clear=['rock.*'])
            c=T.Bay(lambda u,d:at(e*(.6+u),D-1.85+d),y,yw,dd,random.Random(g+str(y))); lu=abs(u1)+.65-.6
            m=T.Bay(lambda u,d:at((.6*e+u1+.65*e)/2+u,D-1.85+d),y,yw,dd,random.Random(g+str(y))); T.places.cave(m,lu,2.3,1.3,(.21,.20,.185),('l' if e>0 else 'r')+'fB'); bw=lu+.4 if q_ else lu-1.3; m.box(e*(bw-lu)/2,1.15,1.5,(bw,2.3,.4),0,(.21,.20,.185)); th=math.radians(yw1-yw) if q_ else 0.; lf=lu-.65-.65/math.cos(th)-.4*abs(math.tan(th)); m.box(-e*.65,1.15,-.2,(lf,2.3,.4),0,(.21,.20,.185)); x,z=at((.6*e+u1+.65*e)/2,D-1.2); add('slab',f'{g}.lane{abs(y):.0f}',(x,y-.15,z),(lu,.3,1.3),yw,**sk_); [m.lamp(v,2.1,.65,(1.,.66,.34),2.2,8.) for v in np.arange(-lu/2+1.5,lu/2,5.)]
            if q_:                                                                                                       # and out to the landing, square to the rock there
                xe,ze=at(u1,D-1.85); o_=at1(0,0); r1=math.radians(yw1); ve=(xe-o_[0])*math.sin(r1)+(ze-o_[1])*math.cos(r1)+.3; ue=(xe-o_[0])*math.cos(r1)-(ze-o_[1])*math.sin(r1); rb=math.radians(q_['yaw'])-r1; vf=(q_['c'][0]-o_[0])*math.sin(r1)+(q_['c'][2]-o_[1])*math.cos(r1)+abs(math.sin(rb))*q_['size'][0]/2+abs(math.cos(rb))*q_['size'][2]/2+.06; d_=T.Bay(lambda u,d:at1(ue+u,v0+d),y,yw1,dd,random.Random(g+'o'+str(y))); T.places.cave(d_,1.3,2.3,ve-v0,(.21,.20,.185),'fblr'); gv=lambda u,v:ax(*at1(ue+u,v))[1]; x,z=at1(ue,(vf+ve)/2); add('slab',f'{g}.out{abs(y):.0f}',(x,y-.15,z),(1.3,.3,ve-vf),yw1,**sk_); d_.lamp(0,2.1,1.2,(1.,.66,.34),2.2,8.)
                for e_ in (-1,1): lw=min((D-1.85-gv(u_,v0))/(gv(u_,v0+1)-gv(u_,v0)) for u_ in (e_*.65,e_*1.05))+.4; d_.box(e_*.85,1.15,lw/2-.4,(.4,2.3,lw),0,(.21,.20,.185))      # its side walls end where the passage along the shaft begins: they ran on across it and shut off 62 streets
                print(f'  stair {nm}: {lu:.0f} m of passage at {y} to {o[0]}, out at {ue:.1f} m from its middle, {ve-v0:.1f} m through the rock')
    print('ways:',len(STAIRS),'stairs, homes given up for them:',len(LOST),LOST[:60])
def galleries(tag,k,S0,S1,lv,lit,look):
    """streets on a sheer cliff with no ledge to stand on: every street hangs on its own. Steel needles let 2.5 m into the rock, a raking strut under each down to the rock 7 m below, a deck, and homes at the back.
    No street stands on another, so no wall is 180 m tall, and the lengths need not line up"""
    steel,deck,strong,cols=look; n=round((S1-S0)/BAY); g='d.'+tag; b=B[k]; ys=[]
    for y0,y1 in zip(lv,lv[1:]): ys+=[y0+(y1-y0)/2,y1] if y1-y0>12.4 else [y1]
    ys=[y for y in ys if y<-7]; RO={}; SEG=[]; YY={}; PE={}
    for i_,y_ in SNAP.get(tag,()):
        j=min(range(len(ys)),key=lambda q:abs(ys[q]-y_))
        if abs(ys[j]-y_)<2.2 and all(abs(y_-ys[a])>5.4 for a in range(len(ys)) if a!=j): ys[j]=y_; PE.setdefault(j,[]).append(i_)
    for j in range(len(ys)):                                                                                                # lengths and heights first, so that a strut knows the street below it
        rq=random.Random(f'{tag}{j}y'); q=0; SEG.append([])
        while q<n:
            m=min(rq.choice((1,2,2,3,3,4)),n-q); near=any(l['k']==k and abs(l['y']-ys[j])<1.2 and abs(l['s']-(S0+(q+m/2)*BAY))<30 for l in LAND.values()) or any(q<=i_<q+m for i_ in PE.get(j,()))
            SEG[-1].append([q,m,0. if near else None]); q+=m
        L_=SEG[-1]; cap=min(t_ for t_ in TOPS[k] if t_>=ys[j]-.01)-ys[j]; fx=[a for a,l in enumerate(L_) if l[2]==0.]; o=0.                                                          # one length lies at most one step of 0.45 m above or below the next, so that one can walk the whole street. Until 22 December they lay up to 3.2 m apart, with a ladder, and one bay in fourteen was left out: no home there could be reached
        for a,l in enumerate(L_):
            if l[2] is None: nx=min((f_-a for f_ in fx if f_>a),default=9); o=max(-.45*nx,min(.45*nx,max(-1.35,min(1.35,cap,o+rq.choice((-.45,0,0,.45)))))); l[2]=o                    # never above the ledge the cliff ends in
            o=l[2]
        SEG[-1]=[(q_,m_,ys[j]+o_) for q_,m_,o_ in L_]; YY.update({(j,i):y_ for q_,m_,y_ in SEG[-1] for i in range(q_,q_+m_)})
    for j in range(len(ys)-1,-1,-1):
        rn=random.Random(f'{tag}{j}'); NOW={}
        for q,m,y in SEG[j]:
            for i in range(q,q+m):
                s=S0+(i+.5)*BAY; at,yw=frame(k,s); d=min(inv(k,q_,y-.2) for q_ in (s-BAY/2,s,s+BAY/2)); reach=8.-(.9 if (j+i//3)%3==0 else 0); up=min([RO.get(i_,1e9) for i_ in (i-1,i,i+1)]); NOW[i]=y
                if up-y<5.2 or blocked(k,s,BAY/2,y-8,y+5) or kept(k,s,BAY/2,d-reach,d,y-8,y+4.6) or not free(*at(0,d-reach/2),3.4,y-6,y+4.6): NOW.pop(i); RO.get(i) and NOW.setdefault(i,RO[i]); continue
                N=f'{g}.{i}.{j}'; FM=random.Random(f'{tag}{j}{q}').choice(FLOORS+[(2,deck)]); dr=min([7.4]+[y-YY[j_,i]-.75 for j_ in range(j) if (j_,i) in YY and y-YY[j_,i]>4]); own=f'{g}.'
                if solid([(at(u,v)[0],y+h_,at(u,v)[1]) for u in (-3.9,-2,0,2,3.9) for v in (d-reach,d-reach/2,d-2,d-.2) for h_ in (-1.2,-.3,1.2,3.)],own): NOW.pop(i); RO.get(i) and NOW.setdefault(i,RO[i]); continue
                while dr>4.2 and solid([(at(u,v)[0],y+h_,at(u,v)[1]) for u in (-2.8,-2.15,-1.5,1.5,2.15,2.8) for v,h_ in ((d-.4,-dr-1.5),(d-.4,-dr-.9),(d-.4,-dr-.4),(d-.4,-dr),(d-.4,-dr+.5),(d-.4,-dr+1.),(d+.4,-dr),(d-reach*.3,-dr*.75),(d-reach*.5,-dr*.55),(d-reach*.7,-dr*.35))],own): dr-=.6
                if dr<=4.2: NOW.pop(i); RO.get(i) and NOW.setdefault(i,RO[i]); continue
                fd_={u_:bed(at,u_,inv(k,s+u_,y-.9),y-.9) for u_ in (-2.15,2.15)}; reach-=max(0.,abs(fd_[-2.15]-fd_[2.15])-.5)*.8      # where the rock lies back behind one beam, that one is longer and softer and the other gets its load: a shallower street (112% in Sparrow Town)
                reach=min(reach,dr*1.15)                                                                         # a flat strut under a long street pulls the beams out of the rock and slides at its foot (1.3 until 22 December: 111% in Sparrow Town, 98% in the Foundry)
                wd=min(BAY,math.dist(b.at(s-BAY/2,d-reach),b.at(s+BAY/2,d-reach)),math.dist(b.at(s-BAY/2,d),b.at(s+BAY/2,d)))-.12; bm=[]
                for q_,u_ in (('a',-2.15),('b',2.15)):
                    f0=sock(at,u_,max(inv(k,s_,y-dr) for s_ in (s+u_-1,s+u_+1)),y-dr+.25,1.,4.); fd=fd_[u_]; L=reach+PEG+(fd-d); x,z=at(u_,fd+PEG-L/2); bg_=reach>7.4; bm.append(add('beam',f'{N}.needle{q_}',(x,y-(1.05 if bg_ else .9),z),(L,.9 if bg_ else .8,.85 if bg_ else .7),yw+90,on='rock',col=steel,g=N,peg=PEG,tm='steel',mat=3)); p0=at(u_,f0+.5); p1=at(u_,d-reach+1.1); x2,z2=at(u_,f0+3.1); xp,zp=at(u_,f0+.65)
                    pipe((p0[0],y-dr,p0[1]),(p1[0],y-1.4,p1[1]),.42,steel,3); add('raker',f'{N}.strut{q_}',c=((p0[0]+p1[0])/2,y-(dr+1.4)/2,(p0[1]+p1[1])/2),size=(math.dist(p0,p1),.9,.8),yaw=yw+90,on='rock',col=steel,g=N,clear=[f'd.{tag[:3]}m*'] if tag[3]=='u' else [],raw=[dict(kind='beam',mat='steel',cell=[2.4,9,9],**{'from':[p0[0],y-dr+.25,p0[1]],'to':[p1[0],y-1.25,p1[1]]},size=[.8,.9]),dict(id=f'pad.{N}{q_}',group=N,kind='wall',mat='rc',mid=[xp,y-dr,zp],size=[1.2,1.2,1.],yaw=yw,bolt=f'rock.{N}{q_}',cell=[9,9,9]),dict(id=f'rock.{N}{q_}',group=f'rock.{N}{q_}',kind='ground',mat='rock',mid=[x2,(y-dr+1.2-262)/2,z2],size=[2.,y-dr+1.2+262,4.],yaw=yw)])
                x,z=at(0,d-reach/2+.05); fl=add('slab',N+'.deck',(x,y-(.3 if bg_ else .25),z),(wd,.6 if bg_ else .5,reach-.1),yw,on=bm,mat=FM[0],col=FM[1],g=N,walk=True); dd=P[-1]['dist']; x,z=at(0,d-reach+.1); dress((x,y+.55,z),(wd,1.1,.08),yw,3,(.10,.10,.11),t=3,p=(1.7,0),dist=dd); HD=min(4.2 if rn.random()<.75 else 3.4,reach-2.4); hs=min(up-y-1.6,rn.choice((6.1,8.6,8.6,8.6)))
                op_=[]
                go=[]; mo=MOUTHS.get((tag,i))
                if mo: go.append(-1.75); STOP.setdefault((tag,i),[]).append((y,d,max(fd_.values()),s))
                LOST.extend(f'{N}.home{u:.0f}' for u in go)
                for u0,u1 in [w_ for w_ in ((-1.75,1.75),(-wd/2,-2.55),(2.55,wd/2)) if w_[0] not in go]:                  # homes between the struts of the street above, so they can be tall
                    h=max(2.7,min(hs*rn.choice((1,1,.72)),4.2*(u1-u0))); x,z=at((u0+u1)/2,d-HD/2-.05); add('shell',f'{N}.home{u0:.0f}',(x,y+h/2,z),(u1-u0,h,HD-.1),yw,on=[fl],clear=[f'{g}.{i}.{j_}.strut*' for j_ in range(j+1,min(j+4,len(ys)))],mat=1,col=rn.choice(cols),em=lit,g=N,dist=dd,strong=strong,seed=rn.randrange(9999)); carve(f'{N}.home{u0:.0f}') and op_.append((u0,u1)); x,z=at((u0+u1)/2,d-HD/2-.3); dress((x,y+h+.07,z),(u1-u0+.3,.14,HD+.5),yw,3,rn.choice((TIN,(.24,.12,.08))),dist=dd)
                f=lambda u,v,at=at,d=d,reach=reach:at(u,d-reach+v); sf=reach-HD
                live(f,wd-.2,y,sf,min(up-y,12.),yw,dd,rn,op_)
                if hs>5: grow(f,wd,y+3.4,y+hs-.2,sf,yw,dd,rn,.9,1.5)
                if up-y<14: tubes(f,yw,wd,y,sf*.5,dd,rn,min(3.6,up-y-1.6),4.2,14.)
                if i==q and i and (j,i-1) in YY and abs(YY[j,i-1]-y)>.1: e_=1 if YY[j,i-1]>y else -1; x,z=f(-BAY/2-.06+e_*.24,1.3); dress((x,min(y,YY[j,i-1])+.1125,z),(.36,.225,1.8),yw,2,(.20,.18,.16),dist=dd)      # half a step between two lengths
        RO.update(NOW)
LOOKS=dict(hum=((.20,.24,.25),(.17,.18,.19),'steel',[(.30,.33,.36),(.24,.27,.30),(.36,.37,.38),(.28,.30,.29)]),spa=((.34,.35,.34),PAVE,'timber',[(.40,.44,.42),(.50,.48,.40),(.34,.42,.44),(.52,.44,.36),(.44,.50,.46)]),fou=((.24,.12,.08),(.16,.14,.13),'steel',[(.22,.19,.17),(.28,.22,.18),(.20,.20,.20),(.30,.25,.21)]),tem=((.26,.14,.08),(.22,.16,.12),'timber',[(.50,.36,.20),(.44,.30,.18),(.52,.42,.28),(.38,.28,.20)]),red=((.26,.12,.10),(.19,.17,.16),'rc_old',[(.42,.26,.20),(.36,.20,.16),(.48,.34,.26),(.44,.38,.32)]))
LOOKS['spr']=LOOKS['spa']; LOOKS['fos']=LOOKS['fou']; LOOKS['kit']=LOOKS['tem']
TOPAT={}; TOPF={}; ONE=int(os.environ.get('ONE','1')); SET=float(os.environ.get('SETB','0'))
for nm_,l_ in LAND.items():                                                                                                # a landing's fin goes down past the cliffs below it: no homes there either
    ys_=[(b0,b1) for n0,*_,b0,b1 in KEEPO+KEEP if n0==f'landing {nm_}' and len(_)==5] or [(-250,l_['y'])]
    for b0,b1 in ys_: reserve(l_['k'],l_['s'],l_['w']/2+.6,b0,b1)
for k_,xs in (('W',(-95,-146)),('E',(95,146))): reserve(k_,at_z(k_,-1),11.6,-250,-60) if 0 else None                      # the railway's legs, where each stands in front of a wall
reserve('E',float(B['E'].near(95,-1)),13.5,-186,-127); reserve('E',float(B['E'].near(146,-1)),14.5,-57,-1); reserve('W',float(B['W'].near(-146,-1)),15.5,-69,-1); reserve('W',float(B['W'].near(-146,-1)),13.,-109,-71)
def skips(k,s0,s1,bay,lv):
    """bays of a stack that would stand in kept space"""
    n=max(1,round((s1-s0)/bay)); h=(s1-s0)/n/2; return {(i,j) for i in range(n) for j in range(len(lv)-1) if any(k_==k and abs(s_-(s0+(2*i+1)*h))<h+w_ and lv[0]<b1 and lv[-1]>b0 for k_,s_,w_,b0,b1 in STRIP)}
def blocked(k,s,h,y0,y1):
    return any(l['k']==k and abs(l['s']-s)<h+l['w']/2+.3 and y0<l['y']+5 and y1>ledge_foot(k,s,l['y'])-1 for l in LAND.values()) or any(k_==k and abs(s_-s)<h+w_ and y0<b1 and y1>b0 for k_,s_,w_,b0,b1 in STRIP)
def frame(k,s):
    """a place on wall k: at(u,d) with u along the wall and d behind its foot"""
    b=B[k]; o=b.at(s,0); a=math.radians(b.yaw(s)); return (lambda u,d:(o[0]+u*math.cos(a)+d*math.sin(a),o[1]-u*math.sin(a)+d*math.cos(a))),b.yaw(s)
def near_line(P_,step,z0=-999,z1=999):
    """points along a line: x, z, its yaw"""
    P_=np.array(P_,float); u=np.r_[0,np.cumsum(np.hypot(*np.diff(P_,axis=0).T))]
    for q in np.arange(step/2,u[-1],step):
        x,z=(float(np.interp(q,u,P_[:,i])) for i in (0,1)); i=min(np.searchsorted(u,q),len(u)-1); a=P_[i]-P_[i-1]
        if z0<z<z1: yield x,z,math.degrees(math.atan2(-a[1],a[0]))
def portal(tag,k,s0,n,y0,y1,t=2.6,col=STONE,deck=1.2,rib=6.,bolt=True,bm=2.,leg=None,aside={},turn={}):
    """a hall front: tall piers under arches, a deep cross wall from every front pier back into the cliff, and a street on the roof. Returns the bays: (at, yaw, width)"""
    # leg: a leg of the railway that stands where the last front pier would. It is that pier: beam, wall and roof end at its face
    lq=P[IX[leg]] if leg else None; inleg=lambda q,m=0.:bool(lq) and max(abs(q[0]-lq['c'][0]),abs(q[1]-lq['c'][2]))<lq['size'][0]/2+m; lup=[leg,leg[:-1]+'1'] if leg else []
    g='d.'+tag; out=[]; bk=B[k]; S=[s0+BAY*i+aside.get(i,0.) for i in range(n+1)]; F=[bk.at(s,front(k,s,y0+1)) for s in S]; dep=12.5+1.
    for i in range(n+1):
        yw=bk.yaw(S[i]); d0=front(k,S[i],y0+1)
        for nm,d in (('f',0),('b',9.5)):
            x,z=bk.at(S[i],d0+d); gy=float(ground(x,z))
            if inleg((x,z)): continue
            while leg and nm=='b' and d<12. and hits(lambda u,v:(x+u,z+v),-t/2,t/2,-t/2,t/2,y0,y1-deck-rib,lambda q:q['id'].startswith('line.')): d+=.1; x,z=bk.at(S[i],d0+d); gy=float(ground(x,z))
            add('column',f'{g}.{nm}{i}',(x,(min(gy,y0)+y1-deck-rib)/2,z),(t,y1-deck-rib-min(gy,y0),t),turn.get(i,yw) if nm=='f' else yw,on='rock',col=col,g=g)
        de=dep if not bolt else max(dep,1.+sock(lambda u,d,s=S[i]:bk.at(s+u,d),0,d0+dep-1.,y1-deck-1.5,2.5,8.,12.)-d0); ds=-t/2
        if inleg(bk.at(S[i],d0)):
            while any(inleg(bk.at(S[i]+e,d0+ds+.02)) for e in (-.7,0,.7)): ds+=.05
        x,z=bk.at(S[i],d0+(de+ds)/2); add('wall',f'{g}.rib{i}.0',(x,y1-deck-rib/2,z),(de-ds,rib,2. if bolt else 1.4 if bm<3 else 1.8),yw+90,on=[f'{g}.f{i}',f'{g}.b{i}'] if ds<0 else lup+[f'{g}.b{i}'],col=col,g=g,**(dict(tie=k) if bolt else {}))
    for i in range(n):
        (ax,az),(bx,bz)=F[i],F[i+1]; w=math.hypot(bx-ax,bz-az); yw=math.degrees(math.atan2(-(bz-az),bx-ax)); r=math.radians(yw); mx_,mz_=(ax+bx)/2,(az+bz)/2; at=lambda u,d,mx_=mx_,mz_=mz_,r=r:(mx_+u*math.cos(r)+d*math.sin(r),mz_-u*math.sin(r)+d*math.cos(r))
        for nm,d in ((('f',0),('b',9.5)) if bm<3 else (('f',0),('m',4.8),('b',9.5))):
            e=w/2
            while any(inleg(at(e-.02,d+q)) for q in (-.75,0,.75)): e-=.05
            x,z=at((e-w/2)/2,d); add('beam',f'{g}.{nm}b{i}',(x,y1-deck-bm/2,z),(e+w/2,bm,1.5 if bm<3 else 2.),yw,on=[f'{g}.rib{i}.0']+([f'{g}.rib{i+1}.0'] if e==w/2 else lup),col=col,g=g)
        x,z=at(0,0); ah=min(w*.5,(y1-y0)*.4); dress((x,y1-deck-ah/2,z),(w,ah,1.5),yw,0,col,t=1,p=(w/2-t/2,0,ah-.5))
        d_=-1.1; e=w/2
        while any(inleg(at(e-q,d_+.02)) for q in (0,1.,2.)) and d_<9: d_+=.05
        if d_>-1.1:
            while any(inleg(at(e-.02,q),.03) for q in np.arange(-1.1,d_,.3)): e-=.05
            x,z=at((e-w/2)/2,(d_-1.1)/2); add('slab',f'{g}.roof{i}a',(x,y1-deck/2,z),(e+w/2,deck,d_+1.1),yw,on=[f'{g}.fb{i}'],mat=2,col=PAVE,g=g,walk=True)
        mid_=[q for q in P if leg and q['id'].startswith('line.') and abs(q['c'][1]-y1)<q['size'][1]/2+deck and math.hypot(q['c'][0]-x_0[0],q['c'][2]-x_0[1])<w/2] if (x_0:=at(0,5.6)) else []
        if mid_:                                                                                                          # the railway's other leg comes up through this roof: it is a strip in front of the leg and a strip behind it
            q=mid_[0]; r_=r-math.radians(q['yaw']); dl=(q['c'][0]-mx_)*math.sin(r)+(q['c'][2]-mz_)*math.cos(r); hl=q['size'][0]/2*(abs(math.cos(r_))+abs(math.sin(r_)))+.2
            for nm,a_,b_ in (('a',d_,dl-hl),('',dl+hl,12.3)):
                if b_-a_>.6: x,z=at(0,(a_+b_)/2); add('slab',f'{g}.roof{i}{nm}',(x,y1-deck/2,z),(w+.05,deck,b_-a_),yw,on=[f'{g}.rib{i}.0',f'{g}.rib{i+1}.0'],mat=2,col=PAVE,g=g,walk=True,links=True)
        x,z=at(0,(d_+12.3)/2); None if mid_ else add('slab',f'{g}.roof{i}',(x,y1-deck/2,z),(w+.05,deck,12.3-d_),yw,on=[f'{g}.rib{i}.0',f'{g}.rib{i+1}.0'],mat=2,col=PAVE,g=g,walk=True,links=True); x,z=at(0,-1.); dress((x,y1+.55,z),(w,1.1,.1),yw,3,(.12,.12,.12),t=3,p=(1.7,0)); out.append((at,yw,w))
    return out
def glow(x,y,z,c,i,r=20.,d=None): lamp(x,y,z,c,i,d,r)
GOLD=(1.,.62,.20); EMBER=(1.,.36,.08); PALE=(.72,.86,1.); VIOLET=(.55,.30,1.)

MOUTH5,MEDS=970.,1071.; reserve('E',MOUTH5,4.6,-33,-13); reserve('W',MEDS,8.8,-54,-36)                                 # the cable tunnel's mouth, the medicine store and its yard
# ==== 1. main streets: the walls, street heights uneven on purpose, each set taking in the bridges that land on it ======
tones((.42,.26,.20),(.36,.20,.16),(.48,.34,.26),(.30,.18,.15),(.44,.38,.32))                                             # Red Door: brick
for k_,z_,y0_,y1_ in (('E',-46.9,-73,-53),('E',-75.5,-73,-53),('W',-46.5,-84,-64),('W',-75.5,-84,-64)): reserve(k_,at_z(k_,z_),5.6,y0_,y1_)      # the four splayed feet of the great arch
SR=926.2; reserve('E',at_z('E',-52.7),3.4,-58,0); reserve('E',SWITCH+2*BAY,2*BAY-.1,-185,-127); reserve('W',HEARTH+1.5*BAY,1.5*BAY-.1,-185,-141); reserve('W',COURT+3*BAY,3*BAY-.1,-139,-71); reserve('W',COURT+1.5*BAY,1.5,-187,-182.5); [TOPAT.__setitem__((k_,round(s_+(m_+.5)*BAY),j_),f'd.{t_}.{m_}.top') for k_,s_,n_,j_,t_ in (('E',SWITCH,4,0,'switchup'),('W',HEARTH,1,0,'last'),('W',COURT,6,1,'courtup0')) for m_ in range(n_)]; None
run('red',  'E',0,-38,66,[-186,-175,-162,-150,-137,-126],(.45,.25,.10,.20),.3); run('redm','E',1,-38,72,[-126,-117,-110,-97,-89,-77,-67,-58],(.40,.22,.13,.25),.35); run('redu','E',2,-38,72,[-58,-46,-39,-26,-14,0],(.45,.25,.15,.15),.4)
tones((.30,.33,.36),(.24,.27,.30),(.36,.37,.38),(.28,.30,.29))                                                            # Hum Street: painted steel
run('hum',  'E',0,-196,-66,[-186,-173,-162,-149,-138,-126],(.25,.15,.55,.05),.2,.30); run('humm','E',1,-196,-42,[-126,-113,-102,-94,-81,-72,-58],(.3,.1,.55,.05),.45,.30); run('humu','E',2,-196,-42,[-58,-46,-35,-27,-13,0],(.3,.1,.55,.05),.6,.30)
tones((.40,.44,.42),(.50,.48,.40),(.34,.42,.44),(.52,.44,.36),(.44,.50,.46))                                              # Sparrow Town: pale washes
run('spa',  'E',0,72,247,[-186,-174,-163,-147,-136,-126],(.6,.1,.2,.1),.5,.42); run('spam','E',1,76,247,[-126,-112,-100,-92,-79,-70,-58],(.6,.1,.2,.1),.7,.42); run('spau','E',2,76,247,[-58,-47,-34,-26,-12,0],(.6,.1,.2,.1),.7,.42)
run('spr',  'S',0,150,249,[-186,-173,-162,-151,-138,-130,-120],(.6,.1,.2,.1),.4,.42,near=59); run('sprm','S',1,151,247,[-120,-107,-95,-80,-72,-60],(.6,.1,.2,.1),.7,.42,near=59); run('spru','S',2,151,247,[-60,-50,-37,-28,-14,0],(.6,.1,.2,.1),.6,.42,near=59)
tones((.22,.19,.17),(.28,.22,.18),(.20,.20,.20),(.30,.25,.21))                                                            # the Foundry: soot
run('fou',  'W',0,76,247,[-186,-172,-163,-150,-140],(.3,.2,.45,.05),.2,.24); run('foum','W',1,76,247,[-140,-131,-119,-108,-94,-86,-70],(.35,.1,.5,.05),.5,.24); run('fouu','W',2,76,247,[-70,-56,-48,-36,-24,-12,0],(.35,.15,.45,.05),.6,.26)
run('fos',  'S',0,151,247,[-186,-174,-161,-151,-138,-130,-120],(.3,.2,.45,.05),.3,.24,near=-59); run('fosm','S',1,151,247,[-120,-108,-99,-86,-75,-60],(.35,.1,.5,.05),.6,.24,near=-59); run('fosu','S',2,151,247,[-60,-47,-39,-26,-12,0],(.35,.15,.45,.05),.6,.24,near=-59)
tones((.50,.36,.20),(.44,.30,.18),(.52,.42,.28),(.38,.28,.20))                                                            # Temple Street: ochre
run('temb', 'W',0,48,74,[-186,-175,-161,-150,-140],(.4,.3,.2,.1),.2,.4); run('tem','W',1,-40,9,[-140,-131,-120,-110,-97,-90,-77,-70],(.35,.30,.15,.20),.25,.42); run('temn','W',1,48,74,[-140,-131,-119,-108,-97,-90,-77,-70],(.35,.30,.15,.20),.3,.42)
tones((.52,.44,.34),(.46,.40,.32),(.40,.34,.28),(.55,.50,.42))                                                            # Kitchen Line: arcades of kitchens
[reserve('W',float(min(np.arange(1180,1320,.5),key=lambda s:abs(B['W'].at(s,front('W',s,-69)+4)[1]-(K.LZ+e*11.3)))),6.,-71,1) for e in (-1,1)]                                                   # the podium of the Kitchen Line stands here, right against the cliff
run('kit',  'W',2,-38,74,[-70,-59,-48,-39,-26,-15,0],(.25,.55,.12,.08),.25,.62)
tones()

# ==== 2a. Coffin Row: a sheer wall with plank roads on old rails pegged into the rock, and box homes standing on them ====
BOX=[(.20,.12,.07),(.26,.17,.10),(.15,.10,.08),(.30,.21,.13),(.18,.16,.14)]
def pegs(tag,k,z0,z1,ys,bay=6.,reach=4.6,din=2.5,ends=None):
    b=B[k]; a,e=ends or sorted((at_z(k,z0),at_z(k,z1))); n=max(1,round((e-a)/bay)); g='d.'+tag; bay=(e-a)/n; DD=8 if tag=='coffin' else None
    TOPY={}; ROOMS=[]; all_=gone=0                                                                                          # ROOMS: every place for a stack of homes on these roads, with how high it stands now
    for j,y0 in sorted(enumerate(ys),key=lambda q:-q[1]):
        rn=random.Random(f'{tag}{j}'); q=0; NEXT={}; rh=random.Random(f'{tag}{j}h'); o=0.; HY=[]; NR=[any(l['k']==k and abs(l['y']-y0)<1 and abs(l['s']-(a+(i_+.5)*bay))<19 for l in LAND.values()) for i_ in range(n)]
        for i_ in range(n):                                                                                               # the road climbs and falls by one step of 0.45 m at a time, so that one can walk it from end to end. Until 22 December its lengths lay 1.4 to 5.6 m apart, with ladders
            if i_%5==0: o=max(-1.35,min(1.35,o+rh.choice((-.45,0.,.45))))
            o=min(o,min(t_ for t_ in TOPS[k] if t_>=y0-.01)-y0); f_=min((abs(i_-e_) for e_ in range(n) if NR[e_]),default=9); v=max(-.45*f_,min(.45*f_,o)); HY.append(v if not HY else max(HY[-1]-.45,min(HY[-1]+.45,v)) if f_ else 0.)
        if (tag,j) in PIN: HY=[0.]*n                                                                                      # this road is the one a passage leads to: it lies at the passage's height
        DI=[min(inv(k,a+(i_+.5)*bay,y0+HY[i_]),inv(k,a+(i_+.5)*bay,min(y0+HY[i_]+5,TOPS[k][next(q_ for q_,t_ in enumerate(TOPS[k]) if y0+HY[i_]<=t_+.01)]))) for i_ in range(n)]
        while q<n:
            r=rn.choice((4,5,6,8))
            for i in range(q,min(n,q+r)):
                s=a+(i+.5)*bay; y=y0+HY[i]
                at,yw=frame(k,s); d=min(inv(k,s,y),inv(k,s,min(y+5,TOPS[k][next(q_ for q_,t_ in enumerate(TOPS[k]) if y<=t_+.01)]))); 
                if blocked(k,s,bay/2,y-3,y+7) or not free(*at(0,d-reach/2),2.4,y-3,y+6): continue
                me=f'{g}.{j}.{i}'; bm=[]; roomy=min([TOPY[q_] for q_ in (i-1,i,i+1) if q_ in TOPY] or [-.6]); NEXT[i]=y-5.4
                if roomy-y<2.4 or hits(at,-bay/2+.15,bay/2-.15,d-reach,d-.4,y-4.4,y+2.6,lambda q:not q['id'].startswith(g+'.')) or hits(at,-bay/2+.3,bay/2-.3,d,d+din,y-1.,y-.3,lambda q:not q['id'].startswith('d.')): continue
               
                wd=min(bay,math.dist(b.at(s-bay/2,d-reach),b.at(s+bay/2,d-reach)),math.dist(b.at(s-bay/2,d),b.at(s+bay/2,d)))-.12
                if wd<2.4: continue                                                                                       # in a sharp corner of the wall there is no width for a home
                for u in (-wd*.36,wd*.36):
                    e_=bed(at,u,d,y-.62,.5)-d; x,z=at(u,d+(e_+din-reach)/2); m=f'{me}.peg{"a" if u<0 else "b"}'; bm.append(add('beam',m,(x,y-.62,z),(reach+din+e_,.7,.36),yw+90,on='rock',col=(.20,.11,.07),g=me,dist=DD,peg=din,tm='steel')); f_=sock(at,u,d-.1,y-4.5,.8,3.); x0,z0_=at(u,f_+.15); x1,z1_=at(u,d-reach*.72); xr,zr=at(u,f_+1.5); DR.append((2,(x0,y-4.4,z0_),(x1,y-1.2,z1_),.28,3,(.20,.11,.07),0,(),DD if DD else where(x0,y,z0_),None))
                    add('raker',m+'.prop',((x0+x1)/2,y-2.72,(z0_+z1_)/2),(math.hypot(math.dist((x0,z0_),(x1,z1_)),3.35),.5,.6),yw+90,on='rock',col=(.20,.11,.07),g=me,dist=DD,raw=[dict(kind='beam',mat='steel',anchor=True,**{'from':[x0,y-4.4,z0_],'to':[x1,y-.97,z1_]},size=[.6,.5]),dict(id=f'rock.{m}',group=f'rock.{m}',kind='ground',mat='rock',mid=[xr,y-5.2,zr],size=[1.6,3.,3.],yaw=yw)])
                x,z=at(0,d-reach/2); rd=add('slab',f'{me}.road',(x,y-.14,z),(wd,.28,reach),yw,on=bm,mat=2,col=(.21,.15,.10),g=me,dist=DD,walk=True,tm='timber'); x,z=at(0,d-reach+.06); dress((x,y+.5,z),(wd,1.,.07),yw,3,(.16,.10,.07),t=3,p=(1.5,0),dist=DD)
                mo=MOUTHS.get((tag,i))
                if mo: STOP.setdefault((tag,i),[]).append((y,d,max(bed(at,u_,d,y-.62,.5) for u_ in (-wd*.36,wd*.36)),s-wd*.245)); LOST.append(me+'.a')
                has=rn.random()<.90
                def shut(e):                                                                                              # the next road lies further back, round a bend of the wall: between its front edge and the home at this end less than 1.3 m would stay to walk through. That home gives way like the ones before a stair
                    if not 0<=i+e<n: return False
                    a2=frame(k,a+(i+e+.5)*bay)[0](-e*bay/2,DI[i+e]-reach+.1); o_=at(0,0); r_=math.radians(yw); return (d-2.55)-((a2[0]-o_[0])*math.sin(r_)+(a2[1]-o_[1])*math.cos(r_))<1.3
                for u,w in ((-wd*.245,wd*.47),(wd*.245,wd*.47)):
                    h=0.; below=rd; n0=len(P); d0=len(DR); way=mo and u<0 or shut(1 if u>0 else -1)                                                # way: a stair comes out here. Its homes are drawn like all the others, so that the dice fall the same for the rest, then taken away and given back further down
                    if has:
                        for v in range(min(rn.choice((1,1,2,2,2,3)),3 if w>1.9 else 2)):                      # a box under 1.8 m wide carries one other, not two: 109%
                            hh=rn.uniform(2.43,2.85); dd=2.5+rn.uniform(-.25,.35)*(v>0); x,z=at(u+rn.uniform(-.12,.12)*v,d-dd/2-.05)
                            if y+h+hh>roomy-.25 or y+h+hh>-1.2: break
                            below=add('shell',f'{me}.box{"a" if u<0 else "b"}{v}',(x,y+h+hh/2,z),(w-.1,hh,dd),yw,on=[below],mat=1,col=rn.choice(BOX),em=.42,g=me,dist=DD,strong='timber'); x,z=at(u,d-dd-.05); dress((x,y+h+hh-.12,z),(w+.15,.16,.7),yw,3,rn.choice((TIN,(.24,.12,.08))),dist=DD); h+=hh
                        if rn.random()<.4: wash(lambda p,q_,at=at:at(p,q_),u,y+h-2.2,d-3.0,yw,DD,rn) if h>4 else None
                    all_+=len(P)-n0
                    if way:
                        gone+=len(P)-n0; [IX.pop(q_['id']) for q_ in P[n0:]]; del P[n0:],DR[d0:]
                    else: ROOMS.append(dict(n=len(P)-n0,h=h,below=below,u=u,w=w,at=at,d=d,y=y,yw=yw,top=min(roomy-.25,-1.2),me=me))
                c_=rn.choice(((1.,.80,.50),(1.,.80,.50),(1.,.55,.22),(1.,.14,.40),(.10,.85,.75))); x,z=at(rn.uniform(-2,2),d-3.3); dress((x,y+2.75,z),(.5,.75,.5),yw,13,c_,em=1.8,dist=DD); lamp(x,y+2.75,z,c_,5.,DD,15.)       # a lantern on every plank road, one to a home, high enough to walk under
                if rn.random()<.18: x,z=at(rn.uniform(-2,2),d-2.9); person(x,y,z,rn)      # close to the homes: 1.3 m stay free to the rail
                if i and abs(HY[i]-HY[i-1])>.1: e_=1 if HY[i-1]>HY[i] else -1; x,z=at(-bay/2+e_*.32,d-3.7); dress((x,y0+min(HY[i],HY[i-1])+.1125,z),(.52,.225,1.5),yw,11,(.20,.14,.09),dist=DD)      # half a step
            q+=r
        TOPY.update(NEXT)
    OWED[0]+=gone; rb=random.Random(tag+'back'); rb.shuffle(ROOMS); back=0                                                 # nothing is ever cut below: every home a stair takes comes back on the same roads, on empty places first, then on top of the lowest stacks, never higher than the others
    for deep_,lv_ in ((1,0),(1,1),(1,2),(0,0),(0,1),(0,2)):                                                                # below -75 m first: higher up the terraces come later and need the room for their props
        for r_ in ROOMS:
            if OWED[0]<1 or (r_['y']<=-75.)!=bool(deep_) or r_['n']!=lv_ or lv_>=(3 if r_['w']>1.9 else 2): continue
            hh=min(rb.uniform(2.43,2.85),r_['top']-r_['y']-r_['h'])
            if hh<2.43: continue
            dd=2.5+rb.uniform(-.25,.35)*(lv_>0); u,at,d=r_['u'],r_['at'],r_['d']; x,z=at(u+rb.uniform(-.12,.12)*lv_,d-dd/2-.05)
            r_['below']=add('shell',f"{r_['me']}.box{'a' if u<0 else 'b'}{lv_}",(x,r_['y']+r_['h']+hh/2,z),(r_['w']-.1,hh,dd),r_['yw'],on=[r_['below']],mat=1,col=rb.choice(BOX),em=.42,g=r_['me'],dist=DD,strong='timber'); x,z=at(u,d-dd-.05); dress((x,r_['y']+r_['h']+hh-.12,z),(r_['w']+.15,.16,.7),r_['yw'],3,rb.choice((TIN,(.24,.12,.08))),dist=DD); r_['h']+=hh; r_['n']+=1; OWED[0]-=1; back+=1
    if gone or back: print(f'  {tag}: {all_} homes without the stairs, {gone} in their way, {back} given back, {all_-gone+back} now; still owed {OWED[0]}')
pegs('coffin','W',-196,-41,[-166,-157,-150,-136.54,-126,-118,-110,-100,-91.46,-79,-66,-57,-43.54,-32,-20,-10])
tones((.34,.30,.27),(.28,.25,.23),(.40,.36,.32)); run('cofq','W',0,-196,-41,[-186,-173],(.3,.7,0,0),0,.4); tones()
for q in range(9): x,z=B['W'].at(at_z('W',-180+q*16),front('W',at_z('W',-180+q*16),-180)-.3); dress((x,-172.2,z),(2.6,1.6,.4),B['W'].yaw(at_z('W',-180+q*16)),13,PALE,em=.9,dist=10); glow(x+1.5,-173,z,PALE,5)

places.use(globals()); places.med_store(MEDS,-43.54)
# ==== 2b. Hum Street: the switch hall, its cabinets twenty metres high behind the arches, and the cables that leave it ==
for i,(at,yw,w) in enumerate(portal('switch','E',SWITCH,4,-186,-156,2.8,(.26,.29,.31),bolt=False)):
    for d,h in ((3.5,28.8),(8.,28.8)):
        for u in (-w*.27,w*.27): x,z=at(u,d); cb_=add('shell',f'd.switch.cab{i}.{d}.{u:.0f}',(x,-186+11.4,z),(w*.40,22.8,1.6),yw,on='rock',mat=3,col=(.13,.17,.18),g='d.switch',strong='steel',cut=(6.,8.,6.)); add('shell',f'd.switch.cabtop{i}.{d}.{u:.0f}',(x,-163.2+(h-22.8)/2,z),(w*.40,h-22.8,1.6),yw,on=[cb_],mat=3,col=(.13,.17,.18),g='d.switch',strong='steel')      # in two, with its joints at the height of the piers' joints beside it: walls cast together whose joints lie at different heights read too stiff
        for y in np.arange(-184,-186+h-1,1.9):
            x,z=at(0,d-.86); dress((x,y,z),(w*.92,.12,.05),yw,13,VIOLET if (i+int(y))%3 else (.1,.95,.8),em=1.3)
    x,z=at(0,1.6); glow(x,-178,z,VIOLET,12,26.); glow(x,-164,z,(.2,.9,.9),8,22.)
stack('d.switchup',B['E'],SWITCH,SWITCH+4*BAY,[-156,-149,-138,-126],lambda s:front('E',s,-185),lambda s,y:inv('E',s,max(y,-185)),bay=BAY*.8,style=mx('sw',(.3,.1,.6,0)),lit=.3,first_on='d.switch.roof0',grp='d.switch')
for y in (-165,-143,-118,-104,-87,-64,-41,-20):                                                                          # the cables: five thick lines looped along the whole street
    P_=[]
    for z in np.arange(-194,-42,9.): s=at_z('E',z); P_.append((B['E'].at(s,front('E',s,y)-1.5),z))
    for q in range(4):
        for ((a,b_),_),((c,d),_) in zip(P_,P_[1:]): m=((a+c)/2,(b_+d)/2); sag=.9+.25*q; r=(.34,.24,.24,.16)[q]; cl=((.05,.05,.055),(.24,.08,.05),(.05,.05,.055),(.10,.12,.14))[q]; pipe((a,y-q*.75,b_),(m[0],y-q*.75-sag,m[1]),r,cl,3); pipe((m[0],y-q*.75-sag,m[1]),(c,y-q*.75,d),r,cl,3)
for n_,(z,j) in enumerate(((-176,0),(-130,1),(-70,1),(-160,2),(-88,2))):                                                    # transformers on the open street ends
    s=at_z('E',z); at,yw=frame('E',s); y=TOPS['E'][j]; d=front('E',s,y+1)+2.2
    if not blocked('E',s,5,y,y+6): x,z_=at(0,d); [pipe((x,y+.6+u*1.9,z_),(x,y+2.2+u*1.9,z_),1.15-.15*u,(.20,.25,.26),3) for u in (0,1,2)]; glow(x-2,y+4,z_,VIOLET,7)

# ==== 2c. the gate: the gate foundry under the last street, the steel gate, the lip foundry behind it ====================
for i,(at,yw,w) in enumerate(portal('hearth','W',HEARTH,3,-186,-160,2.8,(.25,.17,.13),rib=5.,bolt=False,leg='line.W1.leg-1.0',aside={1:-1.5,2:1.},turn={1:90.})):      # its second pier stands square to the railway's foot: 1.5 m clear between them, the way to the top of the gate stair
    if i==0: a_,b_=P[IX['d.hearth.f1']],P[IX['line.W1.foot1']]; print('hearth: clear beside the railway foot',round(a_['c'][0]-1.4-b_['c'][0]-b_['size'][2]/2,2),'m')
    x,z=at(0,10.); dress((x,-176,z),(w-3,16,.5),yw,13,EMBER,em=.75); x,z=at(0,5); glow(x,-179,z,EMBER,16,30.); glow(x,-166,z,EMBER,8,22.)
    for u in (-1.8,1.8): x,z=at(u,4.); pipe((x,-164,z),(x,-176.5,z),.10,(.1,.1,.1),3)
    x,z=at(0,4.); pipe((x,-179.6,z),(x,-176.6,z),1.7,(.16,.12,.10),3); dress((x,-176.4,z),(2.6,.3,2.6),yw,13,(1.,.55,.15),em=3.)
    x,z=at(0,-3.4); dress((x,-159.2+4.6,z+0),(w*.7,1.1,.2),yw,13,GOLD,em=1.5); glow(x,-155.5,z,GOLD,10,22.)
stack('d.last',B['W'],HEARTH,HEARTH+BAY,[-160,-150,-140],lambda s:front('W',s,-185),lambda s,y:inv('W',s,max(y,-185)),bay=BAY,style=mx('last',(.2,.8,0,0)),lit=.75,first_on='d.hearth.roof0',grp='d.hearth')      # the last street: gaming houses, all gold
VOID.append((-150,-100,-186,-162,-40,-13,.95,.45,.15))
GX,_,GZ=K.GATE; GZ-=6.3                                                                                      # six metres north of the head of the stair, where both jambs have rock under them
add('foundation','d.gate.foot-1',(GX-8.3,-187.4,GZ-9.5),(5.,2.8,8.),0,on='rock',col=(.24,.22,.21),g='d.gate',dist=11); add('wall','d.gate.jamb-1',(GX-8.3,-176.,GZ-9.5),(3.,20.,5.),0,on=['d.gate.foot-1'],col=(.24,.22,.21),g='d.gate',dist=11)
GL=P[IX['line.W1.leg-1.0']]; GE=GL['c'][0]-GL['size'][0]/2; add('beam','d.gate.head',((GX-9.8+GE)/2,-164.2,GZ-9.5),(GE-GX+9.8,3.6,5.),0,on=['d.gate.jamb-1','line.W1.leg-1.0','line.W1.leg-1.1'],col=(.24,.22,.21),g='d.gate',dist=11)      # the railway's leg is the gate's east jamb
dress((GX,-176.3,GZ-7.6),(13.4,19.2,1.),0,3,(.22,.13,.10),dist=11)
for y in np.arange(-182.9,-167,3.2): dress((GX,y,GZ-8.3),(13.4,.5,.5),0,3,(.30,.17,.12),dist=11)
for q in range(-6,7,3): [DR.append((4,(GX+q,y,GZ-8.7),(.28,.28,.2),0,3,(.36,.24,.18),0,(),11,None)) for y in np.arange(-182.9,-167,3.2)]
glow(GX,-172,GZ-14,GOLD,12,24.)
SH=(-141.,-111.,50.,82.)                                                                                                  # the cold foundry on the lip: a saw-tooth shed on steel, four bays by four, its feet well back from the drop
for i in range(5):
    for k_ in range(5):
        x,z=SH[0]+2.5+6.5*i,SH[2]+8.*k_; add('column',f'd.lip.c{i}.{k_}',(x,-176.9,z),(.9,18.2,.9),0,on='rock',col=(.16,.12,.10),g='d.lip',tm='steel')
        if i: add('beam',f'd.lip.bx{i}.{k_}',(x-3.25,-166.9,z),(6.5,1.8,.7),0,on=[f'd.lip.c{i-1}.{k_}',f'd.lip.c{i}.{k_}'],mat=3,col=(.16,.12,.10),g='d.lip',tm='steel')
        if k_: add('beam',f'd.lip.t{i}.{k_}',(x,-166.9,z-4.),(8.,1.8,.7),90,on=[f'd.lip.c{i}.{k_-1}',f'd.lip.c{i}.{k_}'],mat=3,col=(.16,.12,.10),g='d.lip',tm='steel')
for i in range(4):
    for k_ in range(4): x,z=SH[0]+2.5+6.5*i+3.25,SH[2]+8.*k_+4; add('slab',f'd.lip.roof{i}.{k_}',(x,-165.8,z),(6.5,.4,8.),0,on=[f'd.lip.t{i}.{k_+1}',f'd.lip.t{i+1}.{k_+1}'],mat=3,col=TIN,g='d.lip',tm='steel'); dress((x,-164.,z-2.2),(6.4,3.4,.2),0,9,(.2,.2,.2),em=.15); dress((x,-164.1,z+.6),(6.6,.25,6.6),0,3,(.20,.13,.10))
for i,(x,z) in enumerate(((-107.,69.5),(-130.,45.),(-102.5,84.5))):                                                      # two of them stood in the rafts of the Well tower until 22 December
    h=(66.,58.,60.)[i]
    if ground(x,z)<-185: add('foundation',f'd.stack{i}.pad',(x,-187.3,z),(9.,2.8,9.),0,on='rock',col=STONE,g=f'd.stack{i}',tm='rc'); add('column',f'd.stack{i}',(x,(-185.9-186+h)/2,z),(5.,h-.1,5.),0,on=[f'd.stack{i}.pad'],col=(.30,.17,.13),g=f'd.stack{i}',tm='brick'); pipe((x,-186,z),(x,-186+h+1,z),2.75,(.32,.17,.12)); dress((x,-186+h-2,z),(6.4,1.,6.4),0,0,(.22,.14,.12)); glow(x,-186+h+2,z,EMBER,8,20.)
for q,z in enumerate((92,116,141,168,196,222)):                                                                           # flues: brick pipes that climb the whole west wall
    s=at_z('W',z)
    for y0,y1 in ((-186,-140),(-140,-70),(-70,-3)): a,b_=B['W'].at(s,front('W',s,y0+1)-1.6),B['W'].at(s,front('W',s,y1-1)-1.6); pipe((a[0],y0,a[1]),(b_[0],y1,b_[1]),1.25,(.34,.18,.12)); [dress(((a[0]+(b_[0]-a[0])*t),y0+(y1-y0)*t,(a[1]+(b_[1]-a[1])*t)),(3.2,.7,3.2),B['W'].yaw(s),3,(.16,.12,.10)) for t in (.1,.3,.5,.7,.9)]
    glow(a[0]+2,-100+q*9,a[1],EMBER,7,18.)

places.use(globals()); places.pump_shaft(HEARTH+1.5*BAY)                                                                  # the one way up from the river
# ==== 2d. the lid over the lower river, and the Black Streets under it: seven streets a side, on the feet of the arches ==
LIDC=os.environ.get('LIDC','cast'); LID=-185.; SPR=-196.7; ST7=[-237.3,-232.,-224.,-218.,-211.,-205.,-199.]; DARK=(.055,.055,.06)
LINE_=list(near_line(GORGE,8.,MOUTH+1,243))
YW_=np.degrees(np.unwrap(np.radians([l[2] for l in LINE_]))); LINE_=[(x,z,float(np.average(YW_[max(0,n-2):n+3],weights=[(1,2,3,2,1)[k-n+2] for k in range(max(0,n-2),min(len(LINE_),n+3))]))) for n,(x,z,_) in enumerate(LINE_)]      # where the river bends, five arches share the turn, so that no two of them stand in each other
def uv_(n,v): x,z,yw=LINE_[n]; r=math.radians(yw); return x+v*math.sin(r),z+v*math.cos(r),math.cos(r),-math.sin(r)
def edge_(n,v):
    """how far the deck of arch n reaches along the river at v across it, back and forward: to the middle between it and its neighbours"""
    x,z,ux,uz=uv_(n,v); out=[]
    for m,d in ((n-1,-4.02),(n+1,4.02)): out.append(d if not 0<=m<len(LINE_) else ((uv_(m,v)[0]-x)*ux+(uv_(m,v)[1]-z)*uz)/2)
    return out
for n_,(x,z,yw) in enumerate(LINE_):
    r=math.radians(yw); at=lambda u,v,x=x,z=z,r=r:(x+u*math.cos(r)+v*math.sin(r),z-u*math.sin(r)+v*math.cos(r)); g='d.lid'; west=1 if at(0,1)[0]<x else -1; far=[GW,GW]; 
    if z<78: far[west>0]=GW+STAIRW                                                                                         # over the stair from the gate the span is 34 m, else 28
    fb=list(far)
    for e in (-1,1):                                                                                                      # where the river bends the rock stands further back: the arch reaches on until its whole foot has rock under it
        d_=sock(lambda u,d,e=e,at=at:at(u,e*d),0.,far[e>0],SPR-.1,2.1,3.6,9.)
        if d_>far[e>0]+.05: print(f'lid arch {n_} reaches {d_-far[e>0]:.1f} m further on side {e}'); far[e>0]=d_
    for e in (-1,1):
        if fb[e>0]==GW: px,pz=at(0,e*(GW-1.6)); add('wall',f'd.lid.foot{n_}.{e}',(px,(SLOT+SPR-.3)/2,pz),(3.2,SPR-.3-SLOT,4.),yw+90,on='rock',col=(.20,.19,.18),g=g,dist=26)
    a,b_=at(0,-far[0]),at(0,far[1]); L=sum(far); o_=(far[1]-far[0])/2; feet=[f'd.lid.foot{n_}.{e}' for e in (-1,1) if fb[e>0]==GW]; raw=[dict(kind='arch',mat='rc',**{'from':[*(lambda q:(q[0],SPR,q[1]))(at(0,-far[0]-1.9))],'to':[*(lambda q:(q[0],SPR,q[1]))(at(0,far[1]+1.9))]},rise=9.,size=[4.,3.],parts=12,weight=24.5*(L*(-186.2-SPR+1.5)-math.pi/2*(L/2-3.)*8.)/((L+3.8)*(1+8/3*(9./(L+3.8))**2)*3.))]; near_=[n_+a_ for a_ in (-2,-1,1,2)]
    for e in (-1,1):
        f_=far[e>0]
        for nm_,w_,m_,top_ in (('ledge',1.9,.95,SPR-.2),('bank',13.,8.4,LID-1.2)): qx,qz=at(0,e*(f_+m_)); raw.append(dict(id=f'rock.lid{n_}.{e}.{nm_}',group=f'rock.lid{n_}',kind='ground',mat='rock',mid=[qx,(top_-262)/2,qz],size=[8.,top_+262,w_],yaw=yw))
    add('arch',f'd.lid.arch{n_}',((a[0]+b_[0])/2,(SPR-1.5+-186.2)/2,(a[1]+b_[1])/2),(L,-186.2-SPR+1.5,4.),yw+90,on=feet+['rock'],col=(.22,.21,.20),arch=(L/2-3.,0,8.),g=g,dist=26,raw=raw,lean=[f'rock.lid{n_}.*'],clear=[f'rock.lid{a_}.*' for a_ in near_])      # each end sits on a ledge and pushes against a shoulder cut upright in the rock: it presses, nothing holds it by its skin
    S_=L+3.8; ids=[f'd.lid.arch{n_}']
    for m_ in (1,2,3,4,5,7,8,9,10,11):
        u_=m_/12; v_=o_-S_/2+S_*u_; y_=SPR+4*9.*u_*(1-u_)+1.35; h_=LID-1.2-y_
        if h_>.3: qx,qz=at(0,v_); ids.append(add('wall',f'd.lid.post{n_}.{m_}',(qx,y_+h_/2,qz),(4.,h_,S_/12-.02),yw,on=[f'd.lid.arch{n_}'],lean=[f'd.lid.deck{n_}.*'] if LIDC=='rest' else [],col=(.22,.21,.20),g=g,dist=26))
    vv_=[o_-(L+4.6)/2+{13:1.05,11:.6}.get(n_,0.),*(o_-S_/2+S_*m_/12 for m_ in (3.5,6,8.5)),o_+(L+4.6)/2]; wu_=[]      # two decks end short of a landing's fin that stands in their way
    for q_ in range(4):                                                                                                   # the deck is cast in one with its posts, in four lengths across the river that press on each other, so that the arch can move under it; each length is just as wide as the room between its neighbours
        E_=[edge_(n_,v_) for v_ in (vv_[q_]+.01,vv_[q_+1]-.01)]; a0,a1=max(e_[0] for e_ in E_)+.02,min(e_[1] for e_ in E_)-.02; wu_.append((a0,a1)); qx,qz=at((a0+a1)/2,(vv_[q_]+vv_[q_+1])/2); le_=vv_[q_+1]-vv_[q_]      # the four lengths press on each other: the bank pushes both ends inward, 0.7 to 2.8 MN more than friction holds (air check, 22 December). They only press, so the arch can still move under them
        add('slab',f'd.lid.deck{n_}.{q_}',(qx,LID-.6,qz),(a1-a0,1.2,le_),yw,on=ids,lean=(ids if LIDC=='rest' else [])+[f'rock.lid{n_}.*',f'd.lid.deck{n_}.*'],clear=[f'd.lid.deck{a_}.*' for a_ in near_]+['land.*']+[f'd.lid.post{n_}.{m_}' for m_ in range(1,12) if (0 if m_<3.5 else 1 if m_<6 else 2 if m_<8.5 else 3)!=q_],mat=2,col=PAVE,g=g,dist=10,walk=True)
        qx,qz=at((E_[0][1]+E_[1][1])/2,(vv_[q_]+vv_[q_+1])/2); dress((qx,LID-.01,qz),(.9,.06,le_),yw,2,PAVE,dist=10)      # a plate over the joint
    for e in (-1,1):
        rn=random.Random(f'lid{n_}{e}'); low=50<z<83; h=rn.choice((3.,4.6)) if low else rn.choice((5.8,8.6,8.6)); hx,hz=at(0,e*(GW-2.8)); 
        if not free(hx,hz,3.2,-179.9,LID+h,-9) and z>50: h=0      # asked from -179.9 up: below -180 free() keeps the whole bed of the river clear, and so no house ever stood on its lid
        if n_==0: h=0                                                                                                     # the river's open mouth, and the view of it from the start
        if h: add('shell',f'd.lid.home{n_}.{e}',(*at(sum(wu_[0 if e<0 else 3])/2,e*(GW-2.8))[:1],LID+h/2,at(sum(wu_[0 if e<0 else 3])/2,e*(GW-2.8))[1]),(min(7.2,wu_[0 if e<0 else 3][1]-wu_[0 if e<0 else 3][0]-.1),h,6.2),yw,on=[f'd.lid.deck{n_}.{0 if e<0 else 3}'],clear=['d.lid.home*'],mat=1,col=rn.choice(HOME),em=.5,g=f'd.lid.home{n_}.{e}',dist=10,strong='rc_old')
        if h: P[IX[f'd.lid.home{n_}.{e}']]['live']=2.*max(1,round(h/2.95)); sx,sz=at(0,e*(GW-6.05)); dress((sx,LID+1.5,sz),(6.8,3.,.25),yw,8,WOOD,p=(3.4,),dist=10,seed=n_); grow(lambda u,d,e=e,at=at:at(u,e*(GW-5.9-6+d)),7,LID+3,LID+h,6.,yw,10,rn,1.2,1.4); c=rn.choice(NEON); lx,lz=at(rn.uniform(-3,3),e*(GW-7.4)); glow(lx,LID+3.2,lz,rn.choice((c,(1.,.6,.28))),6,16.,10)
        if h and rn.random()<.5: dress((lx,LID+4.6,lz),(1.2,3.4,.2),yw+90,4,c,dist=10,seed=n_*3)
        for j,y in enumerate(ST7):                                                                                        # under the lid: a slab from foot to foot, homes cut in the rock behind it, no light but the ghost lamps
            mx_,mz_=at(4.,e*(GW-1.9));
            if fb[e>0]!=GW: continue
            if z<238:                                                                                                     # the street runs in front of the feet of the arches, two metres wide, and goes back to the homes in the rock between them
                lx_,lz_=at(0,e*(GW-4.2)); add('slab' if j else 'foundation',f'd.black.{n_}.{e}.{j}.lane',(lx_,y-(.3 if j else 1.45),lz_),(3.98,.6 if j else 2.9,2.),yw,on=[f'd.lid.foot{n_}.{e}'] if j else 'rock',clear=[w_ for a_ in near_ for w_ in (f'd.lid.foot{a_}.*',f'd.black.{a_}.*',f'rock.lid{a_}.*')] if j else ['d.lid.foot*','d.black.*','rock.lid*'],mat=2,col=(.12,.12,.125),g=g,dist=26,walk=True)
                p0_=at(0,e*(GW-2.6)); x2,z2,yw2=LINE_[n_+1] if n_+1<len(LINE_) else (*at(8.,0),yw); r2=math.radians(yw2); p1_=(x2+e*(GW-2.6)*math.sin(r2),z2+e*(GW-2.6)*math.cos(r2)); mx_,mz_=(p0_[0]+p1_[0])/2,(p0_[1]+p1_[1])/2; wd_=math.dist(p0_,p1_)-4.05; ym_=yw+((yw2-yw+180)%360-180)/2      # where the river bends, the inner street is narrower than the gap was drawn
                if wd_>.8 or j: add('slab' if j else 'foundation',f'd.black.{n_}.{e}.{j}',(mx_ if not j else at(4.,e*(GW-2.6))[0],y-(.3 if j else 1.45),mz_ if not j else at(4.,e*(GW-2.6))[1]),(4. if j else wd_,.6 if j else 2.9,5.2),yw if j else ym_,on=[f'd.lid.foot{n_}.{e}'] if j else 'rock',clear=[w_ for a_ in near_ for w_ in (f'd.lid.foot{a_}.*',f'd.black.{a_}.*',f'rock.lid{a_}.*')] if j else ['d.lid.foot*','d.black.*','rock.lid*'],mat=2,col=(.12,.12,.125),g=g,dist=26,walk=True)
            fx,fz=at(4.,e*(GW-.1)); dress((fx,y+1.9,fz),(4.6,3.6,.5),yw,1,DARK,em=.02,dist=26,seed=n_*11+j); fx,fz=at(4.,e*(GW-5.15)); j==0 and (n_,e) in ((3,-1),(17,1)) and [add('foundation',f'd.black.{n_}.{e}.0.wet{k_}',(*at(2.2+k_*.36,e*(GW-5.95))[:1],(-240.2-237.3-(k_+1)*.2)/2,at(2.2+k_*.36,e*(GW-5.95))[1]),(.36,2.9-(k_+1)*.2,1.5),yw,on='rock',clear=['d.black.*'],mat=0,col=STONE,g=g,dist=26,walk=True) for k_ in range(6)]      # steps down to the water
            (j or (n_,e) not in ((3,-1),(17,1))) and dress((fx,y+.5,fz),(8.,1.,.08),yw,3,(.07,.07,.075),t=3,p=(1.7,0),dist=26)
            if (n_*3+j*5+(e>0))%23==0: fx,fz=at(2.,e*(GW-3.)); dress((fx,y+1.6,fz),(.35,.5,.35),yw,13,PALE,em=2.2,dist=6); lamp(fx,y+1.8,fz,PALE,4.5,6,15.)
VOID.append((-76,-48,-240,-187,46,150,.12,.13,.16))
for q in range(6):
    z=17+q*4.; y0=max(SLOT,FLOOR-(z-16)*54/58.)-.6; post='rock'
    if y0>=-190: post=add('foundation',f'd.bars.seat{q}',(-95.,-188.85,z),(2.4,2.3,2.4),0,on='rock',col=STONE,g='d.bars',dist=11)
    else: pw_=round(1.1+.055*(-188.4-y0),2); post=add('column',f'd.bars.post{q}',(-95.,(y0-2.-187.7)/2,z),(pw_,-187.7-y0+2.,pw_),0,on='rock',mat=3,col=(.15,.12,.10),g='d.bars',dist=11,raw=[dict(kind='ground',mat='rock',id=f'rock.barpost{q}',group=f'rock.barpost{q}',mid=[-95.6,(y0-262)/2,z],size=[4.,y0+262,3.]),dict(kind='column',mat='steel',id=f'd.bars.post{q}',group=f'd.bars.post{q}',mid=[-95.,(y0-187.7)/2,z],size=[pw_,-187.7-y0,pw_],weight=78.5*(-187.7-y0+2.)/(-187.7-y0),bolt=f'rock.barpost{q}')])
    add('bridge',f'd.bars.{q}',(-79.,-186.95,z),(34.,1.5,.45),180,on=['rock']+([post] if post!='rock' else []),mat=3,col=(.15,.12,.10),g='d.bars',dist=11,tm='steel',peg=2.,strong='steel')      # the bars over the open mouth
for q in range(28): pipe((-94+q+.5,-240,45.4),(-94+q+.5,-188.6,45.4),.13,(.16,.12,.10),3)                                     # and the rack that stands in the river itself

places.fall_climb()
# ==== 2e. the First Station: a nave of stone piers under six metres of roof, the river running over it ====================
N0,N1=-173.,-47.; NZ=np.arange(-170.75,-46,8.5); NX=(-68.6,-59.5,-46.5,-37.4)
for i,z in enumerate(NZ):
    for k_,x in enumerate(NX): add('column',f'd.nave.p{i}.{k_}',(x,-224.5,z),(3.6,43.,3.6),0,on='rock',col=(.33,.30,.26),g='d.nave',dist=6)
    for k_ in range(3): x=(NX[k_]+NX[k_+1])/2; add('slab',f'd.nave.roof{i}.{k_}',(x+(-.9 if k_==0 else .9 if k_==2 else 0),-200.,z),(NX[k_+1]-NX[k_]+(1.8 if k_!=1 else 0),6.,8.5),0,on=[f'd.nave.p{i}.{k_}',f'd.nave.p{i}.{k_+1}'],col=(.28,.26,.23),g='d.nave',dist=6,rho=102.)      # its own 24.5, and on its 6 m the 11 m of rock above it and 180 kPa from river, houses and stairs: 24.5+(11*26+180)/6
for q,z in enumerate((-153.75,-119.75,-85.75)):                                                                                  # three iron wheels, thirty metres across, in a line down the middle
    cy=-230.5
    for i in range(28): a0,a1=2*math.pi*i/28,2*math.pi*(i+1)/28; [pipe((-53+e*2.2,cy+15*math.sin(a0),z+15*math.cos(a0)),(-53+e*2.2,cy+15*math.sin(a1),z+15*math.cos(a1)),.45,(.17,.10,.07),3) for e in (-1,1)]; dress((-53,cy+14.4*math.sin(a0),z+14.4*math.cos(a0)),(4.4,.22,2.),0,3,(.20,.13,.09),dist=6)
    for i in range(8): a0=2*math.pi*(i+.3)/8; pipe((-53,cy,z),(-53,cy+15*math.sin(a0),z+15*math.cos(a0)),.32,(.16,.10,.07),3)
    br_=[add('beam',f'd.nave.bear{q}.{k_}',(x_,cy-1.5,z),(1.4,1.6,2.4),0,on=[f'd.nave.p{2+4*q}.{k_}'],mat=0,col=(.33,.30,.26),g='d.nave',dist=6) for k_,x_ in ((1,-57.),(2,-49.))]
    add('beam',f'd.nave.axle{q}',(-53,cy,z),(9.3,1.4,1.4),0,on=br_,clear=['d.nave.p*'],mat=3,col=(.14,.11,.09),g=f'd.nave.axle{q}',dist=6,tm='steel',rho=77.)      # the axle lies on two brackets of the piers and carries the whole wheel: rims 620 kN, paddles 380, spokes 220, its own tube 190, together 1,410 kN over 18.2 m3
    [pipe((x_-.35,cy,z),(x_+.35,cy,z),1.15,(.10,.085,.075),3) for x_ in (-57.,-49.)]; glow(-50,cy+10,z+4,(1.,.6,.25),10,30.,6); glow(-56,cy-6,z-5,(1.,.6,.25),8,26.,6)
dress((-53,-244.9,-116),(33,.4,108),0,7,(.012,.02,.022),dist=6)
for i in range(15): z=-170.+8.25*i; add('column',f'd.nave.leg{i}',(-50.3,-244.8,z),(2.6,2.4,.9),0,on='rock',mat=0,col=(.20,.19,.17),g='d.nave.leg',dist=6)      # the walk through the hall stands over the water on low trestles, down to the floor of the cave
for i in range(14): z=-170.+8.25*(i+.5); add('slab',f'd.nave.walk{i}',(-50.3,-243.2,z),(3.,.8,8.23),0,on=[f'd.nave.leg{i}',f'd.nave.leg{i+1}'],mat=2,col=(.24,.17,.11),g='d.nave.walk',dist=6,walk=True)
wd_=[add('wall',f'd.nave.wood{nm_}',((x0_+x1_)/2,-236.,-59.),(x1_-x0_,20.,.9),0,on='rock',mat=11,col=WOOD,g='d.nave.wood',dist=6,tm='timber',clear=['d.nave.walk*']) for nm_,x0_,x1_ in (('a',-69.,-52.15),('b',-48.65,-37.))]; add('wall','d.nave.woodc',(-50.4,(-239.4-226.)/2,-59.),(3.5,13.4,.9),0,on=wd_,mat=11,col=WOOD,g='d.nave.wood',dist=6,tm='timber',clear=['d.nave.walk*']); glow(-53,-238,-62,(1.,.62,.30),14,30.,6)      # the walkway goes through it
for z in np.arange(-168,-60,8.5):
    for x in (-57.6,-48.4): dress((x,-236.8,z),(.4,.9,.4),0,13,(1.,.66,.32),em=3.,dist=6); lamp(x,-236.8,z,(1.,.62,.30),7,6,20.)

places.cable_shaft(); DRAINS=places.drains(); places.freight_yard()
places.flood_wall([(-147.,78.),(-96.5,78.)],[(-128.,78.)]); places.flood_wall([(-49.,78.),(100.,78.),(149.,77.)],[(-22.,78.),(38.,78.),(124.,77.)],n=20)
q_=P[IX['d.flood5.foot']]; q_['c'],q_['size']=(-102.15,q_['c'][1],q_['c'][2]),(5.5,q_['size'][1],q_['size'][2])      # the end of the Lid's third arch sits in the rock under the last 2.9 m of this wall: no foot there, the wall reaches over it
places.shut_lid(78.); places.shut_stairs(('Wgorge0','Wbowl0','Egorge0','Ebowl0')); places.kiu()      # the lip and the riverside are shut on every side. The pump shaft is the one way up
# ==== 2f. Riverside: quays with flood doors, humped bridges, fish stalls, low lanes, and a road on legs with courts under it
FL=-180.4                                                                                                                 # the flood line painted on every house
for n_,(x,z,yw) in enumerate(near_line(RIVER,11.,-184,-2)):
    r=math.radians(yw)
    for e in (-1,1):
        f=lambda u,v:(x+u*math.cos(r)+e*v*math.sin(r),z-u*math.sin(r)+e*v*math.cos(r)); cx,cz=f(0,RIVW+2.4)
        if not free(cx,cz,1.,-185.9,-178,0): continue
        for q in (-1,1): u_=f(q*5.,RIVW+2.4); add('column',f'd.flood.{n_}.{e}.{q}',(u_[0],-181.6,u_[1]),(.8,8.8,1.2),yw,on='rock',col=(.20,.18,.17),g=f'd.flood.{n_}.{e}',dist=10,tm='steel')
        add('beam',f'd.flood.{n_}.{e}.top',(cx,-176.7,cz),(11.,1.,1.4),yw,on=[f'd.flood.{n_}.{e}.{q}' for q in (-1,1)],col=(.20,.18,.17),g=f'd.flood.{n_}.{e}',dist=10,tm='steel'); dress((cx,-178.9,cz),(9.6,3.4,.35),yw,3,(.30,.16,.11),dist=10); dress((cx,-177.6,cz),(9.6,.35,.5),yw,13,NEON[(n_*2+(e>0))%3],em=1.6,dist=10); lx,lz=f(0,RIVW+1.); glow(lx,-180,lz,NEON[(n_*2+(e>0))%3],9,20.,10); qx,qz=f(0,RIVW+.4); dress((qx,-186.4,qz),(11.,2.2,.9),yw,0,STONE,dist=10)
        rn=random.Random(f'fish{n_}{e}')
        for u in (-3.4,0,3.4): sx,sz=f(u,RIVW+3.6); dress((sx,-185.2,sz),(2.6,1.2,1.4),yw,11,WOOD,dist=10); dress((sx,-182.9,sz),(3.3,.1,2.4),yw,14,rn.choice(((.5,.06,.05),(.1,.2,.28),(.4,.26,.06))),em=.2,dist=10); person(sx,-186,sz+1.2,rn)
for q,(xa,xb,z) in enumerate(((-55.5,-37.,-160.),(-56.5,-38.,-112.),(-59.,-41.,-82.),(-76.,-55.,-36.))):
    arc_bed=lambda x_:min(-188.7,min(float(ground(x_+u*.17,z+v*.22)) for u in range(-10,11) for v in range(-10,11))-.1)      # down to the lowest point of the river bed under them: at -188.7 two of the feet hung over water with a quarter and two fifths of their bed
    fe=[add('foundation',f'd.arc{q}.foot{e_}',(x_,(-186.1+arc_bed(x_))/2,z),(3.4,-186.1-arc_bed(x_),4.4),0,on='rock',col=STONE,g=f'd.arc{q}',dist=10) for e_,x_ in enumerate((xa,xb))]; arcbridge(f'd.arc{q}',(xa,z),(xb,z),-182.2,3.6,3.2,.8,fe,covered=q==1,dist=10)
ROAD=[(45,-196),(45,-168),(49,-142),(48,-112),(51,-84),(60,-56),(71,-24),(80,6),(93,34),(103,62),(98,84),(76,86),(58,96)]
for x,z in ROAD: PLACED.append((x,z,4.5,-176.5,-160))
viaduct('d.legs',ROAD,-173.,6.4,dist=10,th=1.8)
for q in [q for q in P if q['id'].startswith('d.legs.haunch')]:                                                          # no solid arch under the deck: two curved steel ribs, ornament that carries nothing. Their weight, 2.4 kN on each metre, is counted in the deck
    a=math.radians(q['yaw']); L_,h_,w_=q['size']; y_=q['c'][1]+h_/2; pt_=lambda t_,e: (q['c'][0]+(t_-.5)*L_*math.cos(a)+e*w_*.5*math.sin(a),y_-.2-h_*.9*(2*t_-1)**2,q['c'][2]-(t_-.5)*L_*math.sin(a)+e*w_*.5*math.cos(a))
    for e in (-1,1):
        for k_ in range(8): pipe(pt_(.04+.115*k_,e),pt_(.04+.115*(k_+1),e),.17,(.30,.15,.10),3)
    s_=P[IX[q['id'].replace('haunch','span')]]; s_['rho']=11.+2.4/(s_['size'][1]*s_['size'][2])      # the deck is a hollow box: top 30 cm, bottom 25, two webs of 35, with its cross walls 11 kN/m3 over the whole outline. As a solid slab 1.8 m thick (24.5) its ends sheared at 140%
P[:]=[q for q in P if not q['id'].startswith('d.legs.haunch')]; IX.clear(); IX.update({q['id']:i for i,q in enumerate(P)})
for (xa,za),(xb,zb) in ((ROAD[0],ROAD[1]),(ROAD[-1],ROAD[-2])):                                                          # at its two ends the road shows that it is hollow: top 30 cm, bottom 25, two webs of 35, dark between them, and a cross wall with a man-hole two metres in
    a_=math.atan2(-(zb-za),xb-xa); al=(math.cos(a_),-math.sin(a_)); ac=(math.sin(a_),math.cos(a_)); yw_=math.degrees(a_); pt_=lambda d_,u_,y_:(xa+al[0]*d_+ac[0]*u_,y_,za+al[1]*d_+ac[1]*u_)
    dress(pt_(-.02,0,-173.925),(.03,1.25,5.7),yw_,0,(.012,.012,.014),dist=10); dress(pt_(-.05,0,-173.925),(.05,1.25,.12),yw_,3,(.17,.13,.10),dist=10)
    for u_ in (-2.85,2.85): dress(pt_(-.10,u_*1.03,-173.925),(.16,1.25,.35),yw_,0,CONC,dist=10)
    dress(pt_(-.10,0,-173.15),(.16,.3,6.4),yw_,0,CONC,dist=10); dress(pt_(-.10,0,-174.675),(.16,.25,6.4),yw_,0,CONC,dist=10)
# the way from the road on legs to the landing of the gorge stair at -172.7: a deck on one pier of its own between the road and the stair's street, whose head reaches out over the street in two steps, 3 cm clear of the stair. Until 22 December it stood on four thin posts, two of them on the stair's street, and they swayed over
gx0,gx1,gz=52.75,61.05,-99.8; k_=dict(on=None,col=CONC,g='d.legs.way',dist=10); o_='rock'
for n_,kd_,x0_,x1_,y0_,y1_,w_ in (('foot','foundation',52.9,56.4,-188.,-186.,4.2),('0','wall',53.2,56.4,-186.,-176.2,2.2),('head0','beam',53.2,58.,-176.2,-175.,2.6),('head1','beam',53.2,59.6,-175.,-173.8,3.2)): o_=add(kd_,'d.legs.waypier.'+n_,((x0_+x1_)/2,(y0_+y1_)/2,gz),(x1_-x0_,y1_-y0_,w_),0,**dict(k_,on=[o_])); 
cp_=[o_]
add('slab','d.legs.waylip',(52.185,-172.95,gz),(1.13,.1,3.9),0,on=['d.legs.way'],clear=['d.legs.span*'],mat=3,col=(.30,.27,.22),g='d.legs.way',dist=10,tm='steel',walk=True)      # a steel plate on the deck's end, over the joint, for the road runs off at a slant here
add('slab','d.legs.way',((gx0+gx1)/2,-173.35,gz),(gx1-gx0,.9,4.),0,on=cp_,clear=['d.legs.span*','rise.*'],mat=2,col=PAVE,g='d.legs.way',dist=10,walk=True); [dress(((gx0+gx1)/2,-172.35,gz+e_*1.95),(gx1-gx0,1.1,.08),0,3,(.10,.10,.11),t=3,p=(1.7,0),dist=10) for e_ in (-1,1)]; glow((gx0+gx1)/2,-170.8,gz,(1.,.7,.4),4,12.,10)
for a,b_ in zip(ROAD,ROAD[1:]):
    for t in (.2,.4,.6,.8): x,z=a[0]+(b_[0]-a[0])*t,a[1]+(b_[1]-a[1])*t; PLACED.append((x,z,4.,-176.5,-160)); glow(x,-177.4,z,NEON[int(x+z)%3],7,18.,10)
def hut(tag,x,z,w,d,top,yaw,rn,lit=.5,dist=None):
    tower(f'd.{tag}',x,z,w,d,top,yaw,podium=False,lit=lit,dist=dist); c=rn.choice(NEON[:3]+[(1.,.55,.22)]*2); a=math.radians(yaw)
    for e in (-1,1):
        dress((x+e*math.sin(a)*(d/2+.12),FL,z+e*math.cos(a)*(d/2+.12)),(w,.22,.05),yaw,0,(.45,.06,.05),dist=dist); dress((x+e*math.sin(a)*(d/2+.16),-184.3,z+e*math.cos(a)*(d/2+.16)),(w*.86,3.2,.25),yaw,8,WOOD,p=(w*.43,),dist=dist,seed=rn.randrange(99)); lamp(x+e*math.sin(a)*(d/2+1.6),-182.3,z+e*math.cos(a)*(d/2+1.6),rn.choice((c,(1.,.6,.3))),5,dist,16.)
    if rn.random()<.6: h=rn.uniform(3,6); dress((x+w*.4*math.cos(a)+math.sin(a)*(d/2+.8),-181.5+h/2,z-w*.4*math.sin(a)+math.cos(a)*(d/2+.8)),(1.3,h,.2),yaw+90,4,c,dist=dist,seed=rn.randrange(99))
rn=random.Random('riverside'); n_=0
for i in range(5000):
    x,z=rn.uniform(-66,205),rn.uniform(-196,72); w,d=rn.uniform(6.5,12),rn.uniform(6,10); r=max(w,d)/2; g=[float(ground(x+a,z+b_)) for a in (-r,0,r) for b_ in (-r,0,r)]
    if max(g)>-185.5 or min(g)<-186.5 or min(float(np.min(np.hypot(B[k].P[:,0]-x,B[k].P[:,1]-z))) for k in 'WSE')<12.5+r: continue
    h=rn.choice((9,12,15,15,18,21,24)); h=min(h,17) if -76<x<-30 else h;
    if not free(x,z,r*.92,-185.9,-186+h,1.3): h=9. if free(x,z,r*.92,-185.9,-177.,1.3) else 6.
    if not free(x,z,r*.92,-185.9,-186+h,1.3): continue
    if min(math.dist((x,z),(xa+(xb-xa)*k_/12,za+(zb-za)*k_/12)) for (xa,za),(xb,zb) in zip(ROAD,ROAD[1:]) for k_ in range(13))<max(w,d)/2+3.2: continue      # nothing in the arches of the road on legs: people walk through them
    if hits(lambda u,v:(x+u,z+v),-w/2-.4,w/2+.4,-d/2-.4,d/2+.4,-189.,-186+h,lambda q:not q['id'].startswith(f'd.riv{n_}.')): continue
    PLACED.append((x,z,r*.92,-186,-186+h)); hut(f'riv{n_}',x,z,w,d,-186+h,rn.choice((0,0,4,-6,9)),rn,dist=10); n_+=1

rn=random.Random('quaylife')
for n_,(x,z,yw) in enumerate(near_line(RIVER,5.5,-184,-4)):                                                              # the quays: awnings, braziers, crates, washing and people, both sides
    r=math.radians(yw)
    for e in (-1,1):
        f=lambda u,v:(x+u*math.cos(r)+e*v*math.sin(r),z-u*math.sin(r)+e*v*math.cos(r)); sx,sz=f(rn.uniform(-1,1),RIVW+rn.uniform(6.5,9.))
        if not free(sx,sz,1.6,-185.9,-181,0): continue
        c=rn.choice(((.55,.07,.05),(.10,.22,.36),(.50,.30,.06),(.10,.30,.22))); dress((sx,-185.35,sz),(3.,1.2,1.7),yw,8,WOOD,p=(1.5,),dist=10,seed=rn.randrange(99)); [dress((sx+(q-2.5)*.6*math.cos(r),-182.75,sz-(q-2.5)*.6*math.sin(r)),(.6,.1,3.),yw,14,c if q%2 else (.62,.58,.5),dist=10) for q in range(6)]
        glow(sx,-183.4,sz,rn.choice((GOLD,(1.,.62,.30),NEON[0],NEON[2])),6.5,17.,10); ax,az=f(0,RIVW+4.8); [person(ax+rn.uniform(-2,2),-186,az+rn.uniform(-1,1),rn) for _ in range(rn.choice((1,2,3)))]
        if rn.random()<.4: hx,hz=f(0,RIVW+9.4); dress((hx,-180.6,hz),(1.1,3.6,.2),yw+90,4,rn.choice(NEON),dist=10,seed=rn.randrange(99))
# ==== 2g. Sparrow Town: thin towers on the floor before the wall, tied to each other by little bridges, cages at every window
rn=random.Random('sparrow'); PEN=[]; tones((.40,.44,.42),(.50,.48,.40),(.34,.42,.44),(.52,.44,.36),(.44,.50,.46))
for x0 in np.arange(62,208,13.8):
    for z0 in np.arange(84,248,13.8):
        x,z=x0+rn.uniform(-1.5,1.5),z0+rn.uniform(-1.5,1.5); w=rn.uniform(8.6,10.); h=rn.choice((29,35,41,47,53,53,59)) if z>150 or x>160 else rn.choice((18,23,23)); r=w*.62; g=[float(ground(x+a,z+b_)) for a in (-r,0,r) for b_ in (-r,0,r)]
        if max(g)>-185.5 or min(g)<-186.5 or min(float(np.min(np.hypot(B[k].P[:,0]-x,B[k].P[:,1]-z))) for k in 'WSE')<11+r or not free(x,z,r,-185.9,-186+h,.8): continue
        if hits(lambda u,v:(x+u,z+v),-w/2-.7,w/2+.7,-w/2-.7,w/2+.7,-189.,-186+h): continue
        PLACED.append((x,z,r,-186,-186+h)); hut(f'pen{len(PEN)}',x,z,w,w,-186+h,rn.uniform(-8,8),rn,.5); PEN.append((x,z,w,h))
        for _ in range(int(h/4)): a=rn.choice((0,90,180,270))+rn.uniform(-25,25); y=-180+rn.uniform(0,h-7); q=w*.5+.7; cx,cz=x+q*math.cos(math.radians(a)),z+q*math.sin(math.radians(a)); pipe((cx,y,cz),(cx,y+1.1,cz),.42,(.40,.30,.16),3); DR.append((4,(cx,y+1.15,cz),(.42,.35,.42),0,3,(.40,.30,.16),0,(),12,None))
tied=set()
for i,(x,z,w,h) in enumerate(PEN):
    for k_,(x2,z2,w2,h2) in enumerate(PEN):
        L=math.hypot(x2-x,z2-z)
        if k_<=i or not 10<L<19.5 or min(h,h2)<17: continue
        for y in (-186+min(h,h2)*.52,-186+min(h,h2)-4.) if min(h,h2)>28 else (-186+min(h,h2)-4.,):
            ex_=lambda n_:(lambda p_:min(p_['size'][0]/2/max(1e-6,abs(math.cos(math.atan2(-(z2-z),x2-x)-math.radians(p_['yaw'])))),p_['size'][2]/2/max(1e-6,abs(math.sin(math.atan2(-(z2-z),x2-x)-math.radians(p_['yaw']))))))(P[IX[f'd.pen{n_}']])-.5; t0,t1=ex_(i)/L,1-ex_(k_)/L; a,b_=(x+(x2-x)*t0,z+(z2-z)*t0),(x+(x2-x)*t1,z+(z2-z)*t1); l=math.dist(a,b_); yw=math.degrees(math.atan2(-(b_[1]-a[1]),b_[0]-a[0])); m=((a[0]+b_[0])/2,(a[1]+b_[1])/2)
            ux,uz=(b_[0]-a[0])/l,(b_[1]-a[1])/l; sh=[add('beam',f'd.tie{i}.{k_}.{int(-y)}.shelf{e}',(q_[0]+e*ux*1.05,y-.8,q_[1]+e*uz*1.05),(2.1,.8,1.5),yw,on=[f'd.pen{n_}'],mat=3,col=(.20,.12,.09),g=P[IX[f'd.pen{n_}']]['g'],tm='steel') for e,q_,n_ in ((1,a,i),(-1,b_,k_))]      # a steel shelf on each tower: the deck lies on the two and slides when the towers sway
            add('bridge',f'd.tie{i}.{k_}.{int(-y)}',(m[0],y-.2,m[1]),(l-1.5,.4,1.6),yw,on=sh,pin=[sh[0]],clear=[f'd.pen{i}*',f'd.pen{k_}*'],mat=2,col=(.24,.20,.16),g=f'd.tie{i}.{k_}',walk=True,tm='steel'); dress((m[0],y+.5,m[1]),(l,1.,1.6),yw,3,(.2,.17,.14),t=3,p=(1.2,0)); tied|={i,k_}
        if (i+k_)%2: y=-186+min(h,h2)*.75; c_=rn.choice(CLOTH); [dress((x+(x2-x)*t,y-1.1*math.sin(math.pi*t),z+(z2-z)*t),(.8,1.,.05),math.degrees(math.atan2(-(z2-z),x2-x)),14,rn.choice(CLOTH)) for t in np.linspace(.3,.7,6)]
tones()

# ==== 2h. Temple Street: the court under giant arches, the hundred coils, the wall of burial doors ========================
TP=portal('court','W',COURT,6,-140,-110,3.2,(.38,.30,.22),bolt=False,deck=2.4,bm=3.4)
for i,(at,yw,w) in enumerate(TP):
    for u in np.arange(-w/2+1.4,w/2,1.9):
        for d in (-5.,-3,1.8,4.,6.2,8.4): x,z=at(u,d); y=-124.5+1.2*math.sin(u*2+d); DR.append((4,(x,y,z),(.72,.42,.72),0,14,(.55,.10,.04),.35,(),14,None)); DR.append((2,(x,y+.3,z),(x,y+2.4,z),.02,3,(.2,.2,.2),0,(),14,None))
    x,z=at(0,2); glow(x,-127,z,(1.,.45,.14),11,24.); x,z=at(0,-4); glow(x,-134,z,(1.,.55,.2),9,20.)
    for q in (-1,1):                                                                                                     # painted boards on both faces of the piers, an urn and offerings at each foot
        x,z=at(q*(w/2-2.2),-.1); dress((x,-133.8,z),(1.,6.2,.2),yw,4,(1.,.45,.10),dist=14,seed=i*2+q); x,z=at(q*(w/2-2.3),-1.9); dress((x,-139.3,z),(1.5,1.4,1.1),yw,11,(.42,.08,.05),dist=14); DR.append((4,(x,-138.2,z),(.42,.36,.42),0,3,(.40,.30,.10),0,(),14,None)); glow(x,-137.6,z,EMBER,3.5,9.,14)
        x,z=at(q*(w/2-1.7),-1.7); dress((x,-129.,z),(.12,14.,2.6),yw,14,(.50,.05,.04),dist=14)
    if i%2==0 or i==len(TP)-1: x,z=at(0,6.6); h=9.5; add('foundation',f'd.temple{i}.pad',(x,-140.6,z),(w-2.8,1.4,7.6),yw,on='rock',col=STONE,g=f'd.temple{i}'); add('shell',f'd.temple{i}',(x,-139.9+h/2,z),(w-3.6,h,6.6),yw,on=[f'd.temple{i}.pad'],mat=11,col=(.40,.09,.05),em=.3,g=f'd.temple{i}',strong='timber'); [dress((x,-140+h+.3+q*.8,z),(w-1.4-q*1.5,.5,9.4-q*2.4),yw,3,(.10,.16,.12) if q else (.13,.20,.15)) for q in range(4)]; dress((x,-140+h+3.6,z),(w*.5,.9,.5),yw,13,GOLD,em=.8)
    for u in np.arange(-w/2+.8,w/2,1.25):
        for v in range(11):
            if i==1 and v<4 and abs(u)<2.5: continue                                                                      # here stands the wall with the way to the burial stair
            x,z=at(u,11.4); dress((x,-138.4+v*1.7,z),(.95,1.25,.3),yw,0,random.Random(f'{i}{u}{v}').choice(((.42,.40,.36),(.34,.32,.29),(.48,.44,.38))));
    for u in (-3.,0,3.): x,z=at(u,-5.6); person(x,-140,z)
places.use(globals()); places.burial(COURT+1.5*BAY+1.)
i_=0; q_=0
okc=[not kept('W',COURT+(m_+.5)*BAY,BAY/2,front('W',COURT+(m_+.5)*BAY,-139)-.2,front('W',COURT+(m_+.5)*BAY,-139)+12,-109.5,-70.8) for m_ in range(6)]
while i_<6:
    e_=i_
    while e_<6 and okc[e_]: e_+=1
    if e_>i_: stack(f'd.courtup{q_}',B['W'],COURT+i_*BAY,COURT+e_*BAY,[-110,-97,-90,-77,-70],lambda s:front('W',s,-139),lambda s,y:inv('W',s,max(y,-139)),bay=BAY,style=mx('ct',(.3,.4,.2,.1)),lit=.45,first_on='d.court.roof0',grp='d.court'); q_+=1
    else: SLOTS2.append(COURT+(i_+.5)*BAY); e_=i_+1
    i_=e_
VOID.append((-172,-150,-140,-122,6,46,.9,.5,.2))

# ==== 2i. Red Door: the old block, floor by floor, the terrace before it, the stair street, and the two that stand beside it
RX,RZ,RY=K.LUCKY[:3] if hasattr(K,'LUCKY') else (172.7,38.9,132.8); RX,RZ,RY=float(RX),float(RZ),float(RY); RA=math.radians(RY); FH=50/18; GAP=4.
rd=lambda u,v:(RX+u*math.cos(RA)+v*math.sin(RA),RZ-u*math.sin(RA)+v*math.cos(RA))                                        # u along the block, v into the hill
BU=(-11.8,-7.5,-3.2,3.2,7.5,11.8)
def block_walls(g):
    """the real walls of the Red Door block for the tester. BS=1: only what carries, that is six cross walls and the stair core from the roof to the raft, and floors that span from wall to wall on a hinge at each end. BS=2: with the fronts. BS=3: with a door in every inner wall on every floor.
    Six storeys of thick old walls, twelve thin ones of poor concrete on top, set back to the inner face of the old front"""
    H=49.3/18; piece=lambda q,nm,kind,mat,u,v,y0,y1,L,T,r=0:q['raw'].append(dict(id=f"{q['id']}.{nm}",kind=kind,mat=mat,mid=[rd(u,v)[0],(y0+y1)/2,rd(u,v)[1]],size=[L,y1-y0,T],yaw=RY+r))
    join_=lambda q,nm,ty,*to:q.setdefault('rawj',[]).extend(dict(a=f"{q['id']}.{nm}",b=b_,type=ty) for b_ in to)
    for f in range(18):
        y=-57.3+H*f; old=f<6; t=BT[0] if old else BT[1]; tm=BM if old else 'rc_old'; Q=lambda nm:P[IX[f'{g}.{f}.{nm}']]; pw=BP[0] if old else BP[1]; lintel=.4; vf=6.7 if old else 6.5; tp=t if old else BQ; ein=3.2-tp/2; pw_=CORE[0] if old else tp; ec=CORE[1] if old else .4      # the four walls of the stair core are the only sound concrete in the thin part. ein: the inner face of p and q
        for nm,v in (('n',-vf),('s',vf)):                                                                                 # a front: a pier at the end of each cross wall, lintels hinged between them; the part under a window is infill, only its weight counts
            q=Q(nm); q['raw']=[]; E=[(max(-11.8-t/2,u-pw/2),min(11.8+t/2,u+pw/2)) for u in BU]
            if BS<2: continue
            for a,(e0,e1) in enumerate(E): piece(q,f'pier{a}','wall',tm,(e0+e1)/2,v,y,y+H,e1-e0,t)
            for a in range(5): u0,u1=E[a][1],E[a+1][0]; piece(q,f'band{a}','wall','rc_old',(u0+u1)/2,v,y+H-lintel,y+H,u1-u0,t); q['raw'][-1]['weight']=24.5*(1.+.9*.7/lintel*(f<17)); join_(q,f'band{a}','pin',f"{q['id']}.pier{a}",f"{q['id']}.pier{a+1}")
        for nm,u,d in (('w',-11.8,None),('e',11.8,None),('p',-ein-pw_/2,(-4.7,0.)),('q',ein+pw_/2,(0.,4.7)),('b',7.5,(0.,)))+((('a',-7.5,(0.,) if f>2 else None),) if f>1 else ()):      # the ends are blank: the neighbours stand four metres off. Over the hall the wall is a deep beam without a door
            q=Q(nm); q['raw']=[]; e=vf-t/2; core=nm in 'pq'; m_='rc' if (nm,f)==('a',2) or core else tm; tw=pw_ if core else t
            if d is None or BS<3: piece(q,'one','wall',m_,u,0,y,y+H,2*e,tw,90); continue
            E=[-e,*(v_ for d_ in d for v_ in (d_-.5,d_+.5)),e]                                                             # the stair opens east and west; the rooms north and south of it are reached from the flats beside them
            for a in range(len(d)+1): piece(q,f'part{a}','wall',m_,u,(E[2*a]+E[2*a+1])/2,y,y+H,E[2*a+1]-E[2*a],tw,90)
            for a,d_ in enumerate(d): piece(q,f'lintel{a}','wall','rc' if core else 'rc_old',u,d_,y+2.1,y+H,1.,tw,90); core or join_(q,f'lintel{a}','pin',f"{q['id']}.part{a}",f"{q['id']}.part{a+1}")
        for nm,v in (('c',-2.6-ec/2),('d',2.6+ec/2)):                                                                               # the stair core: two walls between the middle cross walls, cast to them
            q=Q(nm); q['raw']=[]; e=ein; tc=ec
            if BC: piece(q,'one','wall','rc',0,v,y,y+H,2*e,tc)                                                             # no door in these two
        w_=.6/2 if f==1 else t/2; c_=(2.6+ec if old else 3.02) if BC else 2.69; po=ein+pw_      # po: the outer face of p and q. The floors end at the core's faces: left as they were, the walls above would stand on them, and 123 blocks fall at rest
        for a,(u0,u1,v0,v1) in enumerate(((-11.8+t/2,-7.5-w_,-vf+t/2,vf-t/2),(-7.5+w_,-po,-vf+t/2,vf-t/2),(7.5+t/2,11.8-t/2,-vf+t/2,vf-t/2),(po,7.5-t/2,-vf+t/2,vf-t/2),(-3.2+tp/2,3.2-tp/2,-vf+t/2,-c_),(-3.2+tp/2,3.2-tp/2,c_,vf-t/2))):
            if f==0 and a<2: continue
            A_='a.' if f>1 else 'steela'                                                                                   # each floor field lies on its own two walls
            v0,v1=(v0+.12 if a!=5 else v0),(v1-.12 if a!=4 else v1); thick=.28 if a>3 else BF
            q=Q(f'floor{a}'); q['raw']=[]; piece(q,'one','slab','rc' if old or a>3 else 'rc_old',(u0+u1)/2,(v0+v1)/2,y+H-thick,y+H,u1-u0,v1-v0); join_(q,'one','none',*(f'{g}.{f}.{n_}.*' for n_ in 'nscd')); join_(q,'one','pin',*(f'{g}.{f}.{n_}*' for n_ in (('w.',A_),(A_,'p.'),('b.','e.'),('q.','b.'),('p.','q.'),('p.','q.'))[a]))
            if a>3 and not BC: q['raw'][-1]['weight']=24.5+1.45/.28
        for nm,u0,u1,v0,v1,yt,to in (('stS',-3.2+tp/2,3.2-tp/2,-.5,2.57,H,('p.','q.')),('stW',-3.2+tp/2,-1.05,-2.61,-.5,H,('p.','c.')),('stH',1.15,3.2-tp/2,-2.6,-.52,H/2,('q.','c.'))) if INNER else ():      # the wide landing lies on hinges between walls p and q, on a beam (stE); the two small ones are cast to two walls each. Until noon on 22 December the one at the top of a storey was held by wall p alone and hung on the wide one's free edge: cut finer, it fell on all 18 floors (tester's session)
            q=Q(nm); q['raw']=[]; piece(q,'one','slab','rc',(u0+u1)/2,(v0+v1)/2,y+yt-(.2 if nm=='stS' else .26),y+yt,u1-u0,v1-v0); join_(q,'one','none',*(f'{g}.{f}.{n_}.*' for n_ in 'nscdpq' if n_+'.' not in to)); join_(q,'one','pin' if nm=='stS' else 'fixed',*(f'{g}.{f}.{n_}*' for n_ in to)); nm=='stW' and join_(q,'one','fixed',f'{g}.{f}.stS.one')
            if f in (3,4) and nm+str(f)!='stS4': q['raw'][0].update(CASED)
            if (f,nm)==(4,'stW'): join_(q,'one','none',f'{g}.5.stA')      # the flight above the shelter's floor falls in the first fall. A free joint at its foot: cast to the landing it wrenched it off its walls. It hangs on its upper landing alone, 25% of its strength in the storm, so its top bars are fixed into 5.stH: merely laid on there it would fall. Its foot ends 3 cm short, so that it does not come to rest here under a crowd
            if (f,nm)==(2,'stS'):                                                                                          # the hatch on floor 4 (M6): the corner at walls q and d is left out of the wide landing. The front strip runs in one piece from wall p to wall q, the rest is cast to it
                q['raw']=[]; y1=y+H; e_=3.2-tp/2; piece(q,'one','slab','rc',0,(HATCH[1]-.5)/2,y1-.2,y1,2*e_,HATCH[1]+.5); piece(q,'two','slab','rc',(HATCH[0]-e_)/2,(HATCH[1]+2.57)/2,y1-.2,y1,HATCH[0]+e_,2.57-HATCH[1]); join_(q,'one','none',*(f'{g}.2.{n_}.*' for n_ in 'nscd')); join_(q,'one','pin',f'{g}.2.p*',f'{g}.2.q*'); join_(q,'two','none',*(f'{g}.2.{n_}.*' for n_ in 'nscdq')); join_(q,'two','pin',f'{g}.2.p*'); join_(q,'two','fixed',q['id']+'.one'); q['draw']=[(tuple(r_['mid']),tuple(r_['size']),0.) for r_ in q['raw']]
            if (f,nm)==(4,'stS'):                                                                                          # the landing before the shelter: 64 cm thick, as deep as the beams under the others, cut round the shelter's own floor and cast to it (building check, 22 December)
                q['raw']=[]; y1=y+H; piece(q,'one','slab','rc',0,.175,y1-.64,y1,2*(3.2-tp/2),1.35); piece(q,'two','slab','rc',(3.2-tp/2-.59)/2,1.725,y1-.64,y1,3.2-tp/2+.59,1.75); [r_.update(CASED) for r_ in q['raw']]; join_(q,'two','pin',f'{g}.4.q.*'); join_(q,'two','fixed',q['id']+'.one',f'{g}.4.d.one'); q['draw']=[(tuple(r_['mid']),tuple(r_['size']),0.) for r_ in q['raw']]
                q=P[IX[f'{g}.5.pocket']]; q['raw']=[]; tw=-3.2+tp/2; top=y1+2.0389; W5=((-2.34+tw)/2,-2.34-tw)
                piece(q,'floor','slab','rc',(tw-.59)/2,1.725,y1-.5,y1,-.59-tw,1.75); piece(q,'end','wall','rc',-.715,1.725,y1,top,1.75,.25,90); piece(q,'front0','wall','rc',W5[0],.975,y1,top,W5[1],.25); piece(q,'front1','wall','rc',-1.09,.975,y1,top,.5,.25); piece(q,'roof','slab','rc',(tw-.59)/2,1.725,top,top+.5,-.59-tw,1.75); [r_.update(CASED) for r_ in q['raw']]
                join_(q,'floor','pin',f'{g}.4.p.*',f'{g}.4.d.*',*(f"{q['id']}.{w_}" for w_ in ('end','front0','front1'))); join_(q,'floor','fixed',f'{g}.4.stS.one',f'{g}.4.stS.two'); join_(q,'roof','pin',f'{g}.5.p.*',f'{g}.5.d.*',*(f"{q['id']}.{w_}" for w_ in ('end','front0','front1'))); join_(q,'roof','none',f'{g}.5.stS.*'); join_(q,'front0','none',f'{g}.5.p.part2')      # a soft joint: cast to wall p it was dragged along when that wall moved
                q['draw']=[(tuple(r_['mid']),(.25,r_['size'][1],1.75) if r_['id'].endswith('.end') else tuple(r_['size']),0.) for r_ in q['raw']]
        if INNER and f<17: join_(P[IX[f'{g}.{f}.stS']],'one','fixed',*(f'{g}.{f+1}.stAr{v_}.rail' for v_ in (0,1)))      # the grille of the next storey's lower flight is bolted to this landing
CASED=dict(mat='steel',weight=31.)      # steel cased in concrete: flat plates at top and bottom with webs between them, 13% of the outline is steel, the rest concrete, 31 kN/m3. Loose bars alone would carry less. The plates of the deep landing are 25 mm each, 7.8% of its depth, which leaves 5% for the webs: enough up to 65% of the shear the tester reckons with. For every landing of storeys 3 and 4 and for the shelter: in reinforced concrete they broke one after the other when charge 4 threw storey 5 on them
CORE=[float(v) for v in os.environ.get('CORE','1.0,.8').split(',')]      # how thick the stair core's walls are from the raft to storey 5: p and q, c and d. They grew outward only (22 December), the stairwell between them stays. At 0.62 and 0.40 the shelter fell with the house
HATCH=(1.45,1.10)      # the opening in floor 4's landing: from here to walls q and d, 1.44 by 1.47 m
STE=.80      # width of the beam under the Red Door stair's wide landing: at 0.35 m it broke in one of seven cuts, at 0.80 it stands at 74% (tester's session, 22 December)
INNER=os.environ.get('INNER','1')=='1'      # the Red Door's stair from the ground to the roof. Its landings go to the inner face of the core's walls. INNER=0 leaves it out, only to compare
REAL=os.environ.get('REAL','1')=='1'; REALN=os.environ.get('REALN','1')=='1'; BS=int(os.environ.get('BS','3')); BC=float(os.environ.get('BC','1')); BQ=float(os.environ.get('BQ','.35')); BM=os.environ.get('BM','rc_old'); BT=[float(v) for v in os.environ.get('BT','.62,.22').split(',')]; BP=[float(v) for v in os.environ.get('BP','2.4,2.0').split(',')]; BF=float(os.environ.get('BF','.24'));      # wall and pier widths, old and new; floor thickness
SOLID='Red Door block' in IX                                                                                              # the skeleton's stand-in box: while it is there, the floors stay out
def block():
    g='d.block'; n0=len(P); add('foundation',g+'.raft',(*rd(0,0)[:1],-58.6,rd(0,0)[1]),(24.6,2.6,14.6),RY,on='rock',col=STONE,g=g,dist=15)
    for f in range(18):
        y=-57.3+(49.3/18)*f; h=49.3/18; old=f<6; t=.62 if old else .22; tm='rc_old'; c=(.36,.17,.12) if old else random.Random(f'rd{f//2}').choice(((.44,.40,.34),(.38,.36,.33),(.46,.38,.30))); dn=lambda nm:[f'{g}.{f-1}.{nm}'] if f else [g+'.raft']; pt,ct=CORE if old else (BQ,.4); pu,cv=2.89+pt/2 if old else 3.2,2.6+ct/2
        # the theatre fills the west end, two storeys high; the stair core and the rooms east of it go down to the ground, and one steel girder carries the only cross wall over the hall
        vf=6.7 if old else 6.5; W=[('n',0,-vf,24,0),('s',0,vf,24,0),('w',-11.8,0,13,90),('e',11.8,0,13,90),('p',-pu,0,13,90),('q',pu,0,13,90),('b',7.5,0,13,90),('c',0,-cv,6.4,0),('d',0,cv,6.4,0)]+([] if f<2 else [('a',-7.5,0,13,90)])
        for nm,u,v,L,r in W:
            x,z=rd(u,v); add('wall',f'{g}.{f}.{nm}',(x,y+(h-.24)/2,z),(L,h-.24,(pt if nm in 'pq' else ct if nm in 'cd' else t)),RY+r,on=[f'{g}.1.steela'] if nm=='a' and f==2 else dn(nm),mat=1,col=c,em=.55,p=(0,),g=g,dist=15,tm=tm)
        if f==1:
            x,z=rd(-7.5,0); add('beam',f'{g}.1.steela',(x,y+h-1.,z),(12.1,2.,.6),RY+90,on=[f'{g}.posta{e_}' for e_ in range(4)],mat=3,col=(.22,.12,.09),g=g,dist=15,tm='steel')
            for e_,v in enumerate((-5.6,-1.9,1.9,5.6)): x,z=rd(-7.5,v); add('column',f'{g}.posta{e_}',(x,(-57.3+y+h-2.)/2,z),(.8,y+h-2.+57.3,.9),RY,on=[g+'.raft'],mat=3,col=(.30,.05,.04),g=g,dist=15,tm='steel')
        ww=.3 if f==1 else 0.
        for q,(u,v,a,b_) in enumerate(((-9.8-ww/2,0,4.6-ww,14),(-5.35+ww/2,0,4.3-ww,14),(9.8,0,4.6,14),(5.35,0,4.3,14),(0,-4.745,6.4,4.51),(0,4.745,6.4,4.51))):
            if f==0 and q<2: continue
            x,z=rd(u,v); add('slab',f'{g}.{f}.floor{q}',(x,y+h-.12,z),(a,.24,b_),RY,on=[f'{g}.{f}.{nm}' for nm in ('n','s')],mat=2,col=PAVE,g=g,dist=15,walk=True,tm='rc' if old else 'rc_old')
    # the one stair (M5, M6): in the core, from the ground to the roof, two flights and a half landing a storey. The west door of the core opens on the landing, the east door on the strip beside the stair
    import stairs as ST
    fr=ST.Fr(*rd(0,0),RY,(math.sin(RA),math.cos(RA))); H_=49.3/18; sk=dict(step=(.20,.19,.17),rail='iron',hand=(.16,.05,.04)); k_=dict(g=g,dist=15,mat=2,col=(.17,.165,.155),walk=True,tm='rc')
    for f in range(18) if INNER else ():
        y=-57.3+H_*f; lo=f'{g}.{f-1}.stW' if f else g+'.raft'; eu=3.2-(BT[0] if f<6 else BQ)/2                            # the inner face of walls p and q
        fr.box('slab',f'{g}.{f}.stS',(-eu,eu),(-.5,2.57),(y+H_-(.64 if f==4 else .2),y+H_),on=[f'{g}.{f}.p',f'{g}.{f}.q'],**k_); fr.box('slab',f'{g}.{f}.stW',(-eu,-1.05),(-2.61,-.5),(y+H_-.26,y+H_),on=[f'{g}.{f}.p',f'{g}.{f}.c',f'{g}.{f}.stS'],**k_); fr.box('slab',f'{g}.{f}.stH',(1.15,eu),(-2.6,-.52),(y+H_/2-.26,y+H_/2),on=[f'{g}.{f}.q',f'{g}.{f}.c'],**k_)
        if f!=4: fr.box('beam',f'{g}.{f}.stE',(-eu,eu),(-.5,HATCH[1] if f==2 else -.5+STE),(y+H_-.64,y+H_-.2),on=[f'{g}.{f}.p',f'{g}.{f}.q',f'{g}.{f}.stS'],**{**k_,'walk':False})      # under the hatch's landing it is as wide as the whole strip that is left, 1.60 m: with 0.80 the strip bent at 90%. HATCH is the opening. Else: under the free edge of the wide landing, 2.10 m over the floor, as high as the doors. Floor 5's landing is 64 cm thick and needs none
        ST.flight(fr,f'{g}.{f}.stA',(-1.02 if f==5 else -1.05,-1.03),(1.15,-1.03),y,y+H_/2,1.,8,g,15,[lo,f'{g}.{f}.stH'],sk,clear=[f'{g}.{f}.stS*',f'{g}.{f}.stE*']); ST.flight(fr,f'{g}.{f}.stB',(1.15,-2.06),(-1.05,-2.06),y+H_/2,y+H_,1.,8,g,15,[f'{g}.{f}.stH',f'{g}.{f}.stW'],sk,clear=[f'{g}.{f}.c*'])
        for v_,(a_,b_) in enumerate(((-.75,.18),(.22,1.15))):                                                             # the open side of the lower flight: an iron grille on the edge of the landing beside it, in two lengths, 1.90 m high. A rail on the steps left 0.60 m by the walk's own rule on every storey, and 0.90 are needed (join, 22 December)
            lo_=f'{g}.{f-1}.stS' if f else g+'.raft'; fr.box('flight',f'{g}.{f}.stAr{v_}.rail',(a_,b_),(-.47,-.39),(y,y+1.9),on=[lo_],g=g,dist=15); A_,Z_=fr.at(a_,-.43),fr.at(b_,-.43); P[-1].update(ends3=((A_[0],y+1.9,A_[1]),(Z_[0],y+1.9,Z_[1])),truss=True,strong='steel',rho=1.2,size=(b_-a_,1.9,.08))
            [pipe((A_[0],y+h_,A_[1]),(Z_[0],y+h_,Z_[1]),.025,sk['hand']) for h_ in (.06,1.,1.88)]; [pipe((x_,y,z_),(x_,y+1.9,z_),.014,sk['hand']) for x_,z_ in (fr.at(a_+(b_-a_)*q_/6,-.43) for q_ in range(7))]
        if f==2: fr.dress((HATCH[0]-.08,HATCH[0]),(HATCH[1],2.57),(y+H_,y+H_+.12),3,(.22,.12,.09),dist=15); fr.dress((HATCH[0],eu),(HATCH[1],2.6),(y+H_-.2,y+H_-.16),3,(.20,.15,.11),dist=15)      # the hatch: a low steel frame on one side, and the trapdoor, shut, at the ceiling of the floor below
        if f==5: fr.box('slab',f'{g}.5.pocket',(-eu,-.59),(.85,2.6),(y-.5,y+2.54),on=[f'{g}.5.p',f'{g}.5.d',f'{g}.4.stS'],**{**k_,'walk':False})      # the shelter on floor 6: 2.0 by 1.5 m inside, in the corner of walls p and d, its door towards the stair. What falls on the stair falls on its lid
        if f%3==1: x,z=rd(2.2,-1.6); glow(x,y+2.3,z,(1.,.62,.28),2.2,7.,15)
    if INNER: P[IX[g+'.raft']]['walk']=True; ST.flight(fr,g+'.doorstep',(-6.,-9.25),(-6.,-7.35),-58.,-57.3,3.,5,g,15,[g+'.raft'],dict(step=(.28,.26,.23),rail='iron',hand=(.2,.2,.2)),lean=['d.terrace.top*'])
    # what is tested, wall by wall: every wall goes up in one line from the raft to the roof, wall on wall, and the floors are cast to its sides. Street and yard fronts are piers at the cross walls with a lintel from one to the next; the part under a window is infill, only its weight counts. Every inner wall has a door on every floor
    places.cistern(rd,RY)
    if not REAL:                                                                                                          # REAL=0, only to compare: one closed box a storey. It proves nothing
        for q in P[n0:]: q['raw']=[]
        for f in range(18): q=P[IX[f'{g}.{f}.n']]; x,z=rd(0,0); q['raw']=[dict(kind='shell',mat='brick' if f<6 else 'rc_old',mid=[x,-57.3+(49.3/18)*(f+.5),z],size=[24.,49.3/18,14.],yaw=RY)]
        P[IX[g+'.raft']].pop('raw')
    else:
        block_walls(g)
        for f in range(18):                                                                                               # drawn as tested: walls go up the whole storey and the floors lie between them, and where the test leaves out a door or a window the wall still weighs what is drawn
            for nm in 'nswepqbacd':
                q=P[IX[f'{g}.{f}.{nm}']] if f'{g}.{f}.{nm}' in IX else None
                if not q: continue
                L_,_,T_=q['size']; q['c']=(q['c'][0],-57.3+H_*(f+.5),q['c'][2]); q['size']=(L_,H_,T_); V_=lambda r:r['size'][0]*r['size'][1]*r['size'][2]; lack=24.5*L_*H_*T_-sum(V_(r)*r.get('weight',24.5) for r in q['raw']); R_=[r for r in q['raw'] if 'band' not in r['id'] and 'lintel' not in r['id']]
                if lack>0: v_=sum(map(V_,R_)); [r.update(weight=r.get('weight',24.5)+lack/v_) for r in R_]
            for nm in 'wepqba':                                                                                           # the inner walls are drawn as the pieces that are tested, so that one can walk through their doors
                q=P[IX[f'{g}.{f}.{nm}']] if f'{g}.{f}.{nm}' in IX else None
                if q and len(q['raw'])>1: q['draw']=[(tuple(r['mid']),tuple(r['size']),0.) for r in q['raw']]
            for a in range(6):
                q=P[IX[f'{g}.{f}.floor{a}']] if f'{g}.{f}.floor{a}' in IX else None
                if q: q['c']=tuple(q['raw'][0]['mid']); q['size']=tuple(q['raw'][0]['size'])
    if INNER:                                                                                                            # two doors to the outside, each between two piers and under the lintel: Kang's door on the street, and one at the back to the old stair
        for nm,v_,u0,u1 in (('n',-6.7,-6.3,-4.4),('s',6.7,-2.,-.5)):
            q=P[IX[f'{g}.0.{nm}']]; T_=q['size'][2]; q['draw']=[((*rd((a_+b_)/2,v_)[:1],(y0_+y1_)/2,rd((a_+b_)/2,v_)[1]),(b_-a_,y1_-y0_,T_),0.) for a_,b_,y0_,y1_ in ((-12.,u0,-57.3,-57.3+H_),(u1,12.,-57.3,-57.3+H_),(u0,u1,-57.3+H_-.4,-57.3+H_))]
    if REAL:                                                                                                             # the raft bridges the cistern: it lies on rock only round it, on nothing over the drain and its shaft, and on the cistern's two columns. A hole of 2.6 x 4 m behind the front door
        q=P[IX[g+'.raft']]; q['raw']=[]; q['rawj']=[]; bx=lambda nm,kind,mat,u0,u1,v0,v1,y0,y1:q['raw'].append(dict(id=nm,kind=kind,mat=mat,mid=[rd((u0+u1)/2,0)[0]+(v0+v1)/2*math.sin(RA),(y0+y1)/2,rd((u0+u1)/2,0)[1]+(v0+v1)/2*math.cos(RA)],size=[u1-u0,y1-y0,v1-v0],yaw=RY,**(dict(group=nm) if kind=='ground' else dict(links=True) if kind=='foundation' else {})))
        parts_=(('west',-12.3,-6.9,-7.3,7.3),('east',-4.3,12.3,-7.3,7.3),('front',-6.9,-4.3,-7.3,-4.4),('back',-6.9,-4.3,-.4,7.3)); k_=0
        for nm,u0,u1,v0,v1 in parts_: bx(f'{g}.raft.{nm}','foundation','rc',u0,u1,v0,v1,-59.9,-57.3)
        for a0,a1,b0,b1 in ((-12.3,-10.8,-7.3,7.3),(-10.8,-4.2,-7.3,-4.5),(-10.8,-4.2,4.5,7.3),(-4.2,12.3,-7.3,-4.5),(-4.2,4.4,-.7,7.3),(4.4,12.3,.6,7.3)):      # the rock that is left, each post under its own part of the raft
            for nm,u0,u1,v0,v1 in parts_:
                l,r_,f_,h_=max(u0,a0)+.01,min(u1,a1)-.01,max(v0,b0)+.01,min(v1,b1)-.01
                if r_-l>.3 and h_-f_>.3: bx(f'rock:{g}.raft.{nm}:{k_}','ground','rock',l,r_,f_,h_,-262.,-59.9); k_+=1
        q['rawj']=[dict(a=f'{g}.raft.{a_}',b=f'{g}.raft.{b_}',type='fixed') for a_ in ('front','back') for b_ in ('west','east')]+[dict(a=f'{g}.raft.west',b=f'{g}.cist{i}',type='pin') for i in (0,1)]+[dict(a=f'{g}.raft.east',b=f'{g}.0.stAr{v_}.rail',type='fixed') for v_ in ((0,1) if INNER else ())]
    for e in (-1,1): grow(lambda u,d,e=e:rd(u*-e,(d-7.)*-e*-1 if e>0 else (d-7.)),23,-50,-9,0,RY,15,random.Random(f'rdg{e}'),1.3,1.9)
    sb=life.Bay(lambda a_,d_:rd(a_,d_),-58.,RY,15,random.Random('kang'))                                                 # Kang's door: five worn steps up from the street, a red frame, two leaves, one of them open
    for q_ in range(5): sb.box(-6,.07+q_*.14,-9.1+q_*.36,(6.4-q_*.5,.14,.5),0,(.30-.015*q_,.28-.015*q_,.25-.012*q_))
    for e_ in (-1,1): sb.box(-6+e_*1.75,2.5,-7.35,(.5,3.8,.6),0,(.42,.045,.03)); sb.ball(-6+e_*1.75,3.2,-7.95,(.30,.38,.30),13,life.REDL,2.2); sb.lamp(-6+e_*1.75,3.,-8.3,life.REDL,3.4,10.); sb.box(-6+e_*2.55,1.6,-7.25,(.9,2.0,.10),12,(.33,.29,.21))
    sb.box(-6,4.55,-7.4,(4.6,.5,.8),0,(.42,.045,.03)); sb.box(-6-.75,2.45,-7.1,(1.45,3.7,.12),0,(.34,.035,.025)); sb.box(-6+1.35,2.45,-7.75,(.12,3.7,1.35),0,(.34,.035,.025)); None if INNER else sb.box(-6+.7,2.45,-7.05,(1.5,3.7,.05),13,life.WARM,em=.9); sb.lamp(-6+.6,2.4,-8.0,life.WARM,4.,11.); [sb.ball(-6-.75+a_*.36,1.2+b_*.5,-7.18,(.045,.045,.04),3,(.45,.34,.12)) for a_ in (-1,0,1) for b_ in range(5)]
    red_front(sb)
    if not INNER: x,z=rd(0,0); dress((x,-6.6,z),(5,2.8,4),RY,1,(.36,.17,.12),em=.4,dist=15)
    [f_() for f_ in ((lambda:([fr.dress(u_,v_,(-8.,-5.3),1,(.36,.17,.12),em=.4,dist=15) for u_,v_ in (((-3.05,3.05),(-2.8,-2.62)),((-3.05,-2.88),(-2.8,2.6)),((2.88,3.05),(-2.8,2.6)),((-3.05,-.8),(2.6,2.78)),((.8,3.05),(2.6,2.78)))],fr.dress((-3.3,3.3),(-3.,3.),(-5.3,-5.12),3,(.24,.12,.08),dist=15))),) if INNER]; x,z=rd(7,2); pipe((x,-8,z),(x,-4.6,z),1.3,(.36,.17,.12)); x,z=rd(-8,-2); dress((x,-6.9,z),(4,2.2,3),RY,3,(.4,.35,.25),t=3,p=(.5,.5),dist=15)
def red_front(sb):
    """what twenty-two years of evenings have left before the door: worn steps, a mat, a ticket window, bills, bikes, people going in"""
    rn=sb.rn; R_=(.40,.045,.03); up=lambda h: life.Bay(sb.at,sb.y+h,sb.yw,sb.dd,rn)
    for q_ in range(5):                                                                                                  # each step is hollow in the middle, chipped along its edge, and has a strip of brass left at the ends
        w_=6.4-q_*.5; d_=-9.1+q_*.36; h_=.145+q_*.14; sb.box(-5.4,h_,d_-.02,(1.5+q_*.12,.012,.40),0,(.155,.14,.12)); sb.box(-5.4,h_-.01,d_-.245,(1.7,.05,.03),0,(.13,.115,.10))
        for e_ in (-1,1): sb.box(-6+e_*(w_/2-.55),h_+.004,d_-.21,(.9,.016,.05),3,(.42,.31,.11))
        for _ in range(3): sb.box(-6+rn.uniform(-.45,.45)*w_,h_-.02,d_-.235,(rn.uniform(.08,.3),.06,.05),0,(.12,.11,.10),turn=rn.uniform(-9,9))
    sb.box(-5.3,.76,-7.25,(1.5,.03,1.0),12,(.34,.05,.04)); sb.box(-5.3,.775,-7.25,(1.2,.03,.7),12,(.24,.03,.03)); sb.box(-5.3,.80,-6.98,(1.6,.05,.10),3,(.50,.37,.13))      # the mat, and the brass sill
    sb.box(-6,5.02,-8.35,(5.6,.10,2.2),3,(.20,.05,.04)); sb.box(-6,4.88,-9.45,(5.6,.34,.06),12,R_)                          # a tin canopy: the only dry step in the street
    for q_ in range(12): sb.ball(-8.6+q_*.473,4.68,-9.47,(.055,.055,.055),13,life.WARM,3. if q_ not in (4,9) else 0)
    for e_ in (-1,1): sb.lamp(-6+e_*1.8,4.4,-9.3,life.WARM,1.6,8.); sb.rod((-6+e_*2.7,6.2,-7.05),(-6+e_*2.7,5.05,-9.4),.03,3,(.2,.2,.2))
    # the ticket window: a hatch in the wall at the street, a brass grille, a price board, the woman inside
    sb.box(-11.2,1.75,-7.02,(2.7,2.1,.10),0,(.17,.05,.04)); sb.box(-11.2,1.85,-7.06,(1.9,1.3,.06),13,life.WARM,em=.55); sb.box(-11.2,1.12,-7.28,(2.3,.08,.52),12,(.26,.14,.07)); sb.lamp(-11.2,2.1,-7.9,life.WARM,2.,7.); sb.box(-11.2,2.95,-7.45,(2.9,.05,.9),3,(.20,.05,.04))
    for q_ in range(9): sb.rod((-12.05+q_*.21,1.2,-7.14),(-12.05+q_*.21,2.5,-7.14),.013,3,(.50,.37,.13))
    sb.ball(-11.0,1.78,-7.12,(.10,.13,.05),12,life.SKIN[1]); sb.ball(-11.0,1.86,-7.11,(.12,.10,.05),12,(.2,.2,.19)); sb.box(-11.0,1.42,-7.11,(.46,.42,.05),12,(.10,.15,.14))
    for q_ in range(3): sb.box(-13.2,2.2-q_*.36,-7.05,(.9,.28,.03),12,((.30,.27,.19),(.24,.05,.04),(.28,.25,.15))[q_])
    # bills, one over another, and frames with tonight's faces
    for a_,h_ in ((-9.55,1.8),(-8.95,1.65),(-2.6,1.8),(-1.9,1.7),(1.6,1.9),(2.3,1.75),(3.,1.85)):
        sb.box(a_,h_,-7.05,(.56,.82,.03),12,rn.choice([(.36,.31,.20),(.34,.07,.05),(.12,.17,.24),(.34,.26,.08)]),turn=0); sb.ball(a_,h_+.12,-7.08,(.13,.17,.02),12,life.SKIN[rn.randrange(3)]); sb.box(a_,h_-.3,-7.08,(.42,.08,.02),12,(.08,.05,.05))
    for q_ in range(6): life.bike(sb,-.9+q_*1.35,-7.75-(q_%2)*.35)
    for a_ in (-9.3,-2.7): sb.rod((a_,0,-7.5),(a_,.62,-7.5),.17,3,(.18,.12,.07)); [sb.rod((a_+rn.uniform(-.1,.1),.2,-7.5+rn.uniform(-.1,.1)),(a_+rn.uniform(-.2,.2),1.02,-7.5+rn.uniform(-.15,.15)),.028,12,rn.choice(life.RAG+[(.03,.03,.03)])) for _ in range(6)]      # wet umbrellas
    # an evening crowd: some on the steps going in, some buying a ticket, two on the way past
    for a_,d_,h_,t_ in ((-5.0,-7.6,.70,8),(-6.6,-8.3,.42,-14),(-4.7,-8.75,.28,6),(-6.1,-9.9,0,3),(-5.1,-10.5,0,-8),(-11.1,-8.4,0,0),(-11.6,-9.2,0,12),(-10.7,-9.9,0,-6),(-8.7,-11.6,0,70),(-2.6,-9.4,0,215),(-1.9,-9.0,0,150)): life.body(up(h_),a_,d_,turn=t_)
    # the floor: laid, dug up and laid again, and it falls to a drain across the foot of the steps
    f_=life.Bay(lambda u_,v_:rd(u_-6.4,-15.6+v_),sb.y+.02,sb.yw,sb.dd,random.Random('red floor'))
    for q_ in range(3): life.ground_(life.Bay(lambda u_,v_,o=(q_-1)*5.6:rd(u_-6.4+o,-15.6+v_),sb.y+.02+q_*.004,sb.yw,sb.dd,random.Random(f'red floor{q_}')),5.8,6.2,f_.rn)
    # a noodle stall at the edge of the terrace, with its tables, facing the door
    n_=life.Bay(lambda u_,v_:rd(-14.2+u_,-15.4+v_),sb.y+.02,sb.yw,sb.dd,random.Random('noodles')); life.cart(n_,0,.8); life.table(n_,2.3,.8); life.table(n_,4.5,.6); life.crates(n_,-1.7,.7); life.gas(n_,-1.3,1.3); life.bucket(n_,1.2,1.5)
    for h_,s_ in ((4.4,.5),(4.9,.7)):                                                                                   # bulbs on a wire from the wall out over the street
        for a_ in (-9.4,-2.4): sb.wire((a_,h_,-7.),(a_-1.,h_-.6,-14.8),.010,s_,6); [sb.ball(a_-k_/7,h_-.6*k_/7-s_*4*(k_/7)*(1-k_/7)-.05,-7.-7.8*k_/7,(.05,.06,.05),13,life.WARM,2.2) for k_ in range(1,7)]
    x,z=rd(-6,-7.6); dress((x,-50.7,z),(7.,1.8,.4),RY,4,(1.,.12,.10),dist=15,seed=10007); x,z=rd(-6,-9.5); glow(x,-52.,z,(1.,.2,.12),7,18.,15)      # the theatre's own name, and the block's down its corner
    x,z=rd(11.3,-7.9); dress((x,-45.,z),(1.5,6.4,.25),RY+90,4,(1.,.30,.10),dist=15,seed=10008); glow(x,-45,z,(1.,.3,.12),4,14.,15)
if not SOLID: block(); live(lambda a_,d_:rd(a_+6.6,-14.6+d_),10.2,-57.98,6.6,12.,RY,15,random.Random('before the door'))
def house_walls(q,at0,yaw,U,D,Y,wide,hole=None,mat='rc_old',thick=(.35,.30),party=None,core=1,long=(),wins=None,heavy=(0,.35)):
    """real walls for a house, for the tester, on piece q, built like the Red Door block: cross walls at U (along the house), a stair core of sound concrete between U[core] and the next one, two fronts of piers and lintels with windows between, floors that lie on the cross walls on a hinge and stay clear of the fronts. A door in every inner wall on every floor, none in the two long walls of the core.
    Y: floor heights from the raft up. hole: (u0,u1,v) no floor and no front between two cross walls as far back as v. party: a solid end wall of its own at that end, which carries the first floor edge there. long: bays beside the core where its two long walls run on, with a door in each, so that a push on the end wall has a wall to go down. heavy: (floors, thickness), how thick the core's two long walls are on the lowest floors. They grow into the rooms, the stair between them keeps its width"""
    g=q['id']; R=[]; J=[]; n=len(Y)-1; put=lambda nm,kind,u,v,y0,y1,L_,T,r=0,m=mat,**k:R.append(dict(id=f'{g}.{nm}',kind=kind,mat=m,mid=[at0(u,v)[0],(y0+y1)/2,at0(u,v)[1]],size=[L_,y1-y0,T],yaw=yaw+r,**k)); pin=lambda a,*to,ty='pin':J.extend(dict(a=f'{g}.{a}',b=b_,type=ty) for b_ in to)
    vi=D/2-thick[0]; tc=.35; vc=2.4; pw=lambda f:[q['g']+f'.party.{f}.p{k_}' for k_ in range(len(wins.get(f,()))+1)] if wins else [q['g']+'.party*']; N=len(U)-1
    for f in range(n):
        y0,y1=Y[f],Y[f+1]; t_=thick[0]+(.1 if f==0 else 0.) if f<n/2 else thick[1]; in_=lambda a:hole and hole[0]-.1<=U[a] and U[a+1]<=hole[1]+.1; tw=lambda a:0. if party==a else max(t_,tc) if a in (core,core+1) else t_
        for a,u in enumerate(U):
            if party==a: continue
            cut=hole and hole[0]+.1<u and (u<hole[1]-.1 or a==N); v0=hole[2] if cut else -vi; C=a in (core,core+1); m='rc' if C else mat; o=(vc+vi)/2
            ds=() if a in (0,N) else (-o,0.) if a==core else (0.,o) if C else ((v0+vi)/2,); E=[v0,*(e_ for d_ in ds for e_ in (d_-.5,d_+.5)),vi]
            for k in range(len(ds)+1): put(f'{f}.x{a}{"abc"[k]}','wall',u,(E[2*k]+E[2*k+1])/2,y0,y1,E[2*k+1]-E[2*k],tw(a),90,m=m)
            for k,d_ in enumerate(ds):
                put(f'{f}.x{a}l{k}','wall',u,d_,y0+2.1,y1,1.,tw(a),90,m=m)
                if not C: pin(f'{f}.x{a}l{k}',f'{g}.{f}.x{a}{"abc"[k]}',f'{g}.{f}.x{a}{"abc"[k+1]}')
        cu0,cu1=U[core]+tw(core)/2,U[core+1]-tw(core+1)/2
        ht=heavy[1] if f<heavy[0] else tc; vo=vc-tc/2+ht
        for s_,v in (('c',-1),('d',1)): put(f'{f}.{s_}','wall',(cu0+cu1)/2,v*(vo-ht/2),y0,y1,cu1-cu0,ht,m='rc')
        for a in long:                                                                                                    # two lengths and a lintel over the door between them
            l0,l1=U[a]+tw(a)/2,U[a+1]-tw(a+1)/2; lm=(l0+l1)/2
            for s_,v in (('c',-vc),('d',vc)):
                for k_,(e0,e1) in enumerate(((l0,lm-.5),(lm+.5,l1))): put(f'{f}.{s_}{a}{"ab"[k_]}','wall',(e0+e1)/2,v,y0,y1,e1-e0,tc,m='rc')
                put(f'{f}.{s_}{a}l','wall',lm,v,y0+2.1,y1,1.,tc,m='rc'); pin(f'{f}.{s_}{a}l',f'{g}.{f}.{s_}{a}a',f'{g}.{f}.{s_}{a}b')
        for s_,v in (('n',-vi-t_/2),('s',vi+t_/2)):
            E=[(u-min(wide/2,.36*(u-U[a-1])) if a else u-(t_/2 if party!=a else 0),u+min(wide/2,.36*(U[a+1]-u)) if a<N else u+(t_/2 if party!=a else 0)) for a,u in enumerate(U)]
            for a,(e0,e1) in enumerate(E):
                if hole and s_=='n':
                    if hole[0]+.1<U[a] and (U[a]<hole[1]-.1 or a==N): continue
                    if abs(U[a]-hole[0])<.1: e1=U[a]+t_/2
                    if abs(U[a]-hole[1])<.1: e0=U[a]-t_/2
                if party==a: continue                                                                             # the end wall is its own support: the front stops there
                put(f'{f}.{s_}p{a}','wall',(e0+e1)/2,v,y0,y1,e1-e0,t_)
            for a in range(N):
                if s_=='n' and in_(a): put(f'{f}.nh{a}','wall',(U[a]+U[a+1])/2,hole[2]+t_/2,y1-.4,y1,U[a+1]-U[a]-t_,t_,weight=24.5*2.6); pin(f'{f}.nh{a}',f'{g}.{f}.x{a}*',f'{g}.{f}.x{a+1}*'); continue
                u0,u1=(U[a] if party==a else E[a][1]),(U[a+1] if party==a+1 else E[a+1][0]); put(f'{f}.{s_}b{a}','wall',(u0+u1)/2,v,y1-.44,y1,u1-u0,t_,weight=24.5*(1.+1.6*.4/.44 if f<n-1 else 1.)); pin(f'{f}.{s_}b{a}',*(n_ for b_ in (a,a+1) for n_ in ([f'{g}.{f}.{s_}p{b_}'] if party!=b_ else pw(f)[:1] if s_=='n' else pw(f)[-1:])))
        for a in range(N):
            for k,(v0,v1) in enumerate(((-vi+.12,-vo-.03),(vo+.03,vi-.12)) if a==core else ((-vi+.12,-vc-tc/2-.03),(-vc+tc/2+.03,vc-tc/2-.03),(vc+tc/2+.03,vi-.12)) if a in long else ((hole[2]+t_+.12 if in_(a) else -vi+.12,vi-.12),)):
                fid=f'{f}.floor{a}{"abm"[k] if a not in long else "amb"[k]}'; u0,u1=U[a]+tw(a)/2,U[a+1]-tw(a+1)/2; put(fid,'slab',(u0+u1)/2,(v0+v1)/2,y1-.25,y1,u1-u0,v1-v0); pin(fid,*(n_ for b_ in (a,a+1) for n_ in ([f'{g}.{f}.x{b_}*'] if party!=b_ else pw(f)))); pin(fid,*(f'{g}.{f}.{s_}*' for s_ in 'ns'),ty='none')
                if wins and party in (a,a+1): pin(fid,*(q['g']+f'.party.{f}.head{k_}' for k_ in range(len(wins.get(f,())))),ty='none')      # over a window in the end wall the floor lies on the wall beside it, with a joint over the window's own lintel
                if a==core: pin(fid,f'{g}.{f}.c',f'{g}.{f}.d',ty='none')
                if a in long: pin(fid,*(f'{g}.{f}.{s_}{a}{k_}' for s_ in 'cd' for k_ in 'abl'),ty='none')
    q['raw']=R; q['rawj']=J
def neighbour(tag,u,v,L,D,top,face,turn=0.,feet=5.,wall=2.2,land=False,cross=(),court=None,long=(),wins=None,heavy=(0,.35)):
    """a thick old block beside it, its feet let into the rock, with a bare party wall on the side that faces the fall"""
    yw=RY-turn; r=math.radians(yw); o=rd(u,v); at0=lambda a,b_:(o[0]+a*math.cos(r)+b_*math.sin(r),o[1]-a*math.sin(r)+b_*math.cos(r)); g='d.'+tag; y0=-57.4
    if court:                                                                                                             # the railway's leg stands in this house: one raft for both, and an open court round the leg from the ground to the sky
        y0=-60.; [add('foundation',g+nm,(*(lambda q:(q[0],-62.2,q[1]))(at0((a_+b_)/2,(7.3+v_)/2)),),(b_-a_,4.4,7.3-v_),yw,on='rock',col=STONE,g=g,dist=15,links=True,clear=['d.terrace.*','rise.*']) for nm,a_,b_,v_ in (('.raft',-L/2-.3,3.95,-7.9),('.raft2',3.95,L/2+.3,-10.2))]      # one raft in two casts: deeper towards the leg, where the stair house behind leaves room
        c0,c1,cv=court; e0=-face*wall/2-(L-wall)/2; e1=e0+L-wall
        for nm,a0,a1,v0,v1 in (('homes',e0,c0,-D/2,D/2),('homes2',c1,e1,-D/2,D/2),('homes3',c0,c1,cv,D/2)): x,z=at0((a0+a1)/2,(v0+v1)/2); add('shell',f'{g}.{nm}',(x,(y0+top)/2,z),(a1-a0,top-y0,v1-v0),yw,on=[g+'.raft',g+'.raft2'],mat=1,col=(.33,.29,.25),em=.5,g=g,dist=15,raw=[]) if a1-a0>.5 else None
        x,z=at0(8.5,-5.0); glow(x,-52.,z,(1.,.6,.28),6.,18.,15)
    else: add('foundation',g+'.raft',(o[0],y0-(feet+.6)/2,o[1]),(L+.6,feet+.6,D+.6),yw,on='rock',col=STONE,g=g,dist=15); x,z=at0(-face*wall/2,0); add('shell',g+'.homes',(x,(y0+top)/2,z),(L-wall,top-y0,D),yw,on=[g+'.raft'],mat=1,col=(.33,.29,.25),em=.5,g=g,dist=15,strong='mega')
    n_=max(3,round((top-y0)/2.76)); Y=[y0+(top-y0)*i_/n_ for i_ in range(n_+1)]; U=cross; q_=P[IX[g+'.homes']]
    if REALN: q_.pop('strong',None); house_walls(q_,at0,yw,U,D,Y,2.2,court,party=0 if face<0 else len(U)-1,long=long,wins=wins,heavy=heavy)
    else: [P[IX[g+nm]].pop('raw',None) for nm in ('.homes','.homes2','.homes3') if g+nm in IX]                             # REALN=0, only to compare: closed boxes, no proof
    px,pz=at0(face*(L/2-wall/2),0); add('wall',g+'.party',(px,(y0+top)/2,pz),(D,top-y0,wall),yw+90,on=[g+'.raft'],mat=0,col=(.34,.24,.19),g=g,dist=15)
    if wins:                                                                                                             # windows one can climb through in the end wall, only where mission 6 needs them: two on each of the two floors where the plank and the guards come in, one frame for the lines at each stop further down. All else stays shut for what the block leaves on it
        ww,sill,hw=.9,.9,1.4; q_=P[IX[g+'.party']]; q_['raw']=[]; q_['rawj']=[]
        def put(nm,v0,v1,h0,h1): x_,z_=at0(face*(L/2-wall/2),(v0+v1)/2); q_['raw'].append(dict(id=f'{g}.party.{nm}',kind='wall',mat='rc_old',mid=[x_,(h0+h1)/2,z_],size=[v1-v0,h1-h0,wall],yaw=yw+90))
        for f in range(n_):
            vw=wins.get(f,()); e_=[-D/2,*(k_ for v_ in vw for k_ in (v_-ww/2,v_+ww/2)),D/2]
            for k_ in range(len(vw)+1): put(f'{f}.p{k_}',e_[2*k_],e_[2*k_+1],Y[f],Y[f+1])
            for k_,v_ in enumerate(vw):
                for nm_,h0,h1 in (('sill',Y[f],Y[f]+sill),('head',Y[f]+sill+hw,Y[f+1])): put(f'{f}.{nm_}{k_}',v_-ww/2,v_+ww/2,h0,h1); q_['rawj']+=[dict(a=f'{g}.party.{f}.{nm_}{k_}',b=f'{g}.party.{f}.p{k_+e}',type='fixed') for e in (0,1)]
                m_=Y[f]+sill+hw/2; out=lambda d_,b_=0.,v_=v_:at0(face*(L/2+d_),v_+b_); x,z=out(-.02); dress((x,m_,z),(ww,hw,.12),yw+90,12,(.025,.022,.02),dist=15)
                for s_ in (-1,1): x,z=out(.05); dress((x,m_+s_*(hw/2+.05),z),(ww+.3,.12,.22),yw+90,3,(.24,.22,.20),dist=15); x,z=out(.05,s_*(ww/2+.05)); dress((x,m_,z),(.12,hw,.18),yw+90,3,(.24,.22,.20),dist=15)
                x,z=out(.25); glow(x,m_+.2,z,(1.,.62,.3),2.2,6.,15)
    at=lambda a,d:at0(a-face*1.5,d-D/2); grow(at,L-4,-52,top-1,0,yw,15,random.Random(tag),1.3); (places.clear_roof(o,(L,D),yw,top) if land else roof(at,L-3,top,0,D,yw,15,random.Random(tag),9))
    rs=random.Random(tag+'shop'); fr=lambda a_,d_:at0(a_,-D/2+d_); cz=-face*wall/2; n_=max(2,int((L-wall)/4.6)); wq=(L-wall)/n_; we=court[0]-cz+(L-wall)/2 if court else L-1.; ce=court[0]-we/2 if court else 0.; op_=[(cz-(L-wall)/2+q_*wq+.12-ce,cz-(L-wall)/2+(q_+1)*wq-.12-ce) for q_ in range(n_) if not court or cz-(L-wall)/2+(q_+1)*wq<court[0]+.05] if carve(g+'.homes') else []; live(lambda a_,d_:at0(a_+ce,-D/2-5.2+d_),we,-57.95,5.2,14.,yw,15,rs,op_)      # no shop fronts across the open court
    for k_ in range(max(2,int((L-5)/4.6))):                                                                              # shops along its foot, signs out over the terrace
        a_=-L/2+4.5+k_*4.6; x,z=fr(a_,-2.2); glow(x,-54.4,z,rs.choice((GOLD,NEON[0],NEON[1])),6.,15.,15); person(x,-57.4,z,rs)
        if k_%2==0: x,z=fr(a_+2.2,-1.1); h=rs.uniform(4,8); dress((x,-51.5+h/2,z),(1.3,h,.22),yw+90,4,rs.choice(NEON),dist=15,seed=rs.randrange(99))
    # what is left on its wall once the block is gone is drawn with the fall (big/tools of the building check): a strip 3.4 m wide on the tall one, 4 m on the low one. No window goes there
TW=math.radians(12.); neighbour('nextlow',17.5+15*math.cos(TW),2.55+15*math.sin(TW),30.,14.,-27.,-1,12.,cross=(-12.8,-9.2,-5.6,-1.2,3.1,7.,10.9,14.87),court=(3.1,14.87,.6),long=(0,2),heavy=(3,.7))                   # it leans on this one: low enough that the lean is the fourteen degrees the story asks for
neighbour('nexttall',-(12+GAP+8),-5.5,16.,12.,-1.5,1,wall=1.4,land=True,cross=(-7.87,-3.1,1.75,6.6),wins={16:(-.15,5.25),15:(-.15,5.25),11:(-.15,),9:(-.15,),8:(-.15,),7:(-.15,),6:(-.15,)})                                                             # its core walls stay at 35 cm: at 1 m they draw so much load that a floor strip on the lowest storey falls in a plain storm (tester's session, 22 December). The tall one, with the hill behind it: the plank, the lines, the bare wall with other people's wallpaper
VOID.append((166,180,-64.5,-59.5,32,46,.6,.3,.2))                                                                          # the scenery store: a cellar six metres deep that swallows part of the heap
for i in range(6):                                                                                                       # the terrace: five giant arches up the bare cliff, so that the street before the door is nine metres wide
    s=SR-20+8*i; b=B['E']; d1=inv('E',s,-60.)+1.2; d0=edge('E',s,1)-6.; o='rock'; yw=b.yaw(s); lo=TOPS['E'][0]; d2=d1-.9 if i==4 else d1      # d2: the fourth street slab and the top of its wall end 11 cm before the Red Door's raft. Until 22 December they stood 0.8 m in it, and took whatever fell off it
    for q in range(3): h0,h1=lo-.5+(-59.4-lo+.5)*q/3,lo-.5+(-59.4-lo+.5)*(q+1)/3; e_=d2 if q==2 else d1; x,z=b.at(s,(d0+e_)/2); o=add('wall',f'd.terrace.{i}.{q}',(x,(h0+h1)/2,z),(e_-d0,h1-h0,2.2),yw+90,on=[o],col=(.32,.22,.18),g='d.terrace',dist=15,**(dict(tie='E') if q<2 else {}))
    if i: x,z=b.at(s-4,(d0+d2)/2-.4); add('slab',f'd.terrace.top{i}',(x,-58.7,z),(8.3,1.4,d2-d0+.8),b.yaw(s-4),on=[f'd.terrace.{i-1}.2',f'd.terrace.{i}.2'],mat=2,col=PAVE,g='d.terrace',dist=15,walk=True); x,z=b.at(s-4,d0-.1); a_=math.radians(b.yaw(s-4)); [add('wall',f'd.terrace.kerb{i}.{k_}',(x+k_*2.72*math.cos(a_),-57.5,z-k_*2.72*math.sin(a_)),(2.62,1.,.5),b.yaw(s-4),on=[f'd.terrace.top{i}'],mat=0,col=(.24,.21,.185),g='d.terrace',dist=15,tm='rc_old',clear=['d.terrace.kerb*',f'd.terrace.top{i-1}',f'd.terrace.top{i+1}']) for k_ in (-1,0,1)]; dress((x,-56.72,z),(8.2,.55,.12),b.yaw(s-4),3,(.35,.08,.06),t=3,p=(1.7,0),dist=15); dress((x,-62,z),(8.2,5.,1.2),b.yaw(s-4),0,(.32,.22,.18),t=1,p=(2.9,0,4.),dist=15); glow(*[b.at(s-4,d0+2)[0],-54.6,b.at(s-4,d0+2)[1]],(1.,.5,.24),6,16.,15)      # the kerb, cut from the old foundation walls: it holds a metre of rubble when the block comes down
# the stair street to the next shelf is the skeleton's own east bowl stair

places.first_gate(rd,RY); MOUTH_AT=places.cliff_mouth('d.mouth','E',MOUTH5,-22.,15)                                       # the old stair and the first shut gate; the cable tunnel's mouth over Red Door
# ==== 2j. the Kitchen Line: blocks end-on to the train, with a slot ten metres wide, and the track on legs of its own =====
for e,x,w in ((1,-162.6,20.8),(-1,-156.4,9.2)):                                                                          # a podium seventy metres tall under the first two, its back against the cliff: kitchens all the way up
    zc=K.LZ+e*11.3; add('foundation',f'd.line0.base{e}',(x,-71.,zc),(w+.8,4.,13.),0,on='rock',col=STONE,g='d.line0',dist=7); add('shell',f'd.line0.pod{e}',(x,(-69.-.7)/2,zc),(w,69.-.7,12.6),0,on=[f'd.line0.base{e}'],mat=1,col=(.42,.34,.26),em=.62,g='d.line0',dist=7,strong='mega')
    rn=random.Random(f'pod{e}'); [grow(lambda u,d,zc=zc,x=x,w=w:(x+w/2-d,zc-u),12.,-66+q_*22,-46+q_*22,0,90,7,rn,1.6,2.2) for q_ in range(3)]
    if e>0: [grow(lambda u,d,zc=zc,x=x:(x+u,zc+6.3-d),20.,-66+q_*22,-46+q_*22,0,0,7,rn,1.6,2.2) for q_ in range(3)]
def doorsteps(tag,x,z,yaw,y0,y1,w=2.,going=.3,on='rock',into=.5):
    """steps on the rock from the ground y0 up to a door at y1. (x,z): the middle of the door's sill; yaw: the way he goes out"""
    n=math.ceil((y1-y0)/.175-.01); r_=(y1-y0)/n; a=math.radians(yaw); return [add('foundation',f'{tag}.step{q}',(x+math.cos(a)*going*(q+.5),(y0-into+y1-r_*(q+1))/2,z-math.sin(a)*going*(q+.5)),(going,y1-r_*(q+1)-y0+into,w),yaw,on=on,mat=0,col=STONE,g='d.line0.steps',dist=7,walk=True) for q in range(n-1)]
doorsteps('d.line0.door1',-162.6+10.8+.03,K.LZ+11.3,0,-70.,-69.); doorsteps('d.line0.door-1',-156.4,K.LZ-11.3+6.53,-90,-70.,-69.)      # two doors a metre above the ground shut off 193 homes
doorsteps('d.line0.top-1',-161.53,-17.2,180,.1,1.3,1.3,.28,['zero.W29','zero.W30'],0.)      # and one on the rim, 1.2 m above the street that runs past it, 76 more
q_=P[IX['d.lid.deck16.0']]; a_=math.radians(q_['yaw']); doorsteps('d.lid.edge16',q_['c'][0]-math.sin(a_)*(q_['size'][2]/2+.03),q_['c'][2]-math.cos(a_)*(q_['size'][2]/2+.03),q_['yaw']+90,-186.,LID,5.,.34)      # the Lid's deck ends a metre above the square before the Foundry's south walls: 118 homes
# they end under the rails, at +19: higher they hid the red hotel's arcades from the far view (coordinator, 22 December). Before, they were 45, 59 and 51 m high and the train went through them. The last one keeps its train: two sides up to +38 and two storeys across the rails. By 450 sight lines it hides nothing more there than a low one
for q,(x,b0,h1,w) in enumerate(((-157.,0.,19.,9.),(-168.6,0.,19.,9.),(-191.1,0.,38.,7.8))):
    ids=[]; g=f'd.line{q}'; rn=random.Random(g)
    for e in (-1,1):
        zc=K.LZ+e*11.3; b1=b0+1.3; ln=12.
        if q==2 and e<0: zc,ln=-10.2,8.4                                                                                  # it begins at z -14.4: from -18 on it stood inside the Carp's southern wall
        if q==1 and e<0:                                                                                                  # the west street goes through its foot: two walls beside the street, a thick floor across them, the homes on top
            a_=math.radians(65.); fl=[]; f=add('foundation',f'{g}.foot',(-168.55-.8*math.sin(a_),-2.3,-12.-.8*math.cos(a_)),(10.4,3.,10.5),65,on='rock',col=CONC,g=g,dist=7,clear=['d.line0.*'])      # one raft under the street and both walls. Until 22 December its last 0.9 m hung out over the cliff, with the outer wall on it: that wall stands 1.1 m further in now, and the street between them is 7.3 m wide
            for v_ in (-1,1): c_=1.3 if v_<0 else 0.; o_=4.85 if v_<0 else 3.75; wx,wz=-168.55+v_*o_*math.sin(a_)+c_/2*math.cos(a_),-12.+v_*o_*math.cos(a_)-c_/2*math.sin(a_); fl.append(add('wall',f'{g}.pass{v_}',(wx,2.2,wz),(10.-c_,6.,1.3),65,on=[f],col=(.30,.27,.24),g=g,dist=7,clear=['d.line0.*']))
            f=add('slab',f'{g}.floor',(-168.7,6.1,-12.),(13.6,1.8,12.),0,on=fl,col=CONC,g=g,dist=7); b1=7.; [glow(-168.6+q_*2.1,4.6,-12.-q_*4.4,GOLD,7,14.,7) for q_ in (-1,1)]
        elif q: f=add('foundation',f'{g}.raft{e}',(x,b0-1. if e<0 or q==2 else b0-.35,zc),(w-.6,2. if e<0 or q==2 else .7,ln+.6 if ln==12. else ln),0,on='rock' if q==2 or e<0 else [f'd.line0.pod{e}'],col=CONC,g=g,dist=7); b1=b0
        else: f=add('foundation',f'{g}.raft{e}',(x,b0+.3,zc),(w+.6,2.,12.6),0,on=[f'd.line0.pod{e}'] if q==0 or (q==1 and e>0) else 'rock',col=CONC,g=g,dist=7)
        ids.append(add('shell',f'{g}.half{e}',(x,(b1+h1)/2,zc),(w,h1-b1,ln),0,on=[f],mat=1,col=((.38,.31,.26),(.44,.37,.28),(.34,.32,.30))[q],em=.62,g=g,dist=7,strong='mega'))
        for side in (-1,1): grow(lambda u,d,side=side,zc=zc:(x-side*(w/2-d),zc+u*side),ln-.4,b1+1.,h1-1,0,90,7,rn,1.5,2.2)
        if h1<30: roof(lambda u,d,x=x,zc=zc:(x+u,zc-6+d),w,h1,0,12,0,7,rn,8); [glow(x+u_,h1+2.2,zc,(1.,.62,.28),4,12.,7) for u_ in (-2.5,2.5)]                      # cooks have their stoves on these roofs, under the rails
    if h1>30:
        add('shell',f'{g}.over',(x,41.,(K.LZ+17.3-14.4)/2),(w,6.,K.LZ+17.3+14.4),0,on=ids,mat=1,col=(.34,.32,.30),em=.62,g=g,dist=7,strong='mega'); roof(lambda u,d,x=x:(x+u,-14.1+d),w,44.,0,K.LZ+31.1,0,7,rn,8)
        for e in (-1,1):
            for y in np.arange(22,34,3.1): dress((x,y+1.2,K.LZ+e*5.25),(w-1,2.,.12),0,8,(.5,.32,.18),p=(1.6,),dist=7,seed=int(y)+q)              # lit kitchens at arm's length from the train
    for e in (-1,1): PLACED.append((x,K.LZ+e*11.3,7,b0,h1))

# the plank homes in the gaps between the houses, now that all the houses stand
for q,(k,j,s,lv) in enumerate(SLOTS):
    if not (k=='W' and B['W'].at(s,0)[1]<-40):
        ys_=[y+.02 for y in lv[1:-1]]; x_,z_=B[k].at(s,0); near=sorted((math.dist((c['c'][0],c['c'][2]),(x_,z_)),abs(c['c'][1]+c['size'][1]/2-y),round(c['c'][1]+c['size'][1]/2,2),c['id'],n_) for c in P if c['id'].startswith('land.') and c['id'].endswith('.top') for n_,y in enumerate(ys_) if abs(c['c'][1]+c['size'][1]/2-y)<.7)
        if os.environ.get('SLOT','0')=='1' and near and near[0][0]<45.:                                                    # the way in: a stair in the rock behind the slot, and a passage to the nearest landing of the towers at one of its heights
            _,_,yl,to,n_=near[0]; ys_[n_]=yl; PIN.add((f'slot{q}',n_)); STAIRS[f'slo{q}']=(k,((f'slot{q}',0),),((to,yl),)); MOUTHS[(f'slot{q}',0)]=f'slo{q}'; print(f'  slot{q}: its way out is {to}, {near[0][0]:.0f} m off')
        pegs(f'slot{q}',k,0,0,ys_,bay=4.2,ends=(s-BAY/2+.3,s+BAY/2-.3))

# ==== 2k. the Night Market, right under the start: striped roofs, lamp post, three signs one above another =================
rn=random.Random('nightmarket')
for w_ in [w_ for w_ in WALK if str(w_[7]).startswith('prow.') and w_[1] in (-24,-39,-54) and '.floor' in str(w_[7])]:
    x,y,z,hx,hz=w_[:5]
    for u in (-3.1,0,3.1):
        for v in (-2.9,2.9):
            if rn.random()<.24: continue
            sx,sz=x+u+rn.uniform(-.3,.3),z+v; c=rn.choice(((.62,.06,.05),(.10,.22,.42),(.60,.34,.05),(.08,.34,.24))); dress((sx,y+.55,sz),(2.4,1.1,1.5),0,8,WOOD,p=(1.2,),dist=4,seed=rn.randrange(99)); [dress((sx+(q-2)*.56,y+2.55,sz),(.56,.09,2.3),0,14,c if q%2 else (.72,.68,.60),em=.18,dist=4) for q in range(5)]; lamp(sx,y+2.1,sz,rn.choice(((1.,.62,.28),(1.,.62,.28),NEON[0],NEON[2])),4.5,4,10.)
            [pipe((sx+q*1.2,y,sz-1.),(sx+q*1.2,y+2.5,sz-1.),.04,(.2,.2,.2),3) for q in (-1,1)]
    for _ in range(4): person(x+rn.uniform(-4,4),y,z+rn.uniform(-1.6,1.6),rn)

places.valve_hall()
# ==== 2l. the Drowned Market: black water in the foot of the Drum, stalls on duckboards, a gallery on pillars of the old rock
DX,DZ=120.,140.                                                                                                       # the ring stays inside radius 20.8: the Drum's stairs climb round outside it
dress((DX,-185.5,DZ),(41,.3,41),0,7,(.010,.018,.020),dist=16); dress((DX,-185.5,DZ),(41,.3,41),45,7,(.010,.018,.020),dist=16)
for i in range(12):
    a=2*math.pi*(i+.5)/12; x,z=DX+18.4*math.cos(a),DZ+18.4*math.sin(a); add('column',f'd.sump.{i}',(x,-178.2,z),(2.6,15.6,2.6),math.degrees(-a),on='rock',col=(.24,.23,.21),g='d.sump',dist=16,tm='stone')
    a0,a1=a,a+2*math.pi/12; p0,p1=(DX+18.4*math.cos(a0),DZ+18.4*math.sin(a0)),(DX+18.4*math.cos(a1),DZ+18.4*math.sin(a1)); L=math.dist(p0,p1); yw=math.degrees(math.atan2(-(p1[1]-p0[1]),p1[0]-p0[0])); m=((p0[0]+p1[0])/2,(p0[1]+p1[1])/2); add('slab',f'd.sump.ring{i}',(m[0],-169.8,m[1]),(L+1.2,1.2,4.6),yw,on=[f'd.sump.{i}',f'd.sump.{(i+1)%12}'],mat=2,col=PAVE,g='d.sump',dist=16,walk=True)
    c=NEON[(2,0,1)[i%3]]; dress((m[0],-172.6,m[1]),(4.4,1.3,.3),yw,4,c,dist=16,seed=i*5); glow(m[0],-174,m[1],c,9,20.,16); am=a+math.pi/12; rx,rz=DX+14*math.cos(am),DZ+14*math.sin(am); add('slab',f'd.duck{i}',(rx,-185.05,rz),(5.4,1.5,4.),yw,on=['drum.floor'],mat=2,col=(.26,.19,.12),g=f'd.duck{i}',dist=16,walk=True); dress((rx,-183.2,rz),(2.8,2.2,1.8),yw,8,WOOD,p=(1.4,),dist=16,seed=i); dress((rx,-181.6,rz),(3.8,.12,3.),yw,14,rn.choice(((.5,.06,.05),(.1,.2,.28))),em=.25,dist=16); glow(rx,-182,rz,(1.,.6,.3),6,14.,16)
def part_neighbours():
    """a movement gap where two blocks of homes stand side by side: each has its own cross walls at its ends and carries itself, so they may not hang on each other while they settle. Blocks that stand one on the other are left joined"""
    byn={}
    for q in P:
        s_='.'.join(q['id'].split('.')[:2])
        if s_ in STK: byn.setdefault(s_,[]).append(q)
    nm=list(byn); pts={s_:[v[0] for v in STK[s_]['pt'].values()] for s_ in nm}
    for i,a_ in enumerate(nm):
        for b_ in nm[i+1:]:
            la,lb=STK[a_]['lv'],STK[b_]['lv']
            if min(la[-1],lb[-1])-max(la[0],lb[0])<2. or min(math.dist(u,v) for u in pts[a_] for v in pts[b_])>BAY+4.: continue
            if any(o.startswith(b_+'.') for q in byn[a_] for o in q['on']) or any(o.startswith(a_+'.') for q in byn[b_] for o in q['on']): print('blocks that lean on each other:',a_,b_); continue
            for q in byn[a_]: q.setdefault('clear',[]).extend((b_+'.*','stub.'+b_+'.*'))
            for q in byn[b_]: q.setdefault('clear',[]).append('stub.'+a_+'.*')
# ==== the back quarter: low houses, yards, sheds and tanks on the flat floor along the south edge, west and east of the slab blocks. Until 22 December it was bare ground, and from the south one looked straight at it
rn=random.Random('backquarter'); n_=0; YD=0; NO_=[]; old_=HOME[:],R.getstate(); tones((.42,.38,.33),(.36,.40,.41),(.50,.44,.36),(.40,.33,.29),(.46,.46,.42))
for (xa,xb) in ((-190,-100),(88,214)):
    for i_,x0 in enumerate(np.arange(xa,xb,13.6)):
        for j_,z0 in enumerate(np.arange(151,248,12.7)):
            x,z=x0+rn.uniform(-.8,.8)+(j_%2)*3.,z0+rn.uniform(-.6,.6); w,d=rn.uniform(7.5,10.4),rn.uniform(6.4,8.6); h=rn.choice((9,12,12,15,15,18,18,21,24)); yaw=(i_//3*7+j_//3*11)%17-8; r=max(w,d)/2; yd=(i_*5+j_*3)%7==0; q_=[(x+a_,z+b_) for a_ in (-r,0,r) for b_ in (-r,0,r)]; g=[float(ground(*c)) for c in q_]
            if max(g)>-185.5 or min(g)<-186.5 or max(abs(x),abs(z))+r>247.5 or min(float(np.min(np.hypot(B[k].P[:,0]-x,B[k].P[:,1]-z))) for k in 'WSE')<12.5+r: continue
            box_=lambda m_,h_,of:hits(lambda u,v:(x+u,z+v),-r-m_,r+m_,-r-m_,r+m_,-189.,-186+h_,of)
            if box_(3.4,h,lambda q:q['id'].startswith(('rise.','land.'))) or box_(1.2,h,None): h=9.                         # 3.2 m stay free in front of the big stairs
            if box_(3.4,h,lambda q:q['id'].startswith(('rise.','land.'))) or box_(1.2,h,None) or not free(x,z,r*.92,-185.9,-186+h,1.1): NO_.append((round(x),round(z),box_(3.4,h,lambda q:q['id'].startswith(('rise.','land.'))) or box_(1.2,h,None) or 'kept free')); continue
            PLACED.append((x,z,r*.92,-186,-186+h)); c=math.radians(yaw); f=lambda u,v:(x+u*math.cos(c)+v*math.sin(c),z-u*math.sin(c)+v*math.cos(c))
            if not yd: hut(f'bak{n_}',x,z,w,d,-186+h,yaw,rn,dist=8); n_+=1; continue
            YD+=1                                                                                                         # a yard: a shed with an open front, a tank on legs or drums, crates, washing, a lamp on a pole, somebody at work
            sx,sz=f(0,-d/2+1.2); dress((sx,-184.7,sz),(w*.8,2.6,2.2),yaw,8,WOOD,p=(w*.4,),dist=8,seed=rn.randrange(99)); dress((sx,-183.3,sz),(w*.86,.12,2.8),yaw,14,TIN,dist=8)
            if rn.random()<.6: tx,tz=f(-w/2+1.6,d/2-1.8); pipe((tx,-184.3,tz),(tx,-181.9,tz),1.1,(.24,.29,.28),3); [dress((tx+a_*.8,-185.15,tz+b_*.8),(.14,1.7,.14),0,3,(.18,.15,.12),dist=8) for a_ in (-1,1) for b_ in (-1,1)]
            for _ in range(rn.choice((3,4,5))): cx,cz=f(rn.uniform(-.1,.45)*w,rn.uniform(-.1,.42)*d); s_=rn.uniform(.6,1.1); dress((cx,-186+s_/2,cz),(s_,s_,s_*.8),rn.uniform(0,90),11,rn.choice(((.36,.24,.13),(.16,.24,.30),(.42,.16,.10))),dist=8)
            lx,lz=f(w/2-.5,-d/2+3.4); dress((lx,-183.6,lz),(.12,4.8,.12),0,3,(.12,.11,.10),dist=8); glow(lx,-181.6,lz,rn.choice((GOLD,(1.,.62,.30),(1.,.62,.30),NEON[2])),6,18.,8); px,pz=f(rn.uniform(-1,1),.4); person(px,-186,pz,rn)
HOME[:]=old_[0]; R.setstate(old_[1]); print('back quarter:',n_,'houses,',YD,'yards; no room at',len(NO_),NO_)
CUT=('d.tem','d.kit','d.court','d.line','d.hum','d.switch')      # the streets that have stood a storm with their homes cut like this. In Kitchen Line the arches then took the push along the street and sheared, until it had back walls: so no other street gets the cut before it has been tested
def beside_posts():
    """homes end a hand's breadth (6 cm) short of the pier in front of them and of the prop that goes past their corner. Drawn into each other they were cast together on a strip of a few decimetres, and every bit the street sank tore there: the hardest place of Sparrow Town, the switch hall and the burial court. A home is cut on the side where it loses least; one that hangs between its walls keeps its width.
    Only in the streets named in CUT. Not in the wall beside the Red Door: its homes lean on those props. Cut clear of them, d.red1.1.1.homesb sheared in a full storm (22 December)"""
    O=[q for q in P if q['id'].startswith('d.') and q['id'].rsplit('.',1)[-1] in ('prop','pier','pier2')]; n=0; lost=0.; worst=(0,'')
    for h in P:
        if not h['id'].startswith(CUT) or not re.fullmatch(r'd\..*\.homes[ab]?\d?',h['id']) or h['kind']!='shell' or h.get('raw') is not None: continue
        for o in O:
            (x,y,z),(L,H,W)=h['c'],h['size']
            if abs(o['c'][0]-x)+abs(o['c'][2]-z)>24 or min(y+H/2,o['c'][1]+o['size'][1]/2)-max(y-H/2,o['c'][1]-o['size'][1]/2)<=.02: continue
            a=math.radians(h['yaw']); c,s_=math.cos(a),math.sin(a); b=math.radians(o['yaw']); cb,sb=math.cos(b),math.sin(b); l,w=o['size'][0]/2,o['size'][2]/2
            C=[(o['c'][0]+u*cb+v*sb-x,o['c'][2]-u*sb+v*cb-z) for u,v in ((-l,-w),(l,-w),(l,w),(-l,w))]; U=[p_*c-q_*s_ for p_,q_ in C]; V=[p_*s_+q_*c for p_,q_ in C]; g=.06
            if max(U)<-L/2-g+.01 or min(U)>L/2+g-.01 or max(V)<-W/2-g+.01 or min(V)>W/2+g-.01: continue
            free=any(f.endswith(('.floor','.homesa','.homesb','.homes','.street')) for f in h['on'])      # it stands on a floor: its side may move. Else the walls beside it carry it
            K_=[((max(V)+W/2+g)*L,0,0,max(V)+W/2+g,0),((W/2-min(V)+g)*L,0,0,0,W/2-min(V)+g)]+([((max(U)+L/2+g)*W,max(U)+L/2+g,0,0,0),((L/2-min(U)+g)*W,0,L/2-min(U)+g,0,0)] if free else [])
            m,u0,u1,v0,v1=min(k_ for k_ in K_ if k_[0]>0); n+=1; lost+=m*max(1,round(H/2.9)); worst=max(worst,(round(m,1),h['id']+' beside '+o['id']))
            du,dv=(u0-u1)/2,(v0-v1)/2; h['c']=(x+du*c+dv*s_,y,z-du*s_+dv*c); h['size']=(L-u0-u1,H,W-v0-v1)
    print(f'homes cut clear of piers and props: {n} times, {lost:.0f} m2 of floor in all, the most at once {worst}')
_finish=K.finish
def trim(id,m=.2,most=4.,of=lambda p:not p['id'].startswith('d.')):
    """cut a slab or a raft back, on the side where that takes least, until it is clear of what others have built there"""
    q=P[IX[id]]; (x,y,z),(L,H,W)=q['c'],q['size']; a=math.radians(q.get('yaw',0)); at=lambda u,v:(x+u*math.cos(a)+v*math.sin(a),z-u*math.sin(a)+v*math.cos(a))
    for c in np.arange(0,min(most,min(L,W)*.45),.1):
        for u0,u1,v0,v1 in ((c,0,0,0),(0,c,0,0),(0,0,c,0),(0,0,0,c)):
            b=(-L/2+u0,L/2-u1,-W/2+v0,W/2-v1)
            if not hits(at,*b,y-H/2+.05,y+H/2-.05,of,m):
                if c: cx,cz=at((b[0]+b[1])/2,(b[2]+b[3])/2); q['c'],q['size']=(cx,y,cz),(b[1]-b[0],H,b[3]-b[2]); print(f'cut back {id} by {c:.1f} m')
                return
    print('NOT CLEAR:',id,'of',hits(at,-L/2,L/2,-W/2,W/2,y-H/2+.05,y+H/2-.05,of,m))
def finish():
    for id in ('d.courtup0.1.top','d.courtup0.2.top','d.line0.raft-1','d.line1.raft1','d.line2.raft1'): trim(id)
    trim('d.line1.foot',of=lambda p:p['id'].startswith('line.')); trim('d.courtup0.2.3.homesa',m=.05)
    for q in P:                                                                                                          # an arched bridge's deck is solid concrete, not the hollow box the tester takes a bridge for
        if q['kind']=='bridge' and q['id'].startswith('d.arc'): q['rho']=24.5
    for q in P:                                                                                                          # what stands on another's floor starts at its top
        if q['id'].startswith(('d.duck','d.sump.','d.shut.')) and q['kind'] in ('column','slab','foundation','wall') and q.get('on') in ('rock',['rock']):
            (x,y,z),(L,H,W)=q['c'],q['size']; a=math.radians(q.get('yaw',0)); f=hits(lambda u,v:(x+u*math.cos(a)+v*math.sin(a),z-u*math.sin(a)+v*math.cos(a)),-L/2,L/2,-W/2,W/2,y-H/2+.01,y-H/2+.02,lambda p:p['id'].startswith(('drum','rise')) and p['kind']=='slab',0.)
            if f: top=P[IX[f]]['c'][1]+P[IX[f]]['size'][1]/2; b=y+H/2; q.update(c=(x,(top+b)/2,z),size=(L,b-top,W),on=[f,'rock']) if 0<top-y+H/2<1 else None
    beside_posts(); _finish(); part_neighbours()
    for a_,b_ in (('d.hearth.roof',['line.W1.*']),('d.terrace.top',['d.block.raft*']),('d.nextlow.',['rise.Ebowl1*']),('d.hearth.',['rise.Wbowl0*']),('d.redm0.0.0.',['rock.d.red1*','rock:d.red1*','cliff.d.red1*']),('d.fos0.5.0.',['rock.lid*']),('d.redm0.0.7.',['d.nextlow.raft*']),('d.line',['zero.*']),('d.flood5.',['d.lid.arch*','rock.lid*'])):      # where two neighbours only touch there is a gap between them: a pin at two heights holds like a clamp
        for q in P:
            if q['id'].startswith(a_) and not q['id'].startswith('d.line0.top-1.'): q.setdefault('clear',[]).extend(b_)      # those steps stand on the rim's street
    for q in P:                                                                                                          # the north leg of the railway passes a hand's breadth from the hearth and the last street: they do not hang on it
        if q['g']=='d.hearth': q.setdefault('clear',[]).extend(('line.W1.leg1*',)+(('line.W1.leg-1*',) if q['id'].startswith('d.last') else ()))
    def asdrawn(Q):                                                                                                      # drawn as it is tested
      for q in Q:
        if not q['id'].startswith('d.'): continue
        (x,y,z),(L,H,D)=q['c'],q['size']; a=math.radians(q.get('yaw',0)); at=lambda u:(x+math.cos(a)*u,y,z-math.sin(a)*u)
        if q.get('arch') and q['kind']=='beam' and q.get('raw') is None:                                                  # the stone over a street: what carries is the length over the crown, and it carries all that is drawn beside the crown
            hw,sp,ri=q['arch'][:3]; h=max(.8,H-ri-sp); q['raw']=[dict(kind='beam',mid=[x,y+H/2-h/2,z],size=[L,h,D],yaw=q['yaw'],weight=24.5*max(1.,(L*H-2*hw*sp-math.pi/2*hw*ri)/(L*h)))]
        if (q.get('peg') or 0)>=2.4: dress(at(-L/2+q['peg']-.3-.25),(.7,1.4,1.4),q['yaw'],0,STONE,dist=q['dist'])          # the block of concrete that holds a beam in the rock
        if q.get('pend'): dress(at(L/2-.25),(.5,2.,2.),q['yaw'],0,STONE,dist=q['dist'])                                    # and the one behind a prop
        n_=bolts_of(q)
        if n_:
            q['bars'],q['deep']=n_; al,ac=(math.cos(a),-math.sin(a)),(math.sin(a),math.cos(a))
            if q.get('pend'): nuts(n_[0],at(L/2-.5),2.,ac,(-al[0],-al[1]),q['dist'])
        if q.get('pend') and q.get('rawj') is None:                                                                        # drawn up to its concrete block and no further, so that what is drawn is what weighs. The body is the one teststand.py makes of a prop, piece for piece
            e_=lambda u:[at(u)[0],y+H/2,at(u)[2]]; ns,nr='stub.'+q['id'],'cliff.'+q['id']
            q['raw']=[dict(id=q['id'],group=q['id'],kind='beam',mat=q.get('tm','steel'),size=[D,H],**{'from':e_(-L/2),'to':e_(L/2-.5)}),dict(id=ns,group=ns,kind='wall',mat='rc',mid=list(at(L/2-.25)),size=[.5,2.,2.],yaw=q['yaw'],cell=[9,9,9]),dict(id=nr,kind='ground',mat='rock',mid=[at(L/2+2.)[0],(y+1.05-262)/2,at(L/2+2.)[2]],size=[4.,y+1.05+262,2.4],yaw=q['yaw'])]
            q['rawj']=[dict(a=ns,b=nr,type='anchor'),dict(a=q['id'],b=ns,type='pin'),dict(a=q['id'],b=q['pend'],type='pin')]; q['c']=at(-.25); q['size']=(L-.5,H,D)
        if q.get('raw') and q.get('rawj') is None and any(w.get('bolt') and str(w.get('id','')).startswith('pad.') for w in q['raw']):      # a strut's pad is bolted to the face behind it and to nothing else. In the test it also stood on the block of rock that stands in for the next beam's hole below, as on a loose foot: it slid there, and the tester took it away
            q['rawj']=[dict(a=w['id'],b=w['bolt'],type='anchor') for w in q['raw'] if w.get('bolt')]+[dict(a=w['id'],b='peg.*',type='none') for w in q['raw'] if str(w.get('id','')).startswith('pad.')]; q['raw']=[{k_:v_ for k_,v_ in w.items() if k_!='bolt'} for w in q['raw']]
        if '.strut' in q['id'] and q.get('raw') and len(q['raw'])>1 and q['raw'][1]['id'].startswith('pad.'): w=q['raw'][1]; b=math.radians(w['yaw']); dress((w['mid'][0]+.35*math.sin(b),w['mid'][1],w['mid'][2]+.35*math.cos(b)),(1.2,1.2,1.7),w['yaw'],0,STONE,dist=q['dist']); nuts(n_[0],(w['mid'][0]-.5*math.sin(b),w['mid'][1],w['mid'][2]-.5*math.cos(b)),1.2,(math.cos(b),-math.sin(b)),(-math.sin(b),-math.cos(b)),q['dist'])      # its block, let into the rock as far as the rock is rough
    asdrawn(list(P)); n0_=len(P); begin('under'); import terraces; ways(terraces); terraces.build(globals()); asdrawn(P[n0_:])
    for q in P:                                                                                                          # the word of a street that hangs or spans, for the one who reads the city's table. No test reads it
        for a_,b_ in (('d.lid.deck','lid'),('d.legs.span','road on legs'),('d.arc','arched bridge'),('d.tie','tower bridge'),('d.ter','terrace'),('d.stair.','stair in the rock')):
            if q['id'].startswith(a_) and q['kind'] in ('slab','bridge','beam','arch') and q['id'].split('.')[1]!='terrace': q['street']=b_
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'wells.py')): begin('under'); import wells; wells.build(globals())      # the stairwells inside the houses: a file of their own, not mine
    begin('under'); places.well()
K.finish=finish                                                                                                          # the Well is dressed last, inside the finished tower
HOME[:]=HOME0
