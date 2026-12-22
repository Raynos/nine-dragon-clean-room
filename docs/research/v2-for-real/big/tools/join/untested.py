"""Every piece of the joined city that no collapse run covers.   python untested.py
Four ways a piece can slip through, each counted apart, so that nothing is called tested that was not:
 A  its group is named in no run
 B  it is named in a run, but the export leaves it out without a word
 C  it was in a run, but what it stands on was not (or stood in as solid rock), so the joint between them was never judged
 D  a floor people walk on that is only drawn: no piece, so no run can ever see it
The runs are read from the owners' own lists: RUNS in city/parts.py, upper/groups.txt and under/groups.txt. A run in a list is not a pass: the owner's results say what fell.
Reads the tools folder from $CITY_TOOLS when the script runs in a copy."""
import sys, os, re, ast, glob, collections, json, io, contextlib
from shapes import *
R=os.environ.get('CITY_TOOLS') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P,F,W=load(); ID={q['id']:q for q in P}
hit=lambda g,names:any(g==n or g.startswith(n+'.') or (n.endswith('*') and g.startswith(n[:-1])) for n in names.split(','))      # the same rule as teststand.pick
runs={}
t=open(R+'/city/parts.py').read(); k=t.index('RUNS={'); [runs.__setitem__('skeleton: '+a,b) for a,b in ast.literal_eval(t[k+5:t.index('}',k)+1]).items() if a!='spur']      # no result yet for 'spur'
for w in ('upper','under'):
    for l in open(f'{R}/{w}/groups.txt'):
        if '|' in l: a,b=l.strip().split('|'); runs[f'{w}: {a}']=b
for s in filter(None,os.environ.get('SKIP','').split(',')): runs.pop(s)      # to try the check itself: SKIP='skeleton: dam' must put the dam on list A
cov={q['id']:[r for r,n in runs.items() if hit(q['g'],n)] for q in P}; fam=lambda q:'.'.join(q['g'].split('.')[:2]).rstrip('0123456789') if q['g'][:2] in('u.','d.') or q['g'].startswith(('land.','spur')) else q['g'].split('.')[0].rstrip('0123456789')
def show(t,L):
    c=collections.defaultdict(list); [c[q['own'],fam(q)].append(q) for q in L]; print(f'\n{t}: {len(L)} pieces',dict(collections.Counter(q['own'] for q in L)))
    for (o,f),l in sorted(c.items(),key=lambda x:-len(x[1])): q=l[0]; print(f"   {o:8s} {f:22s} {len(l):5d}  {q['kind']:10s} {q['id']} at {[round(v) for v in q['c']]}")
    return {f'{o}: {f}':[q['id'] for q in l] for (o,f),l in c.items()}
print('==',NAME,len(P),'pieces,',len(runs),"runs in the owners' lists"); out=dict(version=V['id'],runs=runs)
out['A']=show('A. IN NO RUN',[q for q in P if not cov[q['id']]])
os.chdir(A); sys.argv=['teststand.py']; import teststand as T
with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([dict(q) for q in T.PC],'all')
stem=set()
for p in d['pieces']:
    i=p['id']
    while i: stem.add(i); i=i.rpartition('.')[0]
    if p['id'].startswith(('peg.','grout.','stub.')): stem.add(p['id'].split('.',1)[1])
raws={q['id'] for q in P if q.get('raw') is not None}      # an empty list too: the prototype's pieces of the whole block hang on one of them, and stand in for all
out['B']=show('B. LEFT OUT BY THE EXPORT',[q for q in P if q['id'] not in stem and q['id'] not in raws])
C=[]
for q in P:
    if not cov[q['id']]: continue
    for o in q['on']:
        if o in ID and not any(r in cov[o] for r in cov[q['id']]): C.append((q,ID[o])); break
c=collections.Counter((q['own'],fam(q),o['own'],fam(o)) for q,o in C); print(f'\nC. TESTED WITHOUT WHAT IT STANDS ON: {len(C)} pieces')
for (a,f,b,g),n in c.most_common(60): q,o=next((q,o) for q,o in C if (q['own'],fam(q),o['own'],fam(o))==(a,f,b,g)); print(f"   {a:8s} {f:20s} {n:4d} on {b} {g}: {q['id']} on {o['id']} at {[round(v) for v in q['c']]}")
out['C']=[(q['id'],o['id']) for q,o in C]
D_=[w for w in W if w[7] not in ID]; c=collections.defaultdict(list); [c[re.sub(r'\d+','',str(w[7]))].append(w) for w in D_]; print(f'\nD. FLOORS TO WALK ON THAT ARE ONLY DRAWN: {len(D_)} of {len(W)}')
for k,l in sorted(c.items(),key=lambda x:-len(x[1]))[:40]: print(f'   {k:26s} {len(l):4d}  {l[0][7]} at {[round(v) for v in l[0][:3]]}')
out['D']=[[w[7],*w[:3]] for w in D_]
with open(D+'/untested.json','w') as f: json.dump(out,f)
