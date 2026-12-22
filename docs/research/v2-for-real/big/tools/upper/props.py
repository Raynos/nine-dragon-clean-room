"""Does every prop touch what it is supposed to hold, and what it stands on? For all owners' parts, by the drawing alone.
  props.py BUILD ['u.*']      BUILD holds pieces.json and ground.py of the same draft. Says 0 and 0, or names them and ends with 1
A prop is a slanted bar with two ends (ends3). Two mistakes: it names a piece that no part of it comes near, or one of its ends hangs in the air"""
import sys,json,math,collections
import numpy as np
KINDS=('raker',); NEAR=.35
def bar(a,b,h,w):
    """a slanted bar as a row of short boxes along it"""
    n=max(1,round(math.dist(a,b)/1.)); d=[abs(b[i]-a[i])/n for i in range(3)]
    return [([a[j]+(b[j]-a[j])*(i+.5)/n for j in range(3)],[(math.hypot(d[0],d[2])+min(h,w))/2,(d[1]+h)/2,w/2],math.atan2(-(b[2]-a[2]),b[0]-a[0])) for i in range(n)]
def box(q):
    """a piece as boxes: middle, half size, angle"""
    if q.get('ends3'): return bar(*q['ends3'],max(q['size'][1:]),max(q['size'][1:]))
    if q.get('seg'): return bar(*q['seg'])                   # a length of the great arch's rib
    if q.get('ends'):                                        # a masonry arch, from springing to springing
        (ax,az),(bx,bz)=q['ends']; A=[(ax+(bx-ax)*t,q['ay']+q['rise']*4*t*(1-t),az+(bz-az)*t) for t in np.linspace(0,1,17)]; return [x for a,b in zip(A,A[1:]) for x in bar(a,b,2.3,q['size'][2])]+[(q['c'],[v/2 for v in q['size']],math.radians(q['yaw']))]*(q['kind']!='arch')
    return [(q['c'],[v/2 for v in q['size']],math.radians(q['yaw']))]
def off(p,bs):
    """how far point p lies outside the nearest of these boxes"""
    best=9e9
    for c,h,a in bs:
        dx,dz=p[0]-c[0],p[2]-c[2]; e=(abs(dx*math.cos(a)-dz*math.sin(a))-h[0],abs(p[1]-c[1])-h[1],abs(dx*math.sin(a)+dz*math.cos(a))-h[2]); best=min(best,math.sqrt(sum(max(0.,v)**2 for v in e)))
    return best
def check(P,ground,pre='u.'):
    I={q['id']:q for q in P}; C=np.array([q['c'] for q in P],float); R=np.array([math.hypot(*q['size']) if not q.get('ends3') else math.dist(*q['ends3'])+1. for q in P])/2+1.; n=0; far=[]; air=[]
    for q in P:
        if q['kind'] not in KINDS or not q.get('ends3') or not q['id'].startswith(pre): continue
        n+=1; a,b=(np.array(e,float) for e in q['ends3']); L=float(np.linalg.norm(b-a)); r=max(q['size'][1:])/2+NEAR; S=[a+(b-a)*t for t in np.linspace(0,1,max(2,int(L/.5)+1))]
        for i in dict.fromkeys([*(q.get('on') or ()),*(q.get('pin') or ()),*(q.get('fix') or ()),*(q.get('lean') or ())]):
            if i not in I: (i=='rock' or i.startswith('bolt') or i.endswith('*') or far.append((q['id'],i,None))); continue
            d=min(off(p,box(I[i])) for p in S)
            if d>r: far.append((q['id'],i,round(d,1)))
        for w,e in (('foot',a if a[1]<b[1] else b),('head',b if a[1]<b[1] else a)):
            near=np.flatnonzero(((C-e)**2).sum(1)<(R+r)**2)
            if float(ground(e[0],e[2]))>e[1]-r or any(P[j] is not q and off(e,box(P[j]))<=r for j in near): continue
            air.append((q['id'],w,[round(float(v),1) for v in e]))
    return n,far,air
if __name__=='__main__':
    D=sys.argv[1]; pre=(sys.argv[2:]+[''])[0].rstrip('*'); sys.path.insert(0,D); from ground import ground
    n,far,air=check(json.load(open(D+'/pieces.json')),ground,pre); g=lambda L:dict(collections.Counter('.'.join(t[0].split('.')[:2]) for t in L).most_common(12))
    print(n,'props | name a piece they do not touch:',len(far),g(far),'| an end in the air:',len(air),g(air)); [print('   FAR ',*t) for t in far[:40]]; [print('   AIR ',*t) for t in air[:40]]; sys.exit(bool(far or air))
