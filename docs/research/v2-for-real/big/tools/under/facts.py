"""what each under city district holds, counted from the model: heights, streets, homes, shops with open fronts, people, lamps. facts.py"""
import collections, math
from under import *; from districts import DIST
own=lambda q:q['id'].startswith(('d.','lantern','prow','drum'))
for d in (4,7,15,16,9,5,14,10,8,11,26,6,12):
    Q=[q for q in P if q.get('dist')==d and q['c'][1]+q['size'][1]/2<1]; 
    if not Q: print(d,DIST[d],'nothing'); continue
    lo=min(q['c'][1]-q['size'][1]/2 for q in Q if q['kind'] in('slab','shell')); hi=max(q['c'][1]+q['size'][1]/2 for q in Q); W=[q for q in Q if q.get('walk') or q['id'].endswith('.street')]
    lv=sorted({round((q['c'][1]+q['size'][1]/2)/3) for q in W}); area=sum(q['size'][0]*q['size'][2] for q in W); xs=[q['c'][0] for q in Q]; zs=[q['c'][2] for q in Q]
    print(d,DIST[d],'pieces',len(Q),'from',round(lo),'to',round(hi),'x',round(min(xs)),round(max(xs)),'z',round(min(zs)),round(max(zs)),'| walk pieces',len(W),'area m2',round(area),'levels',len(lv),'| homes',sum(q['kind']=='shell' for q in Q),'| groups',collections.Counter('.'.join(q['id'].split('.')[:2]).rstrip('0123456789') for q in Q).most_common(9))
    print('    lamps',sum(1 for l in LAMP if l[6]==d))
