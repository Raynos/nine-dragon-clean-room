"""the bolts, by hand:  boltsum.py pieces.json     (upper_k.py asks count() how many to draw)
Every piece of mine that is bolted to the cliff, worked out on its own with no help from the tester. Loads times 1.4, wind 1.5 kPa of suck times 1.5.
One bolt is a 30 mm bar (707 mm2) of ordinary 500 MPa steel, 1.5 m deep in sound rock. Pull 150 kN: 212 MPa in the bar and 1.1 MPa of grip on it. Across 120 kN: the concrete round the bar sets that, C40 in every pad (in C30 it is 100); the steel itself takes 170. Both at once: (pull/150)^2 + (across/120)^2 at most 0.85.
A house: its slanting legs carry it about the rock's face, up to all of its weight. A leg pushes its pad down the face and into it, so the pad's bolts work across; the same push pulls the floor away from the hill, so the back ledge's bolts pull, with the wind, and carry the rest of the weight across.
The rock itself: a row of n bolts, s apart, pulls on (7.1 + 3 (n-1) s) m2 of it, 35 kPa at the most. Over that the bars there are 3 m long.
A landing or plank: it sits 1.5 m deep in the rock and wants to tip out over the edge. Bolts at its back end hold it down, 1 m behind the edge"""
import math,collections,re,sys,json
PULL,ACROSS,MOST=150.,120.,.85
RHO=dict(shell=4.,slab=25.,foundation=25.,wall=25.,flight=6.,raker=10.,beam=25.,column=25.,truss=3.)
def weight(q): L,H,D=q['size']; return L*H*D*(q.get('rho') or (10. if q.get('strong')=='steel' and q['kind'] not in ('shell','flight') else RHO.get(q['kind'],25.)))-q.get('cable',0.)      # without what the cables press down, which stands in 'rho' for the tester only. A steel leg or beam is a hollow section: 10 kN for each m3 of its outline, as in the collapse tester
def need(pull,across,n=2):
    full=lambda n:(pull/n/PULL)**2+(across/n/ACROSS)**2
    while full(n)>MOST: n+=1
    return n,round(full(n),2)
def count(P):
    """{id: (bolts, pull kN, across kN, how full, kind of sum)}"""
    I={q['id']:q for q in P}; up=collections.defaultdict(list); out={}
    for q in P:
        for o in q['on']:
            if o!='rock' and o in I: up[o].append(q)
    def carried(q,seen):
        w=weight(q)
        for u in up[q['id']]:
            if u['id'] not in seen and u.get('own')=='upper': seen.add(u['id']); w+=carried(u,seen)/max(1,len([o for o in u['on'] if o in I]))
        return w
    for q in P:
        if not q.get('bolts') or q.get('own')!='upper': continue
        i=q['id']; head,_,last=i.rpartition('.'); fl=I.get(head+'.floor') if last=='cut' or last.startswith('pad') else None
        if last=='floor' and head+'.cut' in I: continue      # its cut holds it, summed there
        if fl is not None:
            legs=[p for p in P_of(I,head) if '.prop' in p['id']]; W=1.4*(weight(fl)+carried(fl,{fl['id']})-weight(fl)); a=math.radians(fl['yaw']); s=(math.sin(a),math.cos(a)); b=I[head+'.cut']['bolts'][0]; face=lambda x,z:-((x-b[0][0])*s[0]+(z-b[0][2])*s[1])-b[1][2]/2      # how far in front of the rock
            hd=[(max(p['ends3'],key=lambda e:e[1]),min(p['ends3'],key=lambda e:e[1])) for p in legs]; reach=max([.5]+[face(h[0],h[2]) for h,_ in hd]); e=max(.2,face(*[(fl['c'][k]) for k in (0,2)])); R=min(1.,e/reach)*W; k=max([.0]+[math.hypot(h[0]-f[0],h[2]-f[2])/max(.3,h[1]-f[1]) for h,f in hd]); front=fl['size'][0]*sum(p['size'][1] for p in P_of(I,head) if p['kind']=='shell')
            if last=='cut': pull,across=R*k+front*1.5*1.5,W-R if legs else W
            else: pull,across=0.,R/max(1,len(legs))*1.3
            out[i]=(*need(pull,across),round(pull),round(across),'house')
        else:
            if q['kind']=='wall': pull=2.25*q['size'][0]*q['size'][1]; out[i]=(*need(pull,0),round(pull),0,'wall, stands in its own notch'); continue
            L,H,D=q['size']; W=1.4*(carried(q,{i})+L*D*5.); g=1.5; over=max(.1,max(D,0)-g); pull=W*over/2/1.
            out[i]=(*need(pull,W,3 if re.match(r'u\.cl[WE]',i) else 2),round(pull),round(W),'plate')
    return out
_fam={}
def P_of(I,head):
    if _fam.get('of')!=id(I):
        _fam.clear(); _fam['of']=id(I)
        for q in I.values(): _fam.setdefault(q['id'] if q['kind']=='shell' else q['id'].rpartition('.')[0],[]).append(q)
    return _fam.get(head,[])
def rock(q,v): L=max(q['size'][0],q['size'][2] if q['kind']=='wall' else 0); return v[2]/(7.1+3*max(0,v[0]-1)*L*.92/v[0])      # kPa on the rock behind a row of bolts
def length(q,v): return 3. if rock(q,v)>35 else 1.5      # metres of bar in the rock
if __name__=='__main__':
    P=json.load(open(sys.argv[1])); o=count(P); g=collections.defaultdict(list)
    for i,v in o.items(): g[re.sub(r'-?\d+','#',i)].append((v,i))
    print('| Kind | Pieces | Bolts each | Worst pull | Worst across | Fullest |\n|---|--:|--:|--:|--:|--:|')
    for k,v in sorted(g.items(),key=lambda t:-len(t[1])): print(f"| `{k[2:]}` | {len(v)} | {min(a[0] for a,_ in v)} to {max(a[0] for a,_ in v)} | {max(a[2] for a,_ in v)} | {max(a[3] for a,_ in v)} | {max(a[1] for a,_ in v):.0%} |")
    Q={q['id']:q for q in P}; long=[(round(rock(Q[i],v)),i) for i,v in o.items() if rock(Q[i],v)>35]; print('3 m bars, for the rock would tear at 1.5 m:',len(long),collections.Counter(re.sub(r'-?\d+','#',i) for _,i in long).most_common(9),sorted(long,reverse=True)[:3]); print('bolts in all',sum(v[0] for v in o.values()),'| pieces',len(o),'| most:',sorted(((v[0],i) for i,v in o.items()),reverse=True)[:6])
    # the cables across the valley hang on one engine only, number 4 (upper_e.py): its own, and a second one under it that carries open lift cars
    L_,sag=340.,(16.,13.); wire=.1; own=1.4*(wire*L_**2/8/sag[0]+2.*L_/4/sag[0]); cars=1.4*(wire*L_**2/8/sag[1]+15.*L_/4/sag[1]); print(f'cables, 340 m, a 50 mm rope of 10 kg a metre, x 1.4: {own:.0f} kN with a person on it, {cars:.0f} kN with a loaded car (15 kN) in the middle')
    # pads without bolts stand upright, sunk in the rock: how much is there sideways for each kN that presses down? A foot that only rests slides at 0.6
    I={q['id']:q for q in P}; up=collections.defaultdict(list); [up[o].append(q) for q in P for o in q['on'] if o in I]; g=collections.defaultdict(list)
    for q in P:
        if q.get('own')!='upper' or '.pad' not in q['id'] or q.get('bolts') or q.get('anchor'): continue
        g[q['id'].split('.pad')[0]].append(q)
    for h,pads in sorted(g.items()):
        pull,arm=(own+cars,(own*15.+cars*7.2)/(own+cars)) if h=='u.engine4' else (0.,0.)
        seen={q['id'] for q in pads}; st=list(pads); W=wind=0.
        while st:
            q=st.pop(); W+=weight(q)
            if q not in pads: wind+=1.5*1.5*max(q['size'][0],q['size'][2])*(q['size'][1] if not q.get('ends3') else q['size'][1])
            for u in up[q['id']]:
                if u['id'] not in seen and u.get('own')=='upper': seen.add(u['id']); st.append(u)
        lean=max([0.]+[(lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])/max(.1,abs(a[1]-b[1])))(*u['ends3']) for p in pads for u in up[p['id']] if u.get('ends3')]); xs=[p['c'][0] for p in pads]; zs=[p['c'][2] for p in pads]; base=min(math.dist((xs[0],zs[0]),(x,z)) for x,z in list(zip(xs,zs))[1:])
        if pads[0]['on']!=['rock']:                          # an engine on a roof: its feet stand on a raft of 220 t there, bolted through it
            up_=max(0.,((pull*arm+wind*15.)/base-W/2)/2); n,full=need(up_,(pull+wind)/4); print(f"{h}: on a raft on a roof. {W:.0f} kN dead weight, wind {wind:.0f}, cables {pull:.0f} kN: each foot is pulled up by {up_:.0f} kN and across by {(pull+wind)/4:.0f}: {n} bolts each, {full:.0%}"); continue
        print(f"{h}: {len(pads)} pads without bolts, press down {W:.0f} kN dead weight, wind {wind:.0f} kN, legs lean {lean:.2f}: pull of the cables {pull:.0f} kN: sideways {lean+(wind+pull)/W:.2f} of the weight{'  TOO MUCH' if lean+(wind+pull)/W>.45 else ''}")
