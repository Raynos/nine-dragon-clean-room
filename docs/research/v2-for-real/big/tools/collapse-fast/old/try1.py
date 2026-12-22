import time, numpy as np, core
from core import City, Run
G={'id':'rock','kind':'ground','foot':[0,-10,0],'size':[200,10,200]}
def go(name,ps,**k):
    d={'name':name,'base':-10,'pieces':[dict(G)]+ps}
    c=City(d,log=print); r=Run(c,log=print,**k).go(); s=r.summary(); print(name,'| fell',s['fell'],'of',s['of'],'rounds',s['rounds'],'hardest %.2f'%s['hardest'],'cracked',s['cracked']); 
    rep=[q for q in r.report() if q['kind']!='ground']
    for q in rep[:6]: print('    ',q)
    return r
go('tower 12x60x12',[{'id':'t','kind':'shell','foot':[0,0,0],'size':[12,60,12]}])
go('tower 9x110x9',[{'id':'t','kind':'shell','foot':[0,0,0],'size':[9,110,9]}])
go('floating',[{'id':'t','kind':'shell','foot':[0,20,0],'size':[12,12,12]}])
cols=[{'id':f'c{x}{z}','kind':'column','foot':[x,0,z],'size':[.6,6,.6]} for x in(-6,0,6) for z in(-6,0,6)]
go('deck 9 cols',cols+[{'id':'d','kind':'slab','foot':[0,6,0],'size':[13,.35,13]}])
go('bridge',[{'id':'p1','kind':'wall','foot':[-15,0,0],'size':[1,8,4]},{'id':'p2','kind':'wall','foot':[15,0,0],'size':[1,8,4]},{'id':'b','kind':'bridge','from':[-15.5,9.5,0],'to':[15.5,9.5,0],'size':[4,1.5]}])
