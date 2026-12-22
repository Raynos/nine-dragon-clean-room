"""homes by district, counted from the drawn pieces: homes.py [pieces.json]. A free-standing house with up to two floors is one home; in bigger buildings one home for every 45 m2 of floor, walls and stairs included. Streets, shops, halls and offices are not homes"""
import json,sys,collections
P=json.load(open(sys.argv[1] if len(sys.argv)>1 else 't/dev/pieces.json'))
D=(('Hanging Village',('u.v',),1),('Cliff homes',('u.cl',),1),('Seven doors',('u.seven',),1),('Goodnight Bridge',('u.bridge',),.6),('Gold Street',('u.gold','u.shop'),.6),('Four Towers and gaps',('u.rich','u.gap'),.8),('Kite Roofs',('u.kite','u.tall','u.kr'),.7),('Upper walls, west',('u.W',),.8),('Upper walls, east',('u.E',),.8),('Last Stair',('u.laststair',),.6),('White Wards',('u.white',),1),('Cloud Gardens, villas',('u.villa',),0),('New Tower, homes half',('u.new',),.5),('Moving streets',('u.mover',),.7),('The Carp',('u.carpden',),1))
n=collections.OrderedDict((d[0],[0,0.,0.]) for d in D); rest=collections.Counter()
for q in P:
    if q.get('own')!='upper' or q['kind']!='shell' or q['id'].rsplit('.',1)[-1] in('shops','pier','under'): continue
    for name,pre,share in D:
        if any(q['id'].startswith(p) for p in pre) and not (name=='Hanging Village' and not q['id'][3:4].isdigit()):
            fl=max(1,round(q['size'][1]/2.95)); A=q['size'][0]*q['size'][2]*fl; h=1 if not share or fl<=2 and q['size'][0]*q['size'][2]<90 else A*share/45; n[name][0]+=1; n[name][1]+=h; n[name][2]+=A; break
    else: rest[q['id'].split('.')[1].rstrip('0123456789')]+=1
print('| District | houses drawn | homes |')
for k,(a,h,A) in n.items(): print(f'| {k:22s} | {a:5d} | {h:6.0f} |')
print('together',round(sum(v[1] for v in n.values()))); print('not counted',dict(rest))
