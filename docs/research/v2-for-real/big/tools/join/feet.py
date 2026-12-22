"""Feet drawn into other feet.   python feet.py [try]
A foot is a piece that says it stands on rock. Where one goes into another, the tester sees one lump with big blocks and may hold what it should not; with small blocks it came apart (the main tower: 0 fell with big blocks, 7,467 of 9,178 with small ones).
Counts a pair when the two share room by more than 5 cm in every direction, sideways and up. Two lists: feet of different buildings, and feet of one building. Also a foot that goes into a piece of another building that is no foot.
An owner gets what is deeper than DEEPER, or where the foot carries more than HEAVY: two feet in one space load the rock twice and count the concrete twice. The load is own weight and crowd, passed down the list of supports in equal shares.
Writes feet.json. "try" makes four pairs: one inside the other, one only touching, one 1 m apart, and one drawn up into a pier of its neighbour."""
import collections, json, os, re, sys
TRY=sys.argv[1:]==['try']
from shapes import *
DEEP=.05; DEEPER=.3; HEAVY=1000.      # m; m; kN
def loads(P):
    sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); import core
    W={}
    for q in P: l,h,w=q['size']; k=core.KIND.get(q['kind'],{}); W[q['id']]=l*h*w*(q.get('weight') or (core.SHELL if q['kind']=='shell' else core.MAT).get(q.get('mat','rc'),core.MAT['rc'])['rho'])+l*w*(q['live'] if q.get('live') is not None else k.get('live',0))
    up=collections.Counter(o for q in P for o in q['on'] if o in W); on={q['id']:q['on'] for q in P}; load=dict(W); todo=[i for i in W if not up[i]]
    while todo:
        i=todo.pop()
        for o in on[i]:
            if o in W:
                load[o]+=load[i]/len(on[i]); up[o]-=1
                if not up[o]: todo.append(o)
    return load
def look(P):
    foot={q['id'] for q in P if 'rock' in q['on'] and q['kind'] not in('ground',)}; ID={q['id']:q for q in P}; B=[]; who=[]
    for q in P:
        for b in boxes(q): B.append(b); who.append(q['id'])
    N=Near(B); best={}
    for i,b in enumerate(B):
        if who[i] not in foot: continue
        for j in N.of(b):
            a,c=who[i],who[j]
            if a==c or (c in foot and j<i): continue
            if c not in foot and ID[a]['g']==ID[c]['g']: continue      # what stands on its own foot may be let into it
            if c in ID[a]['on'] or a in ID[c]['on']: continue
            d=depth(b,B[j])
            if d>DEEP and d>best.get((a,c),(0,))[0]: best[a,c]=(d,[float(v) for v in ((b[0]+B[j][0])/2,max(b[5],B[j][5]),(b[1]+B[j][1])/2)],float(clip(corners(b),corners(B[j]))[0]))
    return [dict(a=a,b=c,deep=round(d,2),at=[round(v,1) for v in at],plan=round(m2,1),owners=[ID[a]['own'],ID[c]['own']],groups=[ID[a]['g'],ID[c]['g']],sort='foot in foot, one building' if ID[a]['g']==ID[c]['g'] else 'foot in foot, two buildings' if c in foot else 'foot in another building') for (a,c),(d,at,m2) in best.items()]
def main():
    if TRY:
        mk=lambda id,x,y,on,g=None,h=4.: dict(id=id,g=g or id,own='x',kind='foundation' if on=='rock' else 'column',c=(x,y,0.),size=(4.,h,4.),yaw=0.,on=[on] if on else [],arch=None)
        R={(q['a'],q['b']):q['sort'] for q in look([mk('in1',0,0,'rock'),mk('in2',3,1,'rock'),mk('by1',20,0,'rock'),mk('by2',24,0,'rock'),mk('off1',40,0,'rock'),mk('off2',45,0,'rock'),mk('up1',60,0,'rock'),mk('pier',61,2.5,'other')])}
        good=R=={('in1','in2'):'foot in foot, two buildings',('up1','pier'):'foot in another building'}; print('found',R,'as it should' if good else 'WRONG'); sys.exit(not good)
    P,_,_=load(); R=sorted(look(P),key=lambda q:-q['deep']*max(q['plan'],.1)); LD=loads(P)
    for q in R: q['mn']=[round(LD[q[k]]/1000,2) for k in 'ab']; q['tell']=bool(q['sort']!='foot in foot, one building' and (q['deep']>DEEPER or max(q['mn'])*1000>HEAVY and q['deep']>DEEP))
    json.dump(dict(version=V['id'],pairs=R),open(D+'/feet.json','w')); print(NAME)
    fam=lambda i:re.sub(r'\d+','N',i)
    for s in ('foot in foot, two buildings','foot in another building','foot in foot, one building'):
        L=[q for q in R if q['sort']==s]; two=[q for q in L if len(set(q['owners']))>1]; print(f"\n{s}: {len(L)} pairs, {len(two)} of them between two owners; for the owners {sum(q['tell'] for q in L)}, {sum(q['tell'] for q in two)}; deeper than {DEEPER} m {sum(q['deep']>DEEPER for q in L)}",dict(collections.Counter(' with '.join(sorted(set(q['owners']))) for q in L)))
        g=collections.defaultdict(list); [g[' with '.join(q['owners']),fam(q['a']),fam(q['b'])].append(q) for q in L]
        for (o,a,b),l in sorted(g.items(),key=lambda t:(-(len(set(t[1][0]['owners']))),-len(t[1])))[:40]: q=max(l,key=lambda q:q['deep']); print(f"   {o:20.20s} {len(l):4d} like {q['a']} in {q['b']} at {q['at']}: {q['deep']} m deep, {q['plan']} m2")
if __name__=='__main__': main()
