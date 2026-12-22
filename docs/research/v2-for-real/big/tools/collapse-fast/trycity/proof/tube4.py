"""The Drum and New Tower as one frame, fourth design: 32 deep walls like the blades of a fan (r 30.4 to 45) from the rock at -186 to +215, closed by an outer wall. Street arms on every blade.
Floors are NOT given any strength here: their weight and people hang on the blades and arms, and only a beam between neighbouring blades ties them at each street. The floors are tested alone in bay().
python tube4.py case[,case] [full]"""
import sys, os, math, time, copy, numpy as np
sys.dont_write_bytecode=True; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from tube3 import core, ring, N, Y0, RL, twice
def build(tw=(1.6,1.2),fin=(3.0,1.8),top=(.9,.5),rib=(1.2,.5),levels=(-147,-124,-100,-80,-54,-28),hall=(),lifts=18,floor=8.,street=26.,tie=(1.2,1.6),rock=0.,open0=True,shell=None,skin=True,foot=0.,road=(0,16),sill=2.5,solid=True,near=False):
    P=[]; cell=[25,20,25]; mix=lambda ab,f:ab[0]+(ab[1]-ab[0])*f; Y=sorted([Y0,*hall,*levels,-5.5]); ST=[]
    for j,(a,b) in enumerate(zip(Y,Y[1:])):
        n=max(1,round((b-a)/14))
        for q in range(n): h0,h1=a+(b-a)*q/n,a+(b-a)*(q+1)/n; f=(h0-Y0)/180; ST.append((f'd{len(ST)}',h0,h1,mix(tw,f),mix(fin,f),street if q==n-1 else 0))
    ST.append(('ring',-5.5,0,tw[1],fin[1],street)); e=[0,7,*[7+208*q/(lifts-1) for q in range(1,lifts)]]
    for q in range(lifts if not shell else 0): f=q/(lifts-1); ST.append((f'n{q}',e[q],e[q+1],mix(top,f),mix(rib,f),floor*max(1,(e[q+1]-e[q])/3.07)))
    A=lambda r0,r1:math.pi*(r1*r1-r0*r0)/N; load=0
    for name,h0,h1,t,w,kpa in ST:
        rb=45.-t; new=name[0]=='n'
        if name=='ring' and solid:
            for i in range(N): P.append(dict(id=f'ring.solid.{i}',kind='slab',group='frame',cell=[25,20,25],**ring(24.,45.,h0,h1,i)))
            continue
        for i in range(N):
            if skin and not(open0 and name=='n0'): P.append(dict(id=f'{name}.wall.{i}',kind='wall',group='frame',cell=cell,**ring(rb,45.,h0,h1,i)))               # the road goes through the foot of the New Tower: no outer wall there
            v=(rb-RL)*w*(h1-h0); W=kpa*A(RL,rb); load+=W; P.append(dict(id=f'{name}.blade.{i}',kind='wall',group='frame',cell=cell,weight=24.5+W/v,**ring(RL,rb/math.cos(math.pi/N)+.3 if not(open0 and name=='n0') else 45.,h0,h1,i,w,1)))
            if kpa:
                d,b=(3.4,1.4) if not new else (3.6,1.2); W=kpa*A(24.,RL); load+=W; P.append(dict(id=f'{name}.arm.{i}',kind='beam',group='frame',weight=24.5+W/(d*b*6.4),**ring(24.,RL-.02,h1-d-.3,h1-.3,i,min(b,w),1)))
                P.append(dict(id=f'{name}.tie.{i}',kind='beam',group='frame',**ring(RL+.6,RL+.6+tie[0],h1-tie[1]-.4,h1-.4,i,2*(RL+1.2)*math.tan(math.pi/N)-w)))
    if shell:                                                        # the New Tower as whole slices of building, in the tester's own word for that, on a ring beam
        z0=foot or 0.                                                  # foot = height of the open ground floor. The road runs through it from west to east, so the blades there stop: road = which ones
        if foot:
            for i in range(N):
                if i not in road: P.append(dict(id=f'n.foot.{i}',kind='wall',group='frame',cell=cell,**ring(RL,44.9,0,foot,i,3.2 if near and min(abs((i-r+16)%32-16) for r in road)==1 else 2.0,1)))
                P.append(dict(id=f'n.post.{i}',kind='column',group='frame',cell=cell,**ring(24.3,26.7,0,foot,i,2.4 if near else 1.8,1)))
        for i in range(N): P.append(dict(id=f'n.sill.{i}',kind='beam',group='frame',cell=cell,**ring(24.,45.,z0,z0+sill,i)))
        for q in range(lifts):
            for i in range(N): P.append(dict(id=f'n{q}.slice.{i}',kind='shell',mat=shell,group='frame',cell=[25,20,25],**ring(24.,45.,z0+sill+(215-z0-sill)*q/lifts,z0+sill+(215-z0-sill)*(q+1)/lifts,i)))
    P.append(dict(id='rock',kind='ground',mat='rock_strong',mid=[0,(Y0-262)/2,0],size=[150,262+Y0,150]))
    if rock: P+=[dict(id=f'collar.{i}',kind='ground',mat='rock',**ring(45.02,60,-262,Y0+rock,i)) for i in range(N)]
    return dict(name='tube4',units='m, kN',base=-262,edge=250,wind=1.,pieces=P,joints=[])
def gone(d,i=0,lift='d0'): d=copy.deepcopy(d); d['pieces']=[p for p in d['pieces'] if p['id']!=f'{lift}.blade.{i}']; return d
def fair_wind(d):
    """The tester blows on every face that nothing touches, the insides of rooms too. Scale it so that the whole push equals the push on the outside: full pressure on 90 m of width at every height (a round tower really catches about half of that)."""
    c=core.City(d,log=lambda *a:None); got=float(np.abs(c.wx).sum()+np.abs(c.wz).sum())/2; q=lambda y:3.7*(max(y+262,2.5)/500)**.16*core.WIND_CF; want=sum(q(y+.5)*90. for y in range(-186,215)); d['wind']=want/got; return got,want
def run(d,tag,full):
    t=time.time(); d=dict(d); g,w=fair_wind(d); tag+=f' (wind {w/1000:.0f} MN; unscaled {g/1000:.0f})'; c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None,max_rounds=60 if full else 1).go(); s=r.summary(); o={}
    for q in r.report():
        n=q['id'].split('.'); k=('new ' if n[0][0]=='n' else 'drum ' if n[0][0]=='d' else 'top ' if n[0]=='ring' else '')+(n[1] if len(n)>1 else n[0])
        if q['load']>o.get(k,(-1,))[0]: o[k]=(round(q['load']),q['id'],q['limit'])
    o={k:v for k,v in sorted(o.items(),key=lambda q:-q[1][0])}; print(f"  {tag}: "+(f"{'STANDS' if s['fell']==0 else 'FALLS'} {s['fell']}/{s['of']} in {s['rounds']} rounds; " if full else '')+'; '.join(f'{k} {v[0]}% {v[1]} {v[2]}' for k,v in list(o.items())[:8])+f" | errors {len(c.err)} {c.err[:1]}, {time.time()-t:.0f} s",flush=True); return s,o
B=dict(shell='steel',hall=(-166,))
B=dict(B,tw=(2.2,1.5),fin=(3.2,2.0),tie=(2.0,4.0))
T=dict(B,foot=5.,sill=4.5,near=True)
CASES=dict(w1=dict(T,tw=(4.6,3.4),fin=(2.4,1.4)),w2=dict(T,tw=(4.6,3.4),fin=(2.0,1.1)),w3=dict(T,tw=(4.6,3.4),fin=(2.4,1.1),tie=(1.6,3.2)),w4=dict(T,tw=(4.0,2.8),fin=(2.6,1.6),tie=(1.6,3.2)))
if __name__=='__main__':
    full=len(sys.argv)>2
    for n in sys.argv[1].split(','):
        d=build(**CASES[n]); A=sum(p['size'][0]*p['size'][2] for p in d['pieces'] if p['id'].startswith('d0.') and p['kind']=='wall'); W=sum(p['size'][0]*p['size'][1]*p['size'][2]*p.get('weight',(core.SHELL if p['kind']=='shell' else core.MAT)[p.get('mat','rc')]['rho']) for p in d['pieces'] if p['kind']!='ground'); print(f'{n}: {len(d["pieces"])} pieces, {A:.0f} m2 solid at the foot = {100*A/(math.pi*45**2):.0f}% of the plan, weight {W/1e6:.1f} GN, foot {W/A/1000:.1f} MPa')
        run(d,'normal, wind',full); run(twice(d),'twice, wind',full); [run(gone(d,i,l),f'normal, wind, blade {i} gone at {l}',full) for i,l in ((0,'d0'),(4,'d0'),(8,'d0'),(4,'d5'))]
