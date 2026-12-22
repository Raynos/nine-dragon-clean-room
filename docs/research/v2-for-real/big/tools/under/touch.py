"""touch.py "groups" piece piece: do two pieces touch in the tester, and what it knows of them"""
import sys,json,teststand as T,core,numpy as np
sel=[json.loads(json.dumps(q)) for q in T.pick(sys.argv[1])]; d,_=T.export(sel,sys.argv[1]); c=core.City(d,log=lambda *a:None)
print(len(c.err),c.err[:12])
ids=sys.argv[2:]
for i in ids:
    print(json.dumps(next(p for p in d['pieces'] if p['id']==i))); b=np.flatnonzero(c.pc==c.index[i]); print('   blocks',len(b),'held',c.held[b].tolist(),'mid',c.pos[b].round(2).tolist(),'half',c.half[b].round(2).tolist(),'turn',c.rot[b[0]].round(2).tolist())
print([ (c.pieces[int(c.pc[x['a']])]['id'],c.pieces[int(c.pc[x['b']])]['id'],round(float(x['area']),2),x['f'].reshape(3,3)[0].round(2).tolist()) for x in c.con if {c.pieces[int(c.pc[x['a']])]['id'],c.pieces[int(c.pc[x['b']])]['id']}&set(ids) and c.pc[x['a']]!=c.pc[x['b']]])
