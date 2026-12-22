"""How much of the city is tested as it is drawn?   python asdrawn.py [try]
The game takes the drawn pieces. A test of something else says nothing about them. So every drawn piece is compared with what the export makes of it: volume, place, kind, weight, material. It goes by the result, not by a list of known cases, so a new trick shows up by itself.
Each piece falls in the first of these that fits:
  not tested    the export leaves it out, or no run of its owner has it (untested.json)
  stand-in      another body is tested in its place, such as one box for a whole storey
  shape         its volume in the test is more than 15% off, or its middle more than 1 m: an opening left out, an arch made straight
  hollow box    a house is one box with the average strength of walls, floors and people together. The drawing has one box there too. Its walls, floors and shop fronts are in neither
  hand mark     bolted to the rock by a mark (anchor), with a sum by hand
  extra block   held by a block of concrete that is tested but not drawn (grout round a beam in the rock, the block behind a strut)
  weight        its weight per cubic metre was set by hand
  material      it looks like one material and is tested as another. A paved floor shows only its paving, so it is not judged
  as drawn      none of these
Then the question that counts: is the test on the SAFE SIDE of the drawing? A piece is "kinder" when the test makes it deeper, bigger in section or stronger than it is drawn, or lighter (then whatever carries it gets too little). Thinner is safe for the piece itself, not for what is under it: so a thin body needs the full weight.
More than 3% counts. For each such piece: what is off, and how many times.
Says nothing about whether anything stands. Writes asdrawn.json. "try" makes one piece of each sort, and each must land in its own class."""
import collections, contextlib, io, json, os, re, sys
TRY=sys.argv[1:]==['try']
from shapes import *
os.environ.setdefault('COLLAPSE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); os.chdir(A); sys.argv=['teststand.py']; import teststand as T, core
ORDER=['not tested','stand-in','shape','hollow box','hand mark','extra block','weight','material','as drawn']
LOOKS={0:{'rc','rc_old','stone','brick'},5:{'rc','rc_old','stone','rock'},3:{'steel'},9:{'steel'},22:{'steel'},11:{'timber'}}      # what each drawn surface can be. 1 (house front) and 2 (paving) hide what is under them
def solid(p):
    s=p['size']
    if 'mid' in p: return float(np.prod(s)),np.array(p['mid'],float)
    a,b=np.array(p['from'],float),np.array(p['to'],float); l=float(np.linalg.norm(b-a)); r=p.get('rise',0); m=(a+b)/2
    if r: l*=1+8/3*(r/l)**2; m=m+[0,r*2/3,0]
    elif abs(b[1]-a[1])<.7*l: m=m-[0,s[1]/2,0]
    return l*s[0]*s[1],m
def wedge(q):
    """a slice of a round tower is drawn as a box as long as its OUTER edge, so that no gap shows, and neighbours overlap in a wedge at every corner. Its true volume is that of the slice. Only for a piece that lies along the ring and is as long as one side of a ring with a whole number of sides"""
    from districts import TOWER
    t=re.match(r'gauge|lantern|well|drum|u\.new',q['id']); L,_,D0=q['size']
    if not t or q.get('ends3') or q.get('seg') or L<2 or D0<1: return 1.
    x,z=TOWER['drum' if t[0]=='u.new' else t[0]][:2]; dx,dz=q['c'][0]-x,q['c'][2]-z; m=math.hypot(dx,dz); a=math.radians(q['yaw'])
    if m<D0 or abs(dx*math.cos(a)-dz*math.sin(a))>.03*m: return 1.
    n=math.pi/math.atan(L/2/(m+D0/2)); return m/(m+D0/2) if abs(n-round(n))<.03*n and n>7 else 1.
def drawn(q):
    v,m=box_(q); return v*wedge(q),m
def box_(q):
    mid=middle(q)
    if mid or q.get('seg'):
        a,b=(np.array(e,float) for e in (mid or q['seg'][:2])); t,w=(q['size'][1:3] if mid else q['seg'][2:4]); return float(np.linalg.norm(b-a))*t*w,(a+b)/2
    B=[(4*b[2]*b[3]*(b[6]-b[5]),(b[0],(b[5]+b[6])/2,b[1])) for b in boxes(q,.5)]; v=sum(b[0] for b in B); return v,sum(np.array(c)*w for w,c in B)/v
def sort(q,ps,mat,extra=False,norun=False):
    """the class of drawn piece q, tested as the pieces ps, and why"""
    if not ps and q.get('raw') is not None: return 'stand-in','nothing of its own is tested'
    if not ps or norun: return 'not tested','in no run' if ps else 'left out by the export'
    if q['kind']!='shell' and any(p['kind']=='shell' for p in ps): return 'stand-in','a hollow box is tested in its place'
    v0,m0=drawn(q); S=[solid(p) for p in ps]; v1=sum(s[0] for s in S); m1=sum(s[1]*s[0] for s in S)/v1
    if q.get('peg'): L=q['size'][0]; v0*=(L-q['peg']+.3)/L; m0=m1          # only what sticks out of the rock can bend
    if q.get('pend'): m0=m1
    if abs(v1/v0-1)>.15: return 'shape',f'{v1/v0*100:.0f}% of its volume'
    if np.linalg.norm(m1-m0)>1.: return 'shape',f'{np.linalg.norm(m1-m0):.1f} m from its place'
    if q['kind']=='shell': return 'hollow box','weight set by hand' if any('weight' in p for p in ps) else ''
    if any(p.get('anchor') for p in ps): return 'hand mark',''
    if extra: return 'extra block',''
    for p in ps:
        k=core.KIND[p['kind']]; mt=p.get('mat',k['mat']); mt={'lattice':'steel'}.get(mt,mt); rho=core.MAT.get(mt,{}).get('rho')
        if q.get('rho') and rho and abs(q['rho']/rho-1)>.02: return 'weight',f"{'lighter' if q['rho']<rho else 'heavier'} than {mt}"
        if mat in LOOKS and mt in core.MAT and mt not in LOOKS[mat]: return 'material',f"looks like {'/'.join(sorted(LOOKS[mat]))}, tested as {mt}"
    return 'as drawn',''
def dims(p):
    """length, depth, width of a tested piece"""
    s=p['size']; return (s[0],s[1],s[2]) if 'mid' in p else (math.dist(p['from'],p['to']),s[1],s[0])
def rho_of(kind,mat): return (core.SHELL if kind=='shell' else core.MAT).get(mat,{}).get('rho')
HARD=('fc','ft','v')
def kinder(q,ps,mat,extra=False):
    """what the test makes better than the drawing: {what: tested / drawn}. Empty when it is as drawn or on the safe side"""
    out={}; v0,_=drawn(q); mid=middle(q)
    if mid: L0,H0,D0=math.dist(*mid),q['size'][1],q['size'][2]
    elif q.get('seg'): L0,H0,D0=math.dist(*q['seg'][:2]),*q['seg'][2:4]
    else:
        L0,H0,D0=q['size']; L0*=wedge(q)      # its length in the middle of the ring, or its section would seem to grow
        if q.get('peg'): v0*=(L0-q['peg']+.3)/L0; L0=L0-q['peg']+.3
    main=max(ps,key=lambda p:solid(p)[0]); body=[p for p in ps if p['kind']==main['kind']]; k=main['kind']; mt=main.get('mat',core.KIND[k]['mat']); v1=sum(solid(p)[0] for p in body)
    if q['kind']!='shell' and k=='shell': return {'a hollow box in its place':1.}
    if q['kind']!='arch' and not q.get('arch'):
        deep=max(dims(p)[1] for p in body)/H0
        if k in ('beam','bridge','truss','slab','stair') and deep>1.03: out['deeper']=deep
        a=v1/v0*(L0/max(dims(main)[0],.01) if len(body)==1 else 1)
        if k in ('beam','bridge','truss','column','wall','foundation') and a>1.03: out['bigger section']=a
    elif v1/v0>1.03: out['more body, its opening filled']=v1/v0
    ok=LOOKS.get(mat)
    if ok and k!='shell':
        now=core.MAT.get(mt); best={h:max(core.MAT[m][h] for m in ok if m in core.MAT) for h in HARD}
        if now:
            r=max(now[h]/best[h] for h in HARD)
            told=q.get('tm')==mt or q.get('strong')==mt or q['kind']=='raker' and mt=='steel' or any(w.get('mat')==mt for w in q.get('raw') or ())      # its owner says steel, and only painted it like concrete: togame.py gives it the right surface
            if mt not in ok and told: PAINT[q['id']]=f"{mt}, painted like {'/'.join(sorted(ok))}"
            elif mt not in ok and r>1.03: out[f"stronger: looks like {'/'.join(sorted(ok))}, tested as {mt}"]=r
    want=q.get('strong') if q['kind']=='shell' or q.get('strong')=='steel' or q.get('strong')=='timber' and mat==11 else None; own_=q.get('tm') or want or ('steel' if q['kind']=='raker' else main['mat'] if q.get('raw') and 'mat' in main else core.KIND.get(q['kind'],core.KIND['beam'])['mat']); r0=rho_of('shell' if q['kind']=='shell' else k,own_) or rho_of(k,mt)
    w1=sum(solid(p)[0]*(p.get('weight',rho_of(p['kind'],p.get('mat',core.KIND[p['kind']]['mat'])) or 0)+p.get('home',0.)/dims(p)[1]) for p in (ps if k=='arch' else body) if p['kind']!='ground'); w0=v0*r0      # an arch is a ring and the filling on it. A house whose people can go out ('home', kPa over its plan) is tested without them and gets them back as a crowd: they count with its weight
    if q.get('gap') and q.get('split') and q['g'] in T.TOW:      # a tower street is a wedge, wide outside and narrow inside, and its last 0.9 m lies as weight on the beam at the wall
        T0=T.TOWER[q['g']]; ri=math.hypot(q['c'][0]-T0[0],q['c'][2]-T0[1])-D0/2; w0*=(ri+D0/2)/(ri+D0)*(1-(q['gap']+.12)/L0)*(1-.95/D0)
    if k=='arch' and q['id'].endswith('.arch'):   # the skeleton's arched bridges are hollow since c243f8f3, by their owner's word: the ring and a wall of 0.5 m along each side; the deck is a piece of its own. Less than 1.6 m over the ring it is solid
        r_=main['size'][1]; w0=r0*sum(4*b[2]*b[3]*(h if (h:=b[6]-b[5])<r_+1.6 else r_+(h-r_)*min(1.,1./D0)) for b in boxes(q,.5))
    if w0 and w1/w0<.97: out['lighter'+(', weight set by hand' if q.get('rho') and q['rho']<r0 else '')]=w1/w0
    if extra: out['held by a block that is not drawn']=1.
    return out
def compare(P,look,norun=()):
    ID={q['id'] for q in P}; raw={r['id']:q['id'] for q in P for r in (q.get('raw') or ()) if 'id' in r}; G=collections.defaultdict(list); ex=set()
    with contextlib.redirect_stdout(io.StringIO()): d=T.export([json.loads(json.dumps(q)) for q in P],'all')[0]
    for p in d['pieces']:
        if p['kind']=='ground': continue
        i=p['id']; x=i.split('.',1)
        if x[0] in('grout','stub') and x[1] in ID: ex.add(x[1]); continue
        i=raw.get(i,i)
        while i and i not in ID: i=i.rpartition('.')[0]
        if i: G[i].append(p)
    KIND_.clear(); KIND_.update({q['id']:kinder(q,G[q['id']],look.get(q['id']),q['id'] in ex) for q in P if G.get(q['id'])})
    return d,{q['id']:sort(q,G.get(q['id'],[]),look.get(q['id']),q['id'] in ex,q['id'] in norun) for q in P},G
KIND_={}; PAINT={}
def building(q):
    w=q['g'].split('.'); return re.sub(r'\d+.*$','','.'.join(w[:2]) if w[0] in('u','d') else w[0]) or q['g']
if TRY:
    from districts import TOWER
    gx,gz=TOWER['gauge'][:2]; ring=lambda n,D0,turn=0.,far=0.:wedge(dict(id='gauge.1.0',c=[gx+(30-D0/2)*math.cos(.3)+far,0,gz-(30-D0/2)*math.sin(.3)],yaw=math.degrees(.3)+90+turn,size=[2*30*math.tan(math.pi/n),9.,D0])); W=[ring(24,4.),ring(24,10.),ring(24,4.,20.),ring(24,4.,0.,9.),wedge(dict(id='rise.x',c=[gx+28,0,gz],yaw=90.,size=[7.9,9.,4.]))]; print('slices of a ring 4 and 10 m deep, a turned one, one out of its place, no tower:',[round(v,3) for v in W]); assert abs(W[0]-28/30)<1e-6 and abs(W[1]-25/30)<1e-6 and W[2:]==[1.,1.,1.]
    b=dict(yaw=0.,on=[],arch=None,own='x',dist=5); mk=lambda id,kind,x,size,**k:dict(b,id=id,g=id,kind=kind,c=(x,100.,0.),size=size,**k); w=(4.,3.,.5)
    want={'t.same':('as drawn',mk('t.same','wall',0.,w),0),'t.storey':('stand-in',mk('t.storey','wall',10.,w,raw=[dict(kind='shell',mat='brick',mid=[10.,100.,0.],size=[4.,3.,9.],yaw=0.)]),0),'t.none':('stand-in',mk('t.none','wall',20.,w,raw=[]),0),
     't.thick':('shape',mk('t.thick','wall',30.,w,raw=[dict(kind='wall',mid=[30.,100.,0.],size=[4.,3.,.7],yaw=0.)]),0),'t.door':('shape',mk('t.door','wall',40.,(4.,3.,.5),**{}),0),'t.moved':('shape',mk('t.moved','wall',50.,w,raw=[dict(kind='wall',mid=[52.,100.,0.],size=list(w),yaw=0.)]),0),
     't.house':('hollow box',mk('t.house','shell',60.,(8.,6.,8.)),1),'t.full':('hollow box',mk('t.full','shell',120.,(8.,6.,8.),rho=5.,strong='rc',live=6.),1),'t.thin':('hollow box',mk('t.thin','shell',130.,(8.,6.,8.),rho=4.,strong='rc',live=6.),1),'t.light':('weight',mk('t.light','slab',70.,(8.,.4,8.),rho=5.),2),'t.paint':('material',mk('t.paint','beam',80.,(6.,.5,.5),tm='steel'),0),'t.haunch':('not tested',mk('t.haunch','x-haunch',90.,(6.,1.,1.)),0),'t.bolt':('hand mark',mk('t.bolt','wall',110.,w,raw=[dict(kind='wall',anchor=True,mid=[110.,100.,0.],size=list(w),yaw=0.)]),0)}
    want['t.door'][1]['arch']=(1.2,1.6,.4); want['t.haunch'][1]['id']=want['t.haunch'][1]['g']='t.haunch1'; want={q['id']:(c,q,m) for c,q,m in want.values()}
    _,R,_=compare([q for _,q,_ in want.values()],{i:m for i,(_,_,m) in want.items()}); bad={i:(R[i],want[i][0]) for i in want if R[i][0]!=want[i][0]}
    say={'t.same':set(),'t.thick':{'bigger section'},'t.house':set(),'t.full':set(),'t.thin':{'lighter, weight set by hand'},'t.light':{'lighter, weight set by hand'},'t.storey':{'a hollow box in its place'},'t.paint':set()}; bad.update({} if list(PAINT)==['t.paint'] else {'paint':PAINT}); print('kinder than drawn:',{i:KIND_.get(i) for i in want}); bad.update({i:(KIND_.get(i),v) for i,v in say.items() if set(KIND_.get(i) or ())!=v}); print('all',len(want),'made-up pieces land in their own class' if not bad else f'WRONG: {bad}'); sys.exit(bool(bad))
P,_,_=load(); look={i:v['mat'] for i,v in json.load(open('look.json')).items()}; U=D+'/untested.json'; un=json.load(open(U)) if os.path.exists(U) else {}
norun={i for l in un.get('A',{}).values() for i in l}; d,R,G=compare(P,look,norun); c=T.City(d,log=lambda *a:None); nb=np.bincount(c.pc,minlength=len(c.pieces)); NB=collections.Counter({p['id']:int(n) for p,n in zip(c.pieces,nb)})
own=collections.defaultdict(collections.Counter); B=collections.defaultdict(lambda:dict(n=0,blocks=0,why=collections.Counter(),of=0)); vol=collections.Counter()
tot=collections.Counter()
for q in P:
    k,why=R[q['id']]; own[q['own']][k]+=1; tot[k]+=1; vol[k]+=drawn(q)[0]; b=B[q['own'],k,building(q)]; b['n']+=1; b['why'][re.sub(r'^[\d.]+% of.*|^[\d.]+ m from.*','',why)]+=1; m_=re.match(r'([\d.]+)(%| m)',why); m_ and b.setdefault(m_[2],[]).append(float(m_[1])); b['blocks']+=sum(NB[p['id']] for p in G.get(q['id'],()))
per=collections.Counter((q['own'],building(q)) for q in P)
for (o,k,g),b in B.items(): b['of']=per[o,g]
n=len(P); V_=sum(vol.values()); print(NAME); print(f"tested as drawn: {tot['as drawn']} of {n} pieces, {tot['as drawn']/n*100:.0f}% ({vol['as drawn']/V_*100:.0f}% by volume). With the hollow boxes of houses, which are one box in the drawing too: {(tot['as drawn']+tot['hollow box'])/n*100:.0f}%")
for k in ORDER: print(f"  {k:12s} {tot[k]:6d} pieces {tot[k]/n*100:5.1f}%  volume {vol[k]/V_*100:5.1f}%  ",{o:own[o][k] for o in own if own[o][k]})
for o in own:
    for k in ORDER[:-1]:
        l=sorted(((g,b) for (o_,k_,g),b in B.items() if (o_,k_)==(o,k)),key=lambda t:-t[1]['n'])
        if l: print(f'\n{o}, {k}: {sum(b["n"] for _,b in l)}'); [print(f"   {g:20.20s} {b['n']:5d} of {b['of']:5d} pieces, {b['blocks']:5d} blocks in the test   {'; '.join([w for w,_ in b['why'].most_common(2) if w]+[t_.format(min(b[u_]),sorted(b[u_])[len(b[u_])//2],max(b[u_])) for u_,t_ in (('%','volume {:.0f} to {:.0f} to {:.0f}% of the drawing'),(' m','{:.1f} to {:.1f} to {:.1f} m from its place')) if b.get(u_)])}") for g,b in l[:14]]; len(l)>14 and print(f'   and {len(l)-14} more buildings')
print('\nON THE SAFE SIDE? Of the pieces that a test sees, in shape, strength and weight:')
OW={q['id']:q for q in P}; seen={i:v for i,v in KIND_.items() if i not in norun}; bad={i:v for i,v in seen.items() if v}; print(f"  as drawn or on the safe side: {len(seen)-len(bad)} of {n} pieces, {(len(seen)-len(bad))/n*100:.0f}%. Tested kinder than drawn: {len(bad)}. In no test: {n-len(seen)}")
for w in sorted({w for v in bad.values() for w in v},key=lambda w:-sum(w in v for v in bad.values())): print(f"  {w}: {sum(w in v for v in bad.values())}",dict(collections.Counter(OW[i]['own'] for i,v in bad.items() if w in v)))
print(f"  only the paint is wrong: {len(PAINT)}",dict(collections.Counter((OW[i]['own'],w) for i,w in PAINT.items())))
KB=collections.defaultdict(list); [KB[OW[i]['own'],building(OW[i])+'.*.'+re.sub(r'\d+','',i.split('.')[-1]),w].append((r,i)) for i,v in bad.items() for w,r in v.items()]
for o in own:
    l=sorted(((k,v) for k,v in KB.items() if k[0]==o),key=lambda t:-len(t[1])); print(f'\n{o}, tested kinder than drawn: {sum(OW[i]["own"]==o for i in bad)} pieces')
    for (_,g,w),v in l[:26]: v.sort(); m=v[len(v)//2]; print(f"   {g:34.34s} {len(v):5d}  {w}" + (f": {m[0]:.2f} times, from {v[0][0]:.2f} to {v[-1][0]:.2f}" if w[0] in 'dblsm' else '')+f"   e.g. {v[-1][1]}")
    if len(l)>26: print(f'   and {len(l)-26} more kinds')
with open(D+'/asdrawn.json','w') as f: json.dump(dict(version=V['id'],total=tot,volume={k:round(v) for k,v in vol.items()},owners=own,buildings=[dict(own=o,sort=k,building=g,n=b['n'],of=b['of'],blocks=b['blocks'],why=b['why'].most_common(3),volume=sorted(b.get('%',[]))[len(b.get('%',[]))//2] if b.get('%') else None) for (o,k,g),b in B.items() if k!='as drawn'],kinder=bad,paint=PAINT,safe=len(seen)-len(bad),pieces={i:r for i,r in R.items() if r[0]!='as drawn'}),f,default=float)
