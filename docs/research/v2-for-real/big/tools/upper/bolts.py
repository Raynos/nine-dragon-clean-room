"""The sum by hand for every kind of rock bolt:  python bolts.py "group" ["group" ...]   (where the city was built)
For each piece bolted to the rock: the pull straight out and the push along the face, at normal load with wind, as the tester finds them, less 0.6 of whatever presses it on the rock; then how many steel bars that takes.
One bar: 32 mm, 3 m into sound granite, 250 kN in daily use, pull and sideways together. The tester's own limit is the breaking hold of the patch, 1,000 kPa"""
import sys,os,copy,collections,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A=sys.argv[1:]; sys.argv=['x']
import careful as C, numpy as np
T,core=C.T,C.core; BAR=250.
def one(names):
    sel=[copy.deepcopy(q) for q in T.pick(C.widen(names))]; d,_=T.export(sel,names); c0=T.City(copy.deepcopy(d),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=T.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None,max_rounds=1).go(); Q=np.array(r.first['Q']); pid=lambda i:c.pieces[c.pc[i]]['id']; S=collections.defaultdict(lambda:np.zeros(5)); AR=collections.Counter()
    for k in range(len(c.ja)):
        a,b=pid(int(c.ja[k])),pid(int(c.jb[k])); w=a if a.startswith('bolt.') else b if b.startswith('bolt.') else None
        if w: S[w.split('~')[0].split('#')[0][5:]]+=[math.hypot(max(0.,-q[0]),max(0.,math.hypot(q[1],q[2])-.6*max(0.,q[0]))) for q in (Q[0,k,:3],Q[0,k,:3]+Q[1,k,:3],Q[0,k,:3]-Q[1,k,:3],Q[0,k,:3]+Q[2,k,:3],Q[0,k,:3]-Q[2,k,:3])]; AR[w.split('~')[0].split('#')[0][5:]]+=float(c.area[k])
    kind=collections.defaultdict(list)
    for i,q in S.items():
        worst=float(q.max())
        kind[''.join(ch for ch in i.split('.')[-1] if not ch.isdigit()) or i.split('.')[0]].append((worst,i,AR[i]))
    for n,L in sorted(kind.items()): L.sort(); w,i,a=L[-1]; print(f'{names[:30]} | {n} | {len(L)} bolted | middle one {L[len(L)//2][0]:.0f} kN, {math.ceil(L[len(L)//2][0]/BAR)} bars | worst {w:.0f} kN on {a:.1f} m2, {math.ceil(w/BAR)} bars, {i}')
for n in A: one(n)
