import re
from patchlib import sub
# ---- rock bolts
sub('mytest.py',("type='fixed' if q['kind']=='slab' else 'pin'","type='anchor'"))
# ---- the village: every pad sits where the rock really is under it
sub('upper_d.py',
 ("yb=y-.35-dy; a=f(e*(w/2-.4),inv(k,m,yb)-d-.1);","yb=y-.35-dy; sm=m+e*(w/2-.4); px,pz=b.at(sm,inv(k,sm,yb)); vr=-(px-f.x)*f.tz+(pz-f.z)*f.tx; a=f(e*(w/2-.4),vr-.1);"),
 ("bx('foundation',f'{id}.pad{e}{q}',f,e*(w/2-.4),inv(k,m,yb)-d+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=18)","bx('foundation',f'{id}.pad{e}{q}',f,e*(w/2-.4),vr+.45,yb-.5,yb+.5,.8,1.4,on='rock',mat=0,col=CONC,g=id,dist=18,cliff=(k,sm))"),
 ("bx('foundation',id+'.cut',f,0,1.5,y-1.2,y-.25,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=18)","bx('foundation',id+'.cut',f,0,1.5,y-1.2,y-.25,w,2.6,on='rock',mat=5,col=STONE,g=id,dist=18,cliff=(k,m))"))
# ---- the Last Stair: nine solid halls, and one open bay in front of them for the stair
s=open('upper_d.py').read(); a=s.index("    U=[-16.,-8.,0.,8.,16.]\n"); b=s.index("        e=2.6 if l%2==0 else 1.7"); s=s[:a]+'''    U=[-16.,-8.,0.,8.,16.]; bu,bw_=-4.3,24.6
    for j,v in enumerate(U): caisson(f'{g}.leg4.{j}',f,16.,v,150.,2.6,30. if v<0 else 14.,g=g,dist=dd); bx('foundation',f'{g}.strip{j}',f,bu,v,(120. if v<0 else 136.),150.2,bw_,2.6,on='rock',col=CONC,g=g,dist=dd)
    for l,H in enumerate(HALLS):
        t=1.7-.06*l; y0=y+(.2 if not l else 0); under=[f'{g}.f{l-1}.body'] if l else [f'{g}.strip{j}' for j in range(5)]; C=lambda j,l=l:f'{g}.c{l}.{j}'; body=f'{g}.hall{l}'
        bx('shell',body,f,bu,0,y0,y+H-.4,bw_,33.2,on=under,mat=11,col=wood,em=.95,g=g,dist=dd,strong='rc'); bx('slab',f'{g}.f{l}.body',f,bu,0,y+H-.4,y+H,bw_,33.2,on=[body],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for j,v in enumerate(U): bx('column',C(j),f,16.,v,y0,y+H-.4,t,t,on=[f'{g}.c{l-1}.{j}' if l else f'{g}.leg4.{j}'],col=post,g=g,dist=dd); bx('beam',f'{g}.bu{l}.{j}',f,(8.+16.-t/2)/2,v,y+H-1.3,y+H-.4,8.-t/2+.04,.8,on=[body,C(j)],col=post,g=g,dist=dd)
        for j in range(4): bx('beam',f'{g}.bv{l}.{j}',f,16.,U[j]+4,y+H-1.3,y+H-.4,8.-t+.04,.8,yaw=90,on=[C(j),C(j+1)],col=post,g=g,dist=dd)
        for j in range(4):                               # half the bay has a floor, the other half is the well of the stair
            if l<nl-1 and j in ((0,1) if l%2 else (2,3)): continue
            bx('slab',f'{g}.f{l}.{j}',f,(8.+16.+t/2)/2,U[j]+4,y+H-.4,y+H,8.+t/2,8.02,on=[body,C(j),C(j+1)],mat=2,col=PAVE,g=g,dist=dd,walk=True)
        for v in np.arange(-15.,16.,3.75): db(f,8.1,v,y,y+H-1.3,.5,.5,0,post,dist=dd)                       # dark posts on the lit walls
        for u in np.arange(-15.4,8.,3.85): db(f,u,-16.8,y,y+H-1.3,.5,.5,0,post,dist=dd)
'''+s[b:]
s=s.replace("on=[f'{g}.f8.0.3',f'{g}.f8.1.3']","on=[f'{g}.f8.body']"); open('upper_d.py','w').write(s)
# ---- the gardens and the escalator
s=open('upper_e.py').read(); new=open('garden_new.py').read(); a=s.index('def garden_block('); b=s.index('LAWN=(.075',a); s=s[:a]+new+s[b:]
mv=open('mover_new.py').read(); a=s.index('def movers():'); b=s.index("    # the bridge head: from the deck's end",a); s=s[:a]+mv+s[b:]
for o,n in (("on=['u.gardenA.f1.1.3','u.gardenA.f1.0.3']","on=['u.gardenA.f1.body']"),("on=['u.gardenA.f1.0.3']","on=['u.gardenA.f1.body']"),("'u.lastlawn.f2.4.2'","'u.lastlawn.f2.body'"),
 ("c=(f(0,0)[0]-.6,z0); truss('u.cloudbridge',a,c,162.,4.4,4.4,['u.richA.fl3.0','u.gardenA.f1.2.0'],dist=dd); print('ballroom bridge',round(math.dist(a,c),1),'m')","c=(f(0,0)[0]+9.,z0); truss('u.cloudbridge',a,c,162.,4.4,4.4,['u.richA.fl3.0','u.gardenA.f1.body'],dist=dd); print('ballroom bridge',round(math.dist(a,c)-9.6,1),'m')"),
 ("s=949.; e=edge('E',s,4); f=on_wall('E',s,e+3.2); U,V=garden_block('u.lastlawn',f,5,3,6.8,6.2,","s=LAWN_S; e=edge('E',s,4); q0,q1=(B['E'].at(s+q,edge('E',s+q,4)) for q in (-14,14)); yw=math.degrees(math.atan2(-(q1[1]-q0[1]),q1[0]-q0[0])); ex=B['E'].at(s,e); f=F(ex[0],ex[1],yw).by(0,LAWN_IN); U,V=garden_block('u.lastlawn',f,5,3,6.8,6.2,")):
    if o not in s: print('NOT FOUND',o[:70])
    s=s.replace(o,n)
s=s.replace("def gardens():","LAWN_S,LAWN_IN=949.,4.2\ndef gardens():",1); open('upper_e.py','w').write(s)
