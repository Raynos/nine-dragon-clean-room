from patchlib import sub
sub('upper_c.py',("CARP=(sW(-14)+12.,sW(-14)+12.+42.5)","CARP=(sW(-14)+14.,sW(-14)+14.+42.5)"),
 ("    bx('slab',g+'.ledge',f,0,-1.6,y-.6,y,30.,5.4,on='rock',mat=2,col=STONE,g=g+'.ledge',dist=dd,walk=True,cliff=(k,s0));","    for i in range(6): bx('slab',f'{g}.ledge{i}',f,-12.5+5*i,-1.6,y-.6,y,5.,5.4,on='rock',mat=2,col=STONE,g=f'{g}.ledge{i}',dist=dd,walk=True,cliff=(k,s0+12.5-5*i))\n   "))
