from patchlib import sub
sub('upper_e.py',("stage(g+'.s1',f,0,0,123.2,150.,24.,24.,o,g,c,strong='steel')","stage(g+'.s1',f,0,0,123.2,150.,24.,24.,o,g,c)"),
 ("L*.75,D*.75,on=on","L*.8,D*.8,on=on"),("on=[C(i),C(i+1),body],mat=2,col=PAVE,g=g,dist=dd,walk=True)","on=[C(i),C(i+1),body],mat=2,col=PAVE,g=g,dist=dd,walk=True,strong='steel')"))
sub('upper_f.py',("St='mega' if m-q>3 else 'rc'","St='mega' if m-q>3 else 'steel' if m>3 and m-q<3 else 'rc'"),("u.W5j0'.split","u.W5j0 u.E3a2'.split"))
