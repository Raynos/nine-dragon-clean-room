import scale,core,collections,numpy as np
c=core.City(scale.frames(8,20).d); r=core.Run(c,blast=((-12,5,-3),8),log=lambda s:None).go(); g=np.array([p.get('group') or p['id'] for p in c.pieces])[c.pc]
print(r.summary()); print(collections.Counter(g[r.fell>=0].tolist()).most_common(14))
for h in r.history: q=r.fell==h['round']; print(h['round'],h['fell'],h['hinged'],h['note'][:1],collections.Counter(zip(g[q].tolist(),[w[:18] for w in r.why[q]])).most_common(4))
