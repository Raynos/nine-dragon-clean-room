"""The Drum and New Tower, second design: walls stand on walls, a giant leg at the inner end of every radial wall, streets and floors hinged. python tube2.py case[,case]"""
import sys, os, math, time, copy
from tube import core, N, R0, Y0, twice
def build(tw=3.4,flare=1.9,fin=1.2,finflare=.5,leg=3.4,legflare=1.6,every=1,levels=(-147,-124,-100,-80,-54,-28),out=1.2,rib=.5,inn=.6,rock=None,topk=1.,deck=5.5,hallbeam=0):
    P=[]; J=[]; g=lambda y:max(0,-5.5-y)/180; rb=R0-tw; rl=30.4
    def ring(r0,r1,y0,y1,i,L=None,edge=0): a=2*math.pi*(i+(0 if edge else .5))/N; rm=(r0+r1)/2; return dict(mid=[math.cos(a)*rm,(y0+y1)/2,math.sin(a)*rm],size=[L or 2*r1*math.tan(math.pi/N),y1-y0,r1-r0],yaw=90-math.degrees(a))
    big=dict(group='tube',cell=[25,20,25]); Y=[Y0,*levels,-5.5]
    for j,(a,b) in enumerate(zip(Y,Y[1:])):
        n=max(1,round((b-a)/14))
        for q in range(n):
            h0,h1=a+(b-a)*q/n,a+(b-a)*(q+1)/n; e=g((h0+h1)/2); t=tw+flare*e; f=fin+finflare*e; s=leg+legflare*e
            for i in range(N):
                P.append(dict(id=f'wall.{j}.{q}.{i}',kind='wall',**big,**ring(rb,rb+t,h0,h1,i))); L=leg and i%every==0
                P.append(dict(id=f'fin.{j}.{q}.{i}',kind='wall',**big,**ring(rl+(s if L else 0),rb+.05,h0,h1,i,f,1)))
                if L: P.append(dict(id=f'leg.{j}.{q}.{i}',kind='column',group='tube',cell=[25,20,25],**ring(rl,rl+s+.05,h0,h1,i,min(s,5.4),1)))
        if j:
            for i in range(N):
                P.append(dict(id=f'street.{j}.{i}',kind='slab',**big,**ring(24.,rb-.06,a-.8,a,i,2*rb*math.tan(math.pi/N)-.06)))
                for q,(f1,z0,z1) in enumerate(((.38,-5.4,-3.8),(.68,-3.9,-2.4),(.97,-2.5,-.82))): P.append(dict(id=f'bracket.{j}.{i}.{q}',kind='beam',group='tube',**ring(rl-6.4*f1,rl+.25,a+z0,a+z1,i,1.4,1)))
    def last(k,j,i): qs=[p['id'] for p in P if p['id'].startswith(f'{k}.{j}.') and p['id'].endswith(f'.{i}')]; return qs
    ids={p['id'] for p in P}
    for j in range(1,len(Y)-1):
        for i in range(N):
            for e in (i,(i+1)%N):                                             # a street lies on the radial walls and brackets on both sides of it, and is cast to neither
                for k in ('fin','leg'):
                    w=last(k,j,e)
                    if w: J.append(dict(a=f'street.{j}.{i}',b=w[0],type='pin'))      # the lift of wall that starts here
                for q in range(3): J.append(dict(a=f'street.{j}.{i}',b=f'bracket.{j}.{e}.{q}',type='pin'))
            J.append(dict(a=f'street.{j}.{i}',b=f'street.{j}.{(i+1)%N}',type='pin'))
    for i in range(N): P.append(dict(id=f'deck.{i}',kind='slab',**big,**ring(24.,46.,-deck,0,i)))
    m=18
    for q in range(m):
        h0,h1=215*q/m,215*(q+1)/m; k=topk*(1-.5*q/m); to,tr,ti=out*k,rib*k,inn*k
        for i in range(N):
            P.append(dict(id=f'new.out.{q}.{i}',kind='wall',**big,**ring(R0-to,R0,h0,h1,i))); P.append(dict(id=f'new.in.{q}.{i}',kind='wall',**big,**ring(24.,24+ti,h0,h1,i))); P.append(dict(id=f'new.rib.{q}.{i}',kind='wall',**big,**ring(24+ti-.05,R0-to+.05,h0,h1,i,tr,1)))
            fl=dict(id=f'new.floor.{q}.{i}',kind='slab',group='tube',cell=[25,20,25],weight=24.5,live=8.,**ring(24+ti+.06,R0-to-.06,h1-.85,h1-.05,i,2*(R0-to)*math.tan(math.pi/N)-.06)); P.append(fl)
            for e in (i,(i+1)%N): J.append(dict(a=fl['id'],b=f'new.rib.{q}.{e}',type='pin'))
            J.append(dict(a=fl['id'],b=f'new.floor.{q}.{(i+1)%N}',type='pin'))
    P.append(dict(id='rock',kind='ground',mat='rock_strong',mid=[0,(Y0-262)/2,0],size=[150,262+Y0,150]))
    if rock is not None:
        for i in range(N): P.append(dict(id=f'fill.{i}',kind='ground',mat='rock',**ring(24.,rl-.2,-262,rock,i)))
    have={p['id'] for p in P}; J=[q for q in J if q['a'] in have and q['b'] in have]
    return dict(name='tube2',units='m, kN',base=-262,edge=250,wind=1.,pieces=P,joints=J)
def gone(d,i=0):
    d=copy.deepcopy(d); out={f'leg.0.{q}.{i}' for q in range(3)}|{f'fin.0.{q}.{i}' for q in range(3)}; d['pieces']=[p for p in d['pieces'] if p['id'] not in out]; d['joints']=[j for j in d['joints'] if j['a'] not in out and j['b'] not in out]; return d
def run(d,tag,full=True):
    t=time.time(); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None,max_rounds=60 if full else 1).go(); s=r.summary(); o={}
    for q in r.report():
        k=q['id'].split('.')[0]+('.'+q['id'].split('.')[1] if q['id'].startswith('new.') else '')
        if q['load']>=o.get(k,(0,))[0]: o[k]=(round(q['load']),q['id'].split('.',1)[-1],q['limit'])
    fell='' if not full else f"{'STANDS' if s['fell']==0 else 'FALLS'} {s['fell']}/{s['of']} "; print(f"  {tag:16s} {fell}{o} | errors {len(c.err)} {c.err[:1]} | {time.time()-t:.0f} s",flush=True); return s,o
CASES=dict(a={},b=dict(fin=1.8,finflare=.6),c=dict(fin=1.8,finflare=.6,leg=4.2,legflare=1.2,tw=4.2,flare=1.1),d=dict(fin=1.8,finflare=.6,leg=4.2,legflare=1.2,topk=.8))
if __name__=='__main__':
    for n in sys.argv[1].split(','):
        d=build(**CASES[n]); A=sum(p['size'][0]*p['size'][2] for p in d['pieces'] if p['id'].split('.')[:3] in (['wall','0','0'],['fin','0','0'],['leg','0','0'])); W=sum(p['size'][0]*p['size'][1]*p['size'][2]*24.5 for p in d['pieces'] if p['id'].startswith('new'))
        print(f'{n}: {len(d["pieces"])} pieces, solid at the foot {A:.0f} m2 = {100*A/(math.pi*46.9**2):.0f}% of the plan, New Tower {W/1e6:.1f} GN'); run(d,'normal, wind',len(sys.argv)>2)
        if len(sys.argv)>2: run(twice(d,2),'twice, wind'); run(gone(d),'one leg gone')
