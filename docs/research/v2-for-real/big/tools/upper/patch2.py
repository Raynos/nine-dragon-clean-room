from patchlib import sub
sub('mytest.py',
 ("got=float(np.abs(c.wx).sum()+np.abs(c.wz).sum())/2","m=~c.isground; got=float(np.abs(c.wx[m]).sum()+np.abs(c.wz[m]).sum())/2          # the rock stand-ins catch no wind that matters"),
 ("d['joints'].append(dict(a=q['id'],b=id,type='pin'))","d['joints'].append(dict(a=q['id'],b=id,type='fixed' if q['kind']=='slab' else 'pin'))"))
# posts run straight through from floor to floor; beams span between their faces
sub('upper_d.py',
 ("y+(.2 if not l else 0),y+H-1.5,t,t,on=[below(i,j)]","y+(.2 if not l else 0),y+H,t,t,on=[below(i,j)]"),
 ("y+H-1.5,y+H-.4,8.,1.,yaw=90","y+H-1.6,y+H-.4,8.-t+.04,1.,yaw=90"),("y+H-1.5,y+H-.4,8.,1.,on=[C(j,i)","y+H-1.6,y+H-.4,8.-t+.04,1.,on=[C(j,i)"),
 ("y+H-1.5,8.-t,.6","y+H-1.6,8.-t+.04,.6"))
sub('upper_e.py',
 ("y0+(.2 if not l else 0),y1-1.6,t,t,on=[bw(i,j)]","y0+(.2 if not l else 0),y1,t,t,on=[bw(i,j)]"),
 ("y1-1.6,y1-.6,bv,.9,yaw=90","y1-1.8,y1-.6,bv-t+.04,1.,yaw=90"),("y1-1.6,y1-.6,bu,.9,on","y1-1.8,y1-.6,bu-t+.04,1.,on"),
 ("y1-1.6,bu-t,.7","y1-1.8,bu-t+.04,.7"),("y1-1.6,bv-t,.7","y1-1.8,bv-t+.04,.7"))
