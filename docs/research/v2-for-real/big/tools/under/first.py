"""the joints that are worst before anything breaks, then the joints that break in the first rounds: first.py groups"""
import sys,json; import teststand as T, core, numpy as np
for names in sys.argv[1].split('+'):
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.set_wind(d,c0); c=T.wind.put(T.City(d,log=lambda *a:None))
    nm=lambda b:c.pieces[int(c.pc[b])]['id'] if b>=0 else 'earth'; was=None
    for n in range(1,1+int(__import__('os').environ.get('ROUNDS','3'))):
        r=core.Run(c,log=lambda *a:None,max_rounds=n); r.go(); on=r.on.copy(); f=r.first
        if n==1: print('==',names); u=np.asarray(f['use']); [print('   first',nm(int(c.ja[i])),'-',nm(int(c.jb[i])),round(float(u[i]),2),core.WHY.get(int(f['why'][i])),'area',round(float(c.area[i]),2),'at',[round(float(v),1) for v in c.jp[i]],'inside' if not c.outer[i] else '') for i in np.argsort(-u)[:10]]
        gone=np.flatnonzero(~on) if was is None else np.flatnonzero(was&~on); was=on; print('   after round',n,len(gone),'joints broken:',[(nm(int(c.ja[i])),nm(int(c.jb[i])),round(float(f['use'][i]),2)) for i in gone[:9]])
