"""Two hand sums for what no tester looks at.   python hand.py CITY.json [LIGHT.json]      (CITY is the file that togame.py writes; LIGHT gets the list of light pieces)
1. THE SHARED ROCK. Every structure is tested on rock of its own. Here the weight of each piece, with its crowd, goes down its list of supports in equal shares until it reaches rock. All that arrives in one 10 m cube of rock is added up, whoever it comes
   from, and divided by the 100 m2 under it. Rock may carry 5,000 kPa (the tester's own figure). No wind, and doorways count as solid, so weights are a little high.
2. LIFT. Wind pulls a flat light roof up with 1.5 times its pressure (1.2 for a closed house). What weighs less than that needs bolts, and is listed. Being cast to something or pinned counts as a tie, and is said."""
import collections, json, math, os, re, sys
C=json.load(open(sys.argv[1])); P=C['pieces']; ID={q['id']:q for q in P}; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); import core
Q=lambda y:3.7*(min(500,max(2.5,y))/500)**.16      # kPa, the same as city/wind.py: y is 0 at the bottom of the city
def rho(q): m=q.get('mat','rc'); T=core.SHELL if q['kind']=='shell' else core.MAT; return q.get('weight') or T.get(m,core.MAT['rc'])['rho']
W={}
for q in P: l,h,w=q['size']; W[q['id']]=l*h*w*rho(q)+(l*w*q.get('live',core.KIND[q['kind']]['live']) if q['kind'] in core.KIND else 0)
total=sum(W.values()); up=collections.Counter(o for q in P for o in q['on'] if o in ID); load=dict(W); todo=[i for i in ID if not up[i]]; left=dict(up); rock=collections.defaultdict(float); seen=0
while todo:
    i=todo.pop(); seen+=1; on=ID[i]['on']; s=load[i]/len(on)
    for o in on:
        if o in ID:
            load[o]+=s; left[o]-=1
            if not left[o]: todo.append(o)
        else: rock[i]+=s
print(f'{len(P)} pieces weigh {total/1e6:.2f} million kN with their crowds; {sum(rock.values())/1e6:.2f} arrive at rock; pieces that hold each other up in a ring, not followed: {len(P)-seen}')
par={i:i for i in ID}
def root(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
for q in P:
    for o in q['on']:
        if o in ID: par[root(q['id'])]=root(o)
cell=collections.defaultdict(list)
for i,v in rock.items():
    q=ID[i]; x,y,z=q['c']; l,h,w=q['size']; a=math.radians(q['yaw']); nu,nv=max(1,round(l/2)),max(1,round(w/2)); g=collections.Counter()      # spread over the whole foot
    for m in range(nu):
        for n in range(nv): u,s=(m+.5)/nu*l-l/2,(n+.5)/nv*w-w/2; g[int((x+u*math.cos(a)+s*math.sin(a))//10),int((y-h/2)//10),int((z-u*math.sin(a)+s*math.cos(a))//10)]+=v/nu/nv
    for k,s in g.items(): cell[k].append((s,i))
r=sorted(((sum(v for v,_ in l)/100,k,l) for k,l in cell.items()),reverse=True); two=[t for t in r if len({root(i) for _,i in t[2]})>1]
print(f'{len(r)} cubes of rock carry something, {len(two)} of them carry more than one structure. Over 5,000 kPa: {sum(t[0]>5000 for t in r)}, of these shared {sum(t[0]>5000 for t in two)}; over 2,500: {sum(t[0]>2500 for t in r)}, shared {sum(t[0]>2500 for t in two)}')
print('the hardest pressed that carry more than one structure:')
for p,k,l in two[:12]: g=collections.Counter(); [g.update({ID[i]['g']:v}) for v,i in l]; print(f"   {p:6.0f} kPa at {tuple(int(a*10+5-(250 if n==1 else 0)) for n,a in enumerate(k))}:",', '.join(f'{a} {v/100:.0f}' for a,v in g.most_common(4)))

def tallest():
    """wind on the ten tallest: push = 1.3 q on the outline, overturning about the foot, and the pressure it adds at the edge of a solid foot: 6 M / (b d2). A foot that is a ring or a row of legs has less to stand on, so its real area and its real lever are used: M y / I over the feet"""
    G=collections.defaultdict(list); [G[root(q['id'])].append(q) for q in P]; T=[]
    for r,l in G.items():
        y1=max(q['c'][1]+q['size'][1]/2 for q in l); f=[q for q in l if q['id'] in rock]
        if not f: continue
        y0=min(q['c'][1]-q['size'][1]/2 for q in f); T.append((y1-y0,y0,y1,l,f))
    print('\nWIND ON THE TALLEST (hand sum: the whole outline as one wall, nothing sheltered, all of it taken by the feet, none by the cliff it is nailed to):')
    for h,y0,y1,l,f in sorted(T,key=lambda t:-t[0])[:10]:
        A=sum(q['size'][0]*q['size'][2] for q in f); W_=sum(rock[q['id']] for q in f); o=[]
        for ax in (0,2):
            M=F_=0.
            for k in range(int(h/5)+1):
                y=y0+k*5; s=[(q['c'][2-ax]-e,q['c'][2-ax]+e) for q in l if q['c'][1]-q['size'][1]/2<y+5 and q['c'][1]+q['size'][1]/2>y for e in [(q['size'][0]*abs(math.sin(math.radians(q['yaw'])) if ax==0 else math.cos(math.radians(q['yaw'])))+q['size'][2]*abs(math.cos(math.radians(q['yaw'])) if ax==0 else math.sin(math.radians(q['yaw']))))/2]]
                w=0.; e_=-1e9
                for a,b in sorted(s): w+=max(0,b-max(a,e_)); e_=max(e_,b)
                p=1.3*Q(y+2.5)*w*5; F_+=p; M+=p*(y+2.5-y0)
            m=sum(q['c'][ax]*q['size'][0]*q['size'][2] for q in f)/A; I=sum(q['size'][0]*q['size'][2]*((q['c'][ax]-m)**2+min(q['size'][0],q['size'][2])**2/12) for q in f); far=max(abs(q['c'][ax]-m) for q in f)+min(min(q['size'][0],q['size'][2]) for q in f)/2; o.append((M*far/I,F_,M))
        p=max(o); g=collections.Counter(q['g'].split('.')[0] if q['g'][:2] not in('u.','d.') else '.'.join(q['g'].split('.')[:2]) for q in l); print(f"   {' '.join(a for a,_ in g.most_common(2)):28.28s} {h:4.0f} m high from {y0-250:5.0f}: weight {W_/A:5.0f} kPa on {A:6.0f} m2 of feet, wind {p[1]/1000:5.0f} MN adds {p[0]:6.0f} kPa on the far side: {W_/A+p[0]:6.0f} of 5000"+('  LIFTS on the near side' if p[0]>W_/A else ''))
tallest()
light=[]
for q in P:
    l,h,w=q['size']
    if up[q['id']] or q['kind'] not in('slab','shell','bridge','foundation') or q['shape'] not in('box','homes') or 'rock' in q['on'] and q['kind']=='foundation': continue
    pull=Q(q['c'][1]+h/2)*(1.2 if q['kind']=='shell' else 1.5); own=rho(q)*h
    if own<pull: g=ID[q['on'][0]]['g'] if q['on'][0] in ID else None; light.append((pull-own,q,own,pull,'anchor' if 'rock' in q['on'] and q.get('peg') else 'cast to what is under it' if g==q['g'] else 'pinned' if any(t[1] in('fixed','pin','anchor') for t in q.get('ties',())) else 'ONLY LIES THERE'))
NEED=[dict(id=t[1]['id'],own=t[1]['own'],at=t[1]['c'],mat=t[1].get('mat'),weighs=round(t[2],2),pull=round(t[3],2),kn=round(t[0]*t[1]['size'][0]*t[1]['size'][2]),how=t[4]) for t in light]
if len(sys.argv)>2:
    with open(sys.argv[2],'w') as f: json.dump(NEED,f)
g=collections.defaultdict(list); [g[re.sub(r'\d+','N',t[1]['id']),t[4]].append(t) for t in light]
print(f'\nLIFT: {len(light)} pieces with nothing on them weigh less than the wind pulls:',dict(collections.Counter(t[4] for t in light)))
for (k,how),l in sorted(g.items(),key=lambda t:(t[0][1]!='ONLY LIES THERE',-len(t[1]))): t=max(l,key=lambda t:t[0]); print(f"   {how:26s} {len(l):4d} like {t[1]['id']} ({t[1]['mat'] if 'mat' in t[1] else '?'}): weighs {t[2]:.1f} kPa, pull {t[3]:.1f}, so bolts for {t[0]*t[1]['size'][0]*t[1]['size'][2]:.0f} kN")
