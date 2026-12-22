"""Feet on rock that have air under them, over all lanes.   python edges.py [try]
The rule is the upper city's, tools/upper/overedge.py: 9 x 9 points over each foot, corners included; a point is in the air when the hill is more than 0.6 m below the foot's underside.
Here only what really rests on rock from above is asked: feet, walls, columns and floors. Pegs, props and struts go into a cliff from the side, and pieces in one line (ends3, seg, raw) lean; under them there is air on purpose.
OVER: the middle or more than a third is in the air. Look at each one. PART: a corner or an edge. SHARED: it rests on other pieces too. BOLTED: held by bolts, so a bracket, whose bolts need their sum by hand: only counted.
Says nothing about strength, and does not see feet on somebody's slab that hangs in the air itself. Writes edges.json. "try" runs the upper city's own five made-up feet and a peg that must be left out."""
import collections, json, os, sys
from shapes import *
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/upper'); import overedge as E
SIDE=('raker','anchor','truss','flight','stair'); resting=lambda q:q['kind'] not in SIDE and not any(q.get(k) for k in ('peg','pend','raw','seg','tie')) and not q['id'].endswith(('.prop','.struta','.strutb','.needlea','.needleb'))
if sys.argv[1:]==['try']:
    f=dict(id='t',kind='foundation'); ok=resting(f) and not resting(dict(f,peg=3.)) and not resting(dict(f,id='t.prop')); print('a foot is asked, a peg and a prop are not:','as it should' if ok else 'WRONG'); ok or sys.exit(1); E.trial()
P,_,_=load(); own={q['id']:q['own'] for q in P}; o=E.look([q for q in P if resting(q)]); print(NAME); print('feet on rock with air under them:',', '.join(f'{k} {len(o[k])}' for k in ('OVER','PART','SHARED','BOLTED')))
for k in ('OVER','PART','SHARED'):
    l=sorted(o[k],key=lambda t:-t[1]); print(f'\n{k}: {len(l)}',dict(collections.Counter(own[t[0]] for t in l)))
    for t in l[:60 if k=='OVER' else 10]: print(f'   {own[t[0]]:8s} {t[0]}: {t[1]}% in the air, rock up to {t[2]} m lower, at {t[4]}, size {t[5]}')
with open(D+'/edges.json','w') as f: json.dump(dict(version=V['id'],**{k:[dict(piece=t[0],owner=own[t[0]],share=t[1],drop=t[2],at=t[4]) for t in o[k]] for k in ('OVER','PART','SHARED','BOLTED')}),f)
