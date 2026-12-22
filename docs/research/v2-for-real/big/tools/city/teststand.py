"""Send the city, or part of it, to the collapse tester.   python teststand.py part[,part] [-v] [--blast x,y,z,r]"""
import os; os.environ['VECLIB_MAXIMUM_THREADS']='1'      # before numpy is loaded, or core.py gives another last digit each time. Set outright: mini-run.sh exports a higher number
import re, json, sys, math, time, collections
sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__))
TESTER=next((p for p in (os.environ.get('COLLAPSE',''),HERE+'/../collapse',HERE+'/../../collapse') if p and os.path.exists(p+'/fooled.py')),None)      # the repaired tester of 22 December. The frozen copy in proof/tester2 was fooled 35 times in 47 and is never used
if not TESTER: sys.exit('teststand.py: no repaired tester. It looks for ../collapse, ../../collapse or the folder named in COLLAPSE')
sys.path.insert(0,TESTER); sys.path.insert(0,HERE)
import numpy as np
from ground import ground,B,FLOOR
from districts import TOWER
import wind, core
class City(core.City):
    """The tester, with one more word for ground: "hill". The posts of rock that export() draws under a foot or behind a wall stand for the hill, so they must not be judged as the thin needles they are.
    The tester's own word for that, "firm", also bolts to the rock whatever touches its side, even where the joint asked for is "none": a house in the air beside a firm post stays up (hillcheck.py). "hill" cannot move either, but at its sides and in its joints it is ordinary rock."""
    def _names(self): super()._names(); self.phill=np.array([bool(p.get('hill')) and p['kind']=='ground' for p in self.pieces],bool); self.pfirm=self.pfirm|self.phill
    def _joints(self): self.pfirm=self.pfirm&~self.phill; super()._joints()
CAVE=(-70.,-36.,-175.,-45.,-203.)                        # the buried hall under the gorge: x, z, and its roof
def hills(out,J,ground=ground,slack=1.):
    """Marks the posts that really stand in the hill. All 9 points of a post must have ground under its top, 1 m of slack. A post that fails is cut into thirds each way, and each third reaches only as high as the hill does there: under a foot it no longer touches, behind a wall the rock below the edge still counts.
    Returns the new list, the posts that were cut, and those that go down through the buried hall. "hill" is solid down to the base and cannot crack, slide or give way at an edge, so nothing on the last kind is proved."""
    new,cut,over=[],{},[]
    for p in out:
        if p['kind']!='ground': new.append(p); continue
        x,y,z=p['mid']; L,H,D=p['size']; a=math.radians(p.get('yaw',0)); c,s=math.cos(a),math.sin(a); top,bot=y+H/2,y-H/2; at=lambda u,v:(x+u*c+v*s,z-u*s+v*c); g=lambda u,v,l,d:min(float(ground(*at(u+e*l*.45,v+f*d*.45))) for e in (-1,0,1) for f in (-1,0,1))
        if top>CAVE[4] and any(CAVE[0]<q[0]<CAVE[1] and CAVE[2]<q[1]<CAVE[3] for q in (at(u*L*.45,v*D*.45) for u in (-1,0,1) for v in (-1,0,1))): over.append(p['id'])
        if g(0,0,L,D)>=top-slack: new.append(dict(p,hill=True)); continue
        left=0; cut[p['id']]=0
        for i in (-1,0,1):
            for k in (-1,0,1):
                h=g(i*L/3,k*D/3,L/3,D/3); t=top if h>=top-slack else h
                if t>bot+1.: X,Z=at(i*L/3,k*D/3); new.append(dict(p,id=f"{p['id']}~{i+1}{k+1}",mid=[X,(t+bot)/2,Z],size=[L/3,t-bot,D/3],hill=True)); cut[p['id']]+=t==top
    for j in J:
        for e in ('a','b'):
            if j[e] in cut:
                if e=='a': j['a'],j['b']=j['b'],j['a']
                j['b']+='~*'                             # any third of it that touches; none at all is an error, unless the joint was only asked for in case
    return new,cut,over
FX=json.load(open(os.environ.get('PIECES',HERE)+'/fixed.json')) if os.path.exists(os.environ.get('PIECES',HERE)+'/fixed.json') else dict(land={})
PC=json.load(open(os.environ.get('PIECES',HERE)+'/pieces.json')); TOW=('lantern','gauge','well','drum')
def corners(q,f=.96):
    a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); L,H,D=q['size']; return [(q['c'][0]+u*L/2*f*c+v*D/2*f*s,q['c'][2]-u*L/2*f*s+v*D/2*f*c) for u in (-1,0,1) for v in (-1,0,1)]
# cliff stacks: street ids are name.bay.level.street
LV={}
PID={q['id']:q for q in PC}; T_N=dict(lantern=32,gauge=24,well=24,drum=32)
STREET=dict(zip(('lip','tie','ledge'),os.environ.get('SJ','fixed,pin,fixed').split(',')))
def opts():                                             # load=2 wind=1.5 raw=1 on the command line (or LOAD, WIND, RAW in the environment)
    for a in sys.argv[1:]:
        if '=' in a and not a.startswith('-'): k,v=a.split('=',1); os.environ[k.upper()]=v
opts()
def SP(i): return (i.replace('.','_',1) if i[:2] in ('u.','d.') or i[:5]=='rise.' else i).split('.')
for q in PC:
    i=SP(q['id'])
    if len(i)==4 and i[-1]=='street' and i[0] not in TOW: LV.setdefault(i[0],set()).add((int(i[2]),round(q['c'][1]+.4,2)))
    if len(i)==3 and i[-1]=='top' and i[0] not in TOW: LV.setdefault(i[0],set()).add((999,round(q['c'][1]+q['size'][1]/2,2)))
LV={k:[y for _,y in sorted(v)] for k,v in LV.items()}
class Watched(core.Run):
    """core.py's own run, only looked at: which feet are off the ground in each gust of every round, how deep the others are pressed, and how often the gust was worked out. All its own fields begin with seen_, so that it can never write over one of core.py's: a counter called tries once set core.py's limit of tries to 0, and a gust that nobody had worked out could pass"""
    def gusts(self):
        self.seen_gusts=getattr(self,'seen_gusts',[]); self.seen_round=getattr(self,'seen_round',0)+1; self.seen_calls=0; self.seen_lost=0; self.seen_in=True
        try: return super().gusts()
        finally: self.seen_in=False
    def _stiff(self,*a):
        if getattr(self,'seen_in',False): self.seen_calls+=1
        return super()._stiff(*a)
    def _give(self,rnd,use,why,*a):
        c=self.c; had=self.broke.copy(); out=super()._give(rnd,use,why,*a); new=self.broke&~had
        if not hasattr(self,'seen_broke'): self.seen_broke=np.zeros(c.nj); self.seen_how=np.zeros(c.nj,int); self.seen_when=np.zeros(c.nj,int)
        self.seen_broke[new]=np.asarray(use)[new]; self.seen_how[new]=np.asarray(why)[new]; self.seen_when[new]=rnd; return out
    def _push_over(self,Q,jn,*a):
        if getattr(self,'seen_in',False):
            c=self.c; f=c.basal[jn]; off=f&(np.abs(Q).max(1)==0)&self.on[jn]; k=np.maximum(c.k[jn,0],1e-6); down=np.where(f&c.earth[jn]&~off,np.maximum(Q[:,0],0)/k,0.); m=int(down.argmax()) if len(down) else 0; lost=int(self.restless.sum())
            self.seen_gusts.append(dict(off=sorted({c.pieces[c.pc[b]]['id'] for b in c.jb[jn[off]]}),down=float(down[m]) if len(down) else 0.,at=c.pieces[c.pc[c.jb[jn[m]]]]['id'] if len(down) else '',end=lost==self.seen_lost,tried=self.seen_calls,round_=self.seen_round)); self.seen_calls=0; self.seen_lost=lost
        return super()._push_over(Q,jn,*a)
    @property
    def verdict(self): return bool(super().verdict and all(e['tried'] for e in getattr(self,'seen_gusts',[])))      # a gust with lifting feet that was never worked out is no answer
def own_names():
    """stops if core.py uses one of the watcher's names, or no longer has a step that it looks into"""
    t=open(core.__file__).read(); bad=sorted(set(re.findall(r'\bseen_\w+',t)))+[n for n in ('gusts','_stiff','_push_over','verdict','restless','gusts_open_') if not hasattr(core.Run,n) and f'self.{n} =' not in t]
    if bad: raise SystemExit(f'teststand.py: its watcher and core.py do not fit together: {bad}')
own_names()
def feet(r):
    """for the line beside each number: feet that lift in a gust, how deep the deepest foot goes, gusts without an end, and core.py's own word on whether the run is an answer"""
    w=getattr(r,'seen_gusts',[]); c=r.c; f=np.flatnonzero(c.basal&c.earth&r.on); N=np.einsum('mc,cj->mj',r.mix,r.Q[:,f,0]) if len(f) else np.zeros((1,1)); d=(np.maximum(N,0)/np.maximum(c.k[f,0],1e-6)).max(0) if len(f) else np.zeros(1); m=int(d.argmax()); s=r.summary()
    up=collections.Counter(i for e in w for i in e['off']); deep=max([(float(d[m]),c.pieces[c.pc[c.jb[f[m]]]]['id'] if len(f) else '')]+[(e['down'],e['at']) for e in w]); return dict(up=[i for i,_ in up.most_common()],most=max([len(e['off']) for e in w] or [0]),deep=deep,noend=sum(not e['end'] or not e['tried'] for e in w),gusts=len(w),verdict=r.verdict,**{k:s.get(k,'not told') for k in ('repeatable','norest','sunk','skids','gusts_open')})
RING=re.compile(r'(lantern|gauge|well|drum)\.\d+\.\d+(\.low\d+)?|u\.new\.(sill\d+|\d+\.\d+)')      # the pieces of the round walls
def strips(c):
    """short upright seams between the walls of a round tower: what 0.1 to 2.5 m of height holds together tears first, and a drawing should have an open joint there. Named, not judged"""
    H={}
    for k in np.flatnonzero(c.outer&~c.earth):
        p,q=c.pieces[c.pc[c.ja[k]]],c.pieces[c.pc[c.jb[k]]]
        if p['id'].split('.')[0] in TOWER and q['id'].split('.')[0] in TOWER and p['kind']==q['kind']=='wall' and abs(c.jf[k,0,1])<.3 and c.jt[k]==0: a,b=[(v['mid'][1]-v['size'][1]/2,v['mid'][1]+v['size'][1]/2) for v in (p,q)]; H[p['id'],q['id']]=min(a[1],b[1])-max(a[0],b[0])
    return sorted((round(h,2),a,b) for (a,b),h in H.items() if h<2.5)
def heard(sel,out):
    """a word in the drawing must change something in the test. The weight of a truss once was dropped here without a sound, and a bridge was said to stand on a concrete deck that nobody had weighed"""
    by={}; bad=[]; W={}
    for p in out: by.setdefault(p['id'],[]).append(p)
    for q in sel:
        ps=by.get(q['id'],[])
        for w,k in (('rho','weight'),('strong','mat'),('cut','cell'),('links','links'),('anchor','anchor'),('live','home')):
            if not q.get(w) or w=='strong' and not ps and q.get('raw') is not None: continue      # a house tested wall by wall has no piece of its own name
            want=q[w]-(q['live']/q['size'][1] if w=='rho' and q.get('live') else 0) if w=='rho' else q[w]
            if w=='rho': v=W.setdefault(q['kind'],[0,0.,0.]); v[0]+=1; v[1]+=want; v[2]+=sum(p.get(k,0.) for p in ps)/max(1,len(ps))
            if not ps or any(k not in p or w=='rho' and abs(p[k]-want)>.02*want or w=='strong' and p[k]!=want for p in ps): bad.append(f"{q['id']} ({q['kind']}): {w}")
    if W: print('   WEIGHTS given in the drawing, kN/m3 on average, drawn and tested: '+', '.join(f'{k} {v[1]/v[0]:.2f} {v[2]/v[0]:.2f} ({v[0]})' for k,v in sorted(W.items())))
    if bad: raise SystemExit(f"teststand.py: {len(bad)} words of the drawing change nothing in the test: "+', '.join(bad[:8]))
def export(sel,name,wind=1.):
    LEFT=[]; out=[]; J=[]; rk=0; notes=[]; bare=[]; have={q['id'] for q in sel}; cl=set()
    def box(r,k,c,s,yaw,**k2): out.append(dict(r,kind=k,mid=[float(v) for v in c],size=[float(v) for v in s],yaw=yaw,**k2))
    for q in sel:
        L,H,D=q['size']; x,y,z=q['c']; k=q['kind']; bot=y-H/2; g=q['g']; r=dict(id=q['id'],group=g); a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); ar=q.get('arch'); rock='rock' in q['on']; i=SP(q['id'])
        if RING.fullmatch(q['id']) and not(os.environ.get('OUTER')=='1' and q['id'][0]=='u'): X_,Z_=TOWER['drum' if q['id'][0]=='u' else g][:2]; rm=math.hypot(x-X_,z-Z_); L*=rm/(rm+D/2)/1.002; q=dict(q,size=(L,H,D))      # a piece of a ring is drawn as long as its OUTER edge, so that no gap shows. Tested so, neighbours share a wedge at every corner and the ring has too much area and weight: 5% in a 4 m wall, 30% in the New Tower, 21 m deep. The test gets the length at the middle of the wall, which gives the true ring. OUTER=1 gives the New Tower its old length again, only to compare
        for n_,(m_,s_,w_) in enumerate(q.get('bolts') or ()): out.append(dict(id=f"bolt.{q['id']}{'#%d'%n_ if n_ else ''}",kind='ground',mat='rock',mid=list(m_),size=list(s_),yaw=w_)); J.append(dict(a=q['id'],b=out[-1]['id'],type='anchor'))
        if q.get('rawj') is not None: out+=[dict(r,**w) for w in q['raw']]; J+=[dict(j) for j in q['rawj']]; continue
        if q.get('tm'): r['mat']=q['tm']
        if g in TOW and i[-1] in ('homes','homes2'): r['group']='.'.join(i[:3])+'.homes'      # homes inside a tower are a house of their own, front and back in one. It stands on its floor and may lean on the inside walls beside it. Cast to them it was torn: the walls sink and sway, up to 700% in the Gauge. The Drum's were cast to the walls until 22 December, because its 11 m deep floor sagged; since it has a third beam under it they stand on it like the others
        if q.get('raw') is not None: out+=[dict(r,**{k_:v_ for k_,v_ in w.items() if k_!='bolt'}) for w in q['raw']]; J+=[dict(a=w['id'],b=w['bolt'],type='anchor') for w in q['raw'] if w.get('bolt')]; continue
        if q.get('peg'):                                                        # a beam let into the rock: only what sticks out, held at the rock face
            L2=L-q['peg']+.3; e=(x-tx*(L/2-q['peg']+.3),z-tz*(L/2-q['peg']+.3)); box(r,k,(e[0]+tx*L2/2,y,e[1]+tz*L2/2),(L2,H,D),q['yaw']); nr=f"peg.{q['id']}"; out.append(dict(id=nr,kind='ground',mat='rock',mid=[e[0]-tx*1.5,y,e[1]-tz*1.5],size=[3.,3.,2.],yaw=q['yaw'])); big=q['peg']>=2.4
            if big: out[-1]['mid']=[e[0]-tx*2.1,y,e[1]-tz*2.1]; out.append(dict(id='grout.'+q['id'],group=g,kind='wall',mat='rc',mid=[e[0]-tx*.25,y,e[1]-tz*.25],size=[.7,1.4,1.4],yaw=q['yaw'],cell=[9,9,9]))
            J.append(dict(a=('grout.' if big else '')+q['id'],b=nr,type='anchor')); continue
        if q.get('pend'):                                                       # wall, pin, steel strut, pin, a concrete block bolted to the rock face
            r2=dict(r,group=q['id'],mat=q.get('tm','steel')); S0=.5; L1=L-S0; at=lambda u:(x+tx*u,z+tz*u); a0,a1,a2=at(-L/2),at(L/2-S0),at(L/2-S0/2); out.append(dict(r2,kind='beam',**{'from':[a0[0],y+H/2,a0[1]],'to':[a1[0],y+H/2,a1[1]]},size=[D,H])); nr='cliff.'+q['id']; ns='stub.'+q['id']
            out.append(dict(id=ns,group=ns,kind='wall',mat='rc',mid=[a2[0],y,a2[1]],size=[S0,2.,2.],yaw=q['yaw'],cell=[9,9,9])); out.append(dict(id=nr,kind='ground',mat='rock',mid=[x+tx*(L/2+2.),(y+1.05-262)/2,z+tz*(L/2+2.)],size=[4.,y+1.05+262,2.4],yaw=q['yaw'])); J+=[dict(a=ns,b=nr,type='anchor'),dict(a=q['id'],b=ns,type='pin')]+([dict(a=q['id'],b=q['pend'],type='pin')] if q['pend'] in have else []); continue
        if k=='x-haunch': LEFT.append(q['id']); continue                         # the curved underside of a deck: drawn only, and its deck is tested without it
        if k=='flight': a_,b_=q['ends3']; out.append(dict(r,kind='beam',mat=q.get('strong') or 'rc',**{'from':list(a_),'to':list(b_)},size=[q['size'][2],q['size'][1]],weight=q.get('rho') or 24.5,live=0. if q['id'].endswith('rail') else 5.)); continue      # a sloping flight of stairs with a full crowd, or its rail. Its line is the top face
        if q.get('ends3'):                                                      # drawn round its middle line; the tester's line is the middle of the top face, so it goes up by half the thickness
            a_,b_=(np.array(e,float) for e in q['ends3']); l_=(b_-a_)/np.linalg.norm(b_-a_); up=np.array([0,1.,0])-l_*l_[1]; up=up/(np.linalg.norm(up) or 1.)*min(2.4,q['size'][1])/2; a_,b_=a_+up,b_+up
            if q.get('truss'): out.append(dict(r,kind='truss',live=0.,**{'from':[float(v) for v in a_],'to':[float(v) for v in b_]},size=[min(2.4,q['size'][1]),min(2.4,q['size'][2])])); continue      # a sloping lattice mast, with the tester's own figures for lattice: weight, strength and stiffness
            out.append(dict(r,kind='beam',mat='steel',**{'from':[float(v) for v in a_],'to':[float(v) for v in b_]},size=[min(2.4,q['size'][1]),min(2.4,q['size'][2])],cell=[1.,99,99])); continue
        if q.get('seg'):                                                        # the great arch: each length of rib is a steel box beam, each seat a concrete block cast into the rock
            (xa,ya,za),(xb,yb,zb),dp,wd=q['seg']; l=math.dist((xa,ya),(xb,yb)); ux,uy=(xb-xa)/l,(yb-ya)/l; nx,ny=(-uy,ux) if ux>0 else (uy,-ux); e=.12; foot=k=='archfoot'
            out.append(dict(r,kind='beam',mat='rc' if foot else 'steel',**{'from':[xa-ux*e+nx*dp/2,ya-uy*e+ny*dp/2,za],'to':[xb+ux*e*(not foot)+nx*dp/2,yb+uy*e*(not foot)+ny*dp/2,zb]},size=[wd,dp],**(dict(cell=[30,30,30]) if foot else {})))
            if foot: sg=1 if ux>0 else -1; rk+=1; out.append(dict(id=f"rock:{q['id']}:{rk}",kind='ground',mat='rock',mid=[xb+sg*9,(yb+4-262)/2,zb],size=[24,262+yb+4,13])); J.append(dict(a=q['id'],b=f"rock:{q['id']}:{rk}",type='fixed'))
            continue
        if k=='slab' and L<.4: LEFT.append(q['id']); continue
        if k=='arch' and q.get('ends'):
            (ax,az),(bx,bz)=q['ends']; R=q['rise']; top=q['ay']+R+1.; out.append(dict(r,kind='arch',mat='rc',**{'from':[ax,q['ay'],az],'to':[bx,q['ay'],bz]},rise=top-.45-q['ay'],size=[D,.9],parts=max(6,min(12,int(math.hypot(bx-ax,bz-az)/1.9)))))      # stones of 1.9 m or more: with shorter ones two lie on one seat, and that is a clamp, not a pin
            n=10                                                               # between the arch and the deck the bridge is HOLLOW, as real ones are: a wall of half a metre along each side, and the deck spans between them. Over the crown, where less than 1.6 m is left, it is solid. From outside, and in the drawing, it looks solid. Tested solid it weighs 1.2 to 1.7 times as much and shears off its seats (124%)
            for m in range(n):
                t=(m+.5)/n; ya=q['ay']+4*(top-.45-q['ay'])*t*(1-t)+.25; 
                wd=D if top-ya<1.6 else .5; [box(dict(id=f"{q['id']}.fill{m+n*e}",group=g),'wall',(ax+(bx-ax)*t+tz*(2*e-1)*(D-wd)/2,(ya+top)/2,az+(bz-az)*t-tx*(2*e-1)*(D-wd)/2),(L/n,top-ya,wd),q['yaw'],cell=[9,99,99]) for e in ((0,1) if wd<D else (0,)) if top-ya>.5]
        elif k=='arch': LEFT.append(q['id']); continue
        elif k=='truss': out.append(dict(r,kind='truss',**{'from':[x-tx*L/2,y+H/2,z-tz*L/2],'to':[x+tx*L/2,y+H/2,z+tz*L/2]},size=[D,H],**(dict(weight=q['rho']) if q.get('rho') else {})))
        elif k=='bridge': out.append(dict(r,kind='bridge',**{'from':[x-tx*L/2,y+H/2,z-tz*L/2],'to':[x+tx*L/2,y+H/2,z+tz*L/2]},size=[D,H],**(dict(weight=q['rho']) if q.get('rho') else {})))
        elif k=='beam' and ar: h=max(.8,H-ar[2]-ar[1]); box(r,'beam',(x,y+H/2-h/2,z),(L,h,D),q['yaw'])
        elif k=='wall' and ar and g in TOW:                                     # a doorway: two jambs and what is left above
            hw,sp,ri=ar[:3]; op=sp+ri*.8; j=L/2-hw
            for e in (-1,1): u=e*(hw+j/2); box(dict(r,id=f"{q['id']}.jamb{e}"),'wall',(x+tx*u,bot+op/2,z+tz*u),(j,op,D),q['yaw'],cell=[20,20,20])
            if H-op>.3: box(r,'wall',(x,bot+op+(H-op)/2,z),(L,H-op,D),q['yaw'],cell=q.get('cut') or [20,20,20])
            else: box(r,'beam',(x,y+H/2-.6,z),(L,1.2,D),q['yaw'])
        elif k=='slab' and g in TOW and q.get('gap'):                           # a street inside a tower lies on its two beams. It is not cast to the walls, so it cannot help them or drag on them
            S=q['split']; o=(math.sin(a),math.cos(a)); b0=q['id'][:-6]           # a joint over the middle beam: the street lies on the edge beam and the tie, the room floor on the tie and the wall. Each is cast to its outer beam and pinned on the tie
            T0=TOWER[g]; rm=math.hypot(x-T0[0],z-T0[1]); ox,oz=(x-T0[0])/rm,(z-T0[1])/rm; ri=rm-D/2
            mb=next((m for m in sel if m['id']==b0+'mid'),None); M=math.hypot(mb['c'][0]-T0[0],mb['c'][2]-T0[1])-ri if mb else 0       # with a third beam under the room floor that floor is two lengths, with a joint on the middle beam, each on its own two bearings. In one length over three beams it bent over the middle one (142%)
            for nm,d0,d1,two in (('',.05,S-.05,('lip','tie')),*((('.room',S+.05,M-.05,('tie','mid')),('.back',M+.05,D-1.,('mid','ledge'))) if mb else (('.room',S+.05,D-1.,('tie','ledge')),))):       # precast lengths on bearings: they lie on the beams and slide a little, so the tower can breathe without tearing them
                w0=L*(ri+d0)/(ri+D)-q['gap']-.12; f=((ri+(d0+d1)/2)/(ri+D)*L)/w0; out.append({'id':q['id']+nm,'group':q['id']+nm,'kind':'bridge','from':[float(T0[0]+ox*(ri+d0)),float(y+H/2),float(T0[1]+oz*(ri+d0))],'to':[float(T0[0]+ox*(ri+d1)),float(y+H/2),float(T0[1]+oz*(ri+d1))],'size':[w0,H],'weight':24.5*f,'live':5.*f}); J+=[dict(a=q['id']+nm,b=b0+e,type='pin' if e in os.environ.get('SP','tie').split(',') or b0+e in (q.get('pin') or ()) or nm=='.back' and e=='mid' else 'rest') for e in two if b0+e in have]
            for p_ in out[::-1]:      # the room floor has a seat 0.35 m wide on the beam at the wall. The last metre of floor lies on that beam in short lengths: it stiffens nothing, and its weight and crowd are put on the beam
                if p_['id']==b0+'ledge': w0=L*(ri+D-.5)/(ri+D)-q['gap']-.12; l_,h_,d_=p_['size']; p_['weight']=24.5*(1+w0*H*.9/(l_*h_*d_)); p_['live']=5.*w0*.9/(l_*d_); break
        elif g in TOW and q['id'].endswith('.lip') and k=='beam': out.append({'id':q['id'],'group':q['id'],'kind':'bridge','mat':'rc','from':[float(x-tx*L/2),float(y+H/2),float(z-tz*L/2)],'to':[float(x+tx*L/2),float(y+H/2),float(z+tz*L/2)],'size':[D,H]}); J+=[dict(a=q['id'],b=f"{q['id'][:-4]}.bracket2",type='pin')] if os.environ.get('LIP')=='pin' and f"{q['id'][:-4]}.bracket2" in have else []
        else:
            p={}
            if q.get('strong') and (k=='shell' or q['strong'] in ('steel',core.KIND.get(k,{}).get('mat')) or '.hall.' in q['id'] or q.get('frame')): p['mat']=q['strong']
            if q.get('rho'): p['weight']=q['rho']
            if q.get('tin'): p['live']=.75      # a tin roof on a light frame that nobody lives on: the 0.75 kPa that roofs are built for, not the 5 kPa crowd of a floor
            if q.get('live'):      # a house whose people can go out: 'live' is everybody in it, kPa over its plan, all floors together. They are in its weight already, so they come off it here and are put back as a crowd by people()
                if k!='shell': raise SystemExit(f"teststand.py: {q['id']} is a {k} with 'live'. Only a house (kind shell) may have it: its people are taken out of its weight")
                p['home']=float(q['live']); w0=p.get('weight',core.SHELL[p.get('mat',core.KIND['shell']['mat'])]['rho']); p['weight']=w0-q['live']/H
                if p['weight']<1.5: raise SystemExit(f"teststand.py: {q['id']} would weigh {p['weight']:.2f} of {w0:.2f} kN/m3 without its people, and under 1.5 no real house stands. 'live' is kPa over the plan, all floors together: {q['live']} is too much for {H:.1f} m")
            if q.get('anchor'): p['anchor']=True         # bolted to the rock, 1,000 kPa. Only with a sum by hand for the bolts in SKELETON.md; every run names these pieces
            if k=='shell' and g in TOW and H>15: p['cell']=[25,25,25]            # a slice of the New Tower is one block
            if k=='wall': p['cell']=[20,20,20] if g in TOW+('dam',) else [12,9,99]
            if q.get('cut'): p['cell']=q['cut']
            if q.get('links') and k in ('slab','foundation'): p['links']=True      # shear bars round the columns: twice the punching strength. Every run names these slabs
            box(r,k,q['c'],q['size'],q['yaw'],**p)
        if rock and k=='slab' and 'brace' not in q['id']:
            for u in (-1,0,1):
                for v in (-1,0,1):
                    cx,cz=x+u*L/3*math.cos(a)+v*D/3*math.sin(a),z-u*L/3*math.sin(a)+v*D/3*math.cos(a)
                    if float(ground(cx,cz))>=bot-1.6: rk+=1; out.append(dict(id=f"rock:{q['id']}:{rk}",kind='ground',mat='rock',mid=[cx,(bot-262)/2,cz],size=[L/3*.96,bot+262,D/3*.96],yaw=q['yaw']))
        elif rock and k!='slab':
            gs=[float(ground(*c)) for c in corners(q)]; ok=sum(v>=bot-1.6 for v in gs)
            if ok<5: notes.append((q['id'],round(bot,1),round(min(gs),1),round(max(gs),1)))
            if ok==9: rk+=1; out.append(dict(id=f"rock:{q['id']}:{rk}",kind='ground',mat='rock',mid=[x,(bot-262)/2,z],size=[L*.98,bot+262,D*.98],yaw=q['yaw']))
            elif ok and min(L,D)>3:                                                         # only partly on the hill: rock under that part of the foot and no more, in squares of 3 m or less that touch each other. In ninths with gaps between them the railway's feet had 85% where the hill lies under 96%
                nu,nv=(max(3,math.ceil(w/3)) for w in (L,D)); ca,sa=math.cos(a),math.sin(a)
                for u in ((i+.5)/nu-.5 for i in range(nu)):
                    for v in ((i+.5)/nv-.5 for i in range(nv)):
                        cx,cz=x+u*L*ca+v*D*sa,z-u*L*sa+v*D*ca
                        if max(float(ground(cx+e*L/nu/3*ca+f*D/nv/3*sa,cz-e*L/nu/3*sa+f*D/nv/3*ca)) for e in (-1,0,1) for f in (-1,0,1))>=bot-1.: rk+=1; out.append(dict(id=f"rock:{q['id']}:{rk}",kind='ground',mat='rock',mid=[cx,(bot-262)/2,cz],size=[L/nu,bot+262,D/nv],yaw=q['yaw']))      # hills() cuts off what still hangs out
            elif ok:                                                            # the same for small ones, such as the heels of the wall stairs, in ninths
                for u in (-1,0,1):
                    for v in (-1,0,1):
                        cx,cz=x+u*L/3*math.cos(a)+v*D/3*math.sin(a),z-u*L/3*math.sin(a)+v*D/3*math.cos(a)
                        if float(ground(cx,cz))>=bot-1.6: rk+=1; out.append(dict(id=f"rock:{q['id']}:{rk}",kind='ground',mat='rock',mid=[cx,(bot-262)/2,cz],size=[L/3*.96,bot+262,D/3*.96],yaw=q['yaw']))
        if i[0] in LV and not i[0].startswith('d_') and k=='slab' and i[-1] in('floor','top') and i[0]!='land' and not i[0].startswith('wall'):  # the rock face behind this street, solid down to the base
            lv=LV[i[0]]; j=int(i[2]) if i[-1]=='floor' else len(lv)-1; nx,nz=math.sin(a),math.cos(a); f=D/2-.8; ytop=lv[j+1]-.9 if j+1<len(lv) else y-.4; Y=y+.4
            hill=min(float(np.median([ground(x+nx*(f+v)+u*L*nz,z+nz*(f+v)-u*L*nx) for u in (-.4,0,.4)])) for v in (2,5))+1.5      # no rock where the hill is lower than the storey (the ground is drawn on a 2 m grid, hence the 1.5)
            ytop=min(ytop,hill)
            if ytop<y+.4: bare.append(q['id']); continue
            id=f'cliff.{i[0]}.{i[1]}.{j}'; out.append(dict(id=id,kind='ground',mat='rock',mid=[x+nx*(f+5),(ytop-262)/2,z+nz*(f+5)],size=[L*1.0,ytop+262,10],yaw=q['yaw'])); cl.add(id)
    ties={}
    for q in sel:                                                               # fins bolted to the cliff behind them
        if q.get('tie'): ties.setdefault(q['id'].rsplit('.',1)[0],[]).append(q)
    for nm,qs in ties.items():
        q=max(qs,key=lambda q:q['c'][1]); a=math.radians(q['yaw']); tx,tz=math.cos(a),-math.sin(a); L,H,D=q['size']; hi=q['c'][1]+H/2-.6; out.append(dict(id=f'cliff.{nm}',kind='ground',mat='rock',mid=[q['c'][0]-tx*(L/2+3.),(hi-262)/2,q['c'][2]-tz*(L/2+3.)],size=[8.,hi+262,5.],yaw=q['yaw'])); J+=[dict(a=p['id'],b=f'cliff.{nm}',type='pin') for p in qs]
    for q in sel:
        i=SP(q['id'])
        if i[0] in LV and i[-1]=='lining' and f'cliff.{i[0]}.{i[1]}.{i[2]}' in cl: J.append(dict(a=q['id'],b=f'cliff.{i[0]}.{i[1]}.{i[2]}',type='pin',opt=1)); J.append(dict(a=q['id'],b=q['id'][:-6]+'homes',type='none',opt=1))
        if i[0] in LV and i[-1] in('wall','wall1') and len(i)==4 and not i[0].startswith('wall'):
            for b in ((int(i[1]),int(i[1])-1) if i[-1]=='wall' else (int(i[1]),)):
                if f'cliff.{i[0]}.{b}.{i[2]}' in cl: J.append(dict(a=q['id'],b=f'cliff.{i[0]}.{b}.{i[2]}',type='pin',opt=1))
        if q.get('hinge'): b=q['id'].rsplit('.',1)[0]; J+=[dict(a=q['id'],b=f'{b}.{k}',type='pin',opt=1) for k in('floor','wall','wall1','homes','shops') if f'{b}.{k}' in have]; m,l=b.rsplit('.',1); J+=[dict(a=q['id'],b=f'{m}.{int(l)-1}.wall',type='pin')] if f'{m}.{int(l)-1}.wall' in have and 0 else []
    if bare: print(f'   {len(bare)} storeys have no hill behind them and get no rock: {bare[:8]}')
    IDS={p['id'] for p in out}
    for q in sel:                                                               # gallery brackets are cast to the wall behind them, gallery floors to their own bay's wall, room floors to no wall: a movement joint where they only graze
        w=q['id'].split('.')
        if q['g'] not in TOW: continue
        if len(w)==5 and w[1].startswith('out') and (w[-1][0]=='b' or w[-1]=='gallery'):
            jd,i_=int(w[1][3:]),int(w[3]); n_=T_N[q['g']]; gal=w[-1]=='gallery'
            W=[f'{w[0]}.{jd}.{(i_+e)%n_}' for e in (-1,0,1)]+([f'{w[0]}.{jd-1}.{(i_+e)%n_}' for e in (-1,1)] if gal else [])
        elif len(w)==4 and w[-1]=='street': W=[f'{w[0]}.{l}.{w[2]}' for l in (int(w[1]),int(w[1])-1)]; 
        else: continue
        for b in W:
            for p in (b,b+'.low0',b+'.low1',b+'.low2',b+'.jamb1',b+'.jamb-1'):
                if p in IDS: J+=[dict(a=q['id']+e,b=p,type='none') for e in (('.room','.back') if w[-1]=='street' and q['id'][:-6]+'mid' in have else ('.room',) if w[-1]=='street' else ('',))]
    for q in sel:                                                               
        if q['g'] in TOW and q['id'].endswith('.street') and q['kind']=='slab': J.append(dict(a=q['id'],b=q['id']+'.room',type='none')); J+=[dict(a=q['id']+'.room',b=q['id']+'.back',type='none')] if q['id'][:-6]+'mid' in have else []      # each length lies on its own two bearings; the pair is not held end to end as well
        if q['g'] in TOW and q['id'].endswith('.lip'):      # so does each edge beam
            t_,j_,i_=q['id'].split('.')[:3]; J+=[dict(a=q['id'],b=b,type='none') for b in have if b.startswith(f'{t_}.') and b.endswith('.lip') and b!=q['id']]
    for q in sel: J+=[] if q['g'] in TOW and q['kind']=='slab' and q['id'].endswith('.street') else [dict(dict(a=q['id'],b=b,type=t_),**({'opt':1} if k_=='lean' else {})) for k_,t_ in (('clear','none'),('fix','fixed'),('pin','pin'),('lean','rest')) for b in q.get(k_) or () if b in have or b[-1]=='*']      # a name that ends in * means every piece of that name that is touched
    for nm,l in FX['land'].items():                                             # the rock a landing is bolted to
        fins=[p for p in out if p['id'].startswith(f'land.{nm}.') and p['kind']=='wall']
        if not fins: continue
        cx,cz=B[l['k']].at(l['s'],l['d'][1]+4.); hi=max(f['mid'][1]+f['size'][1]/2 for f in fins)-.6; out.append(dict(id=f'cliff.{nm}',kind='ground',mat='rock',mid=[cx,(hi-262)/2,cz],size=[7,hi+262,8],yaw=B[l['k']].yaw(l['s']))); top_=max(fins,key=lambda f:f['mid'][1]); J+=[dict(a=f['id'],b=f'cliff.{nm}',type='anchor' if f is top_ else 'pin') for f in fins if f['mid'][1]-f['size'][1]/2<hi]      # the top length of the pier is held back by strand anchors in the rock (sum in SKELETON.md); the rest by plain bolts
    for p in out:                                                               # open shop fronts, until their frames are drawn
        if p['kind']=='shell' and os.environ.get('FRONT')!='0': p['strength']=p.get('strength',1)*{'rc':1/1.8,'rc_old':1/1.8,'brick':1/1.8,'timber':1/1.6}.get(p.get('mat','rc'),1.)
    lost=[i for i in LEFT if '.haunch' not in i]
    if lost: raise SystemExit(f'teststand.py: {len(lost)} pieces are drawn and would not be tested: {lost[:8]}')
    if LEFT: print(f'   {len(LEFT)} haunches are drawn only: their decks are tested without them')
    fam=lambda b:str(b).split('.')[0].split(':')[0]; ties=collections.defaultdict(set); [ties['own mark'].add(p['id']) for p in out if p.get('anchor')]; [ties[fam(j['b'])].add(j['a']) for j in J if j['type']=='anchor']
    if ties: print('   BOLTED to the rock, each kind needs its sum by hand:',', '.join(f'{len(v)} by {k_} ({min(v)})' for k_,v in sorted(ties.items())))
    bars=[p['id'] for p in out if p.get('links')]
    if bars: print(f'   SHEAR BARS round the columns, to be drawn in the plan: {len(bars)} {bars[:12]}')
    other=[q for q in sel if q.get('raw') is not None]; got=sum(len(q['raw']) for q in other)
    if other: print(f'   NOT TESTED AS DRAWN: {len(other)} drawn pieces are tested as {got} others:',dict(collections.Counter(q['g'] for q in other).most_common(8)))
    sham=[p['id'] for p in out if p.get('firm') or p.get('hill')]
    if sham: raise SystemExit(f'teststand.py: only hills() may say what cannot move: {sham[:8]}')
    export.uncut=[dict(p) for p in out]; out,cut,over=hills(out,J); none=[k for k,n in cut.items() if not n]
    if cut: print(f'   {len(cut)} posts of rock are not wholly in the hill and were cut to it; {len(none)} of them reach their full height nowhere: {none[:6]}')
    if over: print(f'   NOT TESTED: {len(over)} posts of rock go down through the buried hall: {over[:6]}')
    heard(sel,out)
    return dict(name=name,units='m, kN',base=-262,wind=wind,edge=250,pieces=out,joints=J,over=over),notes
def pick(names):
    T={k:lambda k=k:[q for q in PC if q['g']==k] for k in TOW}
    if names=='all': return PC
    N=names.split(','); f=lambda g:any(g==n or g.startswith(n+'.') or (n.endswith('*') and g.startswith(n[:-1])) for n in N); return [q for q in PC if f(q['g'])]
def double(d,f):
    if f!=1:
        for p in d['pieces']:
            if p['kind']!='ground': K=core.KIND[p['kind']]; p['weight']=p.get('weight',(core.SHELL if p['kind']=='shell' else core.MAT)[p.get('mat',K['mat'])]['rho'])*f; p['live']=p.get('live',K['live'])*f
    return d
def hung(d,c0):
    """signs on arms, awnings, balconies, washing and roof huts are only drawn, but the wind finds them: their push ("sail", kN along x and z) goes on the piece that carries them"""
    got=np.zeros((len(d['pieces']),2)); np.add.at(got[:,0],c0.pc,c0.wx); np.add.at(got[:,1],c0.pc,c0.wz); tot=0.; no=0
    for i,p in enumerate(d['pieces']):
        s=(PID.get(p['id']) or {}).get('sail')
        if not s: continue
        g=list(p.get('gust',(1.,1.)))
        for a in (0,1):
            if got[i,a]>1e-3: g[a]+=s[a]/got[i,a]; tot+=s[a]
            else: no+=1
        p['gust']=g
    if tot or no: print(f'   wind on what hangs outside: {tot/1000:.1f} MN both ways together, {no} times no free face to put it on')
def set_wind(d,c0):
    """GUST=group: the wind before 22 December, one share for the whole run. RAW=1: the tester's own, on every free face. Otherwise each surface its own pressure (wind.py). WIND=1.2 is a fifth more."""
    k=float(os.environ.get('WIND','1')); got=[float(np.abs(c0.wx).sum()),float(np.abs(c0.wz).sum())]
    if os.environ.get('RAW')=='1': d['wind']=k; return 1.,got,got,[0,0]
    if os.environ.get('GUST')=='group': f,want,got=fair_wind(d); d['wind']=f*k; return f,want,got,[0,0]
    want,lost=wind.apply(d,c0); hung(d,c0); d['wind']=k; return 1.,[w*1000 for w in want],got,lost
def fair_wind(d):
    """The tester blows on every face nothing touches, also inside rooms and behind walls. This returns the factor that makes the whole push equal to full pressure on the outline seen from that side: 3.7 kPa at 500 m, a little less lower down, times the tester's own 1.3 or so for shape."""
    c=City(d,log=lambda *a:None); got=[float(np.abs(c.wx).sum()),float(np.abs(c.wz).sum())]; want=[0.,0.]; bands={}
    for p in d['pieces']:
        if p['kind']=='ground': continue
        if 'mid' in p: a=math.radians(p.get('yaw',0)); L,H,D=p['size']; x,y,z=p['mid']; ex,ez=abs(L*math.cos(a))/2+abs(D*math.sin(a))/2,abs(L*math.sin(a))/2+abs(D*math.cos(a))/2; parts=[(x-ex,x+ex,y-H/2,y+H/2,z-ez,z+ez)]
        else:
            u,v=np.array(p['from']),np.array(p['to']); w,h=p['size'][0],p['size'][-1]; n=max(1,int(abs(v[1]-u[1])/4)); rise=p.get('rise',0); parts=[]
            for m in range(max(n,8 if rise else 1)):
                N=max(n,8 if rise else 1); f0,f1=m/N,(m+1)/N; e,f=u+(v-u)*f0,u+(v-u)*f1; g0,g1=4*rise*f0*(1-f0),4*rise*f1*(1-f1); parts.append((min(e[0],f[0])-w/2,max(e[0],f[0])+w/2,min(e[1]+g0,f[1]+g1)-h,max(e[1]+g0,f[1]+g1),min(e[2],f[2])-w/2,max(e[2],f[2])+w/2))
        for x0,x1,y0,y1,z0,z1 in parts:
            for b in range(int(y0//2),int(math.ceil(y1/2))): bands.setdefault(b,[[],[]]); s=max(0,min(y1,2*b+2)-max(y0,2*b))/2; bands[b][0].append((z0,z1,s)); bands[b][1].append((x0,x1,s))
    for b,two in bands.items():
        qz=3.7*(min(max(2*b+1+262,2.5),500)/500)**.16*core.WIND_CF
        for k,iv in enumerate(two):
            iv.sort(); end=-1e9; tot=0.
            for u,v,s in iv:
                if v>end: tot+=(v-max(u,end))*s; end=v
            want[k]+=qz*tot*2
    f=[min(1.,w/g) if g else 1. for w,g in zip(want,got)]; return max(f),want,got
def feet_lost(d,c,uncut):
    """pieces that touched rock before the posts were cut to the hill and touch none now. They are judged as they stand, on air; this only names them, because a foot without a joint of its own would go unsaid"""
    f=lambda c:{c.pieces[y]['id'] for a,b in zip(c.pc[c.con['a']],c.pc[c.con['b']]) for x,y in ((a,b),(b,a)) if c.pieces[x]['kind']=='ground' and c.pieces[y]['kind']!='ground'}
    if sum(p['kind']=='ground' for p in uncut)==sum(p['kind']=='ground' for p in d['pieces']): return []
    return sorted(f(City(dict(d,pieces=[dict(p) for p in uncut],joints=[]),log=lambda *a:None))-f(c))
def touching(d,c):
    """Two things only the real contacts can tell. (1) Asked-for gaps ("none") between pieces that do not touch say nothing, and the tester counts each as an input error: they are taken out, so that an error that is left is a real one.
    (2) Each foot has its own block of rock, as high as that foot. A piece may stand only on its own block: the block of a higher neighbour beside it is not a wall to lean on, and rock drawn twice does not hold twice. The same for the blocks of rock that hold bolts."""
    for j in d['joints']:
        if j['b'][-1]=='*' and j['b'] not in c.index: j['wild']=1
    con=c.con; ids=[p['id'] for p in c.pieces]; t={(min(x,y),max(x,y)) for x,y in zip(c.pc[con['a']].tolist(),c.pc[con['b']].tolist())}; n=len(d['joints'])
    near={}
    for x,y in t: near.setdefault(ids[x],[]).append(ids[y]); near.setdefault(ids[y],[]).append(ids[x])
    air=[]; out=[]; plain={frozenset((j['a'],j['b'])) for j in d['joints'] if 'wild' not in j}
    for j in d['joints']:
        if 'wild' not in j: out.append(j); continue
        m=[b for b in near.get(j['a'],[]) if b.startswith(j['b'][:-1]) and b!=j['a'] and frozenset((j['a'],b)) not in plain]; out+=[dict(a=j['a'],b=b,type=j['type']) for b in m]
        if not m and j['type']!='none' and 'opt' not in j: c.err.append(f"{j['a']} should be cast to {j['b']} and touches none of them"); print('   NOT TOUCHING:',c.err[-1]); air.append(j['a']) if j['b'].startswith(('rock:','cliff.')) else None
    if air and os.environ.get('AIR')!='1': raise SystemExit(f'teststand.py: {len(air)} pieces should be cast to rock and there is no hill there, so there is no result: {air[:8]}. AIR=1 runs it all the same, for a look only')
    out=[j for j in out if 'opt' not in j or (j['a'] in c.index and j['b'] in c.index and tuple(sorted((c.index[j['a']],c.index[j['b']]))) in t)]; [j.pop('opt',0) for j in out]      # a hinge is asked for with every neighbour a street might have; only those it touches count
    d['joints']=out; n=len(out)
    d['joints']=[j for j in d['joints'] if not(j['type']=='none' and j['a'] in c.index and j['b'] in c.index and tuple(sorted((c.index[j['a']],c.index[j['b']]))) not in t)]; n-=len(d['joints']); said={(j['a'],j['b']) for j in d['joints']}|{(j['b'],j['a']) for j in d['joints']}; k=0
    for x,y in t:
        x,y=ids[x],ids[y]
        if y.startswith(('rock:','bolt.')): x,y=y,x
        if x.startswith('bolt.') and not y.startswith(('rock:','cliff.','bolt.')) and (x,y) not in said: d['joints'].append(dict(a=x,b=y,type='none')); k+=1; continue      # a block of rock for bolts holds only the piece it was asked for
        if x.startswith('rock:') and not y.startswith(('rock:','cliff.')) and x.split(':')[1]!=y and x.split(':')[1]!=y.rsplit('.jamb',1)[0] and (x,y) not in said: d['joints'].append(dict(a=x,b=y,type='none')); k+=1
    return n,k
FINER=dict(foundation=(1,1,1),column=(2,1,2),wall=(1,1,2),retaining=(1,1,2),slab=(1,1,1),beam=(1,2,2),stair=(1,2,2),bridge=(1,2,2),truss=(1,2,2),shell=(1.35,1.35,1.35))      # small blocks, times the fine size: along the piece, up, across
def fine(d):
    """FINE=1: small blocks, 3 m on everything that carries (FINE=2 means 2 m), 4 m in whole buildings. A block only ever gets smaller: a piece that asked for less keeps it. Until 22 December this set 6 m for all, which made pieces of 1 m coarser.
    One exception, the same in every lane: a pad with a pinned foot that reaches out no more than its own depth past that foot stays one block. A wider one is cut up like everything else, and its pin needs a stout plinth of one block cast on the pad (pins() stops the run if it has none). Pads kept whole need their sum by hand: pressure under them, bearing and bursting under the pin. The run names them."""
    f=float(os.environ.get('FINE','1')); f=3. if f==1 else f; I={p['id']:p for p in d['pieces']}; whole=set()
    c=City(json.loads(json.dumps(d)),log=lambda *a:None); K=core.KIND
    for j in np.flatnonzero((c.jt==1)&c.outer&~c.earth&~c.cab):
        for me,o in ((c.ja[j],c.jb[j]),(c.jb[j],c.ja[j])):
            p,i=c.pieces[c.pc[me]],c.pc[me]
            if p['kind']!='foundation' or c.isground[o]: continue
            R=c.rot[me]; l=(c.jp[j]-c.pcen[i])@R; hw=[.5*(abs(c.jf[j,1]@R[:,a])*c.w1[j]+abs(c.jf[j,2]@R[:,a])*c.w2[j]) for a in (0,2)]; S=c.psize[i]
            if max(S[0]/2-abs(l[0])-hw[0],S[2]/2-abs(l[2])-hw[1])<=S[1]+.05: whole.add(p['id'])
    for p in d['pieces']:
        k=p['kind']
        if k in FINER and p['id'] not in whole:
            own=p.get('cell',core.KIND[k]['cell']); own=(own,)*3 if isinstance(own,(int,float)) else own; p['cell']=[float(min(o,f*m)) for o,m in zip(own,FINER[k])]
        elif k=='arch' and math.dist(p['from'],p['to'])/int(p.get('parts',10))>3.8: p['parts']=2*int(p.get('parts',10))      # half as long, but not under 1.9 m
    fine.whole=sorted(whole); return d
DECKS=('bridge','truss','stair','slab','beam')      # what reaches out and would hang by its end alone
def pins(c):
    """A pin turns freely only if it touches one block on each side. Over four blocks it is four pins with a lever between them, 70 to 80% of a clamp, so a frame that must fall stays up. A row of blocks along the axis is still a hinge that turns one way: allowed under a wall along its length, and under a beam, deck, arch, stair or slab across its length, along the beam it lies on, and between two slabs along the edge they share.
    Returns [(piece, piece, joints, how far apart in m)] of every pin that breaks this. A wall held to the rock behind it at several heights has ties, not a hinge: those are listed by themselves (pins.tied) and are no error, but the wall is then held against turning. The end of a deck or beam in rock is no such wall: several blocks deep and wide it would stand by its end alone, so it is refused like any other."""
    J=np.flatnonzero((c.jt==1)&c.outer&~c.cab); by={}; bad=[]; pins.tied=[]
    for j in J: by.setdefault((min(c.pc[c.ja[j]],c.pc[c.jb[j]]),max(c.pc[c.ja[j]],c.pc[c.jb[j]])),[]).append(j)
    for (x,y),js in by.items():
        if len(js)<2: continue
        P=c.jp[js]; P=P-P.mean(0); w,v=np.linalg.eigh(P.T@P); far=float(np.linalg.norm(P,axis=1).max()*2)
        if far<.05: continue
        flat=max(abs(c.jf[j][0][1]) for j in js)<.3
        earth=[c.pieces[i]['kind']=='ground' for i in (x,y)]; other=c.pieces[y if earth[0] else x]
        if any(earth) and c.pieces[x if earth[0] else y].get('firm'): continue      # firm rock is a clamp on purpose
        if flat and earth[0]!=earth[1] and other['kind'] not in DECKS: pins.tied.append((c.pieces[x]['id'],c.pieces[y]['id'],len(js),round(far,1))); continue      # a wall held to the rock behind it at several heights: ties, not a hinge
        ok=False
        if w[1]<=.02*max(w[2],1e-9):                                            # they lie in one line
            if flat and abs(v[1,2])<.3 and all(c.pieces[i]['kind'] in ('slab','bridge','beam','stair','truss') for i in (x,y)): continue      # two slabs or decks end to end, hinged along the edge they share
            for i in (x,y):
                k=c.pieces[i]['kind']; S=c.psize[i]; b=np.flatnonzero(c.pc==i)[0]; along=abs(v[:,2]@c.rot[b][:,0 if S[0]>=S[2] else 2])
                if k in ('wall','retaining') and along>.95 or k in ('beam','bridge','truss','stair','slab','arch') and along<.3 and abs(v[1,2])<.3 or k=='beam' and not flat and along>.95: ok=True      # the last: a deck that lies along the top of a beam, square to it or not
        if not ok: bad.append((c.pieces[x]['id'],c.pieces[y]['id'],len(js),round(far,1)))
    return bad
END=.3      # m. The pins of one end may lie this far apart in height. Judged by the tester's maker, not measured
def ends(c):
    """The same rule for the END of a deck, truss, stair, slab or beam, over all pieces it touches there together. A deck set across the seam between two storeys has one pin on the wall below and one on the wall above: pair by pair each looks right, and together they clamp it. So all pins of one end must lie within END of each other in height. What only rests counts too, where there is a pin besides: a pin above and a rest below are a clamp as well. An end that is also cast to something, or that sits in firm rock, is a clamp on purpose, and there the tester checks its bending.
    Returns [(piece, what it is pinned to, joints, how far apart in height)]"""
    J=np.flatnonzero(c.outer&~c.cab&~c.lean); by={}; bad=[]
    for j in J:
        for me,it in ((c.pc[c.ja[j]],c.pc[c.jb[j]]),(c.pc[c.jb[j]],c.pc[c.ja[j]])):
            if c.pieces[me]['kind'] not in DECKS or me==it: continue
            R=c.prot[me]; l=(c.jp[j]-c.pcen[me])@R; S=c.psize[me]; a=0 if S[0]>=S[2] or c.pieces[me]['kind']!='slab' else 2; nrm=np.abs(c.jf[j,0]@R)
            if c.pieces[me]['kind']=='slab': o=0 if nrm[0]>=nrm[2] else 2; a=o if max(nrm[0],nrm[2])>.7 else max((0,2),key=lambda q:abs(l[q])/S[q])      # a slab has four ends, a deck two
            if abs(l[a])<S[a]/2-max(.6,.12*S[a]): continue      # along its way, not at its end
            by.setdefault((me,a,l[a]>0),[]).append((j,it))
    for (me,_,_),q in by.items():
        if any(c.jt[j]==0 for j,_ in q) or any(c.pieces[i].get('firm') for _,i in q): continue
        if not any(c.jt[j]==1 for j,_ in q): continue      # it only lies there
        y=[float(c.jp[j,1]) for j,_ in q]
        if max(y)-min(y)>END: bad.append((c.pieces[me]['id'],' + '.join(sorted({c.pieces[i]['id'] for _,i in q})),len(q),round(max(y)-min(y),1)))
    return bad
def pincheck(d,c):
    """names every pin that is not one, and stops: such a run is kinder than the truth. PINS=1 runs it all the same, for a look only"""
    bad=pins(c); two={(a,b) for a,b,*_ in bad}|{(b,a) for a,b,*_ in bad}; bad+=[q for q in ends(c) if (q[0],q[1]) not in two]; n=int(((c.jt==1)&c.outer&~c.cab).sum())
    if pins.tied: print(f'   TIED TO THE ROCK at several heights, so held against turning: {len(pins.tied)}',[a if not a.startswith(('rock','cliff')) else b for a,b,_,_ in pins.tied[:8]])
    if not bad: print(f'   pins: {n} joints, each on one block or along its axis'); return
    print(f'   NOT PINS: {len(bad)} pins lie on several blocks or at several heights and hold like clamps:',', '.join(f'{a} on {b} ({m} joints, {w} m)' for a,b,m,w in bad[:12]))
    if os.environ.get('PINS')!='1': raise SystemExit(f'teststand.py: {len(bad)} pins hold like clamps, so there is no result. Give each one block on both sides (a plinth on a wide pad), and give the end of a deck pins at one height only, also where it meets two pieces one above the other. If the end is meant to be clamped, draw it so: fix=[...] to a piece strong enough to take it, and the tester checks its bending. PINS=1 runs it all the same, for a look only')
def slivers(c,part=.25):
    """Joints much narrower than both blocks they join: two pieces cut on lines that do not meet. Such a sliver can read as the worst spot of a whole wall. Returns [(piece, piece, width, share of the narrower block)], worst first. A warning only"""
    J=np.flatnonzero(c.outer&~c.cab&~c.lean&~c.isground[c.ja]&~c.isground[c.jb]); out=[]
    for a,w in ((1,c.w1),(2,c.w2)):
        d=c.jf[J,a]; e=[2*(np.abs(np.einsum('nxk,nx->nk',c.rot[b[J]],d))*c.half[b[J]]).sum(1) for b in (c.ja,c.jb)]; m=np.minimum(*e); k=np.flatnonzero((w[J]<part*m)&(m>.6)); out+=[(c.pieces[c.pc[c.ja[J[i]]]]['id'],c.pieces[c.pc[c.jb[J[i]]]]['id'],round(float(w[J[i]]),2),round(float(w[J[i]]/m[i]),2)) for i in k]
    return sorted(set(out),key=lambda t:t[3])
def slender(c,r,rep):
    """Pieces that lean and are pushed over further by the weight they carry. The growth figure is 0 for a stiff piece and 1 for one that buckles. core.py stops adding up the leaning too early: it misses 3% at 0.5, 9% at 0.62 and 59% at 0.9 (measured by the tester's maker). So the sway part of the load must still be held when it is multiplied by 1/(1-figure^5). Here ALL of the load is multiplied, which is more than is asked for: a piece still under 100% needs no further sum. Returns [(piece, figure, load in %, load so multiplied)], worst first"""
    g=np.zeros(len(c.pieces)); k=r.alive&~c.isground; np.maximum.at(g,c.pc[k],np.maximum(r.rho,r.sway)[k]); load={q['id']:q['load'] for q in rep}
    return sorted(((c.pieces[i]['id'],float(g[i]),load.get(c.pieces[i]['id'],0.),load.get(c.pieces[i]['id'],0.)/max(1-min(g[i],.999)**5,1e-3)) for i in np.flatnonzero(g>.5)),key=lambda t:-t[1])
def tester_is():
    """the commit of the core.py that judges, for the line with the number"""
    import subprocess
    f=os.path.abspath(core.__file__); g=lambda *a:subprocess.run(['git','-C',os.path.dirname(f),*a],capture_output=True,text=True).stdout.strip()
    return (g('log','-1','--format=%h','--',f) or 'unknown')+(' with open changes' if g('status','--porcelain','--',f) else '')
def people(d):
    """the crowd of a house, block by block: each carries the people of its own floors. The tester puts 'live' on the plan of every block, so a house cut in three over its height would hold three times its people"""
    h={p['id']:p for p in d['pieces'] if p.get('home')}
    if h:
        c=City(json.loads(json.dumps(d)),log=lambda *a:None)
        for i,q in enumerate(c.pieces):
            if q['id'] in h: b=np.flatnonzero(c.pc==i); h[q['id']]['live']=h[q['id']]['home']/max(1,round(float(c.psize[i][1])/float(2*c.half[b[0],1])))
        print(f'   houses whose people can go out: {len(h)}')
    return d
def blocks(d):
    """how many blocks the tester makes of every piece"""
    c=City(json.loads(json.dumps(d)),log=lambda *a:None); return {p['id']:(p['kind'],int(n)) for p,n in zip(c.pieces,np.bincount(c.pc,minlength=len(c.pieces)))}
def finer(d):
    """fine(), and the proof that it is finer: both counts for each kind of piece. No result if any piece has fewer blocks than before"""
    a=blocks(d); d=fine(d); b=blocks(d); n=collections.defaultdict(lambda:[0,0]); less=[]
    for i,(k,m) in a.items():
        if k!='ground': n[k][0]+=m; n[k][1]+=b[i][1]; less+=[i] if b[i][1]<m else []
    print('   SMALL BLOCKS, before and after:',', '.join(f'{k} {x} {y}' for k,(x,y) in sorted(n.items())))
    if fine.whole: print(f'   KEPT WHOLE under a pin, needs its sum by hand: {len(fine.whole)} {fine.whole[:12]}')
    if less: raise SystemExit(f'teststand.py: {len(less)} pieces got bigger blocks in the fine run: {less[:8]}. No result')
    return d
def gave(r):
    """joints that broke although both sides still stand, pair by pair, with the load at which they broke. The list of the hardest joints can't show them when nothing falls: it is read after the last round, when they are off and their load has moved. The same count as strikes.torn() in collapse-fast. all: nothing is left of that connection"""
    if not hasattr(r,'seen_broke'): return []
    c=r.c; I=[p['id'] for p in c.pieces]; up=r.alive|c.held; b=r.broke&up[c.jb]&(c.earth|up[c.ja]); name=lambda j:('rock' if c.earth[j] else I[c.pc[c.ja[j]]],I[c.pc[c.jb[j]]]); n={}
    for j in np.flatnonzero(b): n.setdefault(name(j),[]).append(j)
    of=collections.Counter(k for k in map(name,range(c.nj)) if k in n) if n else {}; out=[]
    for k,js in n.items(): h=max(js,key=lambda j:r.seen_broke[j]); out.append(dict(a=k[0],b=k[1],gave=len(js),of=of[k],all=len(js)==of[k],load=round(100*float(r.seen_broke[h])),round=int(min(r.seen_when[j] for j in js)),why=core.WHY.get(int(r.seen_how[h]),'?')))
    return sorted(out,key=lambda q:(-q['all'],-q['load']))
def run(names,blast=None,v=0,sel=None,name=None,tester=None):
    """tester: None for the repaired one, which decides, or the stand module of collapse-fast for a quick look"""
    sel=[json.loads(json.dumps(q)) for q in (sel or pick(names))]; d,notes=export(sel,name or names); have={q['id'] for q in sel}; miss=sorted({o for q in sel for o in q['on'] if o!='rock' and o not in have})
    small=os.environ.get('FINE','0') not in ('','0')
    if small: d=finer(d)
    d=people(d)
    c0=City(json.loads(json.dumps(d)),log=lambda *a:None); gaps=touching(d,c0); lone=feet_lost(d,c0,export.uncut); pincheck(d,City(json.loads(json.dumps(d)),log=lambda *a:None)); fw,want,got,lost=set_wind(d,c0); d=double(d,float(os.environ.get('LOAD','1'))); empty=os.environ.get('EMPTY')=='1'
    if empty:
        for p in d['pieces']: p['live']=0.
    t=time.time()
    if tester: r=tester.run(d,blast,threads=int(os.environ.get('THREADS','4'))); s=r.summary(); err=r.err; nb,nj=s['blocks'],s['joints']; near=r.near_miss; push=rockpush=None
    else: c=wind.put(City(d,log=lambda *a:None)); push=[float(np.abs(w[~c.isground]).sum())/1000 for w in (c.wx,c.wz)]; rockpush=[float(np.abs(w[c.isground]).sum())/1000 for w in (c.wx,c.wz)]; r=Watched(c,blast=blast,log=lambda *a:None,**({'max_rounds':int(os.environ['ROUNDS'])} if os.environ.get('ROUNDS') else {})).go()
    if os.environ.get('LOOK')=='1': print('   FIRST LOADS ONLY, for a readout (lines.py). No verdict'); return None
    if getattr(r,'stopped',False) or (tester and any('NOT FINISHED' in str(e) for e in err)): raise SystemExit(f'NOT FINISHED: {name or names} was cut off at its round limit. No verdict, and no count')
    if not tester: s=r.summary(); err=c.err; nb,nj=c.nb,c.nj; near=core.near_miss(c,r)
    err=[*err,*(e for e in c0.err if 'touches none' in e)]; crowd=[e for e in err if re.search(r'\blive\b',e)]; err=[e for e in err if e not in crowd]; rep=r.report(); print(f'== {name or names}: {len(d["pieces"])} pieces, {nb} blocks, {nj} joints; feet not fully on ground: {len(notes)} {notes[:4]}; input errors {len(err)} {err[:3]}; {gaps[0]} asked-for gaps were gaps already, {gaps[1]} leanings on the rock of another foot taken away',flush=True)
    if empty: print(f'   EMPTY STREETS: no crowd anywhere, and {sum(1 for p in d["pieces"] if p.get("home"))} houses empty; every other house is full, its people are in its weight. In the storm that is worse for feet that lift or slide. A part stands in the wind only if this run and the one with the full crowd both end at 0')
    if not tester: z_=strips(c); print(f'   short upright seams in round towers: {len(z_)} {z_[:4]}')
    if crowd: print(f'   PEOPLE AT HOME, not input errors: {len(crowd)} {crowd[:4]}')
    if lone: print(f'   ON AIR: {len(lone)} pieces lose their rock when it is cut to the hill: {lone[:8]}')
    if miss: print(f'   WRONG CHOICE OF PARTS? leaned on but not in the test: {len(miss)} {miss[:6]}')
    print(f'   wind {want[0]/1000:.1f} and {want[1]/1000:.1f} MN on the outline (the tester alone would push {max(got)/1000:.0f}), {"one share for all" if os.environ.get("GUST")=="group" else "each surface its own"}, factor {d["wind"]:.2f}, not placed {max(lost):.1f}, really pushed {'not told' if push is None else ' and '.join(f'{v:.1f}' for v in push)} MN (and {'' if rockpush is None else ' and '.join(f'{v:.1f}' for v in rockpush)} on the hill itself, which cannot move), load x{os.environ.get("LOAD","1")}'); print(f"   fell {s['fell']} of {s['of']} blocks ({s['share']*100:.1f}% by volume), blown {s['blown']}, rounds {s['rounds']}, {'fast' if tester else 'repaired'} tester, {time.time()-t:.0f} s",flush=True)
    lean=None if tester else 'DROPPED' if np.array_equal(r.u,r.lin) or getattr(r,'unleaned',np.zeros(1,bool)).any() else 'counted'      # what a leaning building's own weight adds. core.py adds it up to its end for each building by itself (65e525fe); where that has no end, the building is judged without it and marked in r.unleaned
    print('   leaning load: '+("not told by the quick tester" if tester else 'counted in the last round' if lean=='counted' else f'DROPPED in the last round for {int(r.unleaned.sum())} blocks, so a zero is open: '+', '.join(sorted({c.pieces[c.pc[k]]["id"] for k in np.flatnonzero(r.unleaned)})[:8])))
    if not tester:
        w=slender(c,r,rep); print(f'   slender, growth figure over 0.5: {len(w)} pieces'+(', '+str(sum(g>.6 for _,g,*_ in w))+' over 0.6 (too slender for a real building: a brace, a tie or a thicker leg)' if w else ''),[f'{i} {g:.2f}, at {l:.0f}%, at most {m:.0f}% with all its leaning' for i,g,l,m in w[:None if v else 12]],flush=True)
    sl=slivers(c0); worst={q['id'] for q in sorted(rep,key=lambda q:-q['load'])[:12]}; print(f'   slivers, joints under a quarter as wide as their blocks: {len(sl)}',[f'{a} | {b} {w} m' for a,b,w,_ in sl[:4]],('AMONG THE HARDEST PIECES: '+', '.join(sorted({f'{a} | {b} {w} m' for a,b,w,_ in sl if a in worst or b in worst})[:6])) if any(a in worst or b in worst for a,b,_,_ in sl) else '')
    gv=[] if tester else gave(r); m_=12 if v<2 else 60
    if not tester: print(f'   GAVE ALTHOUGH BOTH SIDES STAND: {sum(q["gave"] for q in gv)} joints in {len(gv)} places, {sum(q["all"] for q in gv)} of them whole connections. They are NOT in the list of the hardest joints',[f'{q["a"]} | {q["b"]}: {q["gave"]} of {q["of"]}{" ALL" if q["all"] else ""}, {q["load"]}% in round {q["round"]}, {q["why"]}' for q in gv[:m_]],f'AND {len(gv)-m_} MORE PLACES, the hardest at {max(q["load"] for q in gv[m_:])}%' if len(gv)>m_ else '',flush=True)
    if not s['fell'] and not small: print('   BIG BLOCKS ONLY, NOT PROVED: big blocks hide what bends inside them. Look with small ones (fine=1) at what fails first')
    if s['fell'] and small: print('   SMALL BLOCKS ARE TOO STRICT to be a verdict: the outermost joint breaks first, where in truth the bars yield and the whole width carries. Look at what fails first and sum it by hand over its whole section')
    down=[q for q in rep if q['fell']>0]; print('   fallen by group:',collections.Counter(q['id'].rsplit('.',1)[-1].rstrip('0123456789') if len(names.split(','))==1 else SP(q['id'])[0] for q in down).most_common(8))
    if v:
        for q in sorted(down,key=lambda q:(q['round'],-q['load']))[:14*v]: print('     r',q['round'],q['id'],round(q['load']),q['limit'],'|',q['reason'])
        print('   near misses:',len(near),(list(near.items()) if isinstance(near,dict) else list(near))[:5])
    hot=sorted([q for q in rep if q['load']>=60],key=lambda q:-q['load']); print('   over the working limit (60%):',len(hot),'over 100%:',sum(q['load']>=100 for q in hot),[(q['id'],round(q['load']),q['limit']) for q in hot[:5 if v<2 else 40]],flush=True)
    return dict(name=name or names,**{k:s[k] for k in('fell','of','blown','share','rounds')},pieces=len(d['pieces']),blocks=nb,fallen=[q['id'] for q in down],hot=[(q['id'],round(q['load']),q['limit']) for q in hot[:30]],gave=gv,nhot=len(hot),errors=len(err),untested=d.get('over',[]),onair=lone,lean=lean,empty=empty,feet=None if tester else feet(r),tester=None if tester else tester_is())
if __name__=='__main__':
    b=None
    if '--blast' in sys.argv: v=[float(x) for x in sys.argv[sys.argv.index('--blast')+1].split(',')]; b=(v[:3],v[3])
    res=[run(p,b,'-v' in sys.argv) for p in sys.argv[1].split('+')]; json.dump(res,open(HERE+'/res.json','w'),default=str)
