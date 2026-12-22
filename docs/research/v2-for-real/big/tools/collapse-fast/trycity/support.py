"""Does every piece in the list name something that is really there, and does the chain end in rock?"""
import json, collections
P=json.load(open('pieces.json')); ID={q['id'] for q in P}; ok={}; bad=collections.Counter(); ex={}
D={q['id']:q for q in P}; G=collections.defaultdict(list)
def missing(o): return o!='rock' and o not in ID
for q in P:
    for o in q['on']:
        if missing(o): k=q['id'].split('.')[0]; bad[k]+=1; ex.setdefault(k,(q['id'],o))
grounded={q['id'] for q in P if 'rock' in q['on']}; more=True
while more:
    new={q['id'] for q in P if q['id'] not in grounded and any(o in grounded for o in q['on'])}; grounded|=new; more=bool(new)
left=[q['id'] for q in P if q['id'] not in grounded]
print('pieces',len(P),'| stand on rock directly',sum('rock' in q['on'] for q in P),'| chain ends in rock',len(grounded),'| no chain',len(left),left[:6]); print('names that do not exist:',sum(bad.values()),dict(list(ex.items())[:8]))
