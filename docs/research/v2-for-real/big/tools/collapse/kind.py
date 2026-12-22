import core, game_city, numpy as np, collections, time
def go(tag,b,gap,rounds=25):
    core.GAP=gap; t=time.time(); c=core.City(b.d); r=core.Run(c,log=lambda s:None,max_rounds=rounds).go(); st=np.isin(c.kinds,['slab','stair']); down=np.bincount(c.pc,r.fell>=0,len(c.pieces))/np.bincount(c.pc,minlength=len(c.pieces)); sh=(c.bkind==c.kid['shell']); f=r.first; j=c.outer&sh[c.jb]&(c.earth|sh[c.ja]); foot=c.earth&sh[c.jb]
    print(f"{tag}: {len(c.pieces)} pieces {time.time()-t:.0f}s rounds {r.rounds} | decks and stairs down {(down[st]>0).sum()} of {st.sum()} | building volume down {100*c.vol[sh&(r.fell>=0)].sum()/max(c.vol[sh].sum(),1):.2f}% | shell joints over breaking {(f['use'][j]>=1).sum()} of {j.sum()}, foot of the mass: worst {f['use'][foot].max():.2f}, mean {f['use'][foot].mean():.2f}"); print('    ',collections.Counter(r.why[(r.fell>=0)&sh].tolist()).most_common(4)); return c,r
if __name__=='__main__':
    for m in ('rc_old','rc','mega'): go('mass alone, '+m,game_city.city(m,streets=False),.1,300)
    go('all, touching',game_city.city('mega'),.1,300)
    for g in (1.0,2.5,3.5): go(f'all, tied to anything within {g} m',game_city.city('mega'),g,300)
