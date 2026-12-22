"""is there really rock where the tester is told there is? For every block of rock the test bridge makes, the share of its top two metres that lies under the ground of the model: rockcheck.py [groups]"""
import sys,json,math,collections; import teststand as T, numpy as np
from kit import ground
tot=collections.Counter(); bad=collections.defaultdict(list)
fams=sys.argv[1:] or [l.strip().split('|')[1] for l in open('groups.txt') if l.strip()]
seen=set()
for names in fams:
    sel=[json.loads(json.dumps(q)) for q in T.pick(names)]; d,_=T.export(sel,names)
    for p in d['pieces']:
        if p['kind']!='ground' or p['id'] in seen or 'mid' not in p: continue
        seen.add(p['id']); x,y,z=p['mid']; a=math.radians(p.get('yaw',0)); L,H,D=p['size']; top=y+H/2; fam=p['id'].split(':')[0].split('.')[0]; n=k=0
        for u in np.linspace(-.45,.45,5):
            for w in np.linspace(-.45,.45,5):
                gx=x+math.cos(a)*u*L+math.sin(a)*w*D; gz=z-math.sin(a)*u*L+math.cos(a)*w*D; n+=1; k+=ground(gx,gz)>=min(top,y)-.6 if fam=='peg' else ground(gx,gz)>=top-1.
        tot[fam]+=1
        if k/n<.5: bad[fam].append((round(k/n,2),p['id'],[round(v,1) for v in (x,top,z)],round(ground(x,z),1)))
for f in tot: print(f,'blocks of rock',tot[f],'mostly air',len(bad[f])); [print('    ',b) for b in sorted(bad[f],key=lambda b:b[3]-b[2][1])[:int(__import__('os').environ.get('N','12'))]]
