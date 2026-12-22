def movers():
    k='E'; rn=random.Random('movers'); b=B[k]; s1=at_z('E',-104)-8.2; run=34.6; s0=s1-42.; lv=[0.,20.,40.,60.,80.]; dd=3; name='u.mover'; nb=6; w=(s1-s0)/nb
    df=lambda s:front(k,s,1.); m=(s0+s1)/2; red=(.50,.07,.05); MINE.append((*b.at(m,df(m)+6),20,0,81))
    # four blocks of homes, one on the other, each with a covered street through the storey at its top
    for i in range(nb):
        s=s0+(i+.5)*w; d0=df(s); f=on_wall(k,s,d0); L=math.dist(b.at(s-w/2,d0),b.at(s+w/2,d0))-.02; dep=lambda y:max(9.,inv(k,s,max(y,.5))-d0); below=bx('foundation',f'{name}.foot{i}',f,0,dep(0)/2,-3.,.2,L,dep(0),on='rock',col=CONC,g=name,dist=dd); last=[below]
        for q in range(4):
            y=lv[q]+(.2 if not q else 0); y7,y13,y20=lv[q]+7.,lv[q]+13.6,lv[q]+20.; col=rn.choice(HOME)
            a=bx('shell',f'{name}.{q}.{i}.a',f,0,dep(y)/2,y,y7,L,dep(y),on=last,mat=1,col=col,em=.5,g=name,dist=dd,strong='rc'); c=bx('shell',f'{name}.{q}.{i}.b',f,0,dep(y7)/2,y7,y13,L,dep(y7),on=[a],mat=1,col=rn.choice(HOME),em=.5,g=name,dist=dd,strong='rc')
            fl=bx('slab',f'{name}.{q}.{i}.street',f,0,dep(y7)/2,y13,y13+.4,L,dep(y7),on=[c],mat=2,col=PAVE,g=name,dist=dd,walk=True); D=dep(y13); r=5.
            h=bx('shell',f'{name}.{q}.{i}.shops',f,0,(r+D)/2,y13+.4,y20-.5,L,D-r,on=[fl],mat=1,col=col,em=.6,g=name,dist=dd,strong='rc'); p=bx('column',f'{name}.{q}.{i}.post',f,0,.6,y13+.4,y20-.5,1.1,1.1,on=[fl],col=CONC,g=name,dist=dd)
            t=bx('slab',f'{name}.{q}.{i}.over',f,0,D/2,y20-.5,y20,L,D,on=[h,p],mat=2,col=PAVE,g=name,dist=dd,walk=True); last=[t]
            db(f,0,r-.14,y13+.4,y13+3.9,L-.3,.3,8,WOOD,p=(3.,),dist=dd,seed=rn.randrange(999)); lamp(*[f(0,2.8)[0],y13+4.6,f(0,2.8)[1]],(1.,.66,.32),4.,dd); people(f,-3,3,1.6,4.,y13+.4,1,rn); g_=f.by(0,0); mess(g_,L,lv[q]+4.,y13-.3,0,dd,rn); grow(g_,L,lv[q]+4.,y13-.3,0,f.yw,dd,rn,.8)
    for q in range(4):
        up=1 if q%2==0 else -1; y0=lv[q]; n=22; a0=m-up*run/2
        for i in range(n):
            t=(i+.5)/n; s=a0+up*run*t; f=on_wall(k,s,df(s)); y=y0+20*t; L=run/n+.06; db(f,0,-1.5,y-.75,y-.1,L,2.5,2,(.22,.22,.23),dist=dd); db(f,0,-1.5,y+2.9,y+3.1,L,3.1,3,red,dist=dd); db(f,0,-2.7,y-.1,y+1.1,L,.09,13,(1.,.72,.36),em=.45,dist=dd)
            if i%4==0: db(f,0,-2.7,y+1.,y+3.,.12,.12,0,(.3,.06,.04),dist=dd); db(f,0,-.5,y-2.2,y-.7,.4,2.6,0,(.25,.24,.23),dist=dd); lamp(*[f(0,-1.6)[0],y+2.5,f(0,-1.6)[1]],(1.,.68,.34),4.6,dd)
            if i%5==2: x,z=f(0,-1.5); person(x,y,z,rn); WALK.append((x,y,z,L*2.5,1.2,f.yw,dd,f'{name}.flight{q}'))
        for t in (0,1): s=a0+up*run*t; f=on_wall(k,s,df(s)); db(f,0,-1.2,y0+20*t-.3,y0+20*t,4.,3.4,2,PAVE,dist=dd)
