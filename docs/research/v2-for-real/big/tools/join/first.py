"""The one line that heads every report on a joined city.   python first.py [try]
It only gathers what the checks wrote down for this very city: tested as drawn, pins that are clamps, pieces that hang, feet over an edge, feet that slide, ways on foot. A check that did not run says so; it never counts as 0.
Before the lock: 100%, then 0 four times, then all ways. Writes the line into versions.json. A collapse run adds of itself whether the load from leaning was counted."""
import json, os, sys
def line(get,name):
    a,p,h,e,s,w=(get(k) for k in ('asdrawn','pins','hang','edges','slide','floors')); part=lambda q,f,what:f(q) if q else f'{what}: NO ANSWER'
    return f'{name}: '+'; '.join((part(a,lambda q:f"{q['safe']} of {sum(q['total'].values())} pieces ({int(100*q['safe']/sum(q['total'].values()))}%) tested as drawn or on the safe side",'tested as drawn'),part(p,lambda q:f"at least {len(q['bad'])} pins hold like clamps",'clamps'),part(h,lambda q:f"{len(q['hang'])} pieces hang from what they should carry",'hanging'),part(e,lambda q:f"{len(q['OVER'])} feet stand over an edge",'over an edge'),part(s,lambda q:f"{len(q['slide'])} feet would slide, {len(q.get('noResult',()))} more have no result there",'sliding feet'),part(w,lambda q:f"{sum(bool(x[1]) for x in q['ways'])} of {len(q['ways'])} ways open on foot{'' if q.get('steep') else ' (NOT SURE: the walker still climbs rock too steep for the hero)'}",'ways on foot')))
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        sure=line(dict(floors=dict(ways=[['a',True,'']],steep=40)).get,'c'); F=dict(floors=dict(ways=[['a',True,''],['b',False,'']]),asdrawn=dict(safe=999,total=dict(a=1000)),pins=dict(bad=[1,2])); t=line(F.get,'city x'); ok='(99%)' in t and 'at least 2 pins' in t and t.count('NO ANSWER')==3 and '1 of 2 ways open on foot (NOT SURE' in t and 'NOT SURE' not in sure; print(t,'\nas it should' if ok else '\nWRONG'); sys.exit(not ok)
    D=os.environ['JOIN_DIR'].rstrip('/'); V=json.load(open(D+'/versions.json'))
    def get(k):
        f=f'{D}/{k}.json'; q=json.load(open(f)) if os.path.exists(f) else None; return q if q and q.get('version')==V['id'] else None
    V['first']=line(get,f"city {V['id']} of commit {V['commit']}")+(f"; NOT IN IT: {V['missing']}" if V.get('missing') else ''); t=D+'/versions.json.new'
    with open(t,'w') as f: json.dump(V,f,indent=1)
    os.replace(t,D+'/versions.json'); print('FIRST LINE:',V['first'])
