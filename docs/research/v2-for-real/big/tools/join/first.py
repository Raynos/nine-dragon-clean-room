"""The one line that heads every report on a joined city.   python first.py [try]
It only gathers what the checks wrote down for this very city: tested as drawn, pins that are clamps, pieces that hang, feet over an edge, feet that slide, ways on foot. A check that did not run says so; it never counts as 0. Writes state.json too: ways, places, houses and homes, each with how many of all are open; the files of this city; and storm: passed true, false, or null as long as storm.json is missing, which only a storm of the whole city writes ({version, passed, note}); whoever publishes a city takes a new one only if none of them got worse.
Before the lock: 100%, then 0 four times, then all ways. Writes the line into versions.json. A collapse run adds of itself whether the load from leaning was counted."""
import json, os, sys
def line(get,name):
    a,p,h,e,s,w,b=(get(k) for k in ('asdrawn','pins','hang','edges','slide','floors','share')); part=lambda q,f,what:f(q) if q else f'{what}: NO ANSWER'
    return f'{name}: '+'; '.join((part(a,lambda q:f"{q['safe']} of {sum(q['total'].values())} pieces ({int(100*q['safe']/sum(q['total'].values()))}%) tested as drawn or on the safe side"+(f", {b['safe']+b['rails']+b['summed']} ({int(100*(b['safe']+b['rails']+b['summed'])/b['pieces'])}%) with the rails that are accepted by name and the bolted beams that have a sum of their own" if b else ', NO ANSWER with accepted rails and bolts'),'tested as drawn'),part(p,lambda q:f"at least {len(q['bad'])} pins hold like clamps",'clamps'),part(h,lambda q:f"{len(q['hang'])} pieces hang from what they should carry",'hanging'),part(e,lambda q:f"{len(q['OVER'])} feet stand over an edge",'over an edge'),part(s,lambda q:f"{len(q['slide'])} feet would slide, {len(q.get('noResult',()))} more have no result there",'sliding feet'),part(w,lambda q:f"{sum(bool(x[1]) for x in q['ways'])} of {len(q['ways'])} ways open on foot{'' if q.get('steep') else ' (NOT SURE: the walker still climbs rock too steep for the hero)'}",'ways on foot')))
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        sure=line(dict(floors=dict(ways=[['a',True,'']],steep=40)).get,'c'); F=dict(floors=dict(ways=[['a',True,''],['b',False,'']]),asdrawn=dict(safe=999,total=dict(a=1000)),pins=dict(bad=[1,2]),share=dict(safe=990,rails=5,summed=1,pieces=1000)); t=line(F.get,'city x'); ok='999 of 1000 pieces (99%)' in t and ', 996 (99%) with the rails' in t and 'NO ANSWER with accepted' in line(dict(asdrawn=dict(safe=9,total=dict(a=10))).get,'c') and 'at least 2 pins' in t and t.count('NO ANSWER')==3 and '1 of 2 ways open on foot (NOT SURE' in t and 'NOT SURE' not in sure; print(t,'\nas it should' if ok else '\nWRONG'); sys.exit(not ok)
    D=os.environ['JOIN_DIR'].rstrip('/'); V=json.load(open(D+'/versions.json'))
    def get(k):
        f=f'{D}/{k}.json'; q=json.load(open(f)) if os.path.exists(f) else None; return q if q and q.get('version')==V['id'] else None
    V['first']=line(get,f"city {V['id']} of commit {V['commit']}")+(f"; NOT IN IT: {V['missing']}" if V.get('missing') else ''); t=D+'/versions.json.new'
    with open(t,'w') as f: json.dump(V,f,indent=1)
    os.replace(t,D+'/versions.json'); f,h=get('floors'),get('homeways'); n=lambda l:[sum(l),len(l)]
    if f and h:      # state.json: the numbers that must not get worse from join to join, each [good, all]
        one=[p['how']=='reached' for p in f['places'] if set(p['missions'].split())&set('123456')]
        with open(D+'/state.json','w') as o: json.dump(dict(version=V['id'],commit=V['commit'],ways=n([w[1] for w in f['ways']]),places=n([p['how']=='reached' for p in f['places']]),places_levels_1_to_6=n(one),houses=[sum(h['houses'][k][j] for k in ('below','above')) for j in ('reached','houses')],homes=h.get('lock'),storm=(get('storm') or dict(passed=None,note='not run yet')),files={k:p if os.path.exists(p) else None for k,p in ((k,f"{os.path.dirname(D)}/{n_}-{V['id']}.json") for k,n_ in (('pieces','city'),('painted','city-drawn'),('coloured','city-drawn-coloured'),('ways','ways')))}),o)
        print('STATE:',open(D+'/state.json').read())
    print('FIRST LINE:',V['first'])
