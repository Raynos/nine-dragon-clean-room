"""homes and shops by district: how many, their floor area, and how many are too low to live in (under 2.2 m clear). A box of several storeys is counted as storeys of 2.75 m"""
import json,sys,collections
P=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'pieces.json')); D=dict(hum='Hum Street',swi='Hum Street',fou='Foundry',hea='Foundry',las='Foundry',fos='Foundry',tem='Temple',cou='Temple',kit='Kitchen Line',lin='Kitchen Line',red='Red Door',ter='Red Door',blo='Red Door',nex='Red Door',spa='Sparrow Town',spr='Sparrow Town',cof='Coffin Row',hut='plank homes',slo='plank homes',lid='Lid, Black Streets',bla='Lid, Black Streets'); T=collections.defaultdict(lambda:[0,0,0.,0])
for q in P:
    if q['kind']!='shell' or q['g'][:2]!='d.' or 'box' not in q['id'].rsplit('.',1)[-1] and not any(w in q['id'].rsplit('.',1)[-1] for w in ('home','shop')): continue
    L,H,W=q['size']; n=max(1,int((H+.25)//2.75)); t=T[D.get(q['g'][2:5],'other')]; t[0]+=1; t[1]+=n; t[2]+=n*L*W; t[3]+=(H-.2<2.2)
for k,v in sorted(T.items()): print(f'{k:20s} rooms {v[0]:5d}  storeys {v[1]:5d}  floor area {v[2]:8.0f} m2  too low {v[3]:4d}')
print(f"{'all':20s} rooms {sum(v[0] for v in T.values()):5d}  storeys {sum(v[1] for v in T.values()):5d}  floor area {sum(v[2] for v in T.values()):8.0f} m2  too low {sum(v[3] for v in T.values()):4d}")
