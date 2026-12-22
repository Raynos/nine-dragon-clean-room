"""The upper city's own careful test, written round TESTER-FAULTS.md. The tester itself is not touched: this only sends it fairer pieces, then checks by itself what it does not check.
   python careful.py "groups" ["groups" ...] [load=2] [crowd=x+|x-|z+|z-] [old=1]     groups of the skeleton may be named too: "u.bridge*,arch"
The verdict comes from the fast tester, or from the old one with old=1. Neither is proof (see TESTER-FAULTS.md). The checks after it come from the old tester's first round.
No piece is ever turned into rock. A piece that stands on something not named is reported as MISSING, and the run is then worth nothing.
What it does before the run:  a group whose parts do not touch is split in two names (5) | struts cut at 1 m, rafts at 2 m (9, 18) | no big cells of ours (7) | crowd on one side (17)
What it checks after:         whole buildings on a slab or raft at their true strength (8) | punching (20) | rock that is drawn where there is none (1, 2) | decks drawn as walls or feet (7) | twins in one place (22)"""
import sys,os,copy,collections,math,json; import numpy as np
sys.dont_write_bytecode=True; os.environ.setdefault('VECLIB_MAXIMUM_THREADS','5')
ARGS=[a for a in sys.argv[1:] if '=' not in a]; [os.environ.__setitem__(a.split('=')[0].upper(),a.split('=',1)[1]) for a in sys.argv[1:] if '=' in a]
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists()); sys.path.append(os.environ.get('FASTDIR',_ROOT+'/collapse-fast'))
import stand, teststand as T, core, mytest as M
from ground import ground,B,inv,height
LOAD=lambda:float(os.environ.get('LOAD','1')); mine=lambda i:i.startswith(('u.','bolt.','siderock'))
def obb(p):
    if 'from' in p: A,C=np.array(p['from'],float),np.array(p['to'],float); d=C-A; L=math.hypot(d[0],d[2]); r=p.get('rise',0); return ((A[0]+C[0])/2,(A[2]+C[2])/2,L/2+.2,p['size'][0]/2,math.atan2(-d[2],d[0]) if L>1e-6 else 0.,min(A[1],C[1])-p['size'][-1],max(A[1],C[1])+r)
    x,y,z=p['mid']; L,H,D=p['size']; return (x,z,L/2,D/2,math.radians(p.get('yaw',0)),y-H/2,y+H/2)
def touch(p,q,e=.13):
    if p[5]>q[6]+e or q[5]>p[6]+e: return False
    dx,dz=q[0]-p[0],q[1]-p[1]
    for a in (p[4],p[4]+math.pi/2,q[4],q[4]+math.pi/2):
        ux,uz=math.cos(a),-math.sin(a); r=sum(h*abs(math.cos(b)*ux-math.sin(b)*uz) if k==0 else h*abs(math.sin(b)*ux+math.cos(b)*uz) for hx,hz,b in ((p[2],p[3],p[4]),(q[2],q[3],q[4])) for k,h in ((0,hx),(1,hz)))
        if abs(dx*ux+dz*uz)>r+e: return False
    return True
def split_groups(d):
    G=collections.defaultdict(list); n=0
    for p in d['pieces']:
        if p['kind']!='ground' and p.get('group'): G[p['group']].append(p)
    for g,L in G.items():
        if len(L)<2: continue
        O=[obb(p) for p in L]; c=np.array([(o[0],o[1]) for o in O]); r=np.array([math.hypot(o[2],o[3]) for o in O]); par=list(range(len(L)))
        def root(i):
            while par[i]!=i: par[i]=par[par[i]]; i=par[i]
            return i
        for i in range(len(L)):
            for j in np.nonzero(np.hypot(c[i+1:,0]-c[i,0],c[i+1:,1]-c[i,1])<r[i+1:]+r[i]+.2)[0]+i+1:
                if root(i)!=root(int(j)) and touch(O[i],O[j]): par[root(i)]=root(int(j))
        rs={}; [rs.setdefault(root(i),len(rs)) for i in range(len(L))]
        if len(rs)>1:
            n+=len(rs)-1
            for i,p in enumerate(L): p['group']=f'{g}#{rs[root(i)]}'
    return n
def cut(d):
    ns=nr=nc=0
    for p in d['pieces']:
        if p['kind']=='ground': continue
        own=mine(p['id'])
        if own and p.pop('cell',None) is not None: nc+=1
        if p['kind']=='beam' and 'from' in p and max(p['size'])<1.3: p['cell']=[1.,1e9,1e9]; ns+=1
        if p['kind']=='foundation' and own and min(p['size'][0],p['size'][2])>2.2: p['cell']=[2.,1e9,2.]; nr+=1
    return ns,nr,nc
def crowd(d,side):
    """people only on one side of each group's middle: every deck is cut at the middle first, so half a floor can be empty"""
    ax=0 if side[0]=='x' else 2; sg=1 if side[1]=='+' else -1; G=collections.defaultdict(list); f=lambda p:p['mid'][ax] if 'mid' in p else (p['from'][ax]+p['to'][ax])/2
    for p in d['pieces']:
        if p['kind']!='ground' and p.get('live',core.KIND[p['kind']]['live']): G[p['group'].split('#')[0]].append(p)
    n=0
    for L in G.values():
        m=np.mean([f(p) for p in L])
        for p in L:
            if (f(p)-m)*sg<-.01: p['live']=0.; n+=1
    return n
def honest_rock(d,sel):
    """rock the export has put where the hill is not. The top of each lump against the real hill (the exact shape, not the 2 m grid) at 25 points: how much of its top hangs in the air"""
    bad=[]; Q=[p for p in d['pieces'] if p['kind']=='ground' and 'mid' in p]
    if not Q: return bad
    U,V=np.meshgrid(np.linspace(-.9,.9,5),np.linspace(-.9,.9,5)); X,Z,Y=[],[],[]
    for p in Q: x,z,a,b,y,_,top=obb(p); X.append(x+U.ravel()*a*math.cos(y)+V.ravel()*b*math.sin(y)); Z.append(z-U.ravel()*a*math.sin(y)+V.ravel()*b*math.cos(y)); Y.append(top)
    h=height(np.array(X),np.array(Z))[0]
    for p,g,t in zip(Q,h,Y):
        air=(t-g>1.7).mean()
        if air>.3: bad.append((p['id'],round(t,1),round(float(np.median(g)),1),f'{air*100:.0f}% in the air'))
    return bad
def trim_rock(d):
    """cut every upright lump of rock back to where the real hill is. What is left has at least 0.25 m each way, or it goes, and its joints with it"""
    Q=[p for p in d['pieces'] if p['kind']=='ground' and 'mid' in p]; n=13; t=(np.arange(n)+.5)/n*2-1; U,V=np.meshgrid(t,t); X,Z=[],[]; gone=set(); cutn=0
    if not Q: return 0,0
    O=[obb(p) for p in Q]
    for x,z,a,b,y,_,top in O: X.append(x+U.ravel()*a*math.cos(y)+V.ravel()*b*math.sin(y)); Z.append(z-U.ravel()*a*math.sin(y)+V.ravel()*b*math.cos(y))
    h=height(np.array(X),np.array(Z))[0]
    for p,o,g in zip(Q,O,h):
        if p['id'].startswith(('siderock',)): continue
        ok=(g>=o[6]-1.2).reshape(n,n)                    # rows run along v, columns along u
        if ok.all(): continue
        r0,r1,c0,c1=0,n,0,n                              # drop the worst edge row or column until the rest is rock
        while r1>r0 and c1>c0 and not ok[r0:r1,c0:c1].all():
            e=[(ok[r0,c0:c1].mean(),0),(ok[r1-1,c0:c1].mean(),1),(ok[r0:r1,c0].mean(),2),(ok[r0:r1,c1-1].mean(),3)]; k=min(e)[1]; r0+=k==0; r1-=k==1; c0+=k==2; c1-=k==3
        L,H,D=p['size']; nl,nd=L*(c1-c0)/n,D*(r1-r0)/n; cutn+=1
        if nl<.25 or nd<.25: gone.add(p['id']); continue
        u,v=((c0+c1)/n-1)*L/2,((r0+r1)/n-1)*D/2; y=o[4]; p['mid']=[p['mid'][0]+u*math.cos(y)+v*math.sin(y),p['mid'][1],p['mid'][2]-u*math.sin(y)+v*math.cos(y)]; p['size']=[nl,H,nd]
    d['pieces']=[p for p in d['pieces'] if p['id'] not in gone]; d['joints']=[j for j in d['joints'] if j['a'] not in gone and j['b'] not in gone]; return cutn,len(gone)
def statics(sel):
    """things to see before any run"""
    o=[]; dup=[]
    Q=[q for q in sel if q.get('own')=='upper']; 
    for q in Q:
        L,H,D=q['size']; 
        if q['kind']=='wall' and H<.35*min(L,D): o.append(('deck drawn as a wall',q['id']))
        if q['kind']=='foundation' and 'rock' not in q['on']: o.append(('foundation not on rock',q['id']))
        if q['kind']=='foundation' and H<.12*min(L,D): o.append(('thin wide foundation',q['id'],[round(v,1) for v in q['size']]))
        if q['kind'] in ('slab','beam') and min(q['size'])<.15: o.append(('thinner than 0.15 m',q['id'],round(min(q['size']),2)))
    seen=collections.defaultdict(list)
    for q in Q: seen[tuple(round(v,1) for v in (*q['c'],*q['size']))].append(q['id'])
    dup=[v for v in seen.values() if len(v)>1]; return o,dup
def after(c,r):
    """what the tester leaves out. Use of each joint in the first round, at the strength it really has"""
    f=r.first; Q=f['Q']; use,why=f['use'],f['why']; sh=c.kid['shell']; pid=lambda b:c.pieces[c.pc[b]]['id']; out=[]
    j=np.flatnonzero(c.outer & ~c.earth & (np.abs(c.jf[:,0,1])>.7)); a,b=c.ja[j],c.jb[j]; s=(c.bkind[a]==sh)!=(c.bkind[b]==sh); j=j[s]; seats=[]
    for k in j:
        A,B_=int(c.ja[k]),int(c.jb[k]); S=A if c.bkind[A]==sh else B_; plan=4*c.half[S,0]*c.half[S,2]
        if c.area[k]<.5*plan: continue                    # a small bearing: four times is fair
        ft=c.mat[S,1]; N=max(abs(Q[0,k,0])+r.ws*max(abs(Q[1,k,0]),abs(Q[2,k,0])),0); M1=abs(Q[0,k,4])+r.ws*max(abs(Q[1,k,4]),abs(Q[2,k,4])); M2=abs(Q[0,k,5])+r.ws*max(abs(Q[1,k,5]),abs(Q[2,k,5])); w1,w2=c.w1[k],c.w2[k]; p=N/c.area[k]+6*(M1/(w1*w2**2)+M2/(w2*w1**2)); seats.append((round(100*p/ft),pid(A),pid(B_)))
    seats.sort(key=lambda q:-q[0]); punch=[]; col=c.kid['column']; sl=c.kid['slab']; k_=np.flatnonzero(c.outer & ~c.earth & (np.abs(c.jf[:,0,1])>.7))
    acc=collections.defaultdict(float)
    for k in k_:
        A,B_=int(c.ja[k]),int(c.jb[k]); ks={int(c.bkind[A]),int(c.bkind[B_])}
        if ks!={col,sl}: continue
        C_,S=(A,B_) if c.bkind[A]==col else (B_,A); acc[(C_,int(c.pc[S]))]+=Q[0,k,0]*(1 if C_==A else -1)
    for (C_,S),N in acc.items(): t=c.pieces[S]['size'][1]; u=2*(2*c.half[C_,0]+2*c.half[C_,2]+2*t); punch.append((round(100*abs(N)/(u*t)/830),pid(C_),c.pieces[S]['id']))
    punch.sort(key=lambda q:-q[0]); return seats,punch
def run(names,quiet=False):
    sel=[copy.deepcopy(q) for q in T.pick(names)]; ids={q['id'] for q in sel}
    if not sel: print('== nothing called',names); return None
    miss=sorted({o for q in sel for o in q['on'] if o!='rock' and o not in ids}); empty=[n for n in names.split(',') if not T.pick(n)]; d,notes=T.export(sel,names); M.bolts(sel,d); M.beachrock(sel,d); tr=trim_rock(d); ns,nr,nc=cut(d); sp=split_groups(d)
    if LOAD()!=1: heavier(d,LOAD())
    side=os.environ.get('CROWD'); off=crowd(d,side) if side else 0; w=M.fair(d); d['wind']=w*float(os.environ.get('WIND','1')); bad=honest_rock(d,sel); o,dup=statics(sel)
    c=core.City(d,log=lambda *a:None); old=os.environ.get('OLD')=='1'; r=core.Run(c,log=lambda *a:None,**({} if old else dict(max_rounds=1))).go()
    if old: s=r.summary(); rep=r.report()
    else: a_=stand.run(d,threads=5); s=a_.summary(); rep=a_.report()
    dn=[q for q in rep if q["fell"]>0]; hot=sorted([q for q in rep if q['load']>=60 and not q['fell']],key=lambda q:-q['load']); own=[q for q in dn if mine(q['id'])]; seats,punch=after(c,r)
    print(f"== {names} | {'old' if old else 'fast'} tester | load x{LOAD():g} crowd {side or 'everywhere'} | pieces {len(sel)} of mine {sum(q.get('own')=='upper' for q in sel)}, blocks {s['of']}, wind x{w:.2f} | cut: struts {ns} rafts {nr} cells {nc}; names split {sp}, rock trimmed {tr[0]} gone {tr[1]}\n   FELL {s['fell']} (mine {sum(q['fell'] for q in own)}) rounds {s['rounds']} | over 60%: {len(hot)} | building feet over 100%: {sum(q[0]>=100 for q in seats)}, over 60%: {sum(q[0]>=60 for q in seats)} | punching over 100%: {sum(q[0]>=100 for q in punch)}",flush=True)
    if miss: print('   MISSING UNDERNEATH',len(miss),miss[:5])
    if empty: print('   NO SUCH GROUP',empty)
    if c.err: print('   input errors',len(c.err),c.err[:3])
    if quiet: return s,dn,hot,seats
    for q in sorted(dn,key=lambda q:(q['round'],-q['load']))[:8]: print('     r',q['round'],q['id'],round(q['load']),q['limit'],'|',q['reason'][:80])
    if dn: print('     lost by building:',dict(collections.Counter('.'.join(q['id'].split('.')[:2]) for q in dn).most_common(10)))
    if hot: print('     hot:',[(q['id'],round(q['load']),q['limit']) for q in hot[:6]])
    u=r.first['use']; cu=r.first['cut']; seen=collections.Counter(); show=[]
    for k in np.argsort(-u)[:4000]:
        if u[k]<.6: break
        a_,b_=c.pieces[c.pc[c.ja[k]]]['id'],c.pieces[c.pc[c.jb[k]]]['id']; ty=tuple(sorted(''.join(ch for ch in i.split('.')[-1] if not ch.isdigit()) or i.split('.')[0] for i in (a_,b_))); seen[ty,core.WHY.get(int(r.first['why'][k]),'?')]+=1
        if len(show)<3: show.append((a_,b_,round(100*u[k]),core.WHY.get(int(r.first['why'][k]),'?')))
    if seen: print('     first round, joints over 60%:',int((u>=.6).sum()),'over 100%:',int((u>=1).sum()),[(f"{'+'.join(k[0])} {k[1]}",n) for k,n in seen.most_common(6)],show)
    if (cu>=.6).any(): k=np.argsort(-cu)[:3]; print('     first round, pieces bent over 60%:',int((cu>=.6).sum()),[(c.pieces[c.pc[i]]['id'],round(100*cu[i])) for i in k])
    if seats and seats[0][0]>=60: print('     feet:',seats[:4])
    if punch and punch[0][0]>=60: print('     punching:',punch[:4])
    if notes: print('     feet not fully on ground:',len(notes),notes[:3])
    if bad: print('     ROCK THAT IS NOT THERE:',len(bad),bad[:4])
    if o: print('     drawn wrong:',len(o),dict(collections.Counter(q[0] for q in o)),o[:3])
    if dup: print('     twins:',len(dup),dup[:2])
    return s,dn,hot,seats
def heavier(d,f):
    """twice the load: all of what is built and everybody in it. Rock does not get heavier, so a lump of rock lying on something keeps its weight"""
    R={p['id']:p.get('weight') for p in d['pieces'] if p['id'].endswith('.over')}; T.double(d,f)
    for p in d['pieces']:
        if p['id'] in R: p['weight']=R[p['id']]; p.pop('live',None)
if __name__=='__main__':
    for n in ARGS:
        try: run(n)
        except Exception as e: import traceback; print('==',n,'ERROR'); traceback.print_exc()
