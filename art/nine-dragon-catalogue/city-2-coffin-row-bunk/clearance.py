"""Isolated decoded models only. Triangle contact check ignores coplanar triangles."""
import json
import numpy as np
d=json.load(open('native.json'))
v=json.load(open('trial.json'))['result']
def tris(p, off=(0,0,0)):
    v=np.array([v['position'] for v in p['vertices']])+np.array(off)
    return v[np.array(p['index']).reshape(-1,3)]
bed=tris(d['bed-home-b'][1])
near=tris(d['bed-curtain-half'][1],(0,.81,1.08))
trial=tris(v,(0,.81,1.08))
def edges(v): return zip(v,np.vstack((v[1:],v[:1])))
def intersects(s,e,f):
    eps=1e-9
    a,b,c=f; q=e-s; u=b-a; w=c-a; h=np.cross(q,w); m=u@h
    if abs(m)<eps:return False
    inv=1/m;k=s-a;v=k@h*inv
    if not -eps<=v<=1+eps:return False
    p=np.cross(k,u);bary=q@p*inv;t=w@p*inv
    return -eps<=bary and v+bary<=1+eps and -eps<=t<=1+eps
def hits(c,bed):
    # Always count distinct bunk triangles, not topology-dependent pair count.
    m=bed.min(axis=1);M=bed.max(axis=1)
    out=set()
    for f in c:
        for j in np.flatnonzero(((m<=f.max(axis=0))&(M>=f.min(axis=0))).all(axis=1)):
            r=bed[j]
            if any(intersects(a,b,r) for a,b in edges(f)) or any(intersects(a,b,f) for a,b in edges(r)):out.add(int(j))
    return out
a,b=hits(near,bed),hits(trial,bed)
bed_new=tris(json.load(open('threshold.json')))
touched=hits(trial,bed_new)
# The stock touches both original triangles of its sill; keep that region separate.
sill_old=a&{70,71}
sill_new={j for j in touched if j>=342}
assert not sill_new or sill_old
mapped={j if j<70 else j+2 for j in touched if j<342}
assert not (mapped-a)

summary={'stockBunkTrianglesHit':sorted(a),'trialBunkTrianglesHit':sorted(b),'newBunkTrianglesHit':sorted(mapped-a),'pairedTrialUnchangedBunkTrianglesHit':sorted(mapped),'centerlineRightEdgeX':float(trial[16:,:,0].max()),'originalSillFacesHit':len(sill_old),'recutSillFacesHit':len(sill_new),'method':'isolated shell triangle segment crossing; coplanar excluded; no avatar or gameplay'}
print(summary)
assert not b-a
open('clearance.json','w').write(json.dumps(summary,indent=2)+'\n')
