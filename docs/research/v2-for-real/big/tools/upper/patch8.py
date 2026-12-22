import re
from patchlib import sub
s=open('join.py').read(); print('abcdefg' in s)
sub('upper_a.py',("        add('slab',f'{name}{i}',(m[0],y-.3,m[1])","        L_=math.dist(pa,pc)/2; yq=math.atan2(-(pc[1]-pa[1]),pc[0]-pa[0]); off_=[1 for u in (-.8,0,.8) for v in (-.4,.4) if float(ground(m[0]+u*L_*math.cos(yq)+v*w*math.sin(yq),m[1]-u*L_*math.sin(yq)+v*w*math.cos(yq)))<y-1.5]\n        if len(off_)>1: continue                             # past the edge of the rock: no street there\n        add('slab',f'{name}{i}',(m[0],y-.3,m[1])"),
 ("                if key and rn.random()<.8:","                if key and rn.random()<.8:"),
 ("    stack(name,b,s0,s1,lv,df,face,bay=bay,style=style or streets(name),open=open,skip=sk,lit=lit,ledge=ledge,**kw)\n","    n_=len(P); stack(name,b,s0,s1,lv,df,face,bay=bay,style=style or streets(name),open=open,skip=sk,lit=lit,ledge=ledge,**kw); thick(n_)\n"),
 ("def climb(name,","def thick(n0,crown=1.9):\n    \"\"\"the shared arches are only 0.8 m deep at the crown, and mine carry up to four streets: make them deeper\"\"\"\n    for q in P[n0:]:\n        ar=q.get('arch')\n        if q['kind']=='beam' and ar and len(ar)==3 and q['size'][1]-ar[2]-ar[1]<crown: a=list(ar); a[2]=max(.3,q['size'][1]-ar[1]-crown); q['arch']=tuple(a)\ndef climb(name,"))
sub('upper_c.py',("cliff=(k,s0+12.5-5*i)","cliff=(k,s0-12.5+5*i)"))
sub('upper_b.py',("            if not hit(g,-w/2,w/2,.1,d_,Y,Y+hh): house(","            if not (north and q==26) and not hit(g,-w/2,w/2,.1,d_,Y,Y+hh): house("))
sub('mycams.py',("gold=((-160,76.7,-84),(-150,84,-130),80,'dusk',dict(ex=1.2),16,9)","gold=((-157.5,77.,-60),(-152,80,-110),76,'dusk',dict(ex=1.2),16,9), white=((-34,96,-78),(4,104,-116),70,'dusk',{},16,9), wards=((9,96,-150),(-14,102,-122),84,'dusk',dict(ex=1.1),16,9)"),
 ("high=((-196,242,-126),(-20,40,40),84","high=((-181,242.2,-133),(10,30,10),84"))
