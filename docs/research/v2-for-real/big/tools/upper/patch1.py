def sub(p,*prs):
    s=open(p).read()
    for a,b in prs:
        n=s.count(a)
        if n==0: print('NOT FOUND in',p,':',a[:80])
        s=s.replace(a,b)
    open(p,'w').write(s)
sub('upper_c.py',
 ("on='rock',mat=5,col=STONE,g=f'{name}{i}',walk=True)","on='rock',mat=5,col=STONE,g=f'{name}{i}',walk=True,cliff=(k,m))"),
 ("30.,5.4,on='rock',mat=2,col=STONE,g=g+'.ledge',dist=dd,walk=True)","30.,5.4,on='rock',mat=2,col=STONE,g=g+'.ledge',dist=dd,walk=True,cliff=(k,s0))"),
 ("col=(.33,.33,.335),g=g+'wall',dist=dd)","col=(.33,.33,.335),g=g+'wall',dist=dd,cliff=(k,s0))"),
 ("D-.75-ledge-2.5,1.1,yaw=90","D-.45-ledge-2.5,1.1,yaw=90"),("(ledge+2.5+D-.75)/2","(ledge+2.5+D-.45)/2"),
 ("h=min(H-3.4,rn.choice((6.4,9.4,12.4)))","h=min(H-3.4,rn.choice((4.4,6.4,7.4)))"),
 ("yl+2.4,yl+3.2,9.,9.,on=[f'{g}.rib5'],mat=0,col=(.45,.32,.10),g=g+'.lamp',dist=dd)","yl+2.4,yl+3.,9.,9.,on=[f'{g}.rib5'],mat=0,col=(.45,.32,.10),g=g,dist=dd)"),
 ("pipe((xb,yl+3.1,zb),(xa,yc,za),.20,(.40,.28,.08));","add('raker',f'{g}.chain{a}',((xa+xb)/2,(yl+3.+yc)/2,(za+zb)/2),(math.dist((xb,yl+2.7,zb),(xa,yc+.6,za)),.36,.36),0,on=[f'{g}.rib5',f'{g}.lamp'],col=(.40,.28,.08),g=g,dist=dd,ends3=((xb,yl+2.7,zb),(xa,yc+.6,za)));"))
sub('upper_d.py',
 ("w,dep,on=[id+'.cut'],mat=11,col=(.16,.10,.06),g=id,dist=18,walk=True)","w,dep,on=[id+'.cut'],mat=11,col=(.16,.10,.06),g=id,dist=18,walk=True,cliff=(k,m))"),
 ("g=f'u.vplank{int(y)}.{int(a)}.{i}',dist=18,walk=True)","g=f'u.vplank{int(y)}.{int(a)}.{i}',dist=18,walk=True,cliff=(k,m))"),
 ("g=f'u.vpath{i}',dist=18,walk=i%3==0)","g=f'u.vpath{i}',dist=18,walk=i%3==0,cliff=(k,m))"),
 ("rows=(86.,93.5,101.,108.,116.5,124.,131.,139.)","rows=(84.,90.5,96.5,103.,109.,115.5,122.,128.,134.5,140.5)"),
 ("s+=w+rn.uniform(.8,2.6)","s+=w+rn.uniform(.5,1.7)"),
 ("(mast,.62,.62),0,on=[o]","(mast,.8,.8),0,on=[o]"),
 ("y,y+.8,1.6,1.6,on=on,col=CONC","y,y+1.2,2.2,2.2,on=on,col=CONC"),
 ("p=f(a*3.2,b_*3.2); t=f(a*.8,b_*.8);","p=f(a*3.2,b_*3.2); t=f(a*.8,b_*.8); yp=y+.2 if on=='rock' else y+.8;"),
 ("zip((p[0],y+.4,p[1]),(t[0],hub-1.,t[1])))","zip((p[0],yp,p[1]),(t[0],hub-1.,t[1])))"),("ends3=((p[0],y+.4,p[1]),(t[0],hub-1.,t[1])))","ends3=((p[0],yp,p[1]),(t[0],hub-1.,t[1])))"),
 ("8.,.8,yaw=90,on=[C(i,j),C(i,j+1)]","8.,1.,yaw=90,on=[C(i,j),C(i,j+1)]"),("8.,.8,on=[C(j,i),C(j+1,i)]","8.,1.,on=[C(j,i),C(j+1,i)]"),
 ("        lv=l>0\n","        for i,j in ((0,1),(3,2),(3,3)):                 # two more walls each way, so that the frame cannot rack or twist\n            if i==3: bx('wall',f'{g}.spine{l}.{j}',f,8.,U[j]+4,y,y+H-1.5,8.-t,.6,yaw=90,on=[below(3,j),below(3,j+1)],col=OLD,g=g,dist=dd)\n            else: bx('wall',f'{g}.cross{l}.{i}',f,U[i]+4,-8.,y,y+H-1.5,8.-t,.6,on=[below(i,1),below(i+1,1)],col=OLD,g=g,dist=dd)\n        lv=l>0\n"),
)
sub('upper_e.py',
 ("o=open_floor(g+'.o1',f,0,0,118.2,5.,","o=open_floor(g+'.o1',f,0,0,118.,5.2,"),("(13.2,150.2,153.)","(13.2,150.,153.)"),("(150.2+BY)/2,z0),(6.4,BY-150.2,6.4)","(150.+BY)/2,z0),(6.4,BY-150.,6.4)"),
 ("0,2.6,132.2,166.,","0,2.6,132.,166.,"),("0,4.,166.2,5.4,","0,4.,166.,5.6,"),("0,-7.9,104.2,190.","0,-7.9,104.,190."),("0,7.9,104.2,207.","0,7.9,104.,207."),("0,0,104.2,190.,8.,5.6","0,0,104.,190.,8.,5.6"),("        y+=h+.2; \n","        y+=h\n"),
 ("house(id,f,W_-.15,10.,145.,8","house(id,f,W_-.45,10.,145.,8"),("house(f'u.tall{i}',g,W_-.15,","house(f'u.tall{i}',g,W_-.45,"),("150.9,151.2,W_,12.,on=","150.9,151.25,W_-.3,11.9,on="),("engine(10,*f(0,0),y+2.8,","engine(10,*f(0,0),y+.6,"),
 ("        ah=min(bu*.5,(y1-y0)*.42)\n","        for i in range(nu): bx('wall',f'{g}.back{l}.{i}',f,U[i]+bu/2,V[-1],y0+(.2 if not l else 0),y1-1.6,bu-t,.7,on=[bw(i,nv),bw(i+1,nv)],col=stone,g=g,dist=dd)\n        for i in (0,nu): bx('wall',f'{g}.side{l}.{i}',f,U[i],V[nv-1]+bv/2,y0+(.2 if not l else 0),y1-1.6,bv-t,.7,yaw=90,on=[bw(i,nv-1),bw(i,nv)],col=stone,g=g,dist=dd)\n        ah=min(bu*.5,(y1-y0)*.42)\n"),
 ("lambda s,y:inv(k,s,max(y,.5)),bay=8.4,style=lambda i,j:'LHLHL'[(i+j)%5]","lambda s,y:inv(k,s,max(y,.5)),bay=6.,style=lambda i,j:'LHLHLLH'[(i+2*j)%7]"))
sub('upper_a.py',("lv=None,bay=8.4,open=False","lv=None,bay=6.6,open=False"))
sub('upper_f.py',("bay=rn.choice((7.6,8.4,9.2))","bay=rn.choice((5.9,6.5,7.1))"))
