"""the fall of the Red Door block on cue (M6, C7): the seam at floor 7 gives way, first at the back, and then who still stands? fall7.py [front limit of what goes, m, 0 = the middle, minus = towards the street] ...
What goes is taken out of the standing house: every wall of the first thin storey further back than that line. The tester then says what follows. It cannot show a fall: the way it goes is a sum by hand, from where the weight lies and where it is still held"""
import sys,json,math,collections; import numpy as np, teststand as T, core, under as U
RY=U.RY; o=U.rd(0,0); a=math.radians(RY); H=49.3/18; Y0=-57.3+6*H; Y1=Y0+H
def one(names,v0,ends=True):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.feet_lost(d,c0,T.export.uncut); T.set_wind(d,c0); c=T.wind.put(T.City(d,log=lambda *a:None))
    dx,dz=c.pos[:,0]-o[0],c.pos[:,2]-o[1]; u=dx*math.cos(a)-dz*math.sin(a); v=dx*math.sin(a)+dz*math.cos(a); y=c.pos[:,1]; ids=[c.pieces[k]['id'] for k in c.pc]; mine=np.array([i.startswith('d.block.') for i in ids]); wall=np.array([c.pieces[k]['kind']=='wall' for k in c.pc]); st=np.array([int(i.split('.')[2]) if i.startswith('d.block.') and i.split('.')[2].isdigit() else -1 for i in ids]); go=mine&wall&(st==6)&(v>v0)
    r=core.Run(c,blast=((0,0,0),1.),log=lambda *a:None)
    def bang(at,rad): g=go&r.alive; r.blown|=g; r.alive&=~g; return int(g.sum()),0
    r.bang=bang; r.go(); fell=~r.alive&~c.isground; m=np.asarray(c.dead+.5*c.livew)
    top=mine&(st>=6)&~go; left=mine&(st==6)&wall&~go; G=float((m*v)[top].sum()/m[top].sum()); print(f'== {names}, everything further back than {v0:+.1f} m goes at floor 7: {int(go.sum())} blocks')
    print(f'   the twelve floors weigh {m[top].sum()/1000:.0f} MN with half the crowd, their middle lies {G:+.2f} m from the middle line (+ = away from the street); what still holds them reaches from {float((v-c.half.min(1))[left].min()) if left.any() else 0:+.1f} to {float(v[left].max()) if left.any() else 0:+.1f} m')
    N=collections.OrderedDict()
    for i,f,g in zip(ids,fell,c.isground):
        if g: continue
        k='.'.join(i.split('.')[:2]); k+=' floors 1-6' if k=='d.block' and i.split('.')[2].isdigit() and int(i.split('.')[2])<6 else ' floors 7-18' if k=='d.block' and i.split('.')[2].isdigit() else ''; n=N.setdefault(k,[0,0]); n[0]+=int(f); n[1]+=1
    print('   fell:',', '.join(f'{k} {x} of {y}' for k,(x,y) in N.items())); h=[len([1 for q in np.flatnonzero(fell&mine) if r.fell[q]==k]) for k in range(1,int(r.fell.max())+1)]; print('   blocks that go, round by round:',h[:40]); early=fell&mine&(r.fell>=1)&(r.fell<=2)&(st>=6); print(f'   the first to go lie {float(np.average(v[early],weights=m[early])) if early.any() else 0:+.1f} m from the middle line')
if sys.argv[1:2]==['pieces']:                                                                                              # fall7.py pieces OUT.json ["more,names*"]: the house and both neighbours as core.City takes them, and which walls are the seam
    names=','.join(['d.block*,d.next*,line.E2',*sys.argv[3:4]]); d,_=T.export([json.loads(json.dumps(q)) for q in T.pick(names)],names); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.feet_lost(d,c0,T.export.uncut); T.set_wind(d,c0)
    v=lambda q:(q['mid'][0]-o[0])*math.sin(a)+(q['mid'][2]-o[1])*math.cos(a); d['seam']=[q['id'] for q in d['pieces'] if q['id'].startswith('d.block.6.') and q['kind']=='wall' and v(q)>-3]; json.dump(d,open(sys.argv[2],'w'),default=float); print('written',len(d['pieces']),'pieces, the seam is',len(d['seam']),'pieces'); sys.exit()
for w in sys.argv[1:] or ['0','-3','-20']: one('d.block*,d.next*,line.E2',float(w))
