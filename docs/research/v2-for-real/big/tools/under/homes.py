"""homes and shops below -12 m, by district: homes.py [pieces.json]. Counted as the upper city does (upper/homes.py), so that the halves compare: a box or a free-standing house of up to two floors is one home; in anything bigger one home for every 45 m2 of floor, walls and stairs included. Shops are not homes. Too low = under 2.2 m clear"""
import json,sys,collections
P=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'pieces.json')); D=dict(hum='Hum Street',swi='Hum Street',fou='Foundry',hea='Foundry',las='Foundry',fos='Foundry',tem='Temple',cou='Temple',kit='Kitchen Line',lin='Kitchen Line',red='Red Door',ter='Red Door',blo='Red Door',nex='Red Door',spa='Sparrow Town',spr='Sparrow Town',pen='Sparrow Town',cof='Coffin Row',hut='Plank homes, gaps',slo='Plank homes, gaps',lid='Lid',riv='Riverside',kiu='Riverside',bak='Back quarter, south edge',yar='Freight yard'); T=collections.defaultdict(lambda:[0,0.,0.,0]); S=collections.defaultdict(float); rest=collections.Counter(); UP=collections.Counter(); RM=('homes','hut','out','side','st_roofhouse'); TOW=dict(lantern='The Well (tower rings)',gauge='Tower rings, Gauge',well='Tower rings, Well tower',drum='Tower rings, Drum',rise='Wall stairs')
for q in P:
    if q['kind']!='shell': continue
    if q['c'][1]-q['size'][1]/2>-12:                                                                                    # what the skeleton itself holds above, so that both halves can be told in full
        if q['id'].split('.')[0].split(' ')[0] in TOW and q['id'].rsplit('.',1)[-1].rstrip('0123456789') in RM: UP[TOW[q['id'].split('.')[0]]]+=q['size'][0]*q['size'][2]*max(1,round(q['size'][1]/2.95))/45
        continue
    i=q['id'].split('.'); last=i[-1]; L,H,W=q['size']; A=L*W
    name='Terraces' if i[1][:4] in ('tere','terw') else D.get(i[1][:3]) if i[0]=='d' else TOW[i[0]] if i[0] in TOW and last.rstrip('0123456789') in RM else None
    if name is None: rest['.'.join(i[:2]).rstrip('0123456789')]+=1; continue
    H=min(H,-12-(q['c'][1]-H/2)) if i[0]=='d' and i[1][:4]=='line' else H; n=max(1,round(H/2.95))
    if last.startswith('shop'): S[name]+=n*A; continue
    t=T[name]; t[0]+=1; t[1]+=1 if 'box' in last or n<=2 and A<90 else n*A/45; t[2]+=n*A; t[3]+=H-.2<2.2
b=[q for q in P if q['id'].startswith('d.block.') and '.floor' in q['id']]; T['Red Door'][1]+=sum(q['size'][0]*q['size'][2] for q in b if int(q['id'].split('.')[2])>1)/45      # the Red Door block is drawn wall by wall: its floors from the third up are homes
print(f"{'':24s} pieces   homes   floor m2  too low  shops m2")
for k in sorted(set(T)|set(S)): v=T[k]; print(f'{k:24s} {v[0]:6d} {v[1]:7.0f} {v[2]:10.0f} {v[3]:8d} {S[k]:9.0f}')
print(f"{'together':24s} {sum(v[0] for v in T.values()):6d} {sum(v[1] for v in T.values()):7.0f} {sum(v[2] for v in T.values()):10.0f} {sum(v[3] for v in T.values()):8d} {sum(S.values()):9.0f}"); print('the same towers and stairs above -12 m:',{k:round(v) for k,v in UP.items()},'together',round(sum(UP.values()))); print('not counted',dict(rest))
