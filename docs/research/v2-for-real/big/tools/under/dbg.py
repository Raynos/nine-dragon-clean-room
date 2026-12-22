"""order of collapse: dbg.py group [group...]"""
import sys,json,collections,math; import teststand as T, core, numpy as np
def go(names,n=6,rounds=4,mode='bolted'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=core.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); d=T.double(d,float(__import__('os').environ.get('LOAD','1')))
    if mode=='free':                                                               # nothing is bolted to the cliff, and every slab stops short of it: the stack stands on its own feet
        cl={p['id'] for p in d['pieces'] if p['id'].startswith('cliff.')}; d['joints']=[j for j in d['joints'] if j['b'] not in cl and j['a'] not in cl]; d['pieces']=[p for p in d['pieces'] if p['id'] not in cl]
    c=T.wind.put(core.City(d,log=lambda *a:None)); r=core.Run(c,daf=1.,log=lambda *a:None); r.go(); s=r.summary(); f=r.first; nm=lambda b:c.pieces[int(c.pc[b])]['id']
    print('==',mode,names,'fell',s['fell'],'of',s['of'],collections.Counter(T.SP(nm(b))[0] for b in np.flatnonzero(r.fell>=0)).most_common(5),'| cut',c.err[-3:] if len(c.err)>len([e for e in c.err if 'touch' in e]) else '')
    for i in f['use'].argsort()[::-1][:n]:
        a=int(c.ja[i]); print('    ',round(float(f['use'][i]),2),core.WHY.get(int(f['why'][i])),'|',nm(a) if a>=0 else 'earth','->',nm(int(c.jb[i])),'| area',round(float(c.area[i]),2))
    ev={}
    for b in np.flatnonzero(r.fell>=0): ev.setdefault(int(r.fell[b]),[]).append((nm(b),r.why[b]))
    for k in sorted(ev)[:rounds]: print('     round',k,len(ev[k]),collections.Counter(w for _,w in ev[k]).most_common(2),sorted({i for i,_ in ev[k]})[:7])
if __name__=='__main__':
    m='free' if '--free' in sys.argv else 'bolted'
    for a in sys.argv[1:]:
        if a!='--free': go(a,int(__import__('os').environ.get('N','4')),3,m)
