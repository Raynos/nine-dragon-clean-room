"""why does the arch fall? Changes are made to a copy of the exported data only"""
import sys, copy, json, os; sys.dont_write_bytecode=True
import teststand as T
if len(sys.argv)>1: sys.path.insert(0,sys.argv[1])
import core
print('tester', core.__file__)
from ground import ground
print('rock under post0: north', float(ground(-172.5,-68.6)), 'south', float(ground(-172.5,-53.4)))
d0,notes=T.export([copy.deepcopy(q) for q in T.pick('arch')],'arch')
for p in d0['pieces']:
    if 'rib' in p['id'] or 'post0' in p['id'] or 'foot' in p['id']: print({k:v for k,v in p.items() if k!='group'})
def go(tag,f=None):
    d=copy.deepcopy(d0); f and f(d); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); dn=sorted([q for q in rep if q['fell']>0],key=lambda q:(q['round'],-q['load']))
    hot=sorted([q for q in rep if q['load']>=60],key=lambda q:-q['load']); print(f"{tag:42s} fell {s['fell']}/{s['of']} rounds {s['rounds']} over60 {len(hot)}",[(q['round'],q['id'],round(q['load']),q['limit'],q['reason'][:40]) for q in dn[:3]],[(q['id'],round(q['load']),q['limit']) for q in hot[:4]])
def post(d):
    for p in d['pieces']:
        if p['id']=='arch.post0.1': top=p['mid'][1]+p['size'][1]/2; p['mid'][1]=(top-1)/2; p['size'][1]=top+1
    d['pieces'].append(dict(id='rockx',kind='ground',mat='rock',mid=[-172.5,(-1-262)/2,-53.4],size=[5,261,5],yaw=0))
def nowind(d): d['wind']=0.
go('as it is'); go('post on real ground',post); go('post on ground, no wind',lambda d:(post(d),nowind(d)))

P={p['id']:p for p in d0['pieces']}
for n in (3,4,5,11): p=P.get(f'arch.post{n}.1'); x=p['mid'][0]; t=(x+106)/200; print(n,'x',x,'foot at',round(p['mid'][1]-p['size'][1]/2,1),'rib there',round(-6+84*4*t*(1-t),1),'slope',round(84*4*(1-2*t)/200,2))
def symm(d):
    for p in d['pieces']:
        if 'rib' in p['id']: p['from'][0]=-94.; p['rise']=84.
def wide(d):
    for p in d['pieces']:
        if '.post' in p['id']: p['size'][0]*=1.6
go('ribs as they were, -94 to 94',symm); go('posts 1.6 times as wide',wide)
