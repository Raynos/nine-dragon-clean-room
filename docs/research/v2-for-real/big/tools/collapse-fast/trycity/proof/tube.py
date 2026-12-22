"""The Drum and the New Tower as one 401 m tube, on its own, in the collapse tester. python tube.py case[,case]
Loads: 1 = normal, 2 = twice all weight and crowd; wind = the full typhoon. 'gone' = one giant leg taken out at the foot, with the wall on both sides of it."""
import sys, os, math, time, copy
sys.dont_write_bytecode=True; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/tester2')
os.environ.setdefault('VECLIB_MAXIMUM_THREADS','1')
import core
N=32; R0=45.; Y0=-186.
def build(tw=3.4,flare=1.9,fin=.95,finflare=.4,leg=0.,legflare=0.,hall=39.,top='mega',topw=None,levels=(-147,-124,-100,-80,-54,-28),rock=0.,band=0.,legin=0.,cols=0.):
    """tw wall, fin radial wall, leg = side of a giant leg at every second fin, rock = height the rock is brought up round the outside, band = ring beam depth above the hall"""
    out=[]; g=lambda y:max(0,-5.5-y)/180
    def ring(r0,r1,y0,y1,i,L=None,edge=0): a=2*math.pi*(i+(0 if edge else .5))/N; rm=(r0+r1)/2; return dict(mid=[math.cos(a)*rm,(y0+y1)/2,math.sin(a)*rm],size=[L or 2*r1*math.tan(math.pi/N),y1-y0,r1-r0],yaw=90-math.degrees(a))
    Y=[Y0,*levels,-5.5]; rb=R0-tw; rc=rb-11.2; k=0
    for j,(a,b) in enumerate(zip(Y,Y[1:])):
        n=max(1,round((b-a)/14))
        for q in range(n):
            h0,h1=a+(b-a)*q/n,a+(b-a)*(q+1)/n; t=tw+flare*g((h0+h1)/2); f=fin+finflare*g((h0+h1)/2)
            for i in range(N):
                out.append(dict(id=f'wall.{j}.{q}.{i}',kind='wall',group='tube',cell=[20,20,20],**ring(rb,rb+t,h0,h1,i)))
                big=leg and i%2==0; s=leg+legflare*g((h0+h1)/2)
                out.append(dict(id=f'{"leg" if big else "fin"}.{j}.{q}.{i}',kind='wall',group='tube',cell=[20,20,20],**ring(rc,rb+.05,h0,h1,i,s if big else f,1)))
        if j:
            for i in range(N):
                out.append(dict(id=f'street.{j}.{i}',kind='slab',group='tube',cell=[8,20,8],**ring(24.,rb+.05,a-.8,a,i)))
                for q,(f1,z0,z1) in enumerate(((.38,-5.4,-3.8),(.68,-3.9,-2.4),(.97,-2.5,-.75))): out.append(dict(id=f'bracket.{j}.{i}.{q}',kind='beam',group='tube',**ring(rc-6.4*f1,rc+.25,a+z0,a+z1,i,1.15,1)))
    for i in range(N): out.append(dict(id=f'deck.{i}',kind='slab',group='tube',cell=[20,20,20],live=5,**ring(24.,46.,-5.5,0,i)))
    m=18
    for q in range(m):
        h0,h1=215*q/m,215*(q+1)/m
        for i in range(N):
            if top=='walls':                                                    # what 'mega' stands for, drawn out: an outer wall, an inner wall, a wall between every two flats, floors
                t=1.5-.8*q/m; out.append(dict(id=f'new.out.{q}.{i}',kind='wall',group='tube',cell=[20,20,20],**ring(R0-t,R0,h0,h1,i))); out.append(dict(id=f'new.in.{q}.{i}',kind='wall',group='tube',cell=[20,20,20],**ring(24.,24+t*.7,h0,h1,i))); out.append(dict(id=f'new.rib.{q}.{i}',kind='wall',group='tube',cell=[25,20,20],**ring(24+t*.7-.05,R0-t+.05,h0,h1,i,.55-.2*q/m,1))); out.append(dict(id=f'new.floor.{q}.{i}',kind='slab',group='tube',cell=[25,20,25],weight=24.5*3.1/3.1,live=8.,**ring(24+t*.7-.05,R0-t+.05,h1-.8,h1,i)))
            else:
                w=dict(weight=topw) if topw else {}; out.append(dict(id=f'new.{q}.{i}',kind='shell',mat=top,group='tube',cell=[25,20,25],**w,**ring(24.,R0,h0,h1,i)))
    out.append(dict(id='rock',kind='ground',mat='rock',mid=[0,Y0/2-131+0.,0],size=[150,-Y0*0+(262+Y0),150]))
    out[-1]['mid'][1]=(Y0-262)/2
    if rock:
        for i in range(N): out.append(dict(id=f'fill.{i}',kind='ground',mat='rock',**ring(R0-tw+tw+flare+.02,R0+14,-262,Y0+rock,i)))
    return dict(name='tube',units='m, kN',base=-262,edge=250,wind=1.,pieces=out)
def twice(d,f):
    d=copy.deepcopy(d)
    for p in d['pieces']:
        if p['kind']=='ground': continue
        K=core.KIND[p['kind']]; T=(core.SHELL if p['kind']=='shell' else core.MAT)[p.get('mat',K['mat'])]; p['weight']=p.get('weight',T['rho'])*f; p['live']=p.get('live',K['live'])*f
    return d
def gone(d,i=0):
    d=copy.deepcopy(d); d['pieces']=[p for p in d['pieces'] if p['id'] not in {f'{k}.0.0.{q}' for k,q in (('leg',i),('fin',i),('wall',i),('wall',(i-1)%N))}]; return d
def run(d,tag):
    t=time.time(); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); rep=r.report(); hot=sorted(rep,key=lambda q:-q['load'])[:4]; kinds={}
    for q in rep: k=q['id'].split('.')[0]+('.'+q['id'].split('.')[1] if q['id'].startswith('new.') and not q['id'].split('.')[1].isdigit() else ''); kinds[k]=max(kinds.get(k,0),round(q['load']))
    print(f"  {tag:18s} {'STANDS' if s['fell']==0 else 'FALLS '} fell {s['fell']}/{s['of']} in {s['rounds']} rounds | worst {[(q['id'],round(q['load']),q['limit']) for q in hot[:3]]} | by kind {kinds} | {time.time()-t:.0f} s",flush=True); return s
CASES=dict(now={},walls=dict(top='walls'),steel=dict(top='steel'),legs=dict(leg=3.,legflare=2.),legs_walls=dict(leg=3.,legflare=2.,top='walls'),thick=dict(tw=4.4,flare=3.,fin=1.4,finflare=.8),thick_walls=dict(tw=4.4,flare=3.,fin=1.4,finflare=.8,top='walls'))
if __name__=='__main__':
    for n in sys.argv[1].split(','):
        d=build(**CASES[n]); w=sum(p['size'][0]*p['size'][1]*p['size'][2] for p in d['pieces'] if p['kind']=='wall' and p['id'].split('.')[1:3]==['0','0'] and not p['id'].startswith('new'))/((-147-Y0)/round((-147-Y0)/14)); print(f'{n}: solid at the foot {w:.0f} m2 = {100*w/(math.pi*45**2):.0f}% of the plan'); run(d,'normal + wind'); run(twice(d,2),'twice + wind'); run(gone(d),'one leg gone')
