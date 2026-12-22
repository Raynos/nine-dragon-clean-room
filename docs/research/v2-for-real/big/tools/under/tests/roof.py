"""Does the roof of the First Station carry the river? One 13 m length of the long hall.
The concrete carries all the rock and water above it; the rock gets no credit for arching by itself. The rock's weight is
spread along the concrete. Loose blocks were tried first and failed only because they touched the curve on thin strips."""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
import sys, json, math
sys.dont_write_bytecode=True; sys.path.insert(0,(_ROOT+'/collapse'))
import core, numpy as np
def model(span=34.,gap=13.,rib=(13.,2.5),bed=-186.,crown=-200.,rise=14.,water=12.,k=1.,lean=0.,hinge=False):
    F=-246.; sp=crown-rise; w,t=rib; P=[]; S=span+t; R=rise+t/2; n=200; u=(np.arange(n)+.5)/n; top=sp+4*R*u*(1-u)+t/2
    load=float(((bed-top)*26+water*10).sum()*S/n*gap)*k; L=float(np.hypot(S/n,np.gradient(4*R*u*(1-u))).sum()); vol=L*w*t
    P.append(dict(id='floor',kind='ground',mat='rock',foot=[0,F-14,0],size=[120,14,60]))
    for s in (-1,1): P.append(dict(id=f'bank{s}',kind='ground',mat='rock',foot=[s*(S/2+.2+t/2+14),F,0],size=[28,bed-F,40])); P.append(dict(id=f'ledge{s}',kind='ground',mat='rock',foot=[s*(S/2+.2-t*.25),F,0],size=[t*1.5,sp-.3-F,40]))
    P.append({'id':'vault','kind':'arch','mat':'rc','from':[-S/2,sp,0],'to':[S/2,sp,0],'rise':R,'size':[w,t],'parts':16,'weight':24.5*k+load/vol})
    H=load/S*S*S/(8*R); V=load/2; return dict(name='station roof',units='m, kN',base=F-14,wind=0,edge=250,pieces=P,joints=[]),dict(load=load,by_hand=math.hypot(H,V)/(w*t))
def tell(nm,**k):
    m,h=model(**k); c=core.City(m,log=lambda *a:None); r=core.Run(c,daf=1.0).go(); s=r.summary(); f=r.first; i=f['use'].argmax()
    print(f"{nm:38s} {h['load']/1000:6.0f} MN  {'FALLS' if s['fell'] else 'stands'}  hardest joint {f['use'][i]:.2f} ({core.WHY.get(int(f['why'][i]))}), hardest cut {f['cut'].max():.2f}; by hand {h['by_hand']/1000:.1f} MPa of 26.8 = {h['by_hand']/26800:.2f}",flush=True)
if __name__=='__main__':
    tell('ribs 5 m wide every 13 m, 2.5 thick',rib=(5.,2.5)); tell('  twice',rib=(5.,2.5),k=2)
    for t in (1.5,2.5,3.5):
        tell(f'full vault {t} m thick, 5 m of water',rib=(13.,t),water=5); tell('  flood, 12 m',rib=(13.,t)); tell('  flood, twice',rib=(13.,t),k=2); tell('  flood, three times',rib=(13.,t),k=3)
