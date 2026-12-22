"""uneven.py : where the tester's stiff blocks may make up forces in upright seams. Seconds, nothing is worked out in core.py.
  ../collapse/venv/bin/python uneven.py ['pattern' ...]        the skeleton's parts, or these. In another folder: PIECES=folder with pieces.json, and that folder's own teststand.py beside this file
Why: core.py moves each block as one stiff piece. Two blocks cast together side by side, both carrying, with their joints at different heights, slide past each other as the building shortens under its load, though in truth nothing slides (two equal walls, joints 0.96 m apart: 311% instead of 0%). Such a seam may break without a reason, and it may also hold something up without a reason.
Counted: pairs of blocks with an upright seam between them, cast together, both carrying (over 0.3 MPa), whose tops or whose bottoms lie more than 0.3 m apart.
The load on a block is a guess: its own weight and what lies on it, handed down through level joints by their area. What hangs on a side only is handed on sideways.
The false shear is a guess on the high side: 0.42 x stress x difference between the middles / distance of the middles. In the small case it gave 4.0 MPa where core.py had 3.0. Limit of the seams: 2 MPa."""
import os, sys, json, tempfile, re; sys.dont_write_bytecode=True
HERE=os.path.dirname(os.path.abspath(__file__))
def count(T,pat):
    import numpy as np
    sel=T.pick(pat)
    if not sel: return None
    d,_=T.export([json.loads(json.dumps(q)) for q in sel],pat); c=T.City(d,log=lambda *a:None); nb=c.nb; ids=[p['id'] for p in c.pieces]
    a,b=c.ja.copy(),c.jb.copy(); fix=(c.jt==0)&~c.earth&c.outer; level=np.abs(c.jf[:,0,1])>.7; y=c.pos[:,1]; h=(np.abs(c.rot[:,1,:])*c.half).sum(1); lo=np.where(y[a]<y[b],a,b); hi=np.where(y[a]<y[b],b,a)
    down=[[] for _ in range(nb)]; side=[[] for _ in range(nb)]
    for k in range(c.nj):
        if c.earth[k]:
            if level[k]: down[c.jb[k]].append((-1,c.area[k]))
        elif level[k]: down[hi[k]].append((lo[k],c.area[k]))
        elif c.outer[k]: side[a[k]].append((b[k],c.area[k])); side[b[k]].append((a[k],c.area[k]))
    load=(c.dead+c.livew).astype(float)
    for q in np.argsort(-y,kind='stable'):                      # from the top down
        if c.held[q]: continue
        to=down[q] or [(o,s) for o,s in side[q] if down[o] and y[o]<=y[q]+h[q] and not c.held[o]]; s=sum(v for _,v in to)
        for o,v in to:
            if o>=0: load[o]+=load[q]*v/s
    foot=4*np.where(np.abs(c.rot[:,1,1])>.7,c.half[:,0]*c.half[:,2],np.minimum(c.half[:,0]*c.half[:,1],c.half[:,1]*c.half[:,2])); str_=load/np.maximum(foot,.01)/1000; std=np.array([bool(v) for v in down])
    k=np.flatnonzero(fix&~level&(np.abs(c.jf[:,0,1])<.3)); k=k[~c.held[a[k]]&~c.held[b[k]]]; both=(str_[a[k]]>.3)&(str_[b[k]]>.3)&std[a[k]]&std[b[k]]; dt=np.abs((y+h)[a[k]]-(y+h)[b[k]]); db=np.abs((y-h)[a[k]]-(y-h)[b[k]]); un=both&(np.maximum(dt,db)>.3)
    dy=np.abs(y[a[k]]-y[b[k]]); L=np.hypot(*(c.pos[a[k]]-c.pos[b[k]])[:,[0,2]].T); s=(str_[a[k]]+str_[b[k]])/2; E=c.mat[:,0]; e0,e1=np.minimum(E[a[k]],E[b[k]]),np.maximum(E[a[k]],E[b[k]]); f=np.where(un,.42*s*dy/np.maximum(L,1.)*2*e0/(e0+e1),0)      # a soft house cast to a concrete wall pulls 16 times less
    w=np.argsort(-f)[:4]; return dict(blocks=int((~c.held).sum()),seams=int(both.sum()),uneven=int(un.sum()),area=float(c.area[k][un].sum()),load=float(load[np.unique(np.r_[a[k][un],b[k][un]])].max()/1000) if un.any() else 0.,mpa=float(s[un].max()) if un.any() else 0.,half=int((f>1).sum()),over=int((f>2).sum()),worst=float(f.max()) if len(f) else 0.,where=[(ids[c.pc[a[k[q]]]],ids[c.pc[b[k[q]]]],round(float(dy[q]),1),round(float(f[q]),1)) for q in w if f[q]>0])
def table(T,names):
    print('| Part | Blocks | Seams, both sides carry | Uneven | m2 | Most load on one block, MN | Highest stress, MPa | False shear over 1 MPa | over 2 | at most |\n|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|')
    W={}
    for n,p in names:
        r=count(T,p)
        if r: print(f"| {n} | {r['blocks']:,} | {r['seams']:,} | {r['uneven']:,} | {r['area']:,.0f} | {r['load']:.0f} | {r['mpa']:.1f} | {r['half']:,} | {r['over']:,} | {r['worst']:.1f} |",flush=True); W[n]=r['where']
        else: print(f'| {n} | nothing chosen |')
    for n,w in W.items(): print(f'  {n}: '+('; '.join(f'{a} | {b}, middles {d} m apart, {f} MPa' for a,b,d,f in w) or 'none'))
if __name__=='__main__':
    A=sys.argv[1:]; sys.path.insert(0,HERE)
    def go():
        import teststand as T
        table(T,[(p,p) for p in A] or [('Gauge alone','gauge'),('Main tower','lantern*'),('Drum','drum'),('New Tower','u.new'),('Drum and New Tower','drum,u.new'),('West tower','well*'),('Start hall and ledge','prow*'),('Covered bridges with their halls','lantern W*,lantern E*,gauge W*,gauge E*,drum E*,drum S*,drum W*,spur*,arch to gauge'),('Railway','line*,rail*'),('Dam','dam*'),('Streets at 0, station','zero*,station*,terminus*,storm*'),('Wall stairs','rise*')])
    if os.environ.get('PIECES'): sys.argv=['x']; go()
    else:
        import quick
        with tempfile.TemporaryDirectory() as tmp: quick.build(tmp,'newtower,band'); os.chdir(tmp+'/city'); sys.path[:0]=[tmp+'/city']; os.environ.setdefault('COLLAPSE',HERE+'/../collapse'); sys.argv=['x']; go(); os.chdir('/')
