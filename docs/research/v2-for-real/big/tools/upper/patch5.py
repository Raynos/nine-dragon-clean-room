from patchlib import sub
S=",strong='steel'"
sub('upper_d.py',
 ("on=[f'{g}.c{l-1}.{j}' if l else f'{g}.leg4.{j}'],col=post,g=g,dist=dd)","on=[f'{g}.c{l-1}.{j}' if l else f'{g}.leg4.{j}'],col=post,g=g,dist=dd,strong='steel')"),
 ("on=[body,C(j)],col=post,g=g,dist=dd)","on=[body,C(j)],col=post,g=g,dist=dd,strong='steel')"),("on=[C(j),C(j+1)],col=post,g=g,dist=dd)","on=[C(j),C(j+1)],col=post,g=g,dist=dd,strong='steel')"),
 ("on=[body,C(j),C(j+1)],mat=2,col=PAVE,g=g,dist=dd,walk=True)","on=[body,C(j),C(j+1)],mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')"),("t=1.7-.06*l;","t=1.3-.05*l;"))
sub('upper_e.py',
 ("        for j in range(n): ids.append(bx('column',f'{id}.{i}{j}'","        for j in range(n):\n            if 0<i<n-1 and 0<j<n-1: continue\n            ids.append(bx('column',f'{id}.{i}{j}'"),
 ("    for _ in range(trees): x,z=f(u+rn","    ids.append(bx('shell',id+'.core',f,u,v,y0,y0+h,L*.4,D*.4,on=on,mat=0,col=(.42,.41,.40),g=g,dist=dd,strong='mega'))                # the lifts and stairs: this is what holds the tower above\n    for _ in range(trees): x,z=f(u+rn"),
 ("g=g,dist=dd) for a in range(4) for b_ in range(4)]; db(","g=g,dist=dd) for a in range(4) for b_ in range(4) if a in (0,3) or b_ in (0,3)]+[bx('shell',f'{g}.lobcore',f,0,0,80.6,90.,L*.42,D*.42,on=[f'{g}.raft'],mat=0,col=(.58,.55,.50),g=g,dist=dd,strong='mega')]; db("),
 ("p=bx('column',f'{name}.{q}.{i}.post',f,0,.6,y13+.4,y20-.5,1.1,1.1,on=[fl],col=CONC,g=name,dist=dd)","p=bx('shell',f'{name}.{q}.{i}.pier',f,0,r/2,y13+.4,y20-.5,2.2,r,on=[fl],mat=0,col=CONC,g=name,dist=dd,strong='mega')"),
 ("db(f,0,r-.14,y13+.4,y13+3.9,L-.3,.3,8,WOOD,p=(3.,),dist=dd,seed=rn.randrange(999)); lamp(*[f(0,2.8)[0],y13+4.6,f(0,2.8)[1]],(1.,.66,.32),4.,dd); people(f,-3,3,1.6,4.,y13+.4,1,rn);","[db(f,e*L*.33,r-.14,y13+.4,y13+3.9,L*.3,.3,8,WOOD,p=(2.4,),dist=dd,seed=rn.randrange(999)) for e in (-1,1)]; lamp(*[f(2.4,2.6)[0],y13+4.6,f(2.4,2.6)[1]],(1.,.66,.32),4.,dd); people(f,1.6,3.2,1.6,4.,y13+.4,1,rn);"),
 ("def garden_block(name,f,nu,nv,bu,bv,lv,dd=25,stone=(.62,.60,.55),skiproof=()):","def garden_block(name,f,nu,nv,bu,bv,lv,dd=25,stone=(.62,.60,.55),cross=()):"),
 ("        for i,u in enumerate(U): bx('column',C(i),f,u,0,z0,y1-.6,t,t,on=[bw(i)],col=stone,g=g,dist=dd)\n","        for i,u in enumerate(U): bx('column',C(i),f,u,0,z0,y1-.6,t,t,on=[bw(i)],col=stone,g=g,dist=dd); i in cross and bx('wall',f'{g}.cross{l}.{i}',f,u,(t/2+V[1])/2,z0,y1-.6,V[1]-t/2,.9,yaw=90,on=[under if l==0 else f'{g}.cross{l-1}.{i}'],col=stone,g=g,dist=dd)\n"),
 ("garden_block('u.gardenA',f,4,4,6.6,7.2,[145.,153.,162.],dd)","garden_block('u.gardenA',f,4,4,6.6,7.2,[145.,153.,162.],dd,cross=(2,))"),
 ("em=.9,g='u.teahouse',dist=dd,strong='timber')","em=.9,g='u.teahouse',dist=dd,strong='rc')"),
 ("gy+1,169.4,2.2,2.2,on=['u.footbridge.foot']","gy+1,169.4,3.4,2.6,on=['u.footbridge.foot']"),
 ("W_=(z1-z0)/n\n    for i in range(n):\n        z=z0+(i+.5)*W_; s=sE(z); e=edge(k,s,4);","W_=(z1-z0)/n; wd=lambda s,d,b=B[k]:min(1.,math.dist(b.at(s-1,d),b.at(s+1,d))/2)*W_\n    for i in range(n):\n        z=z0+(i+.5)*W_; s=sE(z); e=edge(k,s,4);"),
 ("house(f'u.tall{i}',g,W_-.45,","house(f'u.tall{i}',g,wd(s,e+42)-.6,"))
