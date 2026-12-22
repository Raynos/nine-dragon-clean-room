"""terraces on the slopes that were still bare: rows of small homes on streets that hang on the cliff, each block with its own stair from the ledge below to the ledge above.
A street hangs as in under.galleries: two steel needles PEG metres into the rock, a strut under each down to a concrete block let into the face, a deck, homes at the back.
The stair is cut into the rock behind the needles' ends (it hung outside at first, and fell): in one bay a passage goes in between the homes to a shaft with two flights a storey, landings of rock. Railings are only drawn, posts let into the deck.
A block is built once its name stands in TESTED, that is, once a test has seen it stand. TERR=1 builds all, TERR=wa,wb builds those"""
import collections,math,os,random
import numpy as np
import stairs as ST
from life import Bay
import places
from places import WARM,IRON
TESTED=('wa','wc','we','wf','ea')
ON=os.environ.get('TERR',','.join(TESTED)).split(',')
# wall, s from, s to, which cliff (0 = from the valley floor), the look, a name
BLOCKS=[('E',1000.,1066.,1,'spa','ea'),('E',1000.,1066.,0,'spa','eb'),('E',945.,1016.,2,'red','ec'),('E',1042.,1092.,2,'red','ed'),('E',1184.,1218.,2,'fou','ee'),('E',1184.,1218.,1,'fou','ef'),('E',1184.,1218.,0,'fou','eg'),
        ('W',1226.,1285.,0,'tem','wa'),('W',1226.,1285.,1,'tem','wb'),('W',1117.,1184.,2,'hum','wc'),('W',1210.,1243.,2,'tem','wd'),('W',1462.,1512.,2,'spa','we'),('W',1462.,1512.,1,'spa','wf')]
MADE=[]                                                                                                                    # (name, homes, streets, stairs)
def build(G):
    todo=[b for b in BLOCKS if ON==['1'] or b[-1] in ON]
    if not todo: return
    env(G)
    for b in todo: block(*b)
    print('terraces:',MADE,'homes together',sum(m[1] for m in MADE))
def env(G):
    globals().update({k:v for k,v in G.items() if not k.startswith('__') and k not in ('ON','TESTED','BLOCKS','MADE','build','block','row','shaft','env','Bay','ST')})
def block(k,s0,s1,j,look,nm):
    T=TOPS[k]; lo=T[j-1] if j else FLOOR; hi=T[j]; n=max(2,round((hi-lo)/6.6)); p=(hi-lo)/n; m=int((s1-s0)/BAY); S=[s0+(i+.5)*BAY for i in range(m)]; steel,deck,strong,cols=LOOKS[look]; own=f'd.ter{nm}'
    rows=[r for r in range(1,n) if lo+p*r<-13]; OK={}
    why=collections.Counter()
    for r in rows:
        y=lo+p*r; dr=p-.9
        for i,s in enumerate(S):
            at,yw=frame(k,s); d=min(inv(k,q,y-.2) for q in (s-BAY/2,s,s+BAY/2)); reach=min(7.4,dr*1.15)
            no='a landing' if blocked(k,s,BAY/2,y-dr-1.5,y+5) else 'kept space' if kept(k,s,BAY/2,d-reach,d,y-dr-1,y+4.6) else 'a house' if not free(*at(0,d-reach/2),3.4,y-6,y+4.6) else 'a piece' if solid([(at(u,v)[0],y+h,at(u,v)[1]) for u in (-3.9,-2,0,2,3.9) for v in (d-reach,d-reach/2,d-2,d-.2) for h in (-dr-1.2,-dr*.7,-3.,-1.2,-.3,1.2,3.,4.8)],own) else ''
            why[no or 'free']+=1
            if not no: OK[r,i]=(at,yw,d,reach,y)
    print(f'terraces {nm}: {len(rows)} rows of {m} bays,',dict(why))
    # the stair stands where it opens the most. It is cut in the rock, so it can pass a row where nothing is built; only bays that hang together with it, level by level, are built
    def reachd(c):
        R=set()
        for r in rows:
            if (r,c) not in OK: continue
            R.add((r,c))
            for e in (1,-1):
                i=c+e
                while (r,i) in OK: R.add((r,i)); i+=e
        return R
    for part in 'abcd':
        if not rows or not OK: return
        best=max(range(m),key=lambda c:(len(reachd(c)),-abs(c-m/2))); R=reachd(best)
        if len(R)<8: return
        row(k,s0,p,lo,rows,S,best,R,{q:OK[q] for q in R},nm+part,LOOKS[look],strong)
        for q in R: OK.pop(q)
def row(k,s0,p,lo,rows,S,best,R,OK,nm,LK,strong):
    steel,deck,strong,cols=LK; own=f'd.ter{nm}'; top=max(r for r,i in R)
    homes=0; rn=random.Random(nm)
    for r,i in sorted(R,reverse=True):
        at,yw,d,reach,y=OK[r,i]; s=S[i]; N=f'{own}.{i}.{r}'; dr=p-.9; st=i==best; bg_=reach>7.4; wd=min(BAY,math.dist(B[k].at(s-BAY/2,d-reach),B[k].at(s+BAY/2,d-reach)),math.dist(B[k].at(s-BAY/2,d),B[k].at(s+BAY/2,d)))-.12; bm=[]; e_=wd/2
        for q_,u in (('a',-2.15),('b',2.15)):
            f0=sock(at,u,max(inv(k,s_,y-dr) for s_ in (s+u-1,s+u+1)),y-dr+.25,1.,4.); fd=bed(at,u,inv(k,s+u,y-.9),y-.9); L=reach+PEG+(fd-d); x,z=at(u,fd+PEG-L/2)
            bm.append(add('beam',f'{N}.needle{q_}',(x,y-.9,z),(L,.8,.7),yw+90,on='rock',col=steel,g=N,peg=PEG,tm='steel',mat=3)); p0=at(u,f0+.5); p1=at(u,d-reach+1.1); x2,z2=at(u,f0+3.1); xp,zp=at(u,f0+.65)
            pipe((p0[0],y-dr,p0[1]),(p1[0],y-1.4,p1[1]),.42,steel,3); add('raker',f'{N}.strut{q_}',c=((p0[0]+p1[0])/2,y-(dr+1.4)/2,(p0[1]+p1[1])/2),size=(math.dist(p0,p1),.9,.8),yaw=yw+90,on='rock',col=steel,g=N,clear=[f'{own}.{i}.{r-1}.*'],raw=[dict(kind='beam',mat='steel',cell=[2.4,9,9],**{'from':[p0[0],y-dr+.25,p0[1]],'to':[p1[0],y-1.25,p1[1]]},size=[.8,.9]),dict(id=f'pad.{N}{q_}',group=N,kind='wall',mat='rc',mid=[xp,y-dr,zp],size=[1.2,1.2,1.],yaw=yw,bolt=f'rock.{N}{q_}',cell=[9,9,9]),dict(id=f'rock.{N}{q_}',group=f'rock.{N}{q_}',kind='ground',mat='rock',mid=[x2,(y-dr+1.2-262)/2,z2],size=[2.,y-dr+1.2+262,4.],yaw=yw)])
        FM=(2,deck); fr=ST.Fr(*at(0,0),yw,(math.sin(math.radians(yw)),math.cos(math.radians(yw)))); sk=dict(step=(.20,.19,.17),rail='iron',hand=(.16,.05,.04))
        def slab(id,u0,u1,d0,d1): x,z=at((u0+u1)/2,(d0+d1)/2); return add('slab',f'{N}.{id}',(x,y-.25,z),(u1-u0,.5,d1-d0),yw,on=bm,mat=FM[0],col=FM[1],g=N,walk=True)
        fl=slab('deck',-e_,e_,d-reach+.05,d-.05); dd=P[-1]['dist']; HD=4.2 if rn.random()<.75 else 3.4; hs=p-1.65; op=[]
        for u0,u1 in ((-1.7,1.7),(-e_,-2.65),(2.65,e_))[1 if st else 0:]:                                                               # homes between the struts of the street above
            if u1-u0<1.2: continue
            h=hs*rn.choice((1,1,.72)); x,z=at((u0+u1)/2,d-HD/2-.05); add('shell',f'{N}.home{u0:.0f}',(x,y+h/2,z),(u1-u0,h,HD-.1),yw,on=[fl],clear=[f'{own}.{i}.{r+1}.*'],mat=1,col=rn.choice(cols),em=.45,g=N,dist=dd,strong=strong,seed=rn.randrange(9999)); homes+=1; carve(f'{N}.home{u0:.0f}') and op.append((u0,u1)); x,z=at((u0+u1)/2,d-HD/2-.3); dress((x,y+h+.07,z),(u1-u0+.3,.14,HD+.5),yw,3,rn.choice((TIN,(.24,.12,.08))),dist=dd)
        f=lambda u,v,at=at,d=d,reach=reach:at(u,d-reach+v); live(f,wd-.2,y,reach-HD,p-1.6,yw,dd,rn,op); tubes(f,yw,wd,y,(reach-HD)*.5,dd,rn,min(3.6,p-1.6),4.2,14.)
        rails=[((-e_,e_),d-reach+.1)]; x,z=at(0,rails[0][1]); dress((x,y+.55,z),(wd,1.1,.08),yw,3,(.10,.10,.11),t=3,p=(1.7,0),dist=dd)
        for e in (-1,1):
            if (r,i+e) not in R: x,z=at(e*(e_-.05),d-reach/2-2.1); dress((x,y+.55,z),(reach-4.4,1.1,.08),yw+90,3,(.10,.10,.11),t=3,p=(1.7,0),dist=dd)
    shaft(own,k,S[best],[(lo,None)]+[(lo+p*r,OK[r,best][2] if (r,best) in R else None) for r in range(1,top+1)],p,dd)
    MADE.append((nm,homes,len(R),top))
def shaft(own,k,s,L,p,dd,D=None,side={}):
    """a stair cut in the rock behind the streets. L: height and rock face of every stop from below, the face None where nothing opens. p: the height of a storey, or None when the stops lie at any height: then there is a pair of flights for every 6.6 m. side: at which stops a passage leads off, to the left (-1) or right (1)"""
    at,yw=frame(k,s); a=math.radians(yw); fr=ST.Fr(*at(0,0),yw,(math.sin(a),math.cos(a))); rn=random.Random(own+'shaft'); g=own+'.shaft'; d0=[inv(k,s,L[0][0]+1.2) if p else L[0][1]]+[q[1] for q in L[1:]]; D=D or max(q for q in d0 if q is not None)+PEG+.25      # behind the needles' ends
    F=[(0,None)]                                                                                                          # every landing: which stop it is, and the height it climbs from the one before
    if p: F+=[(q,p) for q in range(1,len(L))]
    else:
        for q in range(1,len(L)): h=L[q][0]-L[q-1][0]; m=math.ceil(h/6.6); F+=[(q if e==m-1 else None,h/m) for e in range(m)]
    n_=lambda h:math.ceil(h/2/.176) if p else max(math.ceil(h/2/.176),min(19,round(h/2/.155))); run=(max(n_(h) for _,h in F[1:])-1)*.26; W=1.2; GR=(.21,.20,.185); sk=dict(step=(.22,.21,.19),rail='iron',hand=IRON); ids=[]; y0=L[0][0]
    b=Bay(lambda u,d:at(run/2+W/2+u,D+d),y0,yw,dd,rn); H=L[-1][0]-y0+2.7; T=run+2*W; places.tubeshaft(b,-.1,H,T,2*W+.1,GR,p or 6.6,'f'); b.box(W/2+.05,H/2,-.2,(T-W-.1,H,.4),0,GR); b.box(0,H+.2,W,(T+.8,.4,2*W+.9),0,GR); b.box(0,H/2,W+.05,(run-.5,H,.08),0,GR); y=y0
    for q,(y_,_) in enumerate(L):
        if d0[q] is not None: c=Bay(lambda u,d,q=q:at(u,d0[q]-.3+d),y_,yw,dd,rn); e_=side.get(y_,0); lp=D-d0[q]+.3; places.cave(c,1.3,2.3,lp,GR,'b'+('f' if y_>-.5 or d0[q]<D-1.6 else '')+{0:'',1:'r',-1:'l'}[e_]); e_ and [c.box(e_*.85,1.15,(a_+b_)/2,(.4,2.3,b_-a_),0,GR) for a_,b_ in ((0.,lp-1.85),(lp-.55,lp)) if b_-a_>.05]; fr.box('slab',f'{g}.{q}.pass',(-.6,.6),(d0[q]-.02,D),(y_-.3,y_),on='rock',mat=0,col=GR,g=g,dist=dd,walk=True,**(dict(clear=['rock.*']) if own.startswith('d.stair.') else {})); [c.lamp(0,2.1,v,WARM,2.2,8.) for v in np.arange(1.4,D-d0[q],5.)]
        if q+1<len(L): b.box(-T/2+W/2,(y_+2.3+L[q+1][0])/2-y0,-.2,(W+.1,L[q+1][0]-y_-2.3,.4),0,GR)
    for q,(stop,p_) in enumerate(F):
        if q: y+=p_
        ids.append(fr.box('slab',f'{g}.{q}.land',(-W/2,W/2),(D,D+2*W+.1),(y-.3,y),on='rock',mat=0,col=GR,g=g,dist=dd,walk=True))
        if q:
            n=n_(p_); ym=y-p_/2; h=fr.box('slab',f'{g}.{q}.half',(run+W/2,run+1.5*W),(D,D+2*W+.1),(ym-.3,ym),on='rock',mat=0,col=GR,g=g,dist=dd,walk=True); b.lamp(run/2+W/2,ym+2.2-y0,W,WARM,2.4,9.)
            ST.flight(fr,f'{g}.{q}.up0',(W/2,D+W/2),(run+W/2,D+W/2),y-p_,ym,W-.04,n,g,dd,[ids[q-1],h],sk); ST.flight(fr,f'{g}.{q}.up1',(run+W/2,D+1.5*W+.1),(W/2,D+1.5*W+.1),ym,y,W-.04,n,g,dd,[h,ids[q]],sk)
    if y>-.5:                                                                                                             # it comes up through the rim: a small house of brick over the last flight, its door towards the cliff
        hu0,hu1=-W/2-.35,run+1.5*W+.35; hb=[fr.box('wall',f'{g}.head.{nm}',u_,v_,(y-.6,y+2.7),on='rock',mat=0,col=GR,g=g+'.head',dist=dd,**k_) for nm,u_,v_,k_ in (('b',(hu0,hu1),(D+2*W+.15,D+2*W+.45),{}),('l',(hu0,hu0+.3),(D-.4,D+2*W+.13),{}),('r',(hu1-.3,hu1),(D-.4,D+2*W+.13),{}),('f',(W/2+.1,hu1-.32),(D-.4,D-.1),{}))]; fr.box('slab',f'{g}.head.roof',(hu0,hu1),(D-.4,D+2*W+.45),(y+2.7,y+2.95),on=hb,mat=3,col=(.20,.13,.10),g=g+'.head',dist=dd)
    print(f'  stair {own}: {len(L)} stops, {len(F)-1} storeys, steps {min(h/2/n_(h) for _,h in F[1:]):.3f} to {max(h/2/n_(h) for _,h in F[1:]):.3f} m high, {run/(max(n_(h) for _,h in F[1:])-1):.2f} deep or more, {D:.1f} m behind the foot')
