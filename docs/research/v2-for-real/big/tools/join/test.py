"""One collapse test of the joined city, on the repaired tester.   python test.py NUMBER [load=1] [fine=1] [out=ID,ID ...] [dry=1]
NUMBER is a test in tests.json (parts.py makes it). LANE=join THREADS=4 JOIN_DIR=... ../mini-run.sh test join OUT test.py 3   runs it in the queue.
It says what fell among the pieces this test answers for, and apart from that what fell among the neighbours that only stand beside them.
out=ID   takes these pieces away before the test: what they held must come down, and nothing may be left in the air.
THE CHECK ON ITSELF, on every run: each structure that lost something here, or that touches another one, is tested once more alone. The answer must be the same, or the difference is named. SELF=0 leaves it out.
It warns first, and does so every time, about pieces of this test that the export drops: a test with such a warning is no answer for its part."""
import collections, contextlib, io, json, os, sys, time
opt=dict(a.split('=',1) for a in sys.argv[1:] if '=' in a); num=[a for a in sys.argv[1:] if '=' not in a]
from shapes import *
for k in ('load','fine','wind'):
    if k in opt: os.environ[k.upper()]=opt[k]
os.environ.setdefault('COLLAPSE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); os.chdir(A); sys.argv=['teststand.py']; import teststand as T
K=json.load(open(D+'/tests.json')); assert K['version']==V['id'],'tests.json is of another join: run parts.py'; out=set(filter(None,opt.get('out','').split(','))); IDS={q['id']:q for q in T.PC}; assert out<=set(IDS),f'no such piece: {out-set(IDS)}'
print(NAME,'| tester',V.get('tester'))
for n in map(int,num):
    t=K['tests'][n]; mine=set(t['count'])-out; sel=[dict(IDS[i],on=[o for o in IDS[i]['on'] if o not in out] or ['nothing']) if set(IDS[i]['on'])&out else IDS[i] for i in [*t['count'],*t['beside']] if i not in out]
    with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([json.loads(json.dumps(q)) for q in sel],t['name'])
    seen=set()
    for p in d['pieces']:
        i=p['id']
        while i: seen.add(i); i=i.rpartition('.')[0]
        if p['id'].startswith(('peg.','grout.','stub.')): seen.add(p['id'].split('.',1)[1])
    drop=[i for i in mine if i not in seen and IDS[i].get('raw') is None]; print(f"-- test {t['name']}: answers for {len(mine)} pieces, {len(t['beside'])} neighbours beside them, load x{opt.get('load','1')}, blocks {'cut small' if opt.get('fine')=='1' else 'as asked'}"+(f', taken away: {sorted(out)}' if out else ''))
    tied={j[k].split('~')[0] for j in d['joints'] if j['type'] in('anchor','fixed') for k in 'ab'}; loose={i for i in t['count'] if IDS[i]['own']=='upper' and (IDS[i]['g'].startswith('u.beach') or IDS[i].get('cliff') and i not in tied)}
    odd={i for l in t['islands'] if set(l)&loose for i in l}&mine      # whole structures: one unbolted piece spoils the answer for all that hangs on it
    if odd: print(f'   NOT COMPARABLE: {len(odd)} pieces are in structures of the upper city whose {len(loose)} rock bolts, or the rock of the beach hall, are not in the shared export yet')
    if drop: print(f'   NO ANSWER FOR THE WHOLE PART: the export leaves out {len(drop)}, such as {drop[:4]}')
    if opt.get('dry')=='1': continue
    s=time.time(); r=T.run(t['name']+',joined',sel=sel,name=t['name'],v=1); fell=set()
    for i in r['fallen']:
        while i and i not in IDS: i=i.rpartition('.')[0]
        if i: fell.add(i)
    a=fell&mine; g=collections.Counter('.'.join(IDS[i]['g'].split('.')[:2]) for i in a); print(f"   RESULT: {len(a)} of {len(mine)} pieces lose something, {len(fell-mine)} among the neighbours; {r['fell']} of {r['of']} blocks fell; {time.time()-s:.0f} s; {dict(g.most_common(8))}")
    if os.environ.get('SELF')!='0' and not out and len(t['islands'])>1:
        def alone(l):
            with contextlib.redirect_stdout(io.StringIO()): r_=T.run('alone,x',sel=[IDS[i] for i in l],name='alone')
            f=set()
            for i in r_['fallen']:
                while i and i not in IDS: i=i.rpartition('.')[0]
                if i: f.add(i)
            return f
        look=[l for l in t['islands'] if l[0] in t['touching'] or set(l)&a]; worse=[]; better=[]; same=0
        for l in look:
            f=alone(l); h=a&set(l)
            if f==h: same+=1
            elif h-f: worse.append((l[0],len(l),len(f),len(h)))
            else: better.append((l[0],len(l),len(f),len(h)))
        print(f'   SELF-CHECK: {len(look)} structures tested alone too: {same} the same, {len(worse)} lose more in company, {len(better)} lose less in company (name, pieces, lost alone, lost here)')
        if worse: print('      MORE in company, something beside them does it:',sorted(worse,key=lambda x:x[2]-x[3])[:12])
        if better: print('      LESS in company, a neighbour holds them up:',sorted(better,key=lambda x:x[3]-x[2])[:12])
    if odd: print(f'   of these {len(a&odd)} are not comparable (see above); the rest: {len(a-odd)} of {len(mine-odd)} pieces lose something')
    if out: held={i for i in mine if set(IDS[i]['on'])&out}; print(f'   stood on what was taken away: {len(held)}; of these {len(held&a)} came down, still up: {sorted(held-a)[:8]}')
