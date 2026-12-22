"""The Drum and New Tower as one building, third design. Two rings of structure run straight from the rock at -186 to the roof at +215: an outer wall, and 32 giant legs in a ring at r 30.4.
A wall between every two flats joins them. Floors and streets lie on these and are hinged to them (group 'floors').   python tube3.py case[,case] [full]"""
import sys, os, math, time, copy
sys.dont_write_bytecode=True; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/tester2'); os.environ.setdefault('VECLIB_MAXIMUM_THREADS','1')
import core
N=32; Y0=-186.; RL=30.4
def ring(r0,r1,y0,y1,i,L=None,edge=0): a=2*math.pi*(i+(0 if edge else .5))/N; rm=(r0+r1)/2; return dict(mid=[math.cos(a)*rm,(y0+y1)/2,math.sin(a)*rm],size=[L or 2*r1*math.tan(math.pi/N),y1-y0,r1-r0],yaw=90-math.degrees(a))
def build(tw=(5.2,3.4),fin=(1.8,1.2),leg=(4.6,3.0),top=(1.4,.6),rib=(.6,.35),tleg=(2.6,1.2),levels=(-147,-124,-100,-80,-54,-28),hall=(),lifts=18,floor=8.,every=1,ground=None):
    """each pair = at the bottom, at the top. hall = extra ring streets inside the flooded hall. floor = kPa of floor, partitions and people on every storey of 3.07 m"""
    P=[]; J=[]; cell=[25,20,25]; mix=lambda ab,f:ab[0]+(ab[1]-ab[0])*f
    Y=sorted([Y0,*hall,*levels,-5.5]); ST=[]                                                          # storeys of structure: (name, y0, y1, outer wall, wall between, leg)
    for j,(a,b) in enumerate(zip(Y,Y[1:])):
        n=max(1,round((b-a)/14))
        for q in range(n): h0,h1=a+(b-a)*q/n,a+(b-a)*(q+1)/n; f=(h0-Y0)/180; ST.append((f'd{len(ST)}',h0,h1,mix(tw,f),mix(fin,f),mix(leg,f),j if q==n-1 and b<-6 else None))
    ST.append(('ring',-5.5,0,tw[1],fin[1],leg[1],'deck'))
    for q in range(lifts): f=q/(lifts-1); ST.append((f'n{q}',215*q/lifts,215*(q+1)/lifts,mix(top,f),mix(rib,f),mix(tleg,f),'flats'))
    for name,h0,h1,t,w,s,what in ST:
        rb=45.-t; ro=45.; new=name[0]=='n'
        for i in range(N):
            L=s>w and i%every==0; P.append(dict(id=f'{name}.wall.{i}',kind='wall',group='frame',cell=cell,**ring(rb,ro,h0,h1,i))); P.append(dict(id=f'{name}.fin.{i}',kind='wall',group='frame',cell=cell,**ring(RL+(s if L else 0),rb+.05,h0,h1,i,w,1)))
            if L: P.append(dict(id=f'{name}.leg.{i}',kind='column',group='frame',cell=cell,**ring(RL,RL+s+.05,h0,h1,i,min(s*1.15,5.6),1)))
        if what is None: continue
        th=.9 if not new else 1.4; load=dict(live=5.) if not new else dict(weight=10.,live=floor*(h1-h0)/3.07-14.)            # one plate stands for all the storeys of a lift, with all their load
        for i in range(N):
            P.append(dict(id=f'{name}.floor.{i}',kind='slab',group='floors',cell=[8,20,30],**load,**ring(24.,rb-.06,h1-th,h1-.02,i,2*rb*math.tan(math.pi/N)-.06)))
            P.append(dict(id=f'{name}.arm.{i}',kind='beam',group='frame',**ring(24.2,RL+.25,h1-th-3.4,h1-th-.02,i,1.4,1)))     # the arm that carries the street outside the legs
            for e in (i,(i+1)%N): J+=[dict(a=f'{name}.floor.{i}',b=f'{name}.fin.{e}',type='pin'),dict(a=f'{name}.floor.{i}',b=f'{name}.arm.{e}',type='pin')]
            J.append(dict(a=f'{name}.floor.{i}',b=f'{name}.floor.{(i+1)%N}',type='pin'))
    P.append(dict(id='rock',kind='ground',mat='rock_strong',mid=[0,(Y0-262)/2,0],size=[150,262+Y0,150]))
    return dict(name='tube3',units='m, kN',base=-262,edge=250,wind=1.,pieces=P,joints=J)
def twice(d,f=2):
    d=copy.deepcopy(d)
    for p in d['pieces']:
        if p['kind']!='ground': K=core.KIND[p['kind']]; p['weight']=p.get('weight',(core.SHELL if p['kind']=='shell' else core.MAT)[p.get('mat',K['mat'])]['rho'])*f; p['live']=p.get('live',K['live'])*f
    return d
def gone(d,i=0,lift='d0'):
    d=copy.deepcopy(d); out={f'{lift}.leg.{i}',f'{lift}.fin.{i}'}; d['pieces']=[p for p in d['pieces'] if p['id'] not in out]; d['joints']=[j for j in d['joints'] if j['a'] not in out and j['b'] not in out]; return d
def run(d,tag,full):
    t=time.time(); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None,max_rounds=60 if full else 1).go(); s=r.summary(); o={}
    for q in r.report():
        n=q['id'].split('.'); k=('new ' if n[0][0]=='n' else 'drum ' if n[0][0]=='d' else 'top ' if n[0]=='ring' else '')+(n[1] if len(n)>1 else n[0])
        if q['load']>o.get(k,(-1,))[0]: o[k]=(round(q['load']),q['id'],q['limit'])
    o={k:v for k,v in sorted(o.items(),key=lambda q:-q[1][0])}; W=sum(c.dead+c.livew); print(f"  {tag}: "+(f"{'STANDS' if s['fell']==0 else 'FALLS'} {s['fell']}/{s['of']} in {s['rounds']} rounds; " if full else '')+'; '.join(f'{k} {v[0]}% {v[1]} {v[2]}' for k,v in list(o.items())[:9])+f" | weight {W/1e6:.1f} GN, joint errors {len(c.err)} {c.err[:1]}, {time.time()-t:.0f} s",flush=True); return s,o
CASES=dict(e=dict(tw=(1.6,1.2),fin=(3.0,1.8),leg=(0,0),top=(.9,.5),rib=(1.2,.5),tleg=(0,0)),
 f=dict(tw=(1.6,1.2),fin=(3.0,1.8),leg=(0,0),top=(.9,.5),rib=(1.2,.5),tleg=(0,0),hall=(-166,)),
 g=dict(tw=(2.2,1.6),fin=(3.2,2.4),leg=(0,0),top=(1.4,.6),rib=(1.6,.6),tleg=(0,0),hall=(-166,),floor=7.))
if __name__=='__main__':
    full=len(sys.argv)>2
    for n in sys.argv[1].split(','):
        d=build(**CASES[n]); A=sum(p['size'][0]*p['size'][2] for p in d['pieces'] if p['id'].startswith('d0.') and p['kind'] in ('wall','column')); print(f'{n}: {len(d["pieces"])} pieces, {A:.0f} m2 solid at the foot, {100*A/(math.pi*46.8**2):.0f}% of the plan'); run(d,'normal, wind',full); run(twice(d),'twice, wind',full); run(gone(d),'normal, wind, one leg and its wall gone at the foot',full)
