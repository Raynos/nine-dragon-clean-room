def garden_block(name,f,nu,nv,bu,bv,lv,dd=25,stone=(.62,.60,.55),skiproof=()):
    """white stone arcades with a garden on the roof: solid rooms at the back that take the wind, one open row of arches in front of them"""
    N=len(lv)-1; U=[(i-nu/2)*bu for i in range(nu+1)]; V=[j*bv for j in range(nv+1)]; g=name; W_=U[-1]-U[0]+1.6; vb=(V[1]+V[-1])/2; Db=V[-1]-V[1]
    for i,u in enumerate(U): bx('foundation',f'{g}.leg{i}.0',f,u,0,lv[0]-14,lv[0]+.2,2.4,2.4,on='rock',col=CONC,g=g,dist=dd)
    bx('foundation',f'{g}.raft',f,0,vb,lv[0]-10,lv[0]+.2,W_,Db,on='rock',col=CONC,g=g,dist=dd)
    for l in range(N):
        y0,y1=lv[l],lv[l+1]; z0=y0+(.2 if not l else 0); t=1.35+.12*(N-1-l); C=lambda i:f'{g}.c{l}.{i}'; bw=(lambda i:f'{g}.c{l-1}.{i}') if l else (lambda i:f'{g}.leg{i}.0'); under=f'{g}.f{l-1}.body' if l else f'{g}.raft'; body=f'{g}.body{l}'
        bx('shell',body,f,0,vb,z0,y1-.6,W_,Db,on=[under],mat=1,col=stone,em=.5,g=g,dist=dd,strong='rc')
        bx('slab',f'{g}.f{l}.body',f,0,vb,y1-.6,y1,W_,Db,on=[body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for i,u in enumerate(U): bx('column',C(i),f,u,0,z0,y1-.6,t,t,on=[bw(i)],col=stone,g=g,dist=dd)
        for i in range(nu): bx('slab',f'{g}.f{l}.{i}.0',f,U[i]+bu/2,(V[1]-t/2)/2,y1-.6,y1,bu+.02,V[1]+t/2,on=[C(i),C(i+1),body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        ah=min(bu*.5,(y1-y0)*.42)
        for i in range(nu): db(f,U[i]+bu/2,-.1,y1-1.6-ah,y1-.6,bu,1.1,0,stone,t=1,p=(bu/2-t/2,0,ah-.5),dist=dd); x,z=f(U[i]+bu/2,3); lamp(x,y1-3,z,(1.,.72,.42),5,dd,18.)
        ah=min(bv*.5,(y1-y0)*.42)
        for e,u in ((0,U[0]-.1),(1,U[-1]+.1)): db(f,u,V[0]+bv/2,y1-1.6-ah,y1-.6,bv,1.1,0,stone,yaw=90,t=1,p=(bv/2-t/2,0,ah-.5),dist=dd)
        db(f,0,-.9,y1-.55,y1+.0,U[-1]-U[0]+2.4,.9,0,stone,dist=dd)
    return U,V
