import scale,core,collections,numpy as np
for fl in (8,10,12,14,20):
    c=core.City(scale.frames(8,fl).d); a=core.Run(c,log=lambda s:None).go().summary(); f=a['hardest']; r=core.Run(c,log=lambda s:None).go(); rep=sorted(r.report(),key=lambda q:-q['load'])[0]
    r=core.Run(c,blast=((-12,5,-3),8),log=lambda s:None).go(); g=np.array([p.get('group') or p['id'] for p in c.pieces])[c.pc]; n=collections.Counter(g[r.fell>=0].tolist()); print(fl,'floors',len(c.pieces),'pieces, hardest %.2f'%f,(rep['id'],rep['limit']),'| blast: share %.3f'%r.summary()['share'],[(k,v) for k,v in n.most_common(4)],'rounds',r.summary()['rounds'])
