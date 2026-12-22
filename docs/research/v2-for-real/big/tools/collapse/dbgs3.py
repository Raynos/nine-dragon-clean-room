import scale,core,collections,numpy as np,sys
b=scale.frames(22,20); c=core.City(b.d); r=core.Run(c,blast=((-12,5,-3),8),max_rounds=45,log=lambda s:None).go(); g=np.array([p.get('group') or p['id'] for p in c.pieces])[c.pc]
for h in r.history: print(h['round'],h['fell'],h['hinged'],h['note'][:1],collections.Counter(g[r.fell==h['round']].tolist()).most_common(4),collections.Counter(r.why[r.fell==h['round']].tolist()).most_common(2)) if h['round']<32 or h['round']%10==0 else 0
t=collections.Counter(g[r.fell>=0].tolist()); print(len(r.history),t.most_common(20)); print(r.summary())
