"""The city tester's own answers, for the game's judge to be held against.   python tell.py OUT.jsonl small|hall [seed]   (same.mjs calls it)
Where the boxes are goes over in full: rubble lands on the higher of two floors, and rounding would swap two that are level.
Each line is a city as the tester sees it (blocks, joints, limits), or one support taken out of it and what fell in which round.
core.py is read from the city's tools, or from the folder in COLLAPSE, so a new rule there shows up here at once.
hall: the start hall. Its pieces come from the folder in PIECES, where the city's sight.py has written pieces.json (`CITY=band python sight.py`)."""
import sys,os,json,random,collections,glob
HERE=os.path.dirname(os.path.abspath(__file__)); BIG=os.path.normpath(HERE+'/../../docs/research/v2-for-real/big/tools')
CORE=os.environ.setdefault('COLLAPSE',BIG+'/collapse'); sys.path.insert(0,CORE); outf,what=sys.argv[1:3]; SEED=int(sys.argv[3]) if len(sys.argv)>3 else 1; LOG=int(os.environ.get('ROUNDS','6')); ONLY=os.environ.get('ONLY'); sys.argv=sys.argv[:1]
import numpy as np, core
FEET=os.environ.get('FEET')!='0'          # 0: the tester without feet that slide one by one and seams that close again, which the game has not got yet. What still differs then is a mistake
L=lambda a:[None if not np.isfinite(v) else v for v in np.round(np.asarray(a,float),7).ravel().tolist()]; W=lambda a:np.asarray(a,float).ravel().tolist(); I=lambda a:np.asarray(a).astype(int).ravel().tolist(); out=open(outf,'w'); hush=lambda *a:None
class City(core.City):
    """The under city's own word for ground, "hill", as its teststand.py has it: posts of rock that stand for the mountain cannot crack, but at their sides and joints they are ordinary rock."""
    def _names(self): super()._names(); self.phill=np.array([bool(p.get('hill')) and p['kind']=='ground' for p in self.pieces],bool); self.pfirm=self.pfirm|self.phill
    def _joints(self): self.pfirm=self.pfirm&~self.phill; super()._joints()
class Knock(core.Run):
    gone=None; logs=None; leans=0; moves=0
    def solve(self,*a): v=super().solve(*a); self.leans=max(self.leans,int((self.on&self.c.lean).sum())); self.mark(); return v
    def mark(self):          # feet that slid one by one and seams that closed again, under weight or in a gust: the two rules the game has not got yet
        s=self.skids.any(0) if len(self.skids) else np.zeros(self.c.nj,bool); self.moves=max(self.moves,int((self.on&self.c.loose&((self.grip<.999)|s)|self._open()).sum()))
    def _open(self): return super()._open() if FEET else np.zeros(self.c.nj,bool)
    def bang(self,at,radius):
        if self.gone is None: return 0,0
        m=self.gone&self.alive; self.blown|=m; self.take(m,'blown out',0); return int(m.sum()),0
    def limits(self,dyn):
        z=super().limits(dyn)
        if self.logs is not None and len(self.logs)<LOG: self.logs.append(dict(use=L(z[0]),why=I(z[1]),cut=L(z[3]),rub=L(self.rub),on=I(self.on),hinge=I(self.hinge)))
        return z
def go(c,gone=None,log=False):
    if not FEET: c.loose=np.zeros(c.nj,bool)
    r=Knock(c,log=hush,blast=((0,0,0),1),debris=os.environ.get('RUBBLE','1')!='0'); r.gone=gone; r.logs=[] if log else None; r.go(); r.mark(); return r
def city(name,c,own):
    r=go(c); S=lambda x:0 if x is None else 1; n=lambda k:0 if getattr(c,k,None) is None else len(next(iter(getattr(c,k).values())))
    left=dict(slides=int(c.slides.sum()),bearing=int(c.bearing.sum()),cable=int(c.cab.sum()),walls=n('walls'),tops=n('tops'),slopes=n('lines'))
    d=dict(nb=c.nb,nj=c.nj,pieces=own,pc=I(c.pc),pos=W(c.pos),half=W(c.half),rot=W(c.rot),dead=L(c.dead),live=L(c.livew),held=I(c.held),daf=L(c.daf),inside=L(c.inside),axes=I(c.axes),ja=I(np.where(c.earth,-1,c.ja)),jb=I(c.jb),jt=I(c.jt),jp=L(c.jp),jf=L(c.jf),k=L(c.k),lim=L(c.lim),fl=I(c.fl),lean=I(c.lean),basal=I(c.basal),
     ring=None if c.ring is None else {k:(I(v) if k in('j','node','plate') else v if k=='n' else L(np.minimum(v,1e12))) for k,v in c.ring.items() if k in('j','node','plate','n','sign','cap','share')},shade=dict(b=I(c.shade[0]),ax=I(c.shade[1]),area=L(c.shade[2]),o=I(c.shade[3])),face=L(c.face),qz=L(c.qz),gust=L(c.gust),group=I(c.pgroup[c.pc]),wind=float(c.wind),sec=None if c.sec is None else dict(j=I(c.sec['j']),g=I(c.sec['g']),n=int(c.sec['n']),s1=I(c.sec['s1']),s2=I(c.sec['s2'])),shear=L(c.mat[:,3]),
     bed=None if c.bed is None else {k:(I(v) if k in('j','b','foot') else L(v)) for k,v in c.bed.items() if k!='on'},left=left,fell=int((r.fell>=0).sum()),Q=L(r.first['Q'][0]),aside=dict(slide=int((r.skids.any(0)|(r.grip<.999)&r.on).sum()),close=int((r.raised&r.on).sum())))
    out.write(json.dumps(dict(city=name,d=d))+'\n'); return r,d
def supports(c,own,r):
    """what each piece carries besides itself, kN, from the sound city"""
    f=r.first; load=collections.defaultdict(float)
    for j in np.flatnonzero(c.outer):
        b=own[c.pc[c.jb[j]]]; a=own[c.pc[c.ja[j]]] if not c.earth[j] else None
        if a==b: continue
        F=float(f['Q'][0,j,:3]@c.jf[j][:,1])
        if F<0: load[b]-=F
        elif a: load[a]+=F
    held={own[p] for p in set(c.pc[c.held].tolist())}; W=collections.defaultdict(float)
    for i in range(c.nb): W[own[c.pc[i]]]+=float(c.dead[i])
    return sorted((i for i in load if i and i not in held and W[i]>0 and load[i]>1),key=lambda i:(-round(load[i]),i)),load          # by name where loads are the same: the last digits differ from run to run
def take(name,c,own,which,load=None):
    if ONLY and which!=ONLY: return None
    gone=np.isin(c.pc,[i for i,o in enumerate(own) if o==which]); r=go(c,gone,True); out.write(json.dumps(dict(city=name,took=which,carries=float((load or {}).get(which,0)),blocks=I(np.flatnonzero(gone)),fell=I(r.fell),rounds=len(r.history),leans=r.leans,moves=r.moves,notes=[h['note'] for h in r.history],logs=r.logs))+'\n'); out.flush(); return r
def corners():
    """Walls that run through each other at the corners, straight on the ground, with floors: at every corner two of them stand on the same strip."""
    p=[dict(id='ground',kind='ground',top=[0,0,0],size=[60,10,60])]
    for k in range(3):
        for i,(x,z,w,d) in enumerate([(0,-3.8,8,.4),(0,3.8,8,.4),(-3.8,0,.4,8),(3.8,0,.4,8)]): p.append(dict(id=f'wall{k}{i}',kind='wall',foot=[x,3.3*k,z],size=[w,3,d],group='house'))
        p.append(dict(id=f'floor{k}',kind='slab',foot=[0,3.3*k+3,0],size=[8,.3,8],group='house'))
    return dict(name='corners',pieces=p,wind=1.0)
def beside():
    """A slim house on posts that touches a sturdy one. Without the two posts on that side it leans on it; without the two on the other side it falls away from it."""
    p=[dict(id='ground',kind='ground',top=[0,0,0],size=[80,10,60])]
    for k in range(6):
        for i,(x,z) in enumerate([(-2.2,-2.2),(-2.2,2.2),(2.2,-2.2),(2.2,2.2)]): p.append(dict(id=f'post{k}{i}',kind='column',foot=[x,3.3*k,z],size=[.5,3,.5],group='slim'))
        p.append(dict(id=f'floor{k}',kind='slab',foot=[0,3.3*k+3,0],size=[5,.3,5],group='slim'))
    for k in range(4):
        for i,(x,z,w,d) in enumerate([(6.5,-3.8,8,.4),(6.5,3.8,8,.4),(2.7,0,.4,7.2),(10.3,0,.4,7.2)]): p.append(dict(id=f'wall{k}{i}',kind='wall',foot=[x,3.3*k,z],size=[w,3,d],group='sturdy'))
        p.append(dict(id=f'roof{k}',kind='slab',foot=[6.5,3.3*k+3,0],size=[8,.3,8],group='sturdy'))
    return dict(name='side by side',pieces=p,wind=1.0)
# what is taken out together in the two cities that are drawn here
TOGETHER={'corners':[('wall01','wall02')],'side by side':[('post02','post03'),('post12','post13'),('post00','post01'),('post02',)]}
def small():
    """The tester's small cities, each also with people on its floors: a storm over empty streets is a case of its own only there. And one with walls that overlap"""
    for f in sorted(glob.glob(BIG+'/collapse-fast/in/*.json')):
        name=os.path.basename(f)[:-5]
        if name=='list' or name.endswith('-falls'): continue
        q=json.load(open(f)); yield name,q; full=json.loads(json.dumps(q)); n=0
        for p in full['pieces']:
            if p['kind'] in ('slab','bridge') and not p.get('live'): p['live']=5; n+=1
        if n: yield name+' with people',full
    yield 'corners',corners()
    yield 'side by side',beside()
if what=='small':
    for name,q in small():
        try: c=City(q,log=hush)
        except Exception as e: print('no city:',name,repr(e)[:120]); continue
        own=[p['id'] for p in c.pieces]; r,d=city(name,c,own)
        if d['fell'] or any(d['left'].values()): continue          # does not stand after a blow, or needs rules the game has not got: only counted
        s,load=supports(c,own,r); random.Random(SEED).shuffle(s)
        for w in s[:5]: take(name,c,own,w,load)
        for g in TOGETHER.get(name,[]): take(name,c,[' and '.join(g) if o in g else o for o in own],' and '.join(g))
elif what=='cut':
    q=json.load(open(os.environ.get('PIECES') or sys.exit('cut: say in PIECES which file holds the pieces and the seam'))); star=[j for j in q.get('joints',[]) if '*' in j['a']+j['b']]; star and sys.exit(f"cut: {len(star)} joints are written with a star, which the tester leaves out without a word: {star[0]['a']} to {star[0]['b']}. Write them out first (teststand.py, touching)"); c=City(q,log=hush); own=[p['id'] for p in c.pieces]; seam=set(q['seam'])
    r,d=city('cut',c,own); print('stands' if not d['fell'] else f"{d['fell']} blocks fall before anything is cut",'; needs:',{k:v for k,v in d['left'].items() if v} or 'nothing the game has not got'); take('cut',c,['the seam' if o in seam else o for o in own],'the seam')
else:
    H=os.environ.get('PIECES') or sys.exit('hall: say in PIECES in which folder pieces.json is'); sys.path.insert(0,H)
    import teststand as T, wind
    part='prow,square*,fooktak*'; sel=[json.loads(json.dumps(q)) for q in T.pick(part)]; d,_=T.export(sel,part); c0=T.City(json.loads(json.dumps(d)),log=hush); T.touching(d,c0); T.set_wind(d,c0); c=wind.put(T.City(d,log=hush)); OWN={q['id'] for q in sel}
    def home(i):
        if i in OWN: return i
        if i.startswith(('grout.','stub.')): return i.split('.',1)[1]
        if i.startswith('pad.'): return next((o for o in OWN if o.startswith(i[4:].rstrip('ab'))),None)
        while '.' in i:
            i=i.rsplit('.',1)[0]
            if i in OWN: return i
    own=[home(p['id']) for p in c.pieces]; r,_=city('start hall',c,own); s,load=supports(c,own,r); n=len(s); R=random.Random(SEED); heavy,light=s[:n//10],s[n//2:]; R.shuffle(heavy); R.shuffle(light); pick,none=heavy[:10],0
    for w in pick: take('start hall',c,own,w,load)
    for k,w in enumerate(light):                                                 # ten light ones, and on until three of them bring nothing down
        if k>=10 and none>=3: break
        z=take('start hall',c,own,w,load); none+=int(z is None or (z.fell>0).sum()==0)
out.close()
