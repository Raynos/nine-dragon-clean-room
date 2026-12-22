"""what kinds of rooms a building has: ends_of.py prefix [prefix...]"""
import json,sys,collections
P=json.load(open('pieces.json')); N=collections.defaultdict(lambda:[0,0.,None])
for q in P:
    if q['kind']=='shell' and any(q['id'].startswith(w) for w in sys.argv[1:]): i=q['id'].split('.'); k=i[0]+'…'+i[-1].rstrip('0123456789'); n=N[k]; n[0]+=1; n[1]+=q['size'][0]*q['size'][2]*max(1,round(q['size'][1]/2.95)); n[2]=n[2] or (q['id'],[round(v,1) for v in q['size']],round(q['c'][1]))
for k,v in N.items(): print(k,v[0],round(v[1]),v[2])
