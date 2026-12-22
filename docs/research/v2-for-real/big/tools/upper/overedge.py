"""Feet that stand half over an edge.   overedge.py [pieces.json] [own|all] | overedge.py try
A piece that says it stands on rock must have rock under all of it, not only under its middle. 9 x 9 points over its plan, corners included: is the ground there at least as high as its underside, less SAG?
Four lists. OVER: the middle of the foot, or more than a third of it, is in the air. PART: a corner is in the air. BOLTED: the same, but bolts to the rock are drawn (cliff= or bolts), so it is a bracket and the tester and a sum by hand must judge it. SHARED: it names other supports beside the rock.
It says nothing about strength. A street slab that sticks out a little may be meant so. Ground is the exact hill (height), not the 2 m grid. Reads only."""
import collections, json, math, sys
import numpy as np
from ground import height
SAG=.6; N=9; U,V=np.meshgrid(np.linspace(-.98,.98,N),np.linspace(-.98,.98,N)); U,V=U.ravel(),V.ravel()
def air(q,h=None):
    """share of the plan with no rock under it, how far down the rock is at the worst point, corners in the air, middle in the air"""
    L,H,D=q['size']; x,y,z=q['c']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); u,v=U*L/2,V*D/2; g=(h or (lambda X,Z:height(X,Z)[0]))(x+u*c+v*s,z-u*s+v*c); d=(y-H/2)-np.asarray(g); m=d>SAG
    k=[0,N-1,N*(N-1),N*N-1]; return float(m.mean()),float(d.max()),int(m[k].sum()),bool(m[N*N//2])
def look(P,h=None):
    out=collections.defaultdict(list)
    for q in P:
        if 'rock' not in (q.get('on') or ()) or q['kind']=='ground' or q.get('ends3') or q.get('ends'): continue
        s,d,k,mid=air(q,h)
        if not s: continue
        out['BOLTED' if q.get('cliff') or q.get('bolts') else 'SHARED' if len(q['on'])>1 else 'OVER' if mid or s>1/3 else 'PART'].append((q['id'],round(s*100),round(d,1),k,[round(t,1) for t in q['c']],[round(t,1) for t in q['size']]))
    return out
def trial():
    edge=lambda X,Z:np.where(np.asarray(X)<0,100.,40.); mk=lambda i,x,**k:dict(dict(id=i,kind='foundation',on=['rock'],c=(x,100.,0.),size=(8.,2.,8.),yaw=30.),**k)      # a cliff 60 m high at x=0
    o=look([mk('whole',-9.),mk('corner',-4.5),mk('half',1.),mk('bracket',1.,cliff=('W',1.)),mk('two',1.,on=['rock','a']),mk('not on rock',1.,on=['a'])],edge); got={k:[t[0] for t in v] for k,v in o.items()}; want=dict(PART=['corner'],OVER=['half'],BOLTED=['bracket'],SHARED=['two']); print('try:','right' if got==want else 'WRONG',got); sys.exit(got!=want)
if __name__=='__main__':
    if sys.argv[1:]==['try']: trial()
    P=json.load(open(next((a for a in sys.argv[1:] if a.endswith('.json')),'t/dev/pieces.json'))); o=look(P if 'all' in sys.argv else [q for q in P if q.get('own')=='upper']); fam=lambda i:'.'.join(''.join(c for c in p if not c.isdigit()) for p in i.split('.'))
    for k in ('OVER','PART','SHARED','BOLTED'):
        l=sorted(o[k],key=lambda t:-t[1]); print(f'{k}: {len(l)}',dict(collections.Counter(fam(t[0]) for t in l).most_common(14)))
        for t in l[:40 if k=='OVER' else 12]: print(f'   {t[0]:32s} {t[1]:3d}% in the air, rock up to {t[2]} m lower, {t[3]} corners, at {t[4]} size {t[5]}')
