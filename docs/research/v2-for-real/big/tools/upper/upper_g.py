# ================================================================================================ 10. the New Tower, last: a light steel ring on the Drum, 70 floors of doors, nobody home
def new_tower():
    """Its bones are the ones that were tested with the Drum: 32 short walls and 32 posts at the road, a solid ring from +5 to +9.5, then steel slices.
    Two of the walls are left out, one on each side, and the road runs through there."""
    tx,tz=TOWER['drum'][:2]; N=32; dd=24; g='u.new'; road=(0,16); sill0,sill1,top=5.,9.5,215.; lifts=18; H=(top-sill1)/lifts; cold=(.40,.46,.50); rn=random.Random('new')
    def ring(r0,r1,y0,y1,i,wd=None,edge=False): a=2*math.pi*(i+(0 if edge else .5))/N; rm=(r0+r1)/2; return (tx+math.cos(a)*rm,(y0+y1)/2,tz+math.sin(a)*rm),(wd or 2*r1*math.tan(math.pi/N)*1.002,y1-y0,r1-r0),90-math.degrees(a)
    crown=lambda i:lifts-int(round(4*(.5-.5*math.cos(2*math.pi*(i-21)/N))**1.5))                 # the top steps down round the ring like a stair, highest to the north-west where the start sees it
    for i in range(N):
        dk=[f'drum.deck{(i-1)%N}',f'drum.deck{i}']
        if i not in road: c,s,yw=ring(30.4,44.9,0,sill0,i,3.2 if min(abs((i-r+16)%32-16) for r in road)==1 else 2.,True); add('wall',f'{g}.foot{i}',c,s,yw,on=dk,col=(.50,.50,.48),g=g,dist=dd)
        c,s,yw=ring(24.3,26.7,0,sill0,i,2.4,True); add('column',f'{g}.post{i}',c,s,yw,on=dk,col=(.50,.50,.48),g=g,dist=dd)
    for i in range(N): c,s,yw=ring(24.,45.,sill0,sill1,i); add('beam',f'{g}.sill{i}',c,s,yw,on=[f'{g}.post{i}',f'{g}.post{(i+1)%N}'],col=(.46,.47,.47),g=g,dist=dd); c,s,yw=ring(45.,45.25,sill1-1.3,sill1-.5,i); dress(c,s,yw,13,(.62,.80,1.),em=1.1,dist=dd); (i%3==0) and lamp(tx+math.cos(2*math.pi*(i+.5)/N)*36,4.,tz+math.sin(2*math.pi*(i+.5)/N)*36,(.75,.88,1.),7,dd,22.)
    for i in range(N):
        pr=f'{g}.sill{i}'; a=2*math.pi*(i+.5)/N; ca,sa=math.cos(a),math.sin(a); e=2*math.pi*i/N; n=crown(i)
        for q in range(n):
            y0,y1=sill1+H*q,sill1+H*(q+1); c,s,yw=ring(24.,45.,y0,y1,i); garden=q in(7,13) and (i+q)%8 in(2,3,4)
            pr=add('shell',f'{g}.{q}.{i}',c,s,yw,on=[pr],mat=9,col=cold if not garden else (.20,.23,.24),em=.05+.10*((i*7+q*3)%5==0),g=g,dist=dd,strong='steel',seed=q*41+i)
            c,s,y_=ring(45.,45.55,y1-1.1,y1-.1,i); dress(c,s,y_,0,(.62,.64,.63),dist=dd)
            if (i+q)%3==0 and rn.random()<.55: b=rn.uniform(1.5,H-4); c,s,y_=ring(45.,46.1,y0+b,y0+b+2.6,i,rn.uniform(3.,7.)); dress(c,s,y_,9,(.52,.58,.60),em=.06,dist=dd)
        t=sill1+H*n; dress((tx+math.cos(e)*45.35,(sill1+t)/2,tz+math.sin(e)*45.35),(1.1,t-sill1,1.5),90-math.degrees(e),0,(.66,.67,.66),dist=dd); c,s,y_=ring(44.4,45.4,t,t+1.2,i); dress(c,s,y_,0,(.6,.62,.6),dist=dd); WALK.append((tx+ca*34.5,t,tz+sa*34.5,3.3,10.,yw,dd,f'{g}.top{i}'))
        if i%4==1: ball(tx+ca*44,t+1.6,tz+sa*44,.4,(1.,.1,.06),3.,dist=dd); lamp(tx+ca*44,t+2,tz+sa*44,(1.,.12,.06),3.,dd)
        # inside: a gallery on every floor, and doors behind it. Drawn as one screen for each lift
        for q in range(n): y0=sill1+H*q; c,s,y_=ring(22.6,24.,y0,y0+.35,i); [dress((c[0],y0+k*3.14,c[2]),s,y_,2,PAVE,dist=dd) for k in range(4)] if q%2==0 or i%2 else None
    a=2*math.pi*(21.5)/N; y=121.                          # floor 40: the one lit window, seen from the start
    for i in range(20,24): c,s,yw=ring(45.,45.7,y-.2,y+2.9,i); dress(c,s,yw,13,(1.,.76,.42),em=1.5 if i==21 else .55,dist=dd); b=2*math.pi*(i+.5)/N; lamp(tx+math.cos(b)*48,y+1,tz+math.sin(b)*48,(1.,.72,.38),9 if i==21 else 4,dd,18.)
if part('new'): new_tower()
