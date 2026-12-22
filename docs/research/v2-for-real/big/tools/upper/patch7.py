from patchlib import sub
sub('upper_e.py',("f,u,v,y0,y0+h,L*.4,D*.4,on=on","f,u,v,y0,y0+h,L*.75,D*.75,on=on"),("0,0,80.6,90.,L*.42,D*.42","0,0,80.6,90.,L*.69,D*.69"),
 ("y13,y13+.4,L,dep(y7),on=[c],mat=2,col=PAVE,g=name,dist=dd,walk=True)","y13,y13+.4,L,dep(y7),on=[c],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel')"),
 ("y20-.5,y20,L,D,on=[h,p],mat=2,col=PAVE,g=name,dist=dd,walk=True)","y20-.5,y20,L,D,on=[h,p],mat=2,col=PAVE,g=name,dist=dd,walk=True,strong='steel')"),("y20-.5,2.2,r,on=[fl]","y20-.5,3.4,r,on=[fl]"),
 ("house(f'u.tall{i}',g,wd(s,e+42)-.6,10.,145.,nf,","bx('foundation',f'u.tall{i}.foot',g,0,6.,139.,145.1,wd(s,e+42)-.6,13.,on='rock',col=CONC,g=f'u.tall{i}',dist=dd); house(f'u.tall{i}',g,wd(s,e+42)-.6,12.,145.,nf,on=[f'u.tall{i}.foot'],"))
sub('upper_d.py',("(3,-181,15.)","(3,-181,11.)"))
sub('mycams.py',("S=(-9.,1.75,75.4)","S=(-9.1,.9,75.6)"))
