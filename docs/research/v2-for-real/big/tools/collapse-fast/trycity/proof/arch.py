"""The great arch by itself. The rib follows the line of thrust for what it carries: posts every 23 m, the deck, the homes, its own weight. python arch.py case[,case]"""
import sys, os, math, copy, time, numpy as np
sys.dont_write_bytecode=True; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from tube3 import core, twice
Z=-61.; X0,X1,YS,CROWN,DECK=-106.,94.,-6.,78.,87.75; POSTS=[float(x) for x in np.arange(-172.5,162,23.)]
def thrust(x0,x1,ys,crown,rib,point,n=400):
    """shape of the rib: y with y''=-w/H, with point loads at the posts; rib(x) = its own weight per metre along x"""
    x=np.linspace(x0,x1,n+1); y=ys+(crown-ys)*4*(x-x0)*(x1-x)/(x1-x0)**2
    for _ in range(30):
        sl=np.gradient(y,x); w=np.array([rib(a) for a in x])*np.sqrt(1+sl**2)*(x1-x0)/n; w[0]*=.5; w[-1]*=.5
        for px,f in point: k=int(round((px-x0)/(x1-x0)*n)); w[k]+=f(np.interp(px,x,y))
        R=np.sum(w*(x1-x))/(x1-x0); V=R-np.cumsum(w)+0; M=np.concatenate([[0],np.cumsum(V[:-1])*(x1-x0)/n]); M-=np.linspace(0,M[-1],n+1); H=M.max()/(crown-ys); y=ys+M/H
    return x,y,H
def build(d0=6.8,d1=4.6,wide=4.4,deck_t=2.8,home=30.,brace=2.0,kind='beam',post=(3.2,3.2),seg=1,wind=1.,back=True,spread=1.5,foot=12.,mat='rc',deckw=24.5,rw=24.5):
    """d0 rib depth at the feet, d1 at the crown; home = kPa of houses over the middle 14 m of the deck; brace = size of the beams that tie the two ribs"""
    P=[]; J=[]; mid=(X0+X1)/2; dep=lambda x:d1+(d0-d1)*abs((x-mid)/(X1-mid))**1.5; wl=(deck_t*20*deckw+5*20+home*14)/2                     # kN per metre on one rib
    inner=[x for x in POSTS if X0+3<x<X1-3]; pt=[(x,(lambda y:23*wl+post[0]*post[1]*rw*max(0,DECK-deck_t-y))) for x in inner]; x,y,H=thrust(X0,X1,YS,CROWN,lambda a:dep(a)*wide*rw,pt)
    Y=lambda a:float(np.interp(a,x,y)); nodes=sorted(set([X0,X1]+[round(a+(b-a)*k/2,2) for a,b in zip([X0]+inner,inner+[X1]) for k in (0,1)])); g=dict(group='arch')
    for q in (-1,1):
        z=Z+q*7.6
        for i,(a,b) in enumerate(zip(nodes,nodes[1:])):
            ya,yb=Y(a),Y(b); L=math.hypot(b-a,yb-ya); d=dep((a+b)/2); e=.12; ux,uy=(b-a)/L,(yb-ya)/L; nx,ny=-uy,ux
            P.append(dict(id=f'rib.{i}.{q}',kind='beam',mat=mat,**g,**{'from':[a-ux*e+nx*d/2,ya-uy*e+ny*d/2,z],'to':[b+ux*e+nx*d/2,yb+uy*e+ny*d/2,z]},size=[wide,d]))
        for j,px in enumerate(POSTS):
            if X0+3<px<X1-3:
                b=Y(px)+dep(px)*.25; top=DECK-deck_t
                if top-b>.3: P.append(dict(id=f'post{j}.{q}',kind='column',mat=mat,**g,cell=[20,30,20],mid=[px,(b+top)/2,z],size=[post[0],top-b,post[1]]))
            else: P.append(dict(id=f'post{j}.{q}',kind='column',mat=mat,**g,cell=[20,30,20],mid=[px,(0+DECK-deck_t)/2,z],size=[post[0],DECK-deck_t,post[1]]))
    for j,px in enumerate(POSTS):
        if X0+3<px<X1-3: P.append(dict(id=f'brace{j}',kind='beam',mat=mat,**g,mid=[px,Y(px)-.2*dep(px),Z],size=[brace,brace*1.4,15.2-wide+.1]))
        else: P.append(dict(id=f'rock.p{j}',kind='ground',mat='rock_strong',mid=[px,-131.,Z],size=[8,262,26]))
        if DECK-deck_t-(Y(px) if X0<px<X1 else 0)>12: P.append(dict(id=f'cap{j}',kind='beam',mat=mat,**g,mid=[px,DECK-deck_t-1.2,Z],size=[2.4,2.39,15.2-post[1]+.1]))
    for j,(a,b) in enumerate(zip(POSTS,POSTS[1:])): P.append(dict(id=f'deck{j+1}',kind='slab',mat=mat,weight=deckw,**g,cell=[12,20,24],live=5+home*.7,mid=[(a+b)/2,DECK-deck_t/2,Z],size=[23.02,deck_t,20]))
    for q,(xf,s) in enumerate(((X0,-1),(X1,1))):
        sl=abs(Y(xf-s*2)-YS)/2; u=(s/math.hypot(1,sl),-sl/math.hypot(1,sl)); D=dep(xf)+2*spread                    # u = the way the thrust goes, into the rock
        for r in (-1,1):
            z=Z+r*7.6; nx,ny=(-u[1],u[0]) if -u[1]*0+u[0]*1>0 else (u[1],-u[0]); at=lambda t,h:[xf+u[0]*t+nx*h,YS+u[1]*t+ny*h,z]
            P.append(dict(id=f'foot{q}.{r}',kind='beam',mat='rc',**g,**{'from':at(-.1,D/2),'to':at(foot,D/2)},size=[wide+2*spread,D],cell=[30,30,30])); J.append(dict(a=f'foot{q}.{r}',b=f'rock.f{q}',type='anchor' if False else 'fixed'))
        e=[xf+u[0]*foot,YS+u[1]*foot]; P.append(dict(id=f'rock.f{q}',kind='ground',mat='rock_strong',mid=[e[0]+s*9,(e[1]+4-262)/2,Z],size=[24,262+e[1]+4,34]))
    return dict(name='arch',units='m, kN',base=-262,edge=250,wind=wind,pieces=P,joints=J),H
def run(d,tag):
    t=time.time(); c=core.City(d,log=lambda *a:None); r=core.Run(c,log=lambda *a:None).go(); s=r.summary(); o={}
    for q in r.report():
        k=q['id'].split('.')[0].rstrip('0123456789')
        if q['load']>o.get(k,(-1,))[0]: o[k]=(round(q['load']),q['id'],q['limit'])
    print(f"  {tag}: {'STANDS' if s['fell']==0 else 'FALLS'} {s['fell']}/{s['of']} in {s['rounds']} rounds; "+'; '.join(f'{k} {v[0]}% {v[1]} {v[2]}' for k,v in sorted(o.items(),key=lambda q:-q[1][0])[:6])+f" | errors {len(c.err)} {c.err[:1]}, {time.time()-t:.0f} s",flush=True)
S=dict(mat='steel',deckw=5.,rw=10.,wide=3.6,post=(2.4,2.4),brace=1.8,spread=1.8)
CASES=dict(s=S,s60=dict(S,home=60.),s2=dict(S,brace=2.6,post=(3.,3.)),s260=dict(S,brace=2.6,post=(3.,3.),home=60.))
if __name__=='__main__':
    for n in sys.argv[1].split(','):
        d,H=build(**CASES[n]); print(f'{n}: {len(d["pieces"])} pieces, thrust {H/1000:.0f} MN in each rib'); run(d,'normal, wind'); run(dict(d,wind=0.),'normal, no wind'); run(twice(d),'twice, wind')
