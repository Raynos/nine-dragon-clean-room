"""the ways that must never get lost:  waycheck.py WALKED.json pieces.json     (waycheck.py try: a good city and four bad ones)
WALKED.json is what the join helper's walker says (t/walk.sh BUILD): each floor named here must be reached from the start square. The first way is the only sure one to the highest roof (owner's coordinator, 22 December), and its passage under the gold fronts must keep its width"""
import json,sys,copy
WAYS=[('to the highest roof',['rise.Wgorge3.1.st_top','u.goldlip7.pass','u.gold5','rise.Wgorge4.1.st_top','u.fan row0','u.laststair.f4.land','u.laststair.f8.1','u.laststair.f8.body']),
 ('Gold Street by the Carp',['u.way.goldhead']),('second climb, west',['u.climb.0','u.climb.15']),('the seven doors',['u.sevenstair.0','u.seven0.floor','u.seven6.floor']),('water main',['u.watermain.0','u.watermain.24']),
 ('up through the village',['u.vstair.0','u.vstair.20']),('the lobby of the New Tower',['u.newstair.1','u.newstair.5']),('the bridge in the clouds',['u.cloudstair.0','u.cloudstair.5','u.cloudbridge']),('garden stair',['u.gardenstair.half','u.gardenstair','u.lastlawn.f2.body'])]
PASS=('u.goldlip7.pass',5.3)                             # as wide as in a33ce874, or wider
def check(W,P):
    out=[]; how={}
    for o in W['floors']: how.setdefault(o['id'],set()).add(o['how'] if o['how']!='reached' or o['ground']==0 else 'on other ground')
    for n,ids in WAYS:
        bad=[(i,'/'.join(sorted(how[i])) if i in how else 'not there') for i in ids if 'reached' not in how.get(i,())]
        if bad: out.append((n,bad))
    q=next((q for q in P if q['id']==PASS[0]),None)
    if q is None or q['size'][0]<PASS[1]: out.append(('the pass',[(PASS[0],'gone' if q is None else 'only %.1f m wide'%q['size'][0])]))
    return out
if __name__=='__main__':
    if sys.argv[1]=='try':
        W=dict(floors=[dict(id=i,how='reached',ground=0) for _,l in WAYS for i in l]); P=[dict(id=PASS[0],size=[6.4,.2,7.6])]; a=copy.deepcopy(W); a['floors'][1]['how']='cut off'; b=copy.deepcopy(W); b['floors'][3]['ground']=7; c=copy.deepcopy(W); del c['floors'][5]
        r=[check(W,P),check(a,P),check(b,P),check(c,P),check(W,[dict(id=PASS[0],size=[3.,.2,7.6])]),check(W,[])]; print(r); ok=not r[0] and all(r[1:]); print('as it should' if ok else 'WRONG'); sys.exit(not ok)
    P=json.load(open(sys.argv[2])); q=next((q for q in P if q['id']==PASS[0]),None); print(PASS[0],'width',q and round(q['size'][0],2)); r=check(json.load(open(sys.argv[1])),P); [print('LOST',n,b) for n,b in r]; print('named ways:',len(WAYS)-len([x for x in r if x[0]!='the pass']),'of',len(WAYS)); sys.exit(bool(r))
