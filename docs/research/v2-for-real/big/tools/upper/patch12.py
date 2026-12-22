from patchlib import sub
sub('upper_d.py',("on=under,mat=11,col=wood,em=.95,g=g,dist=dd,strong='rc')","on=under,mat=11,col=wood,em=.95,g=g,dist=dd,strong='mega' if l<4 else 'steel')"))
sub('upper_e.py',("def stage(id,f,u,v,y0,y1,L,D,on,g,col,lit=.5,fins=True,trim=(.55,.52,.46),dd=20):","def stage(id,f,u,v,y0,y1,L,D,on,g,col,lit=.5,fins=True,trim=(.55,.52,.46),dd=20,strong='mega'):"),
 ("em=lit,g=g,dist=dd,strong='mega'); \n    for a,b_ in","em=lit,g=g,dist=dd,strong=strong); \n    for a,b_ in"),
 ("stage(g+'.s1',f,0,0,123.2,150.,24.,24.,o,g,c)","stage(g+'.s1',f,0,0,123.2,150.,24.,24.,o,g,c,strong='steel')"),("stage(g+'.s2',f,0,0,yb,196.,19.,19.,[f'{g}.lid.{i}' for i in range(16)]+[],g,c)","stage(g+'.s2',f,0,0,yb,196.,19.,19.,[f'{g}.lid.{i}' for i in range(16)]+[],g,c,strong='steel')"),
 ("em=.5,g=name,dist=dd,strong='rc'); c=bx(","em=.5,g=name,dist=dd,strong=('mega','rc','steel','steel')[q]); c=bx("),("col=rn.choice(HOME),em=.5,g=name,dist=dd,strong='rc')\n","col=rn.choice(HOME),em=.5,g=name,dist=dd,strong=('mega','rc','steel','steel')[q])\n"),
 ("on=[fl],mat=1,col=col,em=.6,g=name,dist=dd,strong='rc'); p=bx(","on=[fl],mat=1,col=col,em=.6,g=name,dist=dd,strong=('mega','rc','steel','steel')[q]); p=bx("),
 ("6.1,150.2,150.9,11.6,.5,yaw=90,on=[f'{id}.c{a}{int(v)}' for v in (1.4,6.1,10.8)],col=OLD,g=id,dist=dd)","6.1,150.2,150.9,11.6,.5,yaw=90,on=[f'{id}.c{a}{int(v)}' for v in (1.4,6.1,10.8)],col=OLD,g=id,dist=dd,strong='steel')"),("150.9,151.25,W_-.3,11.9,","150.9,151.25,W_-.6,11.9,"))
