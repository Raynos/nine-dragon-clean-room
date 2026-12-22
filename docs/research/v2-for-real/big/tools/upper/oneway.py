"""buildings whose walls run one way only: oneway.py [pieces.json] [least share, .15]. Per building the plan area of walls each way, on its weakest storey; heavy columns of 2 m and more count both ways"""
import json,math,sys,collections
P=json.load(open(sys.argv[1] if len(sys.argv)>1 else 't/dev/pieces.json')); lim=float(sys.argv[2]) if len(sys.argv)>2 else .15
G=collections.defaultdict(list)
for q in P:
    if q.get('own')=='upper' and q['kind'] in ('wall','column','retaining','shell'): G['.'.join(q['id'].split('.')[:2])].append(q)
out=[]
for g,L in G.items():
    W=[q for q in L if q['kind'] in ('wall','retaining') and max(q['size'][0],q['size'][2])>1.5*min(q['size'][0],q['size'][2])]
    if len(W)<3: continue
    lo=min(q['c'][1]-q['size'][1]/2 for q in W); hi=max(q['c'][1]+q['size'][1]/2 for q in W)
    if hi-lo<8: continue
    ang=lambda q:math.radians(q['yaw']+(90 if q['size'][2]>q['size'][0] else 0)); big=max(W,key=lambda q:q['size'][0]*q['size'][2]); a0=ang(big); worst=None; y=lo+1.5
    while y<hi:
        s=[0.,0.]
        for q in L:
            if abs(q['c'][1]-y)>q['size'][1]/2: continue
            A=q['size'][0]*q['size'][2]
            if q['kind']=='column': s[0]+=A*.5*(min(q['size'][0],q['size'][2])>=2); s[1]+=A*.5*(min(q['size'][0],q['size'][2])>=2); continue
            if q['kind']=='shell': continue
            t=ang(q)-a0; s[0]+=A*math.cos(t)**2; s[1]+=A*math.sin(t)**2
        if max(s)>0:
            r=min(s)/max(s)
            if worst is None or r<worst[0]: worst=(r,y,s)
        y+=3.
    out.append((worst[0],g,len(W),hi-lo,worst[1],worst[2]))
bad=[o for o in sorted(out) if o[0]<lim]; print(len(out),'buildings with walls,',len(bad),'nearly without walls the other way')
for r,g,n,h,y,s in bad: print(f'{r:.2f} {g:22s} walls {n:3d} high {h:4.0f} m, at +{y:.0f}: {s[0]:.1f} and {s[1]:.1f} m2')
