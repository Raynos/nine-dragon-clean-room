# ================================================================================================ 11. White Wards: the clinics in the tall tower's top half, the dentists' wall at its door, a surgery on its rim. Light things only: the tower is not mine
def white_wards():
    x0,z0,Ro,_=TOWER['gauge']; n=24; dd=23; rn=random.Random('white'); W3=(.86,.92,.98); rim=lambda i:106.+23*i/24; HARD=(.80,.92,1.); g='u.white'
    def ring(r0,r1,y0,y1,i,wd=None,at=.5): a=2*math.pi*(i+at)/n; rm=(r0+r1)/2; return (x0+math.cos(a)*rm,(y0+y1)/2,z0+math.sin(a)*rm),(wd or 2*r1*math.tan(math.pi/n)*1.002,y1-y0,r1-r0),90-math.degrees(a)
    def cross(c,yw,s,col,em=2.4): [dress(c,(s if h else s*.3,s*.3 if h else s,.3),yw,13,col,em=em,dist=dd) for h in (0,1)]
    def tooth(i,r,y,s):                                  # a tooth as big as a door: a crown and two roots
        for u,v,q in ((-.28,.25,.42),(.28,.25,.42),(-.26,-.4,.24),(.26,-.4,.24)): a=2*math.pi*(i+.5)/n+u*s/r; ball(x0+math.cos(a)*r,y+v*s,z0+math.sin(a)*r,(q*s,(.4 if v>0 else .5)*s,q*s*.7),(1.,.98,.92),1.3,dist=dd)
    # every home on the spiral above 0 m gets a white tiled front, a lit sign and a curtain wall
    for p in [q for q in P if q['id'].startswith('gauge.') and q['id'].endswith('.homes') and q['c'][1]-q['size'][1]/2>1]:
        (x,y,z),(L,H,D)=p['c'],p['size']; a=math.atan2(z-z0,x-x0); r=math.hypot(x-x0,z-z0)-D/2; y0=y-H/2; i=int(p['id'].split('.')[2]); at=lambda u,o:(x0+math.cos(a)*(r-o)-math.sin(a)*u,z0+math.sin(a)*(r-o)+math.cos(a)*u); yw=90-math.degrees(a); k=rn.random()
        if H>4.6: c=at(0,.16); dress((c[0],y0+3.8+(H-3.9)/2,c[1]),(L*.97,H-3.9,.16),yw,1,W3,em=.95,dist=dd,seed=rn.randrange(999))
        c=at(rn.uniform(-1,1),1.3); 
        if k<.45: cross((c[0],y0+5.,c[1]),yw+90 if k<.2 else yw,1.7,rn.choice(((.15,1.,.45),(1.,.12,.10),(.55,.85,1.)))); lamp(c[0],y0+4.6,c[1],HARD,4.,dd)
        else: dress((c[0],y0+5.2,c[1]),(1.3,3.,.2),yw+90,4,(.75,.92,1.) if k<.8 else (.2,1.,.6),dist=dd,seed=rn.randrange(999)); lamp(c[0],y0+4.6,c[1],HARD,4.,dd)
        c=at(0,1.5); dress((c[0],y0+3.5,c[1]),(L*.9,.12,2.4),yw,14,W3,em=.35,dist=dd); [person(*(lambda q:(q[0],y0,q[1]))(at(rn.uniform(-2,2),rn.uniform(1.5,3.4))),rn,(.82,.86,.88) if rn.random()<.5 else None) for _ in range(rn.choice((0,1,2)))]
    # the wards: long lit rooms hung on the outer face, where the start and the bridge can see them
    for y in (12.,19.5,27.,34.5,42.,49.5,57.,64.5,72.,79.5):
        for i in range(1,12):
            if rn.random()<.3 or y+7>rim(i): continue
            h=rn.choice((3.,3.,6.2)); c,s,yw=ring(Ro+.7,Ro+2.,y,y+h,i,6.4 if rn.random()<.6 else 4.); dress(c,s,yw,1,W3,em=1.,dist=dd,seed=rn.randrange(999)); c,s,yq=ring(Ro+.6,Ro+2.3,y-.35,y,i,s[0]+.3); dress(c,s,yq,0,(.78,.80,.80),dist=dd)
            if rn.random()<.4: c,s,yq=ring(Ro+2.,Ro+2.2,y+.5,y+h-.4,i,1.5); dress(c,s,yq,14,rn.choice(((.55,.75,.72),(.85,.88,.86),(.45,.60,.75))),dist=dd)
            i%2==0 and lamp(x0+math.cos(2*math.pi*(i+.5)/n)*(Ro+4),y+1,z0+math.sin(2*math.pi*(i+.5)/n)*(Ro+4),HARD,5.,dd,18.)
    # the dentists' wall: hundreds of small signs round the door from the bridge at 87.75
    for i in (4,5,6,7):
        for row in range(6):
            for u in range(5):
                if i in (5,6) and row<2: continue
                y=88.6+row*2.6; 
                if rn.random()<.14 or y+2>rim(i)-3: continue
                a=2*math.pi*(i+(u+.5)/5)/n; r=Ro+.75+rn.uniform(0,.25); dress((x0+math.cos(a)*r,y+rn.uniform(.8,1.2),z0+math.sin(a)*r),(rn.uniform(.9,1.45),rn.uniform(1.2,2.2),.14),90-math.degrees(a),4,rn.choice(((.75,.92,1.),(1.,.98,.92),(1.,.25,.2),(.2,.9,1.),(.95,.95,.98))),dist=dd,seed=rn.randrange(999))
    for i,y,s in ((4,107.2-3.4,2.2),(7,104.,2.4)): tooth(i,Ro+1.6,y,s)
    for i in (4,6,7): lamp(x0+math.cos(2*math.pi*(i+.5)/n)*(Ro+3.4),94,z0+math.sin(2*math.pi*(i+.5)/n)*(Ro+3.4),HARD,8.,dd,20.)
    # the surgery on the rim: seven light steel rooms on posts, one step up from the next, so that the walk round the rim runs on under them
    top={i:max((q for q in P if q['id'].split('.')[0]=='gauge' and q['kind']=='wall' and q['id'].split('.')[2:3]==[str(i)] and 'fin' not in q['id'] and 'out' not in q['id']),key=lambda q:q['c'][1])['id'] for i in range(3,10)}
    for i in range(3,10):
        y=max(rim(i),rim(i)); h=(4.,4.,7.,7.,7.,7.,4.)[i-3]
        for e in (.15,.5,.85): c,s,yw=ring(27.6,29.4,y,y+3.4,i,1.1,at=e); add('column',f'{g}.post{i}.{int(e*10)}',c,s,yw,on=[top[i]],col=(.75,.78,.80),g=f'{g}.rim',dist=dd,strong='steel',fix=[top[i]])
        c,s,yw=ring(26.6,31.,y+3.4,y+3.4+h,i,7.6); s=(2*28.8*math.tan(math.pi/n)-.1,s[1],s[2]); add('shell',f'{g}.room{i}',c,s,yw,on=[f'{g}.post{i}.1',f'{g}.post{i}.5',f'{g}.post{i}.8'],mat=9 if i in (6,7) else 1,col=W3,em=1.,g=f'{g}.rim',dist=dd,strong='steel'); c,s2,yq=ring(26.,31.7,y+3.4+h,y+3.75+h,i); dress(c,s2,yq,0,(.82,.85,.86),dist=dd); c,s2,yq=ring(26.,31.7,y+3.1,y+3.4,i); dress(c,s2,yq,13,(.75,.9,1.),em=.9,dist=dd)
        lamp(x0+math.cos(2*math.pi*(i+.5)/n)*33.5,y+3,z0+math.sin(2*math.pi*(i+.5)/n)*33.5,HARD,7.,dd,22.)
    c,s,yw=ring(29.,29.3,rim(7)+13.4,rim(7)+19,7); cross(c,yw,6.4,(.92,.97,1.),3.); a=2*math.pi*7.5/n; pipe((x0+29.1*math.cos(a),rim(7)+10,z0+29.1*math.sin(a)),(x0+29.1*math.cos(a),rim(7)+14,z0+29.1*math.sin(a)),.16,(.4,.42,.44)); lamp(c[0]+math.cos(a)*3,c[1],c[2]+math.sin(a)*3,(.9,.96,1.),12.,dd,30.)
if part('white'):                                         # the towers are only built in the skeleton's last step, so this waits for it
    _fin=K.finish
    def _after(): _fin(); begin('upper'); white_wards(); begin('skeleton')
    K.finish=_after
