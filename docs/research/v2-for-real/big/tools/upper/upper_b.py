# ================================================================================================ 1. Goodnight Bridge
ARCADE=False      # True: the houses on the great arch stand on posts, with an open market under them. Takes about a tenth off the side wind on the bridge, if its feet need that
def stilts(id,g,w,d,Y,on):
    """an open ground floor: four steel posts cast to the deck, a floor on them, stalls and a lamp under it"""
    ps=[bx('column',f'{id}.post{i}',g,e*(w/2-.3),v,Y,Y+2.85,.45,.45,on=on,fix=on,col=(.30,.10,.07),g=id,dist=17,strong='steel') for i,(e,v) in enumerate(((-1,.35),(1,.35),(-1,d-.35),(1,d-.35)))]
    fl=bx('slab',f'{id}.over',g,0,d/2,Y+2.85,Y+3.2,w,d,on=ps,fix=ps,mat=2,col=PAVE,g=id,dist=17,strong='steel')
    db(g,0,d*.62,Y,Y+.95,w*.6,.9,11,WOOD,dist=17); lamp(*[g(0,d*.4)[0],Y+2.5,g(0,d*.4)[1]],(1.,.62,.28),3.,17); return fl
def crossing(x0,x1): return [q for q in sorted({f'arch.deck{int((x+172.5)//23)+1}' for x in (x0,x1)}) if q in IX]
STUDIO=(-34.2,34.2,95.,107.)                             # Shing's studio: x edges, floor, roof of the great stage
IRON_=(.24,.20,.17)
def zhen_roof(f,L,W,y,dd):
    """M14: a bare roof across the way from the white ward. A low wall, one stool, a line with nothing on it"""
    db(f,0,W/2,y,y+.06,L-.1,W-.1,2,(.25,.24,.22),dist=dd); [db(f,0,W/2+e*(W/2-.1),y,y+.7,L,.2,0,(.40,.38,.34),dist=dd) for e in (-1,1)]; [db(f,e*(L/2-.1),W/2,y,y+.7,.2,W,0,(.40,.38,.34),dist=dd) for e in (-1,1)]
    db(f,.6,W-1.6,y+.42,y+.48,.36,.36,11,WOOD,dist=dd); [db(f,.6+a*.13,W-1.6+b*.13,y,y+.42,.04,.04,11,WOOD,dist=dd) for a in (-1,1) for b in (-1,1)]; [pipe((*f(u,1.2)[:1],y,f(u,1.2)[1]),(*f(u,1.2)[:1],y+2.,f(u,1.2)[1]),.03,(.4,.4,.4)) for u in (-L/2+.6,L/2-.6)]; rope((*f(-L/2+.6,1.2)[:1],y+1.9,f(-L/2+.6,1.2)[1]),(*f(L/2-.6,1.2)[:1],y+1.9,f(L/2-.6,1.2)[1]),.15,.015); note("Zhen's roof",f,y)
def bridge():
    Y,zc=K.ADECK,K.AZ; rn=random.Random('goodnight'); N=F(0,zc,0); S=F(0,zc,180); fr_=3.25; dep=6.3                 # N: houses on the far side, S: houses on the start's side; both front the street
    for f,sg in ((N,1),(S,-1)):                          # f(u,v): v=0 is the middle of the street
        x=-169.; q=0
        while x<157:
            w=rn.choice((5.6,6.4,7.4,8.6,10.)); xm=x+w/2; inn=STUDIO[0]-2<xm<STUDIO[1]+2; g=f.by(xm if sg>0 else -xm,fr_); zz=zc-sg*0
            if x+w>158: break
            if (sg<0 and False) or (f is S and -9.6<xm<2.4) and False: x+=2; continue
            north=g(0,3)[1]<zc
            if north and x<1.8 and x+w>-9.4: x=2.; continue                       # the covered way to the White Wards comes in here
            if inn: x+=2.; continue
            if abs(xm+104)<7 or abs(xm+62)<7 or abs(xm-66)<7 or abs(xm-112)<7: x+=2.; continue                         # the four gate houses
            if -46<xm<-36:                               # the gap: no houses on either side, a low rail, the drop and the city below
                rail(g,-w/2-.5,w/2+.5,2.6,Y,17,(.36,.09,.06)); g_=g.by(rn.uniform(-1.5,1.5),1.5); db(g_,0,0,Y+.4,Y+.48,2.2,.4,11,WOOD,dist=17); [db(g_,e_*.9,0,Y,Y+.4,.1,.35,0,IRON_,dist=17) for e_ in (-1,1)]; people(g,-w/2,w/2,1.9,2.3,Y,2,rn); lantern(*[g(w/2,2.5)[0],Y+2.7,g(w/2,2.5)[1]],.26,i=1.5,d=17); x+=2.; continue
            if rn.random()<.09 and not inn: x+=rn.uniform(3.5,6); lamp(*[g(0,2)[0],Y+4,g(0,2)[1]],i=4,d=17); q+=1; continue
            nf=1 if inn else rn.choice((2,2,3,3,4,4,5)); d_=dep if not inn else 3.2
            hh=nf*3+.5
            if not (north and q==26) and crossing(x,x+w) and not hit(g,-w/2,w/2,.1,d_,Y,Y+hh):
                Yh,nh,on_=(Y+3.2,nf-1,[stilts(f'u.bridge{"N" if north else "S"}{q}',g,w-.25,d_,Y,crossing(x,x+w))]) if ARCADE and nf>1 else (Y,nf,crossing(x,x+w)); hh=Yh-Y+nh*3+.5
                house(f'u.bridge{"N" if north else "S"}{q}',g,w-.25,d_,Yh,nh,on=on_,fix=on_,shop=Yh==Y,dist=17,strong='steel' if nf*3+.5>=9. else 'timber',rn=random.Random(f'gb{sg}{q}'),back=True,kind='shop' if rn.random()<.3 else 'old',lit=.6,dens=1.25,style='both',top='bare' if north and 37<xm<47 else 'pitch' if (rn.random()<.45 and not inn) else ('none' if inn else 'roof'))
                north and 37<xm<47 and zhen_roof(g,w-.25,d_,Y+hh,17)
            q+=1; x+=w+(0. if rn.random()<.6 else rn.uniform(.8,1.8))
    # four gate houses: two houses, a slab across both, and rooms on it, all cast together: the street goes through underneath
    for q,(x,nf) in enumerate(((-104,5),(-62,6),(66,6),(112,5))):
        G=f'u.gate{q}'; red=q in(1,2); g=N.by(x,0)
        for f,sg in ((N,1),(S,-1)): house(f'{G}.{"N" if sg>0 else "S"}',f.by(x*sg,fr_+.1),9.6,6.1,Y,2,on=crossing(x-4.5,x+4.5),fix=crossing(x-4.5,x+4.5),dist=17,strong='steel',rn=random.Random(f'gate{q}{sg}'),back=True,lit=.6,top='none',mat=11 if red else 1,col=RED if red else (.30,.27,.22),g=G)
        bx('slab',G+'.deck',g,0,0,Y+6.5,Y+7.3,10.2,19.1,on=[G+'.N',G+'.S'],mat=0,col=(.30,.24,.19),g=G,dist=17,walk=True); y=Y+7.3; h=3.*(nf-3)
        bx('shell',G+'.over',g,0,0,y,y+h,9.,17.6,on=[G+'.deck'],mat=11 if red else 1,col=RED if red else (.28,.22,.17),em=.75,g=G,dist=17,strong='timber'); pitch(g.by(0,0,90),0,0,y+h,19.,10.6,3.4,17,(.10,.15,.14),6); w2=g.by(0,0,90); bx('shell',G+'.lantern',g,0,0,y+h,y+h+5.4,5.,6.,on=[G+'.over'],mat=11,col=RED if red else WOOD,em=1.,g=G,dist=17,strong='timber') if red else None; pitch(w2,0,0,y+h+5.4,8.,7.,2.4,17,(.10,.15,.14)) if red else None
        for e in (-1,1):
            for u in (-2.2,0,2.2): lantern(x+e*4.9,Y+5.6,zc+u,.36,d=17)
            db(g,e*4.75,0,Y+7.8,Y+9.8,5.2,.3,4,NEON[(q*2+e)%4],90,dist=17,seed=q*9+e)
    # Shing's studio, over the crown: columns on both edges of the deck, steel trusses across, the stage on them, and the round lit house on top
    x0,x1,y0,y1=STUDIO; n=12; st=(.16,.13,.10); G='u.studio'
    dx=(x1-x0-1.2)/n
    for i in range(n+1):                                 # thirteen frames: a fin at each side of the street, a deep beam across, cast in one with the floor
        x=x0+.6+dx*i
        for e in (-1,1): bx('wall',f'{G}.fin{i}.{e}',N,x,e*6.05,Y,y0-2.,4.3,.4,yaw=90,on=crossing(x,x),fix=crossing(x,x),col=(.34,.30,.26),g=G,dist=17,strong='steel')
        bx('beam',f'{G}.cross{i}',N,x,0,y0-2.,y0-.02,18.6,.6,yaw=90,on=[f'{G}.fin{i}.-1',f'{G}.fin{i}.1'],col=(.32,.28,.24),g=G,dist=17,strong='steel')
        if i<n:
            xm=x+dx/2; bx('slab',f'{G}.floor{i}',N,xm,0,y0-.02,y0+.28,dx+.02,18.6,on=[f'{G}.cross{i}',f'{G}.cross{i+1}'],mat=2,col=PAVE,g=G,dist=17,walk=True,strong='steel')
            for f,sg in ((N,1),(S,-1)):
                if sg>0 and -9.6<xm<1.8: continue        # the covered way to the White Wards
                g=f.by(xm*sg,fr_+.6); house(f'u.stall{i}.{"N" if sg>0 else "S"}',g,dx-1.1,4.6,Y,1,on=crossing(xm,xm),fix=crossing(xm,xm),dist=17,rn=random.Random(f'stall{i}{sg}'),lit=.7,top='none',strong='timber')
    bx('shell',f'{G}.stage',N,1.2,0,y0+.28,y1,x1-x0-4.8,17.,on=[f'{G}.floor{i}' for i in range(n)],mat=9,col=(.33,.24,.14),em=.85,g=G,dist=17,strong='steel',rho=1.2)          # one great empty hall: walls, a roof and a balcony, no floors between. By sum: walls 1.5 kPa, roof 2, balcony 4 over a third of it, together about .5 kN for each cubic metre; tested with 1.2

    db(N,-30.8,0,y0+2.75,y0+3.05,.4,3.,13,(1.,.55,.16),em=1.6,dist=17); lamp(-31.9,y0+4.6,zc,(1.,.6,.25),5.,17)      # the way in, on the porch
    bx('slab',f'{G}.roof',N,0,0,y1,y1+.3,x1-x0-.6,18.6,on=[f'{G}.stage'],mat=2,col=PAVE,g=G,dist=17,walk=True,strong='steel')
    for y in (y0+.2,y1-.5): [db(N,0,e*8.75,y-.3,y+.5,x1-x0-1.4,.5,13,(1.,.55,.16),em=1.7,dist=17) for e in (-1,1)]
    for i in range(0,n+1,2):
        x=x0+.6+(x1-x0-1.2)*i/n
        for e in (-1,1): db(N,x,e*8.75,y0,y1+1.4,.8,.7,0,(.35,.16,.07),dist=17); lamp(x,y1-2,zc+e*11,(1.,.6,.25),9,17,24.)
    cx=0.; bx('shell',f'{G}.office',N,cx,0,y1+.3,128.,11.6,11.6,on=[f'{G}.roof'],mat=9,col=(.40,.26,.10),em=.9,g=G,dist=17,strong='steel',rho=2.4)
    for i in range(20):                                  # the round front of it
        a=2*math.pi*(i+.5)/20; r=9.6; L=2*r*math.tan(math.pi/20)
        for q in range(5): y=y1+.5+q*4.1; dress((cx+r*math.cos(a),y+2.,zc+r*math.sin(a)),(L,3.5,.3),90-math.degrees(a),9,(.40,.26,.10),em=.95,dist=17); dress((cx+(r+.5)*math.cos(a),y+3.95,zc+(r+.5)*math.sin(a)),(L+.4,.55,1.5),90-math.degrees(a),0,(.42,.17,.07),dist=17)
        dress((cx+(r+.4)*math.cos(a),128.6,zc+(r+.4)*math.sin(a)),(L+.2,1.1,.4),90-math.degrees(a),13,(1.,.45,.10),em=2.4,dist=17)
        if i%4==0: lamp(cx+(r+4)*math.cos(a),120,zc+(r+4)*math.sin(a),(1.,.55,.2),11,17,26.)
    for q in range(6): r=9.8-q*1.7; [dress((cx+r*.5*math.cos(a),128.9+q*.9,zc+r*.5*math.sin(a)),(r*.72,.95,r),90-math.degrees(a),3,(.10,.15,.14),dist=17) for a in np.linspace(0,math.pi*2,9)[:-1]] if r>1 else None
    pipe((cx,133,zc),(cx,141,zc),.16,(.3,.3,.3)); ball(cx,141.3,zc,.5,(1.,.1,.06),3.); lamp(cx,141,zc,(1.,.1,.06),5,17)
    for i,ch in enumerate((3,4,5)): db(N,-26+i*7,-9.3,y1+1.5,y1+7.,5.4,.35,4,(1.,.14,.55) if i%2 else (1.,.42,.10),dist=17,seed=40+i)
    # the giant screen: cloth on a steel frame below the deck, on the start's side, clear of the White Wards behind it
    sx0,sx1,sy0,sy1=17.,55.,60.,83.4; z=zc+10.5; fr=(.10,.10,.11); SC=(sx0+sx1)/2,(sy0+sy1)/2
    for x in np.linspace(sx0,sx1,6): pipe((x,Y-.6,zc+9.8),(x,sy0-.6,z),.16,fr); pipe((x,Y+.2,zc+9.7),(x,Y+.2,z+1.2),.12,fr)
    for y in (sy0-.5,sy1+.5): pipe((sx0-.4,y,z),(sx1+.4,y,z),.22,fr)
    dress((SC[0],SC[1],z+.05),(sx1-sx0,sy1-sy0,.12),0,13,(.02,.03,.05),em=.4,dist=17)
    import zlib,base64; tw,th=(sx1-sx0)/SHING_WH[0],(sy1-sy0)/SHING_WH[1]; lin=lambda c:((c/255+.055)/1.055)**2.4 if c>10 else c/3294       # his face, painted as a film still and hung as lit tiles
    for tx_,ty_,n_,r_,g_,b_ in np.frombuffer(zlib.decompress(base64.b85decode(SHING_PIC)),np.uint8).reshape(-1,6).astype(int): dress((sx0+(tx_+n_/2)*tw,sy1-(ty_+.5)*th,z+.16),(n_*tw,th,.08),0,13,(lin(r_),lin(g_),lin(b_)),em=2.1,dist=17)
    for q in range(3): [lamp(sx0+5+q*14,SC[1]+u,z+9,(.45,.72,1.),13,17,34.) for u in (-7,7)]
    # the street itself
    for q in range(34):
        x=-166+q*9.6
        for u in (-1.5,1.5): lantern(x+rn.uniform(-1,1),Y+4.4-abs(u)*.2,zc+u*1.4,.3,i=1.6,d=17) if q%2 or abs(u)>1 else None
        rope((x,Y+4.9,zc-3.3),(x+3,Y+4.9,zc+3.3),.7,.03)
    people(N,-165,158,-.8,.8,Y,44,rn)
if part('bridge'): bridge()
# ================================================================================================ 2. the main streets on the shelves
LIP=lambda k,j:(lambda s:edge(k,s,j))
sW,sE=(lambda z:at_z('W',z)),(lambda z:at_z('E',z))
if part('lanes'):
    lane('u.gold','W',sW(-240),sW(-52),lambda s:edge('W',s,3)+8.4,6.6,75.)          # Gold Street, between the shops on the lip and the tall restaurants
    lane('u.goldS','W',sW(-52),sW(78),lambda s:edge('W',s,3)+.8,7.,75.)
    lane('u.tower road','E',sE(78),sE(-242),lambda s:edge('E',s,3)+2.,7.6,80.)              # Tower Road, at the feet of the four towers
    lane('u.fan row','W',sW(-240),sW(80),lambda s:edge('W',s,4)+.7,7.,150.)             # the west street at 150: under the engines, through the Last Stair
    lane('u.kite row','E',sE(60),sE(-244),lambda s:edge('E',s,4)+.7+.6*(abs(B['E'].at(s,0.)[1]+101.3)<9.),7.,145.)            # Kite Roofs' street, on the lip; 0.6 m further in where the gorge stair's heel stands under it
    lane('u.engine row','W',sW(-236),sW(-70),lambda s:edge('W',s,5)+.7,5.,200.,lit=False)
